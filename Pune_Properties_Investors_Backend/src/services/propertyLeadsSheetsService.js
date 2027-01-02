import crypto from "crypto";
import { query, isDBConnected } from "../config/db.js";
import { EnquiryModel } from "../models/EnquiryModel.js";
import { googleSheetsClient } from "./googleSheetsClient.js";
import { formatDateTimeInZone, RETRY_DELAYS_MINUTES, MAX_SYNC_ATTEMPTS } from "./googleSheetsSyncService.js";

export const LEADS_INTEGRATION_KEY = "property_leads";

export const LEAD_COLUMNS = [
    { key: "leadId", header: "Lead ID", label: "Lead ID (auto duplicate-safe)" },
    { key: "date", header: "Date", label: "Date (DD/MM/YYYY IST)" },
    { key: "time", header: "Time", label: "Time (HH:mm:ss IST)" },
    { key: "leadSource", header: "Lead Source / Form", label: "Source Form (Property / Floor Plan / Contact / Shorts)" },
    { key: "clientName", header: "Client Name", label: "Client Full Name" },
    { key: "mobileNumber", header: "Mobile Number", label: "Mobile Number (Text)" },
    { key: "email", header: "Email Address", label: "Email Address" },
    { key: "propertyName", header: "Property / Project Name", label: "Property / Project Name" },
    { key: "locality", header: "Locality", label: "Locality" },
    { key: "bhkPlan", header: "BHK / Plan", label: "BHK / Floor Plan Name" },
    { key: "carpetArea", header: "Carpet Area", label: "Carpet Area" },
    { key: "budget", header: "Budget / Price", label: "Budget / Price" },
    { key: "message", header: "Message / Requirement", label: "Message / Requirement" },
    { key: "status", header: "Lead Status", label: "Lead Status (dropdown)" },
    { key: "followUpDate", header: "Follow-up Date", label: "Follow-up Date" },
    { key: "salesRemarks", header: "Sales Remarks", label: "Sales Remarks (Preserved)" },
    { key: "lastSyncedAt", header: "Last Synced At", label: "Last Synced At" },
];

export const LEAD_HEADERS = LEAD_COLUMNS.map((c) => c.header);
export const LEAD_COLUMN_MAPPING = Object.fromEntries(LEAD_COLUMNS.map((c) => [c.key, c.header]));

let inProcessSweepRunning = false;

function deriveEncryptionKey() {
    const secret = process.env.JWT_SECRET || "ppi_secure_jwt_secret_key_2026_super_safe";
    return crypto.createHash("sha256").update(`ppi-gsheets:${secret}`).digest();
}

function decryptCredentials(payload) {
    if (!payload || typeof payload !== "string") return null;
    try {
        const [ivB64, tagB64, dataB64] = payload.split(":");
        if (!ivB64 || !tagB64 || !dataB64) return null;
        const decipher = crypto.createDecipheriv("aes-256-gcm", deriveEncryptionKey(), Buffer.from(ivB64, "base64"));
        decipher.setAuthTag(Buffer.from(tagB64, "base64"));
        const out = Buffer.concat([decipher.update(Buffer.from(dataB64, "base64")), decipher.final()]).toString("utf8");
        const parsed = JSON.parse(out);
        return parsed?.email && parsed?.privateKey ? parsed : null;
    } catch {
        return null;
    }
}

async function hydrateCredentialsForLeads(leadsRow) {
    let encrypted = leadsRow?.credentials_encrypted || null;
    if (!encrypted && isDBConnected()) {
        const sharedRows = await query(
            "SELECT credentials_encrypted FROM google_sheets_integrations WHERE integration_key = 'job_applications' LIMIT 1"
        ).catch(() => []);
        encrypted = sharedRows?.[0]?.credentials_encrypted || null;
    }
    const dec = decryptCredentials(encrypted);
    if (dec?.email && dec?.privateKey) {
        googleSheetsClient.setRuntimeCredentials({ email: dec.email, privateKey: dec.privateKey });
    }
}

export function getCanonicalLeadId(lead) {
    if (!lead) return "";
    const raw = String(lead.leadId || lead.id || "").trim();
    if (!raw) return "";
    if (/^PPI-LEAD-/i.test(raw) || /^TEST-LEAD-/i.test(raw)) return raw;
    return `PPI-LEAD-${raw}`;
}

export function resolveLeadSourceLabel(lead = {}, extra = {}) {
    if (extra.sourceLabel) return extra.sourceLabel;
    const sf = String(lead.sourceForm || extra.sourceForm || "").toLowerCase();
    const title = String(lead.propertyTitle || lead.property_title || "").toLowerCase();
    const type = String(lead.type || "").toLowerCase();

    if (sf === "floor_plan_modal" || type === "whatsapp") return "Floor Plan Enquiry";
    if (title.includes("contact page advisory")) return "Contact Us Page";
    if (title.includes("home showcase inquiry")) return "Home Page Contact";
    if (String(lead.message || "").includes("Configurations:")) return "PPI Shorts Enquiry";
    if (String(lead.message || "").includes("Pre-launch EOI")) return "Upcoming Project EOI";
    if (String(lead.message || "").includes("Featured property brochure")) return "Featured Spotlight";
    if (type === "contact") return "Contact Enquiry";
    return "Property Details Enquiry";
}

