import { query } from "../config/db.js";
import { EnquiryModel } from "../models/EnquiryModel.js";

const DEFAULT_CRM_TIMEOUT_MS = 8000;

function getCrmConfig() {
    const webhookUrl = (process.env.CRM_WEBHOOK_URL || process.env.CRM_API_URL || "").trim();
    const apiKey = (process.env.CRM_API_KEY || "").trim();
    const timeoutMs = Math.max(1000, Math.min(30000, Number(process.env.CRM_TIMEOUT_MS || DEFAULT_CRM_TIMEOUT_MS) || DEFAULT_CRM_TIMEOUT_MS));
    return { webhookUrl, apiKey, timeoutMs };
}

export function buildCrmLeadPayload(lead, extra = {}) {
    if (!lead) return null;
    return {
        leadId: String(lead.id),
        name: lead.name || "",
        phone: lead.phone || "",
        email: lead.email || "",
        type: lead.type || "contact",
        status: lead.status || "New",
        propertyId: lead.propertyId || null,
        propertyTitle: lead.propertyTitle || "",
        locality: lead.locality || "Pune",
        budget: lead.budget || "",
        message: lead.message || "",
        notes: lead.notes || "",
        source: extra.source || "Website",
        sourceForm: lead.sourceForm || extra.sourceForm || "",
        sourceUrl: lead.sourceUrl || extra.sourceUrl || "",
        followUpDate: lead.followUpDate || null,
        createdAt: lead.createdAt || new Date().toISOString(),
        ...(extra.floorPlan ? { floorPlan: extra.floorPlan } : {})
    };
}

