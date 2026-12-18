import crypto from "crypto";
import { query } from "../config/db.js";
import { PartnerModel } from "../models/PartnerModel.js";
import { sanitizeLeadForPartner } from "../models/PartnerLeadModel.js";
import { decryptWebhookSecret, signWebhookPayload } from "../utils/partnerCrypto.js";
import { validateSafeWebhookUrl } from "../utils/ssrfGuard.js";

const WEBHOOK_TIMEOUT_MS = Math.max(2000, Math.min(15000, Number(process.env.PARTNER_WEBHOOK_TIMEOUT_MS || 8000)));
const MAX_RESPONSE_BYTES = 4096;
const BACKOFF_SECONDS = [30, 120, 600, 1800, 7200]; // 30s, 2m, 10m, 30m, 2h

let workerInFlight = false;

async function readBoundedText(response, maxBytes = MAX_RESPONSE_BYTES) {
    if (!response?.body) {
        const text = await response.text().catch(() => "");
        return String(text || "").slice(0, maxBytes);
    }
    const reader = response.body.getReader();
    const chunks = [];
    let total = 0;
    try {
        while (true) {
            const { done, value } = await reader.read();
            if (done) break;
            if (value) {
                const remaining = maxBytes - total;
                if (remaining <= 0) break;
                chunks.push(value.slice(0, remaining));
                total += Math.min(value.length, remaining);
                if (total >= maxBytes) break;
            }
        }
    } catch {
        // Ignore stream abort
    } finally {
        reader.cancel().catch(() => {});
    }
    return Buffer.concat(chunks.map((c) => Buffer.from(c))).toString("utf8");
}