export function normalizeLeadRecord(lead = {}, { extra = {}, timeZone = "Asia/Kolkata", syncedAt = new Date() } = {}) {
    const created = formatDateTimeInZone(lead.createdAt || lead.created_at || lead.submittedAt || new Date(), timeZone);
    const synced = formatDateTimeInZone(syncedAt, timeZone);
    const fp = extra.floorPlan || {};
    const bhkParts = [fp.bhk || lead.bhk, fp.planName || lead.planName].filter(Boolean);

    return {
        leadId: getCanonicalLeadId(lead),
        date: created.date,
        time: created.time,
        leadSource: resolveLeadSourceLabel(lead, extra),
        clientName: String(lead.name || lead.client_name || "").trim(),
        mobileNumber: String(lead.phone || lead.client_phone || "").trim(),
        email: String(lead.email || lead.client_email || "").trim(),
        propertyName: String(lead.propertyTitle || lead.property_title || "").trim(),
        locality: String(lead.locality || "").trim(),
        bhkPlan: bhkParts.join(" — "),
        carpetArea: String(fp.carpetArea || lead.carpetArea || "").trim(),
        budget: String(lead.budget || fp.price || "").trim(),
        message: String(lead.message || lead.notes || "").trim(),
        status: String(lead.status || "New").trim() || "New",
        followUpDate: lead.followUpDate || lead.follow_up_date || "",
        salesRemarks: "",
        lastSyncedAt: synced.combined,
    };
}

export function buildLeadSheetRow(normalized, targetHeaders, columnMapping = LEAD_COLUMN_MAPPING) {
    const headerToKey = new Map();
    Object.entries(columnMapping || LEAD_COLUMN_MAPPING).forEach(([k, h]) => {
        if (h) headerToKey.set(String(h).trim().toLowerCase(), k);
    });
    const sanitize = googleSheetsClient.sanitizeSheetCell;

    return targetHeaders.map((header) => {
        const key = headerToKey.get(String(header || "").trim().toLowerCase());
        if (!key) return "";
        const val = normalized[key] ?? "";
        if (!val) return "";
        if (key === "mobileNumber" || key === "date" || key === "time" || key === "lastSyncedAt") {
            return sanitize(val, { forceText: true });
        }
        return sanitize(val);
    });
}

function toMySqlDateTime(d) {
    return d.toISOString().slice(0, 19).replace("T", " ");
}

function formatIntegrationRow(row) {
    let columnMapping = LEAD_COLUMN_MAPPING;
    if (row?.column_mapping) {
        try {
            const parsed = typeof row.column_mapping === "string" ? JSON.parse(row.column_mapping) : row.column_mapping;
            if (parsed && typeof parsed === "object") columnMapping = { ...LEAD_COLUMN_MAPPING, ...parsed };
        } catch {
            columnMapping = LEAD_COLUMN_MAPPING;
        }
    }
    const envId = googleSheetsClient.extractSpreadsheetId(process.env.GOOGLE_SHEETS_LEADS_SPREADSHEET_ID || "");
    const spreadsheetId = row?.spreadsheet_id || envId || "";
    return {
        id: row?.id || 2,
        integrationKey: LEADS_INTEGRATION_KEY,
        displayName: row?.display_name || "Property Leads",
        isEnabled: row ? Boolean(Number(row.is_enabled)) : false,
        autoSync: row ? Boolean(Number(row.auto_sync)) : true,
        retryFailed: row ? Boolean(Number(row.retry_failed)) : true,
        spreadsheetUrl: row?.spreadsheet_url || (spreadsheetId ? googleSheetsClient.buildSpreadsheetUrl(spreadsheetId) : ""),
        spreadsheetId,
        worksheetName: row?.worksheet_name || (process.env.GOOGLE_SHEETS_LEADS_WORKSHEET_NAME || "Property Leads").trim(),
        headerRow: Number(row?.header_row) || 1,
        dataStartRow: Number(row?.data_start_row) || 2,
        timezone: row?.timezone || (process.env.GOOGLE_SHEETS_TIMEZONE || "Asia/Kolkata").trim(),
        columnMapping,
        connectionStatus: row?.connection_status || "not_configured",
        lastConnectionCheckAt: row?.last_connection_check_at || null,
        lastConnectionError: row?.last_connection_error || null,
        lastSuccessfulSyncAt: row?.last_successful_sync_at || null,
    };
}

async function ensureIntegrationRow() {
    if (!isDBConnected()) return null;
    const rows = await query(
        "SELECT * FROM google_sheets_integrations WHERE integration_key = ? LIMIT 1",
        [LEADS_INTEGRATION_KEY]
    );
    if (rows && rows.length > 0) return rows[0];

    await query(
        `INSERT INTO google_sheets_integrations (
            integration_key, display_name, is_enabled, auto_sync, retry_failed,
            worksheet_name, header_row, data_start_row, timezone, column_mapping, connection_status
        ) VALUES (?, 'Property Leads', 0, 1, 1, 'Property Leads', 1, 2, 'Asia/Kolkata', ?, 'not_configured')
        ON DUPLICATE KEY UPDATE integration_key = VALUES(integration_key)`,
        [LEADS_INTEGRATION_KEY, JSON.stringify(LEAD_COLUMN_MAPPING)]
    );

    const created = await query(
        "SELECT * FROM google_sheets_integrations WHERE integration_key = ? LIMIT 1",
        [LEADS_INTEGRATION_KEY]
    );
    return created?.[0] || null;
}