async function logCrmSync({
    enquiryId,
    direction = "outbound",
    status,
    httpStatus = null,
    crmLeadId = null,
    requestPayload = null,
    responseBody = null,
    errorMessage = null
}) {
    try {
        await query(
            `INSERT INTO crm_sync_logs (
                enquiry_id, direction, status, http_status, crm_lead_id,
                request_payload, response_body, error_message
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                String(enquiryId),
                direction,
                status,
                httpStatus,
                crmLeadId ? String(crmLeadId) : null,
                requestPayload ? JSON.stringify(requestPayload) : null,
                responseBody ? String(responseBody).slice(0, 4000) : null,
                errorMessage ? String(errorMessage).slice(0, 1000) : null
            ]
        );
    } catch (err) {
        console.warn("⚠️ Failed to write crm_sync_logs:", err.message);
    }
}

export const CrmSyncService = {
    isConfigured() {
        return Boolean(getCrmConfig().webhookUrl);
    },

    async pushLead(lead, extra = {}) {
        if (!lead?.id) return { status: "skipped", reason: "Missing lead ID" };

        const { webhookUrl, apiKey, timeoutMs } = getCrmConfig();
        const payload = buildCrmLeadPayload(lead, extra);

        if (!webhookUrl) {
            await EnquiryModel.updateCrmSync(lead.id, {
                crmSyncStatus: "pending",
                crmLastError: null
            }).catch(() => {});
            return { status: "pending", reason: "CRM_WEBHOOK_URL not configured; queued for CRM pull API", payload };
        }

        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), timeoutMs);

        try {
            const headers = {
                "Content-Type": "application/json",
                "User-Agent": "PPI-Backend-CRM-Sync/1.0"
            };
            if (apiKey) {
                headers["x-api-key"] = apiKey;
                headers["Authorization"] = `Bearer ${apiKey}`;
            }

            const response = await fetch(webhookUrl, {
                method: "POST",
                headers,
                body: JSON.stringify(payload),
                signal: controller.signal
            });

            const rawText = await response.text();
            let parsed = null;
            try {
                parsed = rawText ? JSON.parse(rawText) : null;
            } catch (_) {
                parsed = null;
            }

            if (!response.ok) {
                const errMsg = `CRM responded with HTTP ${response.status}: ${rawText.slice(0, 300)}`;
                await Promise.all([
                    EnquiryModel.updateCrmSync(lead.id, {
                        crmSyncStatus: "failed",
                        crmLastError: errMsg
                    }),
                    logCrmSync({
                        enquiryId: lead.id,
                        status: "failed",
                        httpStatus: response.status,
                        requestPayload: payload,
                        responseBody: rawText,
                        errorMessage: errMsg
                    })
                ]);
                return { status: "failed", httpStatus: response.status, error: errMsg };
            }

            const remoteId = parsed?.crmLeadId || parsed?.leadId || parsed?.id || parsed?.data?.id || null;
            const syncedAt = new Date();

            await Promise.all([
                EnquiryModel.updateCrmSync(lead.id, {
                    crmLeadId: remoteId,
                    crmSyncStatus: "synced",
                    crmSyncedAt: syncedAt,
                    crmLastError: null
                }),
                logCrmSync({
                    enquiryId: lead.id,
                    status: "synced",
                    httpStatus: response.status,
                    crmLeadId: remoteId,
                    requestPayload: payload,
                    responseBody: rawText
                })
            ]);

            return { status: "synced", httpStatus: response.status, crmLeadId: remoteId };
        } catch (err) {
            const errMsg = err?.name === "AbortError"
                ? `CRM webhook timed out after ${timeoutMs}ms`
                : (err?.message || "CRM push network error");

            await Promise.all([
                EnquiryModel.updateCrmSync(lead.id, {
                    crmSyncStatus: "failed",
                    crmLastError: errMsg
                }).catch(() => {}),
                logCrmSync({
                    enquiryId: lead.id,
                    status: "failed",
                    requestPayload: payload,
                    errorMessage: errMsg
                })
            ]);

            return { status: "failed", error: errMsg };
        } finally {
            clearTimeout(timer);
        }
    },

    /**
     * Fires simultaneous CRM push without blocking the user's HTTP response.
     */
    pushLeadAsync(lead, extra = {}) {
        if (!lead?.id) return;
        Promise.resolve()
            .then(() => this.pushLead(lead, extra))
            .catch((err) => {
                console.warn(`⚠️ Simultaneous CRM push failed for lead ${lead.id}:`, err.message);
            });
    },

    async acknowledgeFromCrm(id, { crmLeadId, syncStatus = "synced", status, notes, responseBody } = {}) {
        const updatePayload = {
            crmLeadId,
            crmSyncStatus: syncStatus,
            crmSyncedAt: syncStatus === "synced" ? new Date() : null,
            crmLastError: syncStatus === "failed" ? (responseBody || "Marked failed by CRM") : null
        };

        const updatedSync = await EnquiryModel.updateCrmSync(id, updatePayload);
        if (!updatedSync) return null;

        if (status !== undefined || notes !== undefined) {
            await EnquiryModel.update(id, {
                ...(status !== undefined ? { status } : {}),
                ...(notes !== undefined ? { notes } : {})
            });
        }

        await logCrmSync({
            enquiryId: id,
            direction: "inbound",
            status: syncStatus,
            httpStatus: 200,
            crmLeadId,
            responseBody: responseBody || "Acknowledged by CRM"
        });

        return EnquiryModel.findById(id);
    },

    async retryFailedLeads(limit = 25) {
        const safeLimit = Math.max(1, Math.min(100, Number(limit) || 25));
        const pendingOrFailed = await query(
            `SELECT * FROM enquiries
             WHERE crm_sync_status IN ('pending', 'failed') OR crm_sync_status IS NULL
             ORDER BY created_at DESC
             LIMIT ${safeLimit}`
        );

        const results = [];
        for (const row of pendingOrFailed || []) {
            const formatted = await EnquiryModel.findById(row.id);
            if (!formatted) continue;
            const outcome = await this.pushLead(formatted);
            results.push({ id: formatted.id, ...outcome });
        }
        return results;
    },

    async getSyncLogs(limit = 50, enquiryId = null) {
        const safeLimit = Math.max(1, Math.min(200, Number(limit) || 50));
        if (enquiryId) {
            return await query(
                `SELECT * FROM crm_sync_logs WHERE enquiry_id = ? ORDER BY created_at DESC LIMIT ${safeLimit}`,
                [String(enquiryId)]
            );
        }
        return await query(`SELECT * FROM crm_sync_logs ORDER BY created_at DESC LIMIT ${safeLimit}`);
    }
};