export const PartnerWebhookService = {
    async enqueueEvent({ partnerId, eventType, lead, idempotencySuffix = "" }) {
        if (!partnerId || !lead?.id) return null;
        const deliveryId = `whd_${crypto.randomBytes(10).toString("hex")}`;
        const idempotencyKey = `${partnerId}:${eventType}:${lead.id}${idempotencySuffix ? `:${idempotencySuffix}` : ""}`;
        const payload = {
            event: eventType,
            deliveryId,
            timestamp: new Date().toISOString(),
            data: sanitizeLeadForPartner(lead) || lead
        };

        await query(
            `INSERT IGNORE INTO api_webhook_deliveries (
                id, partner_id, event_type, lead_id, idempotency_key, payload, status, attempts, max_attempts, next_attempt_at
            ) VALUES (?, ?, ?, ?, ?, ?, 'pending', 0, 5, CURRENT_TIMESTAMP)`,
            [deliveryId, String(partnerId), String(eventType), String(lead.id), idempotencyKey, JSON.stringify(payload)]
        );

        return deliveryId;
    },

    async enqueueForEligiblePartners(lead, eventType = "lead.created") {
        if (!lead?.id) return [];
        // Privacy-by-design: never auto-share unless customer gave affirmative consent and didn't withdraw
        const isConsented = Boolean(lead.consentGiven ?? lead.consent_given) && !(lead.consentWithdrawnAt || lead.consent_withdrawn_at);
        if (!isConsented) return [];

        const partners = await PartnerModel.listAutoSharePartners();
        const deliveryIds = [];

        for (const partner of partners) {
            // Avoid echoing a partner's own submitted lead back to itself on lead.created
            if (eventType === "lead.created" && lead.partnerId && String(lead.partnerId) === String(partner.id)) {
                continue;
            }
            await PartnerModel.grantLeadAccess(lead.id, partner.id);
            const deliveryId = await this.enqueueEvent({
                partnerId: partner.id,
                eventType,
                lead
            });
            if (deliveryId) deliveryIds.push(deliveryId);
        }

        if (deliveryIds.length > 0) {
            this.triggerAsyncDrain();
        }
        return deliveryIds;
    },

    async deliverSingleJob(job, { fetchFn = fetch, lookupFn } = {}) {
        const partnerRows = await query("SELECT * FROM api_partners WHERE id = ? LIMIT 1", [String(job.partner_id)]);
        const partner = partnerRows?.[0];

        if (!partner || !partner.is_active || !partner.webhook_url) {
            await query(
                "UPDATE api_webhook_deliveries SET status = 'cancelled', locked_by = NULL, locked_until = NULL, last_response = 'Partner inactive or webhook URL missing' WHERE id = ?",
                [job.id]
            );
            return { status: "cancelled" };
        }

        // Recheck customer consent & partner access before every delivery
        const accessRows = await query(
            `SELECT e.consent_given, e.consent_withdrawn_at
             FROM enquiries e
             INNER JOIN lead_partner_access lpa ON lpa.lead_id = e.id AND lpa.partner_id = ?
             WHERE e.id = ?
             LIMIT 1`,
            [String(job.partner_id), String(job.lead_id)]
        );
        const access = accessRows?.[0];
        if (!access || !access.consent_given || access.consent_withdrawn_at) {
            await query(
                "UPDATE api_webhook_deliveries SET status = 'cancelled', locked_by = NULL, locked_until = NULL, last_response = 'Consent missing/withdrawn or access revoked' WHERE id = ?",
                [job.id]
            );
            return { status: "cancelled" };
        }

        let safeUrl;
        try {
            safeUrl = await validateSafeWebhookUrl(partner.webhook_url, lookupFn ? { lookupFn } : {});
        } catch (ssrfErr) {
            await query(
                "UPDATE api_webhook_deliveries SET status = 'failed', attempts = attempts + 1, locked_by = NULL, locked_until = NULL, last_response = ? WHERE id = ?",
                [ssrfErr.message.slice(0, 1000), job.id]
            );
            return { status: "failed", error: ssrfErr.message };
        }

        const secret = decryptWebhookSecret(partner.encrypted_webhook_secret) || "";
        const serializedBody = typeof job.payload === "string" ? job.payload : JSON.stringify(job.payload);
        const signature = signWebhookPayload(serializedBody, secret);

        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), WEBHOOK_TIMEOUT_MS);

        try {
            const response = await fetchFn(safeUrl, {
                method: "POST",
                redirect: "manual",
                headers: {
                    "Content-Type": "application/json",
                    "X-PPI-Event": job.event_type,
                    "X-PPI-Signature": signature,
                    "X-PPI-Delivery-Id": job.id,
                    "User-Agent": "PPI-Partner-Webhooks/1.0"
                },
                body: serializedBody,
                signal: controller.signal
            });

            const responseText = await readBoundedText(response);
            const nextAttempts = Number(job.attempts || 0) + 1;

            if (response.status >= 200 && response.status < 300) {
                await query(
                    `UPDATE api_webhook_deliveries
                     SET status = 'delivered', attempts = ?, last_status_code = ?, last_response = ?,
                         delivered_at = CURRENT_TIMESTAMP, locked_by = NULL, locked_until = NULL
                     WHERE id = ?`,
                    [nextAttempts, response.status, responseText || "OK", job.id]
                );
                return { status: "delivered", httpStatus: response.status };
            }

            const maxAttempts = Number(job.max_attempts || 5);
            const isPermanent = nextAttempts >= maxAttempts || (response.status >= 400 && response.status < 500 && response.status !== 429 && response.status !== 408);
            const backoffSec = BACKOFF_SECONDS[Math.min(nextAttempts - 1, BACKOFF_SECONDS.length - 1)];

            await query(
                `UPDATE api_webhook_deliveries
                 SET status = ?, attempts = ?, last_status_code = ?, last_response = ?,
                     next_attempt_at = ${isPermanent ? "NULL" : `DATE_ADD(NOW(), INTERVAL ${backoffSec} SECOND)`},
                     locked_by = NULL, locked_until = NULL
                 WHERE id = ?`,
                [
                    isPermanent ? "failed" : "retry",
                    nextAttempts,
                    response.status,
                    responseText || `HTTP ${response.status}`,
                    job.id
                ]
            );
            return { status: isPermanent ? "failed" : "retry", httpStatus: response.status };
        } catch (err) {
            const nextAttempts = Number(job.attempts || 0) + 1;
            const maxAttempts = Number(job.max_attempts || 5);
            const isPermanent = nextAttempts >= maxAttempts;
            const backoffSec = BACKOFF_SECONDS[Math.min(nextAttempts - 1, BACKOFF_SECONDS.length - 1)];
            const errMsg = err?.name === "AbortError" ? `Timeout after ${WEBHOOK_TIMEOUT_MS}ms` : (err?.message || "Delivery error");

            await query(
                `UPDATE api_webhook_deliveries
                 SET status = ?, attempts = ?, last_response = ?,
                     next_attempt_at = ${isPermanent ? "NULL" : `DATE_ADD(NOW(), INTERVAL ${backoffSec} SECOND)`},
                     locked_by = NULL, locked_until = NULL
                 WHERE id = ?`,
                [isPermanent ? "failed" : "retry", nextAttempts, errMsg.slice(0, 1000), job.id]
            );
            return { status: isPermanent ? "failed" : "retry", error: errMsg };
        } finally {
            clearTimeout(timer);
        }
    },

    /**
     * Atomically claims and processes due webhook jobs using a DB lease (`locked_by`, `locked_until`),
     * preventing duplicate delivery across concurrent workers and recovering crashed worker leases.
     */
    async processDueDeliveries({ workerId = `wrk_${crypto.randomBytes(4).toString("hex")}`, batchSize = 10, fetchFn, lookupFn } = {}) {
        const processed = [];
        for (let i = 0; i < batchSize; i++) {
            const candidates = await query(
                `SELECT id FROM api_webhook_deliveries
                 WHERE status IN ('pending', 'retry')
                   AND (next_attempt_at IS NULL OR next_attempt_at <= NOW())
                   AND (locked_until IS NULL OR locked_until < NOW())
                 ORDER BY created_at ASC
                 LIMIT 1`
            );
            if (!candidates || candidates.length === 0) break;

            const candidateId = candidates[0].id;
            const claimRes = await query(
                `UPDATE api_webhook_deliveries
                 SET locked_by = ?, locked_until = DATE_ADD(NOW(), INTERVAL 60 SECOND)
                 WHERE id = ?
                   AND status IN ('pending', 'retry')
                   AND (locked_until IS NULL OR locked_until < NOW())`,
                [workerId, candidateId]
            );

            if (!claimRes || claimRes.affectedRows === 0) {
                continue; // Claimed by another worker concurrently
            }

            const jobRows = await query("SELECT * FROM api_webhook_deliveries WHERE id = ? LIMIT 1", [candidateId]);
            if (!jobRows || jobRows.length === 0) continue;

            const outcome = await this.deliverSingleJob(jobRows[0], { fetchFn, lookupFn });
            processed.push({ id: candidateId, ...outcome });
        }
        return processed;
    },

    triggerAsyncDrain() {
        if (workerInFlight) return;
        workerInFlight = true;
        setImmediate(async () => {
            try {
                await this.processDueDeliveries({ batchSize: 10 });
            } catch (err) {
                console.warn("⚠️ Webhook drain error:", err.message);
            } finally {
                workerInFlight = false;
            }
        });
    },

    async sendTestWebhook(partnerId, { fetchFn = fetch, lookupFn } = {}) {
        const partner = await PartnerModel.getPartnerWithSecret(partnerId);
        if (!partner) return { ok: false, statusCode: 404, message: "Partner not found" };
        if (!partner.webhookUrl) return { ok: false, statusCode: 422, message: "Partner webhook_url is not configured" };

        const safeUrl = await validateSafeWebhookUrl(partner.webhookUrl, lookupFn ? { lookupFn } : {});
        const testPayload = {
            event: "webhook.test",
            deliveryId: `test_${crypto.randomBytes(6).toString("hex")}`,
            timestamp: new Date().toISOString(),
            data: { partnerId: partner.id, message: "PPI Partner Webhook Connectivity Check" }
        };
        const serializedBody = JSON.stringify(testPayload);
        const signature = signWebhookPayload(serializedBody, partner.webhookSecret || "");

        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), WEBHOOK_TIMEOUT_MS);
        try {
            const response = await fetchFn(safeUrl, {
                method: "POST",
                redirect: "manual",
                headers: {
                    "Content-Type": "application/json",
                    "X-PPI-Event": "webhook.test",
                    "X-PPI-Signature": signature,
                    "X-PPI-Delivery-Id": testPayload.deliveryId
                },
                body: serializedBody,
                signal: controller.signal
            });
            const body = await readBoundedText(response);
            return { ok: response.ok, statusCode: response.status, responseBody: body };
        } finally {
            clearTimeout(timer);
        }
    },

    async listDeliveriesForPartner(partnerId, limit = 50) {
        const safeLimit = Math.max(1, Math.min(100, Number(limit) || 50));
        return await query(
            `SELECT id, partner_id, event_type, lead_id, status, attempts, max_attempts,
                    next_attempt_at, last_status_code, last_response, delivered_at, created_at
             FROM api_webhook_deliveries
             WHERE partner_id = ?
             ORDER BY created_at DESC
             LIMIT ${safeLimit}`,
            [String(partnerId)]
        );
    },

    async retryDeliveryById(deliveryId, { fetchFn, lookupFn } = {}) {
        const rows = await query("SELECT * FROM api_webhook_deliveries WHERE id = ? LIMIT 1", [String(deliveryId)]);
        if (!rows || rows.length === 0) return null;
        await query(
            "UPDATE api_webhook_deliveries SET status = 'pending', next_attempt_at = CURRENT_TIMESTAMP, locked_by = NULL, locked_until = NULL WHERE id = ?",
            [String(deliveryId)]
        );
        const refreshed = await query("SELECT * FROM api_webhook_deliveries WHERE id = ? LIMIT 1", [String(deliveryId)]);
        return await this.deliverSingleJob(refreshed[0], { fetchFn, lookupFn });
    }
};