async function logEvent({ integrationId = null, applicationId = null, eventType, status, message = "", errorCode = null, sheetRowNumber = null, attemptNumber = null, durationMs = null, actor = "system" }) {
    if (!isDBConnected()) return;
    await query(
        `INSERT INTO google_sheets_sync_logs
         (integration_id, application_id, event_type, status, message, error_code, sheet_row_number, attempt_number, duration_ms, actor)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
        [
            integrationId,
            applicationId ? String(applicationId) : null,
            String(eventType || "sync").slice(0, 48),
            String(status || "info").slice(0, 24),
            googleSheetsClient.sanitizeErrorMessage(message).slice(0, 500),
            errorCode ? String(errorCode).slice(0, 64) : null,
            sheetRowNumber ? Number(sheetRowNumber) : null,
            attemptNumber ? Number(attemptNumber) : null,
            durationMs !== null ? Math.round(Number(durationMs)) : null,
            String(actor || "system").slice(0, 120),
        ]
    ).catch(() => { });
}

async function ensureWorksheetHeaders(client, config) {
    const metadata = await client.getSpreadsheetMetadata(config.spreadsheetId);
    const sheets = Array.isArray(metadata?.sheets) ? metadata.sheets : [];
    const targetSheet = sheets.find(
        (s) => String(s?.properties?.title || "").trim().toLowerCase() === String(config.worksheetName || "").trim().toLowerCase()
    );
    if (!targetSheet) {
        const tabs = sheets.map((s) => s?.properties?.title).filter(Boolean);
        const err = new Error(`Worksheet "${config.worksheetName}" was not found. Available tabs: ${tabs.join(", ") || "none"}.`);
        err.code = "WORKSHEET_NOT_FOUND";
        err.statusCode = 404;
        throw err;
    }

    const sheetId = targetSheet.properties.sheetId;
    const sheetTitle = targetSheet.properties.title;
    const rowCount = Number(targetSheet.properties?.gridProperties?.rowCount) || null;
    const headerRowNum = Math.max(1, Number(config.headerRow) || 1);
    const headerRows = await client.getValues(config.spreadsheetId, sheetTitle, `A${headerRowNum}:AZ${headerRowNum}`);
    const existingHeaders = Array.isArray(headerRows?.[0]) ? headerRows[0].map((h) => String(h ?? "").trim()) : [];

    if (!existingHeaders.some((h) => h.length > 0)) {
        await client.updateValues(
            config.spreadsheetId,
            sheetTitle,
            `A${headerRowNum}:${client.columnIndexToLetter(LEAD_HEADERS.length - 1)}${headerRowNum}`,
            [LEAD_HEADERS],
            "RAW"
        );
        try {
            await client.formatNewWorksheet(config.spreadsheetId, sheetId, LEAD_HEADERS, {
                mobileColIndex: LEAD_HEADERS.indexOf("Mobile Number"),
                dateColIndex: LEAD_HEADERS.indexOf("Date"),
                timeColIndex: LEAD_HEADERS.indexOf("Time"),
                statusColIndex: -1,
            });
            const statusColIndex = LEAD_HEADERS.indexOf("Lead Status");
            if (statusColIndex >= 0) {
                const salesStatuses = ["New", "Contacted", "Follow-up", "Site Visit Scheduled", "Site Visit Done", "Negotiation", "Booked", "Lost"];
                await client.batchUpdate(config.spreadsheetId, [{
                    setDataValidation: {
                        range: { sheetId, startRowIndex: 1, endRowIndex: 10000, startColumnIndex: statusColIndex, endColumnIndex: statusColIndex + 1 },
                        rule: { condition: { type: "ONE_OF_LIST", values: salesStatuses.map((v) => ({ userEnteredValue: v })) }, showCustomUi: true, strict: false },
                    },
                }]);
            }
        } catch {
            // Formatting failure shouldn't block data sync
        }
        return { spreadsheetTitle: metadata?.properties?.title || "", sheetId, sheetTitle, rowCount, headers: LEAD_HEADERS, idColIndex: 0, initializedNew: true };
    }

    const idColIndex = existingHeaders.findIndex((h) => h.toLowerCase() === "lead id");
    return { spreadsheetTitle: metadata?.properties?.title || "", sheetId, sheetTitle, rowCount, headers: existingHeaders, idColIndex, initializedNew: false };
}

async function findExistingRowByLeadId(client, config, sheetTitle, idColIndex, leadId) {
    if (idColIndex < 0 || !leadId) return null;
    const col = client.columnIndexToLetter(idColIndex);
    const startRow = Math.max(2, Number(config.dataStartRow) || 2);
    const rows = await client.getValues(config.spreadsheetId, sheetTitle, `${col}${startRow}:${col}50000`);
    const target = String(leadId).trim().toLowerCase();
    for (let i = 0; i < rows.length; i++) {
        if (String(rows[i]?.[0] ?? "").trim().replace(/^'/, "").toLowerCase() === target) {
            return startRow + i;
        }
    }
    return null;
}

export async function syncLeadWithClient({ client = googleSheetsClient, config, lead, extra = {}, forceReconcile = true }) {
    const startedAt = Date.now();
    if (!config?.spreadsheetId) {
        throw Object.assign(new Error("Sales Google Spreadsheet ID is not configured."), { code: "MISSING_CONFIG", statusCode: 400 });
    }
    const creds = client.getServiceAccountCredentials();
    if (!creds.configured) {
        throw Object.assign(new Error("Google Service Account credentials are missing. Configure them in Job Applications or server env."), { code: "MISSING_CREDENTIALS", statusCode: 400 });
    }

    const wsInfo = await ensureWorksheetHeaders(client, config);
    const normalized = normalizeLeadRecord(lead, { extra, timeZone: config.timezone || "Asia/Kolkata", syncedAt: new Date() });

    if (forceReconcile && wsInfo.idColIndex >= 0) {
        const existingRow = await findExistingRowByLeadId(client, config, wsInfo.sheetTitle, wsInfo.idColIndex, normalized.leadId);
        if (existingRow) {
            return { skippedDuplicate: true, rowNumber: existingRow, sheetId: wsInfo.sheetId, sheetTitle: wsInfo.sheetTitle, durationMs: Date.now() - startedAt };
        }
    }

    const rowValues = buildLeadSheetRow(normalized, wsInfo.headers, config.columnMapping);
    const appendRes = typeof client.appendToNextEmptyRow === "function"
        ? await client.appendToNextEmptyRow(config.spreadsheetId, wsInfo.sheetTitle, rowValues, {
            sheetId: wsInfo.sheetId,
            gridRowCount: wsInfo.rowCount,
            startCol: "A",
            dataStartRow: Math.max(2, Number(config.dataStartRow) || 2),
            valueInputOption: "USER_ENTERED",
        })
        : await client.appendRow(config.spreadsheetId, wsInfo.sheetTitle, rowValues, "A", "USER_ENTERED");
    const match = (appendRes?.updates?.updatedRange || "").match(/![A-Z]+(\d+)(?::[A-Z]+\d+)?$/i);
    return {
        skippedDuplicate: false,
        rowNumber: appendRes?.rowNumber || (match ? Number(match[1]) : null),
        sheetId: wsInfo.sheetId,
        sheetTitle: wsInfo.sheetTitle,
        durationMs: Date.now() - startedAt,
    };
}

/**
 * Finds and deletes a lead row strictly by Lead ID (never by stale row number).
 */
export async function deleteLeadRowWithClient({ client = googleSheetsClient, config, leadId }) {
    if (!config?.spreadsheetId || !leadId) return { deleted: false, reason: "missing_config" };
    const creds = client.getServiceAccountCredentials();
    if (!creds.configured) return { deleted: false, reason: "missing_credentials" };

    const metadata = await client.getSpreadsheetMetadata(config.spreadsheetId);
    const sheets = Array.isArray(metadata?.sheets) ? metadata.sheets : [];
    const targetSheet = sheets.find(
        (s) => String(s?.properties?.title || "").trim().toLowerCase() === String(config.worksheetName || "").trim().toLowerCase()
    );
    if (!targetSheet) return { deleted: false, reason: "worksheet_not_found" };

    const sheetId = targetSheet.properties.sheetId;
    const sheetTitle = targetSheet.properties.title;
    const headerRowNum = Math.max(1, Number(config.headerRow) || 1);
    const headerRows = await client.getValues(config.spreadsheetId, sheetTitle, `A${headerRowNum}:AZ${headerRowNum}`);
    const existingHeaders = Array.isArray(headerRows?.[0]) ? headerRows[0].map((h) => String(h ?? "").trim()) : [];
    const idColIndex = existingHeaders.findIndex((h) => h.toLowerCase() === "lead id");
    if (idColIndex < 0) return { deleted: false, reason: "id_column_not_found" };

    const canonical = getCanonicalLeadId({ id: leadId });
    const rowNumber =
        (await findExistingRowByLeadId(client, config, sheetTitle, idColIndex, canonical)) ||
        (canonical !== String(leadId) ? await findExistingRowByLeadId(client, config, sheetTitle, idColIndex, String(leadId)) : null);

    if (!rowNumber || rowNumber < 2) return { deleted: false, reason: "not_found" };
    await client.deleteRow(config.spreadsheetId, sheetId, rowNumber);
    return { deleted: true, rowNumber, sheetTitle };
}

export const PropertyLeadsSheetsService = {
    async getConfig() {
        const row = await ensureIntegrationRow();
        await hydrateCredentialsForLeads(row);
        return formatIntegrationRow(row);
    },

    async getPublicSettings() {
        const config = await this.getConfig();
        const creds = googleSheetsClient.getServiceAccountPublicInfo();
        const stats = await this.getOverviewStats();
        return { config, serviceAccount: creds, defaultColumns: LEAD_COLUMNS, stats };
    },

    async saveSettings(payload = {}, actor = "super_admin") {
        const row = await ensureIntegrationRow();
        const current = formatIntegrationRow(row);
        const rawUrl = payload.spreadsheetUrl !== undefined ? String(payload.spreadsheetUrl || "").trim() : current.spreadsheetUrl;
        const spreadsheetId = googleSheetsClient.extractSpreadsheetId(rawUrl || payload.spreadsheetId || "") || current.spreadsheetId;

        if (rawUrl && !spreadsheetId) {
            throw Object.assign(new Error("Invalid Google Spreadsheet URL or ID."), { statusCode: 400 });
        }

        const worksheetName = payload.worksheetName !== undefined ? String(payload.worksheetName || "").trim() || "Property Leads" : current.worksheetName;
        const timezone = payload.timezone !== undefined ? String(payload.timezone || "").trim() || "Asia/Kolkata" : current.timezone;
        const isEnabled = payload.isEnabled !== undefined ? Boolean(payload.isEnabled) : current.isEnabled;
        const autoSync = payload.autoSync !== undefined ? Boolean(payload.autoSync) : current.autoSync;
        const retryFailed = payload.retryFailed !== undefined ? Boolean(payload.retryFailed) : current.retryFailed;
        const columnMapping = payload.columnMapping && typeof payload.columnMapping === "object"
            ? { ...LEAD_COLUMN_MAPPING, ...payload.columnMapping }
            : current.columnMapping;

        await query(
            `UPDATE google_sheets_integrations
             SET is_enabled = ?, auto_sync = ?, retry_failed = ?, spreadsheet_url = ?, spreadsheet_id = ?,
                 worksheet_name = ?, timezone = ?, column_mapping = ?, updated_by = ?
             WHERE id = ?`,
            [
                isEnabled ? 1 : 0, autoSync ? 1 : 0, retryFailed ? 1 : 0,
                rawUrl || (spreadsheetId ? googleSheetsClient.buildSpreadsheetUrl(spreadsheetId) : null),
                spreadsheetId || null, worksheetName, timezone, JSON.stringify(columnMapping),
                String(actor || "super_admin").slice(0, 120), current.id,
            ]
        );

        await logEvent({ integrationId: current.id, eventType: "settings_updated", status: "success", message: `Sales leads sheet settings updated (enabled=${isEnabled}, tab="${worksheetName}")`, actor });
        return this.getPublicSettings();
    },

    async testConnection(actor = "super_admin") {
        const config = await this.getConfig();
        const startedAt = Date.now();
        try {
            if (!config.spreadsheetId) throw Object.assign(new Error("Please save the Sales Google Sheet URL first."), { code: "MISSING_CONFIG", statusCode: 400 });
            const creds = googleSheetsClient.getServiceAccountCredentials();
            if (!creds.configured) throw Object.assign(new Error("Google Service Account credentials are missing."), { code: "MISSING_CREDENTIALS", statusCode: 400 });

            const meta = await googleSheetsClient.getSpreadsheetMetadata(config.spreadsheetId);
            const sheets = Array.isArray(meta?.sheets) ? meta.sheets : [];
            const availableTabs = sheets.map((s) => s?.properties?.title).filter(Boolean);
            const tab = sheets.find((s) => String(s?.properties?.title || "").trim().toLowerCase() === config.worksheetName.trim().toLowerCase());
            if (!tab) {
                throw Object.assign(new Error(`Connected to "${meta?.properties?.title}", but tab "${config.worksheetName}" was not found. Available tabs: ${availableTabs.join(", ") || "none"}`), { code: "WORKSHEET_NOT_FOUND", statusCode: 404 });
            }

            await query("UPDATE google_sheets_integrations SET connection_status = 'connected', last_connection_check_at = ?, last_connection_error = NULL WHERE id = ?", [toMySqlDateTime(new Date()), config.id]);
            await logEvent({ integrationId: config.id, eventType: "test_connection", status: "success", message: `Connected to "${meta?.properties?.title}" → "${tab.properties.title}"`, durationMs: Date.now() - startedAt, actor });
            return { connected: true, spreadsheetTitle: meta?.properties?.title || "", worksheetName: tab.properties.title, availableTabs, sheetUrl: googleSheetsClient.buildSpreadsheetUrl(config.spreadsheetId, tab.properties.sheetId) };
        } catch (err) {
            const safeMsg = googleSheetsClient.sanitizeErrorMessage(err);
            await query("UPDATE google_sheets_integrations SET connection_status = 'error', last_connection_check_at = ?, last_connection_error = ? WHERE id = ?", [toMySqlDateTime(new Date()), safeMsg, config.id]).catch(() => { });
            await logEvent({ integrationId: config.id, eventType: "test_connection", status: "failed", message: safeMsg, errorCode: googleSheetsClient.classifyGoogleSheetsError(err).code, durationMs: Date.now() - startedAt, actor });
            throw Object.assign(new Error(safeMsg), { statusCode: err?.statusCode || 400 });
        }
    },

    async validateColumnMapping(actor = "super_admin") {
        const config = await this.getConfig();
        if (!config.spreadsheetId) throw Object.assign(new Error("Save the Sales Google Sheet URL first."), { statusCode: 400 });
        const wsInfo = await ensureWorksheetHeaders(googleSheetsClient, config);
        const lowerSet = new Set(wsInfo.headers.filter(Boolean).map((h) => h.toLowerCase()));
        const matched = LEAD_COLUMNS.filter((c) => lowerSet.has(String(config.columnMapping?.[c.key] || c.header).toLowerCase()));
        const missing = LEAD_COLUMNS.filter((c) => !lowerSet.has(String(config.columnMapping?.[c.key] || c.header).toLowerCase()));
        await logEvent({ integrationId: config.id, eventType: "validate_mapping", status: missing.length === 0 ? "success" : "warning", message: `Matched ${matched.length}/${LEAD_COLUMNS.length} headers`, actor });
        return { valid: wsInfo.idColIndex >= 0, hasLeadIdColumn: wsInfo.idColIndex >= 0, worksheetName: wsInfo.sheetTitle, initializedNew: wsInfo.initializedNew, matched, missing };
    },

    async sendTestLead(actor = "super_admin") {
        const config = await this.getConfig();
        const testId = `TEST-LEAD-${Date.now()}`;
        const dummy = {
            id: testId, leadId: testId, name: "Test Buyer (Ignore)", phone: "+91 9000000001",
            email: "test-buyer@example.com", propertyTitle: "Test Project — Sales Sheet Check",
            locality: "Kharadi", budget: "₹1.20 Cr", message: "Dummy test lead sent from Admin Panel.",
            status: "New", type: "property", createdAt: new Date().toISOString(),
        };
        const res = await syncLeadWithClient({ config, lead: dummy, extra: { sourceLabel: "Admin Test" }, forceReconcile: false });
        await logEvent({ integrationId: config.id, applicationId: testId, eventType: "test_lead", status: "success", message: `Sent dummy lead to row ${res.rowNumber || "new"}`, sheetRowNumber: res.rowNumber, durationMs: res.durationMs, actor });
        return { testLeadId: testId, rowNumber: res.rowNumber, sheetUrl: googleSheetsClient.buildSpreadsheetUrl(config.spreadsheetId, res.sheetId, res.rowNumber) };
    },

    async enqueueLeadSync(lead, extra = {}) {
        if (!isDBConnected() || !lead?.id) return null;
        try {
            const config = await this.getConfig();
            const shouldAuto = config.isEnabled && config.autoSync && Boolean(config.spreadsheetId);
            const snapshot = { ...lead, _extra: extra };
            await query(
                `INSERT INTO google_sheets_sync_jobs (
                    integration_id, application_id, spreadsheet_id, worksheet_name,
                    sync_status, sync_attempts, max_attempts, next_retry_at, payload_snapshot
                ) VALUES (?, ?, ?, ?, ?, 0, ?, ?, ?)
                ON DUPLICATE KEY UPDATE payload_snapshot = VALUES(payload_snapshot), updated_at = CURRENT_TIMESTAMP`,
                [
                    config.id, String(lead.id), config.spreadsheetId || null, config.worksheetName,
                    shouldAuto ? "pending" : "not_synced", MAX_SYNC_ATTEMPTS,
                    shouldAuto ? toMySqlDateTime(new Date()) : null, JSON.stringify(snapshot),
                ]
            );
            if (shouldAuto) {
                setImmediate(() => {
                    this.syncLeadById(String(lead.id), { actor: "auto_submit" }).catch(() => { });
                });
            }
            return { queued: shouldAuto };
        } catch (err) {
            console.error("[propertyLeadsSheetsService] enqueue error:", googleSheetsClient.sanitizeErrorMessage(err));
            return null;
        }
    },

    async syncLeadById(leadId, { actor = "system", forceRetry = false } = {}) {
        if (!isDBConnected()) return { status: "skipped" };
        const config = await this.getConfig();
        if (!config.isEnabled && !forceRetry) return { status: "skipped", reason: "disabled" };
        if (!config.spreadsheetId) return { status: "failed", error: "Sales Spreadsheet ID not configured." };

        const strId = String(leadId);
        let jobRows = await query("SELECT * FROM google_sheets_sync_jobs WHERE integration_id = ? AND application_id = ? LIMIT 1", [config.id, strId]);
        if (!jobRows?.length) {
            const live = await EnquiryModel.findById(strId).catch(() => null);
            if (!live) throw Object.assign(new Error(`Lead #${strId} not found`), { statusCode: 404 });
            await query(
                `INSERT INTO google_sheets_sync_jobs (integration_id, application_id, spreadsheet_id, worksheet_name, sync_status, sync_attempts, max_attempts, payload_snapshot)
                 VALUES (?, ?, ?, ?, 'pending', 0, ?, ?) ON DUPLICATE KEY UPDATE updated_at = CURRENT_TIMESTAMP`,
                [config.id, strId, config.spreadsheetId, config.worksheetName, MAX_SYNC_ATTEMPTS, JSON.stringify(live)]
            );
            jobRows = await query("SELECT * FROM google_sheets_sync_jobs WHERE integration_id = ? AND application_id = ? LIMIT 1", [config.id, strId]);
        }

        const job = jobRows[0];
        if (job.sync_status === "synced" && !forceRetry) return { status: "synced", skipped: true, rowNumber: job.sheet_row_number };

        const leaseOwner = `${process.pid}-${crypto.randomBytes(6).toString("hex")}`;
        const claim = await query(
            `UPDATE google_sheets_sync_jobs
             SET sync_status = 'processing', lease_owner = ?, lease_until = ?, sync_attempts = sync_attempts + 1,
                 spreadsheet_id = ?, worksheet_name = ?
             WHERE id = ? AND (lease_until IS NULL OR lease_until < NOW()) AND (sync_status != 'synced' OR ? = 1)`,
            [leaseOwner, toMySqlDateTime(new Date(Date.now() + 120000)), config.spreadsheetId, config.worksheetName, job.id, forceRetry ? 1 : 0]
        );
        if (!claim?.affectedRows) return { status: "processing", skipped: true };

        const attemptNumber = Number(job.sync_attempts || 0) + 1;
        try {
            const snap = job.payload_snapshot ? (typeof job.payload_snapshot === "string" ? JSON.parse(job.payload_snapshot) : job.payload_snapshot) : null;
            const live = await EnquiryModel.findById(strId).catch(() => null);
            const leadData = live || snap;
            if (!leadData) throw Object.assign(new Error("Lead record not found."), { statusCode: 404 });

            const res = await syncLeadWithClient({ config, lead: leadData, extra: snap?._extra || {}, forceReconcile: true });
            const nowSql = toMySqlDateTime(new Date());
            await query(
                `UPDATE google_sheets_sync_jobs SET sync_status = 'synced', sheet_row_number = COALESCE(?, sheet_row_number),
                 last_sync_at = ?, next_retry_at = NULL, last_error = NULL, last_error_code = NULL, is_permanent_error = 0,
                 lease_owner = NULL, lease_until = NULL WHERE id = ? AND lease_owner = ?`,
                [res.rowNumber, nowSql, job.id, leaseOwner]
            );
            await query("UPDATE google_sheets_integrations SET last_successful_sync_at = ?, connection_status = 'connected', last_connection_error = NULL WHERE id = ?", [nowSql, config.id]);
            await logEvent({ integrationId: config.id, applicationId: strId, eventType: res.skippedDuplicate ? "sync_reconciled" : "sync_appended", status: "success", message: res.skippedDuplicate ? `Duplicate prevented (row ${res.rowNumber})` : `Synced lead to row ${res.rowNumber || "new"}`, sheetRowNumber: res.rowNumber, attemptNumber, durationMs: res.durationMs, actor });
            return { status: "synced", skippedDuplicate: res.skippedDuplicate, rowNumber: res.rowNumber };
        } catch (err) {
            const classified = googleSheetsClient.classifyGoogleSheetsError(err);
            const safeError = googleSheetsClient.sanitizeErrorMessage(err);
            const shouldRetry = config.retryFailed && !classified.permanent && attemptNumber < MAX_SYNC_ATTEMPTS;
            const nextRetry = shouldRetry ? toMySqlDateTime(new Date(Date.now() + (RETRY_DELAYS_MINUTES[Math.min(attemptNumber, RETRY_DELAYS_MINUTES.length - 1)] || 1) * 60000)) : null;
            const finalStatus = shouldRetry ? "pending" : "failed";
            await query(
                `UPDATE google_sheets_sync_jobs SET sync_status = ?, is_permanent_error = ?, next_retry_at = ?,
                 last_error = ?, last_error_code = ?, lease_owner = NULL, lease_until = NULL WHERE id = ? AND lease_owner = ?`,
                [finalStatus, classified.permanent ? 1 : 0, nextRetry, safeError, classified.code, job.id, leaseOwner]
            );
            await logEvent({ integrationId: config.id, applicationId: strId, eventType: "sync_failed", status: finalStatus, message: safeError, errorCode: classified.code, attemptNumber, actor });
            return { status: finalStatus, error: safeError };
        }
    },

    async processDueSyncJobs({ batchSize = 15, actor = "cron_sweep" } = {}) {
        if (!isDBConnected() || inProcessSweepRunning) return { ran: false };
        inProcessSweepRunning = true;
        let lockHeld = false;
        try {
            const lr = await query("SELECT GET_LOCK('ppi_gsheets_leads_lock', 0) AS acquired");
            lockHeld = Number(lr?.[0]?.acquired) === 1;
            if (!lockHeld) return { ran: false, reason: "lock_held" };
            const config = await this.getConfig();
            if (!config.isEnabled || !config.spreadsheetId) return { ran: false, reason: "disabled" };
            const due = await query(
                `SELECT application_id FROM google_sheets_sync_jobs
                 WHERE integration_id = ? AND sync_status = 'pending' AND is_permanent_error = 0
                 AND (next_retry_at IS NULL OR next_retry_at <= NOW()) AND (lease_until IS NULL OR lease_until < NOW())
                 ORDER BY COALESCE(next_retry_at, created_at) ASC LIMIT ?`,
                [config.id, Math.max(1, Math.min(50, Number(batchSize) || 15))]
            );
            let synced = 0; let failed = 0;
            for (const r of due || []) {
                const res = await this.syncLeadById(r.application_id, { actor });
                if (res.status === "synced") synced++;
                else if (res.status === "failed") failed++;
            }
            return { ran: true, processed: (due || []).length, synced, failed };
        } finally {
            if (lockHeld) await query("SELECT RELEASE_LOCK('ppi_gsheets_leads_lock')").catch(() => { });
            inProcessSweepRunning = false;
        }
    },

    async retryFailedLeads(actor = "super_admin") {
        const config = await this.getConfig();
        const rows = await query("SELECT application_id FROM google_sheets_sync_jobs WHERE integration_id = ? AND sync_status = 'failed'", [config.id]);
        const out = { total: (rows || []).length, synced: 0, failed: 0 };
        for (const r of rows || []) {
            const res = await this.syncLeadById(r.application_id, { actor, forceRetry: true });
            if (res.status === "synced") out.synced++;
            else out.failed++;
        }
        return out;
    },

    async getSyncStatusMap() {
        if (!isDBConnected()) return {};
        const config = await this.getConfig();
        const rows = await query("SELECT application_id, sync_status, sheet_row_number, last_sync_at, last_error, spreadsheet_id FROM google_sheets_sync_jobs WHERE integration_id = ?", [config.id]).catch(() => []);
        const map = {};
        for (const r of rows || []) {
            map[String(r.application_id)] = {
                syncStatus: r.sync_status || "not_synced",
                sheetRowNumber: r.sheet_row_number ? Number(r.sheet_row_number) : null,
                lastSyncAt: r.last_sync_at || null,
                lastError: r.last_error || null,
                sheetUrl: r.spreadsheet_id ? googleSheetsClient.buildSpreadsheetUrl(r.spreadsheet_id, null, r.sheet_row_number) : "",
            };
        }
        return map;
    },

    async getOverviewStats() {
        const leads = await EnquiryModel.findAll().catch(() => []);
        const statusMap = await this.getSyncStatusMap();
        const config = await this.getConfig();
        const today = formatDateTimeInZone(new Date(), config.timezone || "Asia/Kolkata").date;
        let synced = 0; let pending = 0; let failed = 0; let notSynced = 0; let todayCount = 0;
        for (const l of leads) {
            const st = statusMap[String(l.id)]?.syncStatus || "not_synced";
            if (st === "synced") synced++;
            else if (st === "pending") pending++;
            else if (st === "failed") failed++;
            else notSynced++;
            if (l.createdAt && formatDateTimeInZone(l.createdAt, config.timezone || "Asia/Kolkata").date === today) todayCount++;
        }
        return { totalLeads: leads.length, synced, pending, failed, notSynced, todaysLeads: todayCount, lastSuccessfulSyncAt: config.lastSuccessfulSyncAt };
    },

    async syncRecentExisting({ limit = 100, mode = "unsynced" } = {}, actor = "super_admin") {
        const leads = await EnquiryModel.findAll().catch(() => []);
        const statusMap = await this.getSyncStatusMap();
        const targets = leads.filter((l) => {
            const st = statusMap[String(l.id)]?.syncStatus || "not_synced";
            if (mode === "failed") return st === "failed";
            if (mode === "unsynced") return st !== "synced";
            return true;
        }).slice(0, Math.max(1, Math.min(200, Number(limit) || 100)));

        let synced = 0; let skipped = 0; let failed = 0;
        for (const l of targets) {
            const res = await this.syncLeadById(String(l.id), { actor, forceRetry: true });
            if (res.status === "synced") { if (res.skippedDuplicate) skipped++; else synced++; }
            else failed++;
        }
        return { totalEligible: targets.length, synced, skipped, failed };
    },

    async listSyncLogs({ limit = 50, status = "" } = {}) {
        if (!isDBConnected()) return [];
        const config = await this.getConfig();
        const params = [config.id];
        let where = "integration_id = ?";
        if (status) { where += " AND status = ?"; params.push(status); }
        params.push(Math.max(1, Math.min(200, Number(limit) || 50)));
        const rows = await query(`SELECT id, application_id, event_type, status, message, sheet_row_number, actor, created_at FROM google_sheets_sync_logs WHERE ${where} ORDER BY created_at DESC LIMIT ?`, params).catch(() => []);
        return (rows || []).map((r) => ({ id: r.id, leadId: r.application_id, eventType: r.event_type, status: r.status, message: r.message, sheetRowNumber: r.sheet_row_number, actor: r.actor, createdAt: r.created_at }));
    },

    async deleteLeadFromSheet(leadId, { actor = "admin_delete" } = {}) {
        if (!isDBConnected() || !leadId) return { deleted: false };
        const strId = String(leadId);
        let config = null;
        try {
            config = await this.getConfig();
            await query(
                "DELETE FROM google_sheets_sync_jobs WHERE integration_id = ? AND application_id = ?",
                [config.id, strId]
            ).catch(() => { });

            if (!config.spreadsheetId || !config.isEnabled) {
                return { deleted: false, reason: "disabled" };
            }

            const res = await deleteLeadRowWithClient({ config, leadId: strId });
            await logEvent({
                integrationId: config.id,
                applicationId: strId,
                eventType: "sync_deleted",
                status: res.deleted ? "success" : "info",
                message: res.deleted
                    ? `Removed deleted lead from row ${res.rowNumber} in "${res.sheetTitle}"`
                    : `Cleared sync job; lead not in sheet (${res.reason})`,
                sheetRowNumber: res.rowNumber || null,
                actor,
            });
            return res;
        } catch (err) {
            const safeMsg = googleSheetsClient.sanitizeErrorMessage(err);
            console.warn("[propertyLeadsSheetsService] deleteLeadFromSheet warning:", safeMsg);
            if (config?.id) {
                await logEvent({
                    integrationId: config.id,
                    applicationId: strId,
                    eventType: "sync_delete_failed",
                    status: "warning",
                    message: safeMsg,
                    actor,
                });
            }
            return { deleted: false, error: safeMsg };
        }
    },
};

