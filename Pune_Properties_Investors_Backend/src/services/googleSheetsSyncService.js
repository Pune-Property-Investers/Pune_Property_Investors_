import crypto from "crypto";
import { query, isDBConnected } from "../config/db.js";
import { CareerModel } from "../models/CareerModel.js";
import { googleSheetsClient } from "./googleSheetsClient.js";
import { buildAuthenticatedResumeUrl } from "./privateResumeStorage.js";

export const INTEGRATION_KEY = "job_applications";
export const RETRY_DELAYS_MINUTES = [0, 1, 5, 15, 30, 60];
export const MAX_SYNC_ATTEMPTS = RETRY_DELAYS_MINUTES.length;

/**
 * Default 17-column structure (A–Q) matching the EXACT fields from the website Career form
 * plus tracking columns (Application ID, Date, Time, Status, HR Remarks, Last Synced At).
 */
export const DEFAULT_COLUMNS = [
    { key: "applicationId", header: "Application ID", label: "Application ID" },
    { key: "applicationDate", header: "Application Date", label: "Application Date (DD/MM/YYYY)" },
    { key: "applicationTime", header: "Application Time", label: "Application Time (HH:mm:ss)" },
    { key: "fullName", header: "Candidate Full Name", label: "Full Name (from Career form)" },
    { key: "mobileNumber", header: "Mobile Number", label: "Phone Number (from Career form)" },
    { key: "email", header: "Email Address", label: "Email Address (from Career form)" },
    { key: "jobPosition", header: "Applied Job Position", label: "Applied Role / Job Title" },
    { key: "department", header: "Department", label: "Department (from Job listing)" },
    { key: "totalExperience", header: "Total Experience", label: "Experience (from Career form)" },
    { key: "gender", header: "Gender", label: "Gender (from Career form)" },
    { key: "preferredLocation", header: "Preferred Branch", label: "Preferred Branch (from Career form)" },
    { key: "resumeLink", header: "Resume Link", label: "Resume Link (Google Drive / Secure URL)" },
    { key: "coverLetter", header: "Cover Note / Message", label: "Note / Message (from Career form)" },
    { key: "source", header: "Application Source", label: "Application Source" },
    { key: "status", header: "Application Status", label: "Application Status" },
    { key: "hrRemarks", header: "HR Remarks", label: "HR Remarks (Preserved)" },
    { key: "lastSyncedAt", header: "Last Synced At", label: "Last Synced At" },
];

export const DEFAULT_HEADERS = DEFAULT_COLUMNS.map((c) => c.header);
export const DEFAULT_COLUMN_MAPPING = Object.fromEntries(DEFAULT_COLUMNS.map((c) => [c.key, c.header]));

// In-memory lock fallback to prevent overlapping sweeps within one process
let inProcessSweepRunning = false;

function deriveEncryptionKey() {
    const secret = process.env.JWT_SECRET || "ppi_secure_jwt_secret_key_2026_super_safe";
    return crypto.createHash("sha256").update(`ppi-gsheets:${secret}`).digest();
}

function encryptCredentials(obj) {
    const key = deriveEncryptionKey();
    const iv = crypto.randomBytes(12);
    const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
    const encrypted = Buffer.concat([cipher.update(JSON.stringify(obj), "utf8"), cipher.final()]);
    const authTag = cipher.getAuthTag();
    return `${iv.toString("base64")}:${authTag.toString("base64")}:${encrypted.toString("base64")}`;
}

function decryptCredentials(payload) {
    if (!payload || typeof payload !== "string") return null;
    try {
        const parts = payload.split(":");
        if (parts.length !== 3) return null;
        const [ivB64, tagB64, dataB64] = parts;
        const key = deriveEncryptionKey();
        const decipher = crypto.createDecipheriv("aes-256-gcm", key, Buffer.from(ivB64, "base64"));
        decipher.setAuthTag(Buffer.from(tagB64, "base64"));
        const decrypted = Buffer.concat([
            decipher.update(Buffer.from(dataB64, "base64")),
            decipher.final(),
        ]).toString("utf8");
        const parsed = JSON.parse(decrypted);
        if (parsed?.email && parsed?.privateKey) return parsed;
        return null;
    } catch {
        return null;
    }
}

function hydrateRuntimeCredentialsFromRow(row) {
    if (!row?.credentials_encrypted) return;
    const dec = decryptCredentials(row.credentials_encrypted);
    if (dec?.email && dec?.privateKey) {
        googleSheetsClient.setRuntimeCredentials({
            email: dec.email,
            privateKey: dec.privateKey,
        });
    }
}

/**
 * Formats an ISO timestamp into DD/MM/YYYY and HH:mm:ss in the configured timezone.
 */
export function formatDateTimeInZone(inputDate, timeZone = "Asia/Kolkata") {
    const d = inputDate ? new Date(inputDate) : new Date();
    const safeDate = Number.isNaN(d.getTime()) ? new Date() : d;
    const tz = String(timeZone || "Asia/Kolkata").trim() || "Asia/Kolkata";

    try {
        const dateParts = new Intl.DateTimeFormat("en-GB", {
            timeZone: tz,
            day: "2-digit",
            month: "2-digit",
            year: "numeric",
        }).formatToParts(safeDate);
        const timeParts = new Intl.DateTimeFormat("en-GB", {
            timeZone: tz,
            hour: "2-digit",
            minute: "2-digit",
            second: "2-digit",
            hour12: false,
        }).formatToParts(safeDate);

        const getPart = (parts, type) => parts.find((p) => p.type === type)?.value || "00";
        const date = `${getPart(dateParts, "day")}/${getPart(dateParts, "month")}/${getPart(dateParts, "year")}`;
        const rawHour = getPart(timeParts, "hour");
        const hour = rawHour === "24" ? "00" : rawHour;
        const time = `${hour}:${getPart(timeParts, "minute")}:${getPart(timeParts, "second")}`;
        return { date, time, combined: `${date} ${time}` };
    } catch {
        const iso = safeDate.toISOString();
        const [y, m, day] = iso.slice(0, 10).split("-");
        const time = iso.slice(11, 19);
        return { date: `${day}/${m}/${y}`, time, combined: `${day}/${m}/${y} ${time}` };
    }
}

/**
 * Maps internal website status to the standardized Google Sheet dropdown status.
 */
export function mapApplicationStatus(rawStatus) {
    const val = String(rawStatus || "").trim().toLowerCase();
    if (!val || val === "new" || val === "new application") return "New Application";
    if (val === "under review" || val === "in review" || val === "review") return "Under Review";
    if (val === "shortlisted") return "Shortlisted";
    if (val === "interview" || val === "interview scheduled") return "Interview Scheduled";
    if (val === "interview completed") return "Interview Completed";
    if (val === "selected") return "Selected";
    if (val === "hired" || val === "joined") return "Joined";
    if (val === "rejected") return "Rejected";
    if (val === "on hold" || val === "hold") return "On Hold";
    return "New Application";
}

/**
 * Builds the canonical unique Application ID used for duplicate prevention & reconciliation.
 */
export function getCanonicalApplicationId(app) {
    if (!app) return "";
    if (app.applicationId && String(app.applicationId).trim()) {
        return String(app.applicationId).trim();
    }
    const rawId = app.id !== undefined && app.id !== null ? String(app.id).trim() : "";
    if (!rawId) return "";
    if (/^PPI-APP-/i.test(rawId) || /^TEST-/i.test(rawId)) return rawId;
    return `PPI-APP-${rawId.padStart(5, "0")}`;
}

/**
 * Determines the safest absolute HTTPS resume URL for Google Sheets.
 * - If candidate provided a Google Drive / Docs / HTTPS link, preserve it.
 * - If candidate uploaded a binary file stored privately, return the authenticated download URL.
 * - Never returns internal filesystem paths or short-lived signed tokens.
 */
export function resolveResumeLinkForSheet(app) {
    if (!app) return "";
    const candidateUrl = String(
        app.resumeUrl ||
        (typeof app.resume === "string" && /^https?:\/\//i.test(app.resume) ? app.resume : "") ||
        ""
    ).trim();

    if (/^https:\/\//i.test(candidateUrl)) {
        return candidateUrl;
    }

    if (app.resumeStorageKey && app.id !== undefined && app.id !== null) {
        return buildAuthenticatedResumeUrl(app.id);
    }

    return "";
}

/**
 * Transforms a website job application object into the structured field map.
 */
export function normalizeApplicationRecord(app, { department = "", timeZone = "Asia/Kolkata", syncedAt = new Date() } = {}) {
    const appId = getCanonicalApplicationId(app);
    const created = formatDateTimeInZone(app?.createdAt || app?.appliedAt || new Date(), timeZone);
    const synced = formatDateTimeInZone(syncedAt, timeZone);

    const mobileRaw = String(app?.phone || app?.mobileNumber || app?.mobile || "").trim();
    const resumeLink = resolveResumeLinkForSheet(app);

    return {
        applicationId: appId,
        applicationDate: created.date,
        applicationTime: created.time,
        fullName: String(app?.name || app?.fullName || "").trim(),
        mobileNumber: mobileRaw,
        email: String(app?.email || "").trim(),
        jobPosition: String(app?.jobTitle || app?.positionApplied || app?.position || "General Career Application").trim(),
        department: String(department || app?.department || "").trim(),
        totalExperience: String(app?.experience || app?.totalExperience || "").trim(),
        currentCompany: String(app?.currentCompany || "").trim(),
        currentSalary: String(app?.currentSalary || "").trim(),
        expectedSalary: String(app?.expectedSalary || "").trim(),
        noticePeriod: String(app?.noticePeriod || "").trim(),
        currentLocation: String(app?.currentLocation || "").trim(),
        preferredLocation: String(app?.preferredBranch || app?.preferredLocation || "").trim(),
        qualification: String(app?.qualification || "").trim(),
        resumeLink,
        coverLetter: String(app?.note || app?.coverLetter || app?.message || "").trim(),
        source: String(app?.source || "Website").trim() || "Website",
        status: mapApplicationStatus(app?.status),
        hrRemarks: "",
        lastSyncedAt: synced.combined,
        // Extra website fields supported if matching column exists on an existing sheet
        gender: String(app?.gender || "").trim(),
        utm_source: String(app?.utm_source || "").trim(),
        utm_medium: String(app?.utm_medium || "").trim(),
        utm_campaign: String(app?.utm_campaign || "").trim(),
        utm_content: String(app?.utm_content || "").trim(),
    };
}

/**
 * Builds an ordered row array aligned to the target worksheet headers.
 * Safely neutralizes formula injection and preserves Mobile Number, Date, and Time as text.
 */
export function buildSheetRowValues(normalizedRecord, targetHeaders, columnMapping = DEFAULT_COLUMN_MAPPING) {
    const headerToKey = new Map();
    Object.entries(columnMapping || DEFAULT_COLUMN_MAPPING).forEach(([key, header]) => {
        if (header) headerToKey.set(String(header).trim().toLowerCase(), key);
    });
    // Fallback automatic alias matching so existing sheets with slight naming variations still map cleanly
    const aliases = {
        "application id": "applicationId",
        "app id": "applicationId",
        "application date": "applicationDate",
        "date": "applicationDate",
        "application time": "applicationTime",
        "time": "applicationTime",
        "candidate full name": "fullName",
        "full name": "fullName",
        "candidate name": "fullName",
        "name": "fullName",
        "mobile number": "mobileNumber",
        "phone": "mobileNumber",
        "phone number": "mobileNumber",
        "mobile": "mobileNumber",
        "email address": "email",
        "email": "email",
        "applied job position": "jobPosition",
        "job position": "jobPosition",
        "applied role": "jobPosition",
        "position": "jobPosition",
        "role": "jobPosition",
        "department": "department",
        "total experience": "totalExperience",
        "experience": "totalExperience",
        "current company": "currentCompany",
        "current salary": "currentSalary",
        "expected salary": "expectedSalary",
        "notice period": "noticePeriod",
        "current location": "currentLocation",
        "preferred job location": "preferredLocation",
        "preferred branch": "preferredLocation",
        "preferred location": "preferredLocation",
        "qualification": "qualification",
        "resume link": "resumeLink",
        "resume": "resumeLink",
        "cover letter / message": "coverLetter",
        "cover letter": "coverLetter",
        "message": "coverLetter",
        "note": "coverLetter",
        "application source": "source",
        "source": "source",
        "application status": "status",
        "status": "status",
        "hr remarks": "hrRemarks",
        "remarks": "hrRemarks",
        "last synced at": "lastSyncedAt",
        "gender": "gender",
        "utm source": "utm_source",
        "utm medium": "utm_medium",
        "utm campaign": "utm_campaign",
        "utm content": "utm_content",
    };

    const sanitize = googleSheetsClient.sanitizeSheetCell;

    return targetHeaders.map((header) => {
        const normHeader = String(header || "").trim().toLowerCase();
        const key = headerToKey.get(normHeader) || aliases[normHeader] || null;
        if (!key) return "";
        const rawVal = normalizedRecord[key] ?? "";
        if (!rawVal) return "";

        if (key === "mobileNumber" || key === "applicationDate" || key === "applicationTime" || key === "lastSyncedAt") {
            return sanitize(rawVal, { forceText: true });
        }
        if (key === "resumeLink" && /^https:\/\//i.test(String(rawVal).trim())) {
            // Keep clean HTTPS URL directly so Google Sheets makes it clickable without unsafe formulas
            return sanitize(String(rawVal).trim());
        }
        return sanitize(rawVal);
    });
}

/**
 * Parses a DB integration row safely and applies env-var defaults where DB fields are empty.
 */
function formatIntegrationRow(row) {
    let columnMapping = DEFAULT_COLUMN_MAPPING;
    if (row?.column_mapping) {
        try {
            const parsed = typeof row.column_mapping === "string" ? JSON.parse(row.column_mapping) : row.column_mapping;
            if (parsed && typeof parsed === "object" && Object.keys(parsed).length > 0) {
                columnMapping = { ...DEFAULT_COLUMN_MAPPING, ...parsed };
            }
        } catch {
            columnMapping = DEFAULT_COLUMN_MAPPING;
        }
    }

    const envSpreadsheetId = googleSheetsClient.extractSpreadsheetId(process.env.GOOGLE_SHEETS_SPREADSHEET_ID || "");
    const dbSpreadsheetId = row?.spreadsheet_id || "";
    const effectiveSpreadsheetId = dbSpreadsheetId || envSpreadsheetId || "";
    const envWorksheetName = (process.env.GOOGLE_SHEETS_WORKSHEET_NAME || "").trim();
    const envTimezone = (process.env.GOOGLE_SHEETS_TIMEZONE || "").trim();
    const envEnabled = String(process.env.GOOGLE_SHEETS_ENABLED || "").toLowerCase() === "true";

    return {
        id: row?.id || 1,
        integrationKey: row?.integration_key || INTEGRATION_KEY,
        displayName: row?.display_name || "Job Applications",
        isEnabled: row ? Boolean(Number(row.is_enabled)) : envEnabled,
        autoSync: row ? Boolean(Number(row.auto_sync)) : true,
        retryFailed: row ? Boolean(Number(row.retry_failed)) : true,
        spreadsheetUrl: row?.spreadsheet_url || (effectiveSpreadsheetId ? googleSheetsClient.buildSpreadsheetUrl(effectiveSpreadsheetId) : ""),
        spreadsheetId: effectiveSpreadsheetId,
        worksheetName: row?.worksheet_name || envWorksheetName || "Job Applications",
        headerRow: Number(row?.header_row) || 1,
        dataStartRow: Number(row?.data_start_row) || 2,
        timezone: row?.timezone || envTimezone || "Asia/Kolkata",
        columnMapping,
        connectionStatus: row?.connection_status || "not_configured",
        lastConnectionCheckAt: row?.last_connection_check_at || null,
        lastConnectionError: row?.last_connection_error || null,
        lastSuccessfulSyncAt: row?.last_successful_sync_at || null,
        updatedBy: row?.updated_by || null,
        updatedAt: row?.updated_at || null,
    };
}

function getRetryDelayMinutes(attemptCount) {
    const idx = Math.min(Math.max(0, Number(attemptCount) - 1), RETRY_DELAYS_MINUTES.length - 1);
    return RETRY_DELAYS_MINUTES[idx];
}

function toMySqlDateTime(dateObj) {
    return dateObj.toISOString().slice(0, 19).replace("T", " ");
}

async function ensureIntegrationRow() {
    if (!isDBConnected()) return null;
    const existing = await query(
        "SELECT * FROM google_sheets_integrations WHERE integration_key = ? LIMIT 1",
        [INTEGRATION_KEY]
    );
    if (existing && existing.length > 0) return existing[0];

    await query(
        `INSERT INTO google_sheets_integrations (
            integration_key, display_name, is_enabled, auto_sync, retry_failed,
            worksheet_name, header_row, data_start_row, timezone, column_mapping, connection_status
        ) VALUES (?, 'Job Applications', 0, 1, 1, ?, 1, 2, ?, ?, 'not_configured')
        ON DUPLICATE KEY UPDATE integration_key = VALUES(integration_key)`,
        [
            INTEGRATION_KEY,
            (process.env.GOOGLE_SHEETS_WORKSHEET_NAME || "Job Applications").trim(),
            (process.env.GOOGLE_SHEETS_TIMEZONE || "Asia/Kolkata").trim(),
            JSON.stringify(DEFAULT_COLUMN_MAPPING),
        ]
    );

    const rows = await query(
        "SELECT * FROM google_sheets_integrations WHERE integration_key = ? LIMIT 1",
        [INTEGRATION_KEY]
    );
    return rows?.[0] || null;
}

async function logEvent({
    integrationId = null,
    applicationId = null,
    eventType,
    status,
    message = "",
    errorCode = null,
    sheetRowNumber = null,
    attemptNumber = null,
    durationMs = null,
    actor = "system",
}) {
    if (!isDBConnected()) return;
    try {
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
                actor ? String(actor).slice(0, 120) : "system",
            ]
        );
    } catch {
        // Never break primary flow on log write error
    }
}

async function lookupDepartmentForJob(jobId, jobTitle) {
    if (!isDBConnected()) return "";
    try {
        if (jobId) {
            const rows = await query("SELECT department, category FROM jobs WHERE id = ? LIMIT 1", [jobId]);
            if (rows && rows.length > 0) return rows[0].department || rows[0].category || "";
        }
        if (jobTitle) {
            const rows = await query("SELECT department, category FROM jobs WHERE LOWER(TRIM(title)) = LOWER(TRIM(?)) LIMIT 1", [jobTitle]);
            if (rows && rows.length > 0) return rows[0].department || rows[0].category || "";
        }
    } catch {
        // Ignore lookup error
    }
    return "";
}

/**
 * Ensures the target worksheet exists, detects headers (or initializes defaults for an empty sheet),
 * and returns { sheetMeta, headers, idColIndex }.
 */
async function ensureWorksheetHeaders(client, config) {
    const metadata = await client.getSpreadsheetMetadata(config.spreadsheetId);
    const sheets = Array.isArray(metadata?.sheets) ? metadata.sheets : [];
    const targetSheet = sheets.find(
        (s) => String(s?.properties?.title || "").trim().toLowerCase() === String(config.worksheetName || "").trim().toLowerCase()
    );

    if (!targetSheet) {
        const availableTabs = sheets.map((s) => s?.properties?.title).filter(Boolean);
        const err = new Error(
            `Worksheet "${config.worksheetName}" was not found in this Google Sheet. Available tabs: ${availableTabs.join(", ") || "none"}. Rename the tab or update Worksheet Name.`
        );
        err.code = "WORKSHEET_NOT_FOUND";
        err.statusCode = 404;
        throw err;
    }

    const sheetId = targetSheet.properties.sheetId;
    const sheetTitle = targetSheet.properties.title;
    const rowCount = Number(targetSheet.properties?.gridProperties?.rowCount) || null;
    const headerRowNum = Math.max(1, Number(config.headerRow) || 1);
    const headerRows = await client.getValues(config.spreadsheetId, sheetTitle, `A${headerRowNum}:AZ${headerRowNum}`);
    const existingHeaders = Array.isArray(headerRows?.[0])
        ? headerRows[0].map((h) => String(h ?? "").trim())
        : [];
    const hasHeaders = existingHeaders.some((h) => h.length > 0);

    if (!hasHeaders) {
        await client.updateValues(
            config.spreadsheetId,
            sheetTitle,
            `A${headerRowNum}:${client.columnIndexToLetter(DEFAULT_HEADERS.length - 1)}${headerRowNum}`,
            [DEFAULT_HEADERS],
            "RAW"
        );
        try {
            await client.formatNewWorksheet(config.spreadsheetId, sheetId, DEFAULT_HEADERS, {
                mobileColIndex: DEFAULT_HEADERS.indexOf("Mobile Number"),
                dateColIndex: DEFAULT_HEADERS.indexOf("Application Date"),
                timeColIndex: DEFAULT_HEADERS.indexOf("Application Time"),
                statusColIndex: DEFAULT_HEADERS.indexOf("Application Status"),
            });
        } catch (fmtErr) {
            console.warn("[googleSheetsSyncService] Worksheet header formatting warning:", client.sanitizeErrorMessage(fmtErr));
        }
        return {
            spreadsheetTitle: metadata?.properties?.title || "",
            sheetId,
            sheetTitle,
            rowCount,
            headers: DEFAULT_HEADERS,
            idColIndex: 0,
            initializedNew: true,
        };
    }

    const configuredIdHeader = String(config.columnMapping?.applicationId || "Application ID").trim().toLowerCase();
    const idColIndex = existingHeaders.findIndex((h) => {
        const low = h.toLowerCase();
        return low === configuredIdHeader || low === "application id" || low === "app id";
    });

    return {
        spreadsheetTitle: metadata?.properties?.title || "",
        sheetId,
        sheetTitle,
        rowCount,
        headers: existingHeaders,
        idColIndex,
        initializedNew: false,
    };
}

/**
 * Reconciles an Application ID against the worksheet column to prevent duplicates
 * before retrying an uncertain append or during bulk/manual sync.
 * Returns 1-based row number if found, else null.
 */
async function findExistingRowByApplicationId(client, config, sheetTitle, idColIndex, applicationId) {
    if (idColIndex < 0 || !applicationId) return null;
    const colLetter = client.columnIndexToLetter(idColIndex);
    const startRow = Math.max(2, Number(config.dataStartRow) || 2);
    const rows = await client.getValues(config.spreadsheetId, sheetTitle, `${colLetter}${startRow}:${colLetter}50000`);
    const target = String(applicationId).trim().toLowerCase();

    for (let i = 0; i < rows.length; i++) {
        const val = String(rows[i]?.[0] ?? "").trim().replace(/^'/, "").toLowerCase();
        if (val === target) {
            return startRow + i;
        }
    }
    return null;
}

function extractAppendedRowNumber(appendResponse) {
    const updatedRange = appendResponse?.updates?.updatedRange || "";
    const match = updatedRange.match(/![A-Z]+(\d+)(?::[A-Z]+\d+)?$/i);
    return match ? Number(match[1]) : null;
}

/**
 * Standalone testable append logic using any Sheets client implementation.
 * - Guarantees idempotency via Application ID lookup before append
 * - Preserves existing rows and HR Remarks (never overwrites existing matched rows)
 */
export async function syncRecordWithClient({
    client = googleSheetsClient,
    config,
    application,
    department = "",
    forceReconcile = true,
}) {
    const startedAt = Date.now();
    if (!config?.spreadsheetId) {
        const err = new Error("Google Spreadsheet ID is not configured.");
        err.code = "MISSING_CONFIG";
        err.statusCode = 400;
        throw err;
    }

    const creds = client.getServiceAccountCredentials();
    if (!creds.configured) {
        const err = new Error(creds.error || "Google service account credentials are not configured on the server. Add GOOGLE_SERVICE_ACCOUNT_EMAIL and GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY to the server environment variables.");
        err.code = "MISSING_CREDENTIALS";
        err.statusCode = 400;
        throw err;
    }

    const wsInfo = await ensureWorksheetHeaders(client, config);
    const normalized = normalizeApplicationRecord(application, {
        department,
        timeZone: config.timezone || "Asia/Kolkata",
        syncedAt: new Date(),
    });

    if (!normalized.applicationId) {
        const err = new Error("Cannot sync application without a unique Application ID.");
        err.code = "MISSING_APPLICATION_ID";
        err.statusCode = 400;
        throw err;
    }

    if (forceReconcile && wsInfo.idColIndex >= 0) {
        const existingRow = await findExistingRowByApplicationId(
            client,
            config,
            wsInfo.sheetTitle,
            wsInfo.idColIndex,
            normalized.applicationId
        );
        if (existingRow) {
            return {
                skippedDuplicate: true,
                rowNumber: existingRow,
                sheetId: wsInfo.sheetId,
                sheetTitle: wsInfo.sheetTitle,
                durationMs: Date.now() - startedAt,
            };
        }
    }

    const rowValues = buildSheetRowValues(normalized, wsInfo.headers, config.columnMapping);
    const appendRes = typeof client.appendToNextEmptyRow === "function"
        ? await client.appendToNextEmptyRow(config.spreadsheetId, wsInfo.sheetTitle, rowValues, {
            sheetId: wsInfo.sheetId,
            gridRowCount: wsInfo.rowCount,
            startCol: "A",
            dataStartRow: Math.max(2, Number(config.dataStartRow) || 2),
            valueInputOption: "USER_ENTERED",
        })
        : await client.appendRow(config.spreadsheetId, wsInfo.sheetTitle, rowValues, "A", "USER_ENTERED");
    const rowNumber = appendRes?.rowNumber || extractAppendedRowNumber(appendRes);

    return {
        skippedDuplicate: false,
        rowNumber,
        sheetId: wsInfo.sheetId,
        sheetTitle: wsInfo.sheetTitle,
        durationMs: Date.now() - startedAt,
    };
}

/**
 * Finds and deletes a job application row strictly by Application ID (never by stale row number).
 */
export async function deleteApplicationRowWithClient({ client = googleSheetsClient, config, applicationId }) {
    if (!config?.spreadsheetId || !applicationId) return { deleted: false, reason: "missing_config" };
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
    const configuredIdHeader = String(config.columnMapping?.applicationId || "Application ID").trim().toLowerCase();
    const idColIndex = existingHeaders.findIndex((h) => {
        const low = h.toLowerCase();
        return low === configuredIdHeader || low === "application id" || low === "app id";
    });
    if (idColIndex < 0) return { deleted: false, reason: "id_column_not_found" };

    const canonical = getCanonicalApplicationId({ id: applicationId });
    const rowNumber =
        (await findExistingRowByApplicationId(client, config, sheetTitle, idColIndex, canonical)) ||
        (canonical !== String(applicationId) ? await findExistingRowByApplicationId(client, config, sheetTitle, idColIndex, String(applicationId)) : null);

    if (!rowNumber || rowNumber < 2) return { deleted: false, reason: "not_found" };
    await client.deleteRow(config.spreadsheetId, sheetId, rowNumber);
    return { deleted: true, rowNumber, sheetTitle };
}

export const GoogleSheetsSyncService = {
    async getConfig() {
        const row = await ensureIntegrationRow();
        hydrateRuntimeCredentialsFromRow(row);
        return formatIntegrationRow(row);
    },

    async getPublicSettings() {
        const config = await this.getConfig();
        const creds = googleSheetsClient.getServiceAccountPublicInfo();
        const stats = await this.getOverviewStats();
        return {
            config,
            serviceAccount: {
                configured: creds.configured,
                email: creds.email,
                source: creds.source || "none",
                error: creds.error,
            },
            defaultColumns: DEFAULT_COLUMNS,
            stats,
        };
    },

    async saveCredentials(payload = {}, actor = "super_admin") {
        let email = String(payload.email || payload.client_email || "").trim();
        let privateKey = String(payload.privateKey || payload.private_key || "").trim();

        if (payload.serviceAccountJson && typeof payload.serviceAccountJson === "string") {
            let parsed;
            try {
                parsed = JSON.parse(payload.serviceAccountJson.trim());
            } catch {
                throw Object.assign(new Error("Invalid JSON format. Paste the full Google Service Account JSON file content."), { statusCode: 400 });
            }
            if (!email && parsed.client_email) email = String(parsed.client_email).trim();
            if (!privateKey && parsed.private_key) privateKey = String(parsed.private_key).trim();
        }

        privateKey = privateKey.replace(/^["']|["']$/g, "").replace(/\\n/g, "\n").trim();

        if (!email || !email.includes("@")) {
            throw Object.assign(new Error("Valid Service Account client_email is required."), { statusCode: 400 });
        }
        if (!privateKey || (!privateKey.includes("BEGIN PRIVATE KEY") && !privateKey.includes("BEGIN RSA PRIVATE KEY"))) {
            throw Object.assign(new Error("Valid Service Account private_key (BEGIN PRIVATE KEY...) is required."), { statusCode: 400 });
        }

        const row = await ensureIntegrationRow();
        const current = formatIntegrationRow(row);
        const encrypted = encryptCredentials({ email, privateKey });

        await query(
            `UPDATE google_sheets_integrations
             SET credentials_encrypted = ?, updated_by = ?, last_connection_error = NULL
             WHERE id = ?`,
            [encrypted, String(actor || "super_admin").slice(0, 120), current.id]
        );

        googleSheetsClient.setRuntimeCredentials({ email, privateKey });

        await logEvent({
            integrationId: current.id,
            eventType: "credentials_updated",
            status: "success",
            message: `Encrypted service account credentials saved via Admin Panel for ${email}`,
            actor,
        });

        return this.getPublicSettings();
    },

    async clearCredentials(actor = "super_admin") {
        const row = await ensureIntegrationRow();
        const current = formatIntegrationRow(row);
        await query(
            `UPDATE google_sheets_integrations
             SET credentials_encrypted = NULL, connection_status = 'not_configured', updated_by = ?
             WHERE id = ?`,
            [String(actor || "super_admin").slice(0, 120), current.id]
        );
        googleSheetsClient.setRuntimeCredentials({ email: "", privateKey: "" });
        await logEvent({
            integrationId: current.id,
            eventType: "credentials_removed",
            status: "success",
            message: "Admin-panel stored service account credentials removed.",
            actor,
        });
        return this.getPublicSettings();
    },

    async saveSettings(payload = {}, actor = "super_admin") {
        const row = await ensureIntegrationRow();
        const current = formatIntegrationRow(row);

        const rawUrl = payload.spreadsheetUrl !== undefined ? String(payload.spreadsheetUrl || "").trim() : current.spreadsheetUrl;
        const extractedId = googleSheetsClient.extractSpreadsheetId(rawUrl || payload.spreadsheetId || "");
        const spreadsheetId = extractedId || (payload.spreadsheetId !== undefined ? googleSheetsClient.extractSpreadsheetId(payload.spreadsheetId) : current.spreadsheetId);

        if (rawUrl && !spreadsheetId) {
            throw Object.assign(new Error("Invalid Google Spreadsheet URL or ID. Paste the full Google Sheets URL or the Spreadsheet ID."), { statusCode: 400 });
        }

        const worksheetName = payload.worksheetName !== undefined
            ? String(payload.worksheetName || "").trim() || "Job Applications"
            : current.worksheetName;
        const timezone = payload.timezone !== undefined
            ? String(payload.timezone || "").trim() || "Asia/Kolkata"
            : current.timezone;
        const isEnabled = payload.isEnabled !== undefined ? Boolean(payload.isEnabled) : current.isEnabled;
        const autoSync = payload.autoSync !== undefined ? Boolean(payload.autoSync) : current.autoSync;
        const retryFailed = payload.retryFailed !== undefined ? Boolean(payload.retryFailed) : current.retryFailed;
        const columnMapping = payload.columnMapping && typeof payload.columnMapping === "object"
            ? { ...DEFAULT_COLUMN_MAPPING, ...payload.columnMapping }
            : current.columnMapping;

        await query(
            `UPDATE google_sheets_integrations
             SET is_enabled = ?, auto_sync = ?, retry_failed = ?,
                 spreadsheet_url = ?, spreadsheet_id = ?, worksheet_name = ?,
                 timezone = ?, column_mapping = ?, updated_by = ?
             WHERE id = ?`,
            [
                isEnabled ? 1 : 0,
                autoSync ? 1 : 0,
                retryFailed ? 1 : 0,
                rawUrl || (spreadsheetId ? googleSheetsClient.buildSpreadsheetUrl(spreadsheetId) : null),
                spreadsheetId || null,
                worksheetName,
                timezone,
                JSON.stringify(columnMapping),
                String(actor || "super_admin").slice(0, 120),
                current.id,
            ]
        );

        await logEvent({
            integrationId: current.id,
            eventType: "settings_updated",
            status: "success",
            message: `Settings updated (enabled=${isEnabled}, worksheet="${worksheetName}", autoSync=${autoSync})`,
            actor,
        });

        return this.getPublicSettings();
    },

    async testConnection(actor = "super_admin") {
        const config = await this.getConfig();
        const startedAt = Date.now();
        try {
            if (!config.spreadsheetId) {
                throw Object.assign(new Error("Please save a valid Google Spreadsheet URL or ID first."), { code: "MISSING_CONFIG", statusCode: 400 });
            }
            const creds = googleSheetsClient.getServiceAccountCredentials();
            if (!creds.configured) {
                throw Object.assign(new Error(creds.error || "Google service account credentials are missing on the server."), { code: "MISSING_CREDENTIALS", statusCode: 400 });
            }

            const metadata = await googleSheetsClient.getSpreadsheetMetadata(config.spreadsheetId);
            const sheets = Array.isArray(metadata?.sheets) ? metadata.sheets : [];
            const availableTabs = sheets.map((s) => s?.properties?.title).filter(Boolean);
            const targetSheet = sheets.find(
                (s) => String(s?.properties?.title || "").trim().toLowerCase() === config.worksheetName.trim().toLowerCase()
            );

            if (!targetSheet) {
                const err = new Error(`Connected to "${metadata?.properties?.title}", but worksheet tab "${config.worksheetName}" was not found. Available tabs: ${availableTabs.join(", ") || "none"}`);
                err.code = "WORKSHEET_NOT_FOUND";
                err.statusCode = 404;
                throw err;
            }

            const nowSql = toMySqlDateTime(new Date());
            await query(
                `UPDATE google_sheets_integrations
                 SET connection_status = 'connected', last_connection_check_at = ?, last_connection_error = NULL
                 WHERE id = ?`,
                [nowSql, config.id]
            );

            await logEvent({
                integrationId: config.id,
                eventType: "test_connection",
                status: "success",
                message: `Connected to "${metadata?.properties?.title}" → tab "${targetSheet.properties.title}"`,
                durationMs: Date.now() - startedAt,
                actor,
            });

            return {
                connected: true,
                spreadsheetTitle: metadata?.properties?.title || "",
                worksheetName: targetSheet.properties.title,
                sheetId: targetSheet.properties.sheetId,
                availableTabs,
                checkedAt: new Date().toISOString(),
                sheetUrl: googleSheetsClient.buildSpreadsheetUrl(config.spreadsheetId, targetSheet.properties.sheetId),
            };
        } catch (err) {
            const classified = googleSheetsClient.classifyGoogleSheetsError(err);
            const safeMsg = googleSheetsClient.sanitizeErrorMessage(err);
            const nowSql = toMySqlDateTime(new Date());
            await query(
                `UPDATE google_sheets_integrations
                 SET connection_status = 'error', last_connection_check_at = ?, last_connection_error = ?
                 WHERE id = ?`,
                [nowSql, safeMsg, config.id]
            ).catch(() => {});

            await logEvent({
                integrationId: config.id,
                eventType: "test_connection",
                status: "failed",
                message: safeMsg,
                errorCode: classified.code,
                durationMs: Date.now() - startedAt,
                actor,
            });

            throw Object.assign(new Error(safeMsg), { statusCode: err?.statusCode || 400, code: classified.code });
        }
    },

    async validateColumnMapping(actor = "super_admin") {
        const config = await this.getConfig();
        if (!config.spreadsheetId) {
            throw Object.assign(new Error("Please save a Google Spreadsheet URL or ID first."), { statusCode: 400 });
        }
        const wsInfo = await ensureWorksheetHeaders(googleSheetsClient, config);
        const mappedHeaders = wsInfo.headers.filter(Boolean);
        const lowerSheetHeaders = new Set(mappedHeaders.map((h) => h.toLowerCase()));

        const matched = [];
        const missing = [];
        DEFAULT_COLUMNS.forEach((col) => {
            const expected = String(config.columnMapping?.[col.key] || col.header).trim();
            if (lowerSheetHeaders.has(expected.toLowerCase())) {
                matched.push({ key: col.key, header: expected });
            } else {
                missing.push({ key: col.key, header: expected });
            }
        });

        await logEvent({
            integrationId: config.id,
            eventType: "validate_mapping",
            status: missing.length === 0 ? "success" : "warning",
            message: `Matched ${matched.length}/${DEFAULT_COLUMNS.length} headers on "${wsInfo.sheetTitle}"`,
            actor,
        });

        return {
            valid: wsInfo.idColIndex >= 0,
            hasApplicationIdColumn: wsInfo.idColIndex >= 0,
            worksheetName: wsInfo.sheetTitle,
            initializedNew: wsInfo.initializedNew,
            sheetHeaders: mappedHeaders,
            matched,
            missing,
        };
    },

    async sendTestApplication(actor = "super_admin") {
        const config = await this.getConfig();
        const startedAt = Date.now();
        if (!config.spreadsheetId) {
            throw Object.assign(new Error("Please save a Google Spreadsheet URL or ID first."), { statusCode: 400 });
        }
        const testId = `TEST-${Date.now()}`;
        const dummyApp = {
            id: testId,
            applicationId: testId,
            name: "Test Candidate (Ignore)",
            phone: "+91 9000000000",
            email: "test-candidate@example.com",
            jobTitle: "Test Position — Integration Check",
            department: "Testing",
            experience: "2 Years",
            gender: "Not Specified",
            preferredBranch: "Kharadi, Pune",
            note: "Dummy test application sent manually from Admin Panel to verify Google Sheets integration.",
            source: "Admin Test",
            status: "New Application",
            createdAt: new Date().toISOString(),
        };

        try {
            const result = await syncRecordWithClient({
                config,
                application: dummyApp,
                department: "Testing",
                forceReconcile: false,
            });

            await logEvent({
                integrationId: config.id,
                applicationId: testId,
                eventType: "test_application",
                status: "success",
                message: `Sent dummy test row to row ${result.rowNumber || "unknown"}`,
                sheetRowNumber: result.rowNumber,
                durationMs: result.durationMs,
                actor,
            });

            return {
                testApplicationId: testId,
                rowNumber: result.rowNumber,
                worksheetName: result.sheetTitle,
                sheetUrl: googleSheetsClient.buildSpreadsheetUrl(config.spreadsheetId, result.sheetId, result.rowNumber),
            };
        } catch (err) {
            const classified = googleSheetsClient.classifyGoogleSheetsError(err);
            const safeMsg = googleSheetsClient.sanitizeErrorMessage(err);
            await logEvent({
                integrationId: config.id,
                applicationId: testId,
                eventType: "test_application",
                status: "failed",
                message: safeMsg,
                errorCode: classified.code,
                durationMs: Date.now() - startedAt,
                actor,
            });
            throw Object.assign(new Error(safeMsg), { statusCode: err?.statusCode || 400, code: classified.code });
        }
    },

    /**
     * Creates a durable sync task right after an application is saved to the DB.
     * NEVER throws to avoid blocking or failing public job applications.
     */
    async enqueueApplicationSync(application) {
        if (!isDBConnected() || !application) return null;
        try {
            const config = await this.getConfig();
            const appId = String(application.id ?? "");
            if (!appId) return null;

            const shouldAutoSync = config.isEnabled && config.autoSync && Boolean(config.spreadsheetId);
            const initialStatus = shouldAutoSync ? "pending" : "not_synced";
            const department = await lookupDepartmentForJob(application.jobId, application.jobTitle);
            const snapshot = { ...application, department };

            await query(
                `INSERT INTO google_sheets_sync_jobs (
                    integration_id, application_id, spreadsheet_id, worksheet_name,
                    sync_status, sync_attempts, max_attempts, next_retry_at, payload_snapshot
                ) VALUES (?, ?, ?, ?, ?, 0, ?, ?, ?)
                ON DUPLICATE KEY UPDATE
                    payload_snapshot = VALUES(payload_snapshot),
                    updated_at = CURRENT_TIMESTAMP`,
                [
                    config.id,
                    appId,
                    config.spreadsheetId || null,
                    config.worksheetName || "Job Applications",
                    initialStatus,
                    MAX_SYNC_ATTEMPTS,
                    shouldAutoSync ? toMySqlDateTime(new Date()) : null,
                    JSON.stringify(snapshot),
                ]
            );

            if (shouldAutoSync) {
                setImmediate(() => {
                    this.syncApplicationById(appId, { actor: "auto_submit" }).catch(() => {});
                });
            }

            return { queued: shouldAutoSync, status: initialStatus };
        } catch (err) {
            console.error("[googleSheetsSyncService] enqueueApplicationSync error:", googleSheetsClient.sanitizeErrorMessage(err));
            return null;
        }
    },

    /**
     * Safely acquires a DB lease and syncs a single application to Google Sheets.
     */
    async syncApplicationById(appId, { actor = "system", forceRetry = false } = {}) {
        if (!isDBConnected()) return { status: "skipped", reason: "db_disconnected" };
        const config = await this.getConfig();
        if (!config.isEnabled && !forceRetry) {
            return { status: "skipped", reason: "integration_disabled" };
        }
        if (!config.spreadsheetId) {
            return { status: "failed", reason: "missing_spreadsheet_id", error: "Google Spreadsheet ID is not configured." };
        }

        const stringId = String(appId);
        // Ensure a job row exists
        let jobRows = await query(
            "SELECT * FROM google_sheets_sync_jobs WHERE integration_id = ? AND application_id = ? LIMIT 1",
            [config.id, stringId]
        );
        if (!jobRows || jobRows.length === 0) {
            const apps = await CareerModel.listApplications();
            const found = apps.find((a) => String(a.id) === stringId);
            if (!found) {
                throw Object.assign(new Error(`Application #${stringId} not found`), { statusCode: 404 });
            }
            const dept = await lookupDepartmentForJob(found.jobId, found.jobTitle);
            await query(
                `INSERT INTO google_sheets_sync_jobs (
                    integration_id, application_id, spreadsheet_id, worksheet_name,
                    sync_status, sync_attempts, max_attempts, payload_snapshot
                ) VALUES (?, ?, ?, ?, 'pending', 0, ?, ?)
                ON DUPLICATE KEY UPDATE updated_at = CURRENT_TIMESTAMP`,
                [config.id, stringId, config.spreadsheetId, config.worksheetName, MAX_SYNC_ATTEMPTS, JSON.stringify({ ...found, department: dept })]
            );
            jobRows = await query(
                "SELECT * FROM google_sheets_sync_jobs WHERE integration_id = ? AND application_id = ? LIMIT 1",
                [config.id, stringId]
            );
        }

        const job = jobRows[0];
        if (job.sync_status === "synced" && !forceRetry) {
            return { status: "synced", skipped: true, rowNumber: job.sheet_row_number };
        }

        // Atomic DB lease acquisition (prevents duplicate concurrent appends)
        const leaseOwner = `${process.pid}-${crypto.randomBytes(6).toString("hex")}`;
        const leaseUntil = toMySqlDateTime(new Date(Date.now() + 120000));
        const claimRes = await query(
            `UPDATE google_sheets_sync_jobs
             SET sync_status = 'processing', lease_owner = ?, lease_until = ?,
                 sync_attempts = sync_attempts + 1, spreadsheet_id = ?, worksheet_name = ?
             WHERE id = ?
               AND (lease_until IS NULL OR lease_until < NOW())
               AND (sync_status != 'synced' OR ? = 1)`,
            [leaseOwner, leaseUntil, config.spreadsheetId, config.worksheetName, job.id, forceRetry ? 1 : 0]
        );

        if (!claimRes || claimRes.affectedRows === 0) {
            return { status: "processing", skipped: true, reason: "already_leased_or_synced" };
        }

        const attemptNumber = Number(job.sync_attempts || 0) + 1;

        try {
            const apps = await CareerModel.listApplications();
            const liveApp = apps.find((a) => String(a.id) === stringId);
            const storedSnapshot = job.payload_snapshot
                ? (typeof job.payload_snapshot === "string" ? JSON.parse(job.payload_snapshot) : job.payload_snapshot)
                : null;
            const appData = liveApp || storedSnapshot;
            if (!appData) {
                throw Object.assign(new Error("Application record is missing."), { code: "MISSING_APPLICATION", statusCode: 404 });
            }

            const department = appData.department || await lookupDepartmentForJob(appData.jobId, appData.jobTitle);
            const syncRes = await syncRecordWithClient({
                config,
                application: appData,
                department,
                forceReconcile: true,
            });

            const nowSql = toMySqlDateTime(new Date());
            await query(
                `UPDATE google_sheets_sync_jobs
                 SET sync_status = 'synced',
                     sheet_row_number = COALESCE(?, sheet_row_number),
                     last_sync_at = ?, next_retry_at = NULL,
                     last_error = NULL, last_error_code = NULL,
                     is_permanent_error = 0, lease_owner = NULL, lease_until = NULL
                 WHERE id = ? AND lease_owner = ?`,
                [syncRes.rowNumber, nowSql, job.id, leaseOwner]
            );

            await query(
                `UPDATE google_sheets_integrations
                 SET last_successful_sync_at = ?, connection_status = 'connected', last_connection_error = NULL
                 WHERE id = ?`,
                [nowSql, config.id]
            );

            await logEvent({
                integrationId: config.id,
                applicationId: stringId,
                eventType: syncRes.skippedDuplicate ? "sync_reconciled" : "sync_appended",
                status: "success",
                message: syncRes.skippedDuplicate
                    ? `Duplicate prevented: already present at row ${syncRes.rowNumber}`
                    : `Appended application to row ${syncRes.rowNumber || "new"}`,
                sheetRowNumber: syncRes.rowNumber,
                attemptNumber,
                durationMs: syncRes.durationMs,
                actor,
            });

            return {
                status: "synced",
                skippedDuplicate: syncRes.skippedDuplicate,
                rowNumber: syncRes.rowNumber,
                attemptNumber,
            };
        } catch (err) {
            const classified = googleSheetsClient.classifyGoogleSheetsError(err);
            const safeError = googleSheetsClient.sanitizeErrorMessage(err);
            const exhausted = attemptNumber >= MAX_SYNC_ATTEMPTS;
            const shouldRetry = config.retryFailed && !classified.permanent && !exhausted;

            let nextRetryAt = null;
            if (shouldRetry) {
                const delayMs = classified.retryAfterSec
                    ? classified.retryAfterSec * 1000
                    : getRetryDelayMinutes(attemptNumber + 1) * 60 * 1000;
                nextRetryAt = toMySqlDateTime(new Date(Date.now() + Math.max(60000, delayMs)));
            }

            const finalStatus = shouldRetry ? "pending" : "failed";

            await query(
                `UPDATE google_sheets_sync_jobs
                 SET sync_status = ?,
                     is_permanent_error = ?,
                     next_retry_at = ?,
                     last_error = ?,
                     last_error_code = ?,
                     lease_owner = NULL,
                     lease_until = NULL
                 WHERE id = ? AND lease_owner = ?`,
                [finalStatus, classified.permanent ? 1 : 0, nextRetryAt, safeError, classified.code, job.id, leaseOwner]
            );

            await logEvent({
                integrationId: config.id,
                applicationId: stringId,
                eventType: "sync_failed",
                status: finalStatus,
                message: safeError,
                errorCode: classified.code,
                attemptNumber,
                actor,
            });

            return {
                status: finalStatus,
                error: safeError,
                errorCode: classified.code,
                permanent: classified.permanent,
                attemptNumber,
                nextRetryAt,
            };
        }
    },

    /**
     * Sweeps due pending/retryable jobs safely with a MySQL advisory lock (cron-safe).
     */
    async processDueSyncJobs({ batchSize = 15, actor = "cron_sweep" } = {}) {
        if (!isDBConnected() || inProcessSweepRunning) {
            return { ran: false, reason: inProcessSweepRunning ? "in_process_busy" : "db_disconnected" };
        }
        inProcessSweepRunning = true;
        let lockAcquired = false;

        try {
            const lockRows = await query("SELECT GET_LOCK('ppi_gsheets_sync_lock', 0) AS acquired");
            lockAcquired = Number(lockRows?.[0]?.acquired) === 1;
            if (!lockAcquired) {
                return { ran: false, reason: "lock_held" };
            }

            const config = await this.getConfig();
            if (!config.isEnabled || !config.spreadsheetId) {
                return { ran: false, reason: "disabled_or_unconfigured" };
            }

            const dueRows = await query(
                `SELECT application_id FROM google_sheets_sync_jobs
                 WHERE integration_id = ?
                   AND sync_status = 'pending'
                   AND is_permanent_error = 0
                   AND (next_retry_at IS NULL OR next_retry_at <= NOW())
                   AND (lease_until IS NULL OR lease_until < NOW())
                 ORDER BY COALESCE(next_retry_at, created_at) ASC
                 LIMIT ?`,
                [config.id, Math.max(1, Math.min(50, Number(batchSize) || 15))]
            );

            let synced = 0;
            let failed = 0;
            let pending = 0;

            for (const row of dueRows || []) {
                const res = await this.syncApplicationById(row.application_id, { actor });
                if (res.status === "synced") synced++;
                else if (res.status === "failed") failed++;
                else pending++;
            }

            return { ran: true, processed: (dueRows || []).length, synced, failed, pending };
        } finally {
            if (lockAcquired) {
                await query("SELECT RELEASE_LOCK('ppi_gsheets_sync_lock')").catch(() => {});
            }
            inProcessSweepRunning = false;
        }
    },

    async retryFailedApplications(actor = "super_admin") {
        const config = await this.getConfig();
        const failedRows = await query(
            `SELECT application_id FROM google_sheets_sync_jobs
             WHERE integration_id = ? AND sync_status = 'failed'`,
            [config.id]
        );
        const results = { total: (failedRows || []).length, synced: 0, pending: 0, failed: 0 };
        for (const r of failedRows || []) {
            const res = await this.syncApplicationById(r.application_id, { actor, forceRetry: true });
            if (res.status === "synced") results.synced++;
            else if (res.status === "pending") results.pending++;
            else results.failed++;
        }
        return results;
    },

    async syncBulkApplications(applicationIds = [], actor = "super_admin") {
        const ids = [...new Set((applicationIds || []).map((id) => String(id).trim()).filter(Boolean))];
        const results = { total: ids.length, synced: 0, skipped: 0, pending: 0, failed: 0 };
        for (const id of ids) {
            const res = await this.syncApplicationById(id, { actor, forceRetry: true });
            if (res.status === "synced") {
                if (res.skippedDuplicate) results.skipped++;
                else results.synced++;
            } else if (res.status === "pending") {
                results.pending++;
            } else {
                results.failed++;
            }
        }
        return results;
    },

    async getHistoricalPreview({ fromDate = "", toDate = "", jobTitle = "", mode = "unsynced" } = {}) {
        const config = await this.getConfig();
        const apps = await CareerModel.listApplications();
        const statusMap = await this.getSyncStatusMap();

        const filtered = apps.filter((app) => {
            if (jobTitle && String(app.jobTitle || "").toLowerCase() !== String(jobTitle).toLowerCase()) {
                return false;
            }
            const ts = app.createdAt ? new Date(app.createdAt).getTime() : 0;
            if (fromDate && ts) {
                const start = new Date(`${fromDate}T00:00:00`).getTime();
                if (ts < start) return false;
            }
            if (toDate && ts) {
                const end = new Date(`${toDate}T23:59:59`).getTime();
                if (ts > end) return false;
            }
            const sync = statusMap[String(app.id)];
            if (mode === "failed") return sync?.syncStatus === "failed";
            if (mode === "unsynced") return !sync || sync.syncStatus !== "synced";
            return true;
        });

        let alreadySynced = 0;
        let pending = 0;
        let estimatedNewRows = 0;
        filtered.forEach((app) => {
            const sync = statusMap[String(app.id)];
            if (sync?.syncStatus === "synced") alreadySynced++;
            else {
                estimatedNewRows++;
                if (sync?.syncStatus === "pending") pending++;
            }
        });

        return {
            totalEligible: filtered.length,
            alreadySynced,
            pending,
            estimatedNewRows,
            applicationIds: filtered.map((a) => String(a.id)),
            availableJobTitles: [...new Set(apps.map((a) => a.jobTitle).filter(Boolean))].sort(),
        };
    },

    async startHistoricalSync(options = {}, actor = "super_admin") {
        const preview = await this.getHistoricalPreview(options);
        const batch = preview.applicationIds.slice(0, 100);
        const results = await this.syncBulkApplications(batch, actor);
        const config = await this.getConfig();
        await logEvent({
            integrationId: config.id,
            eventType: "historical_sync",
            status: results.failed > 0 ? "partial" : "success",
            message: `Historical sync: ${results.synced} added, ${results.skipped} skipped, ${results.failed} failed (total eligible: ${preview.totalEligible})`,
            actor,
        });
        return { ...results, totalEligible: preview.totalEligible, processed: batch.length };
    },

    async getSyncStatusMap() {
        if (!isDBConnected()) return {};
        const config = await this.getConfig();
        const rows = await query(
            `SELECT application_id, sync_status, sync_attempts, sheet_row_number,
                    last_sync_at, next_retry_at, last_error, last_error_code, is_permanent_error,
                    spreadsheet_id, worksheet_name
             FROM google_sheets_sync_jobs
             WHERE integration_id = ?`,
            [config.id]
        ).catch(() => []);

        const map = {};
        for (const r of rows || []) {
            map[String(r.application_id)] = {
                syncStatus: r.sync_status || "not_synced",
                syncAttempts: Number(r.sync_attempts || 0),
                sheetRowNumber: r.sheet_row_number ? Number(r.sheet_row_number) : null,
                lastSyncAt: r.last_sync_at || null,
                nextRetryAt: r.next_retry_at || null,
                lastError: r.last_error || null,
                lastErrorCode: r.last_error_code || null,
                isPermanentError: Boolean(Number(r.is_permanent_error)),
                sheetUrl: r.spreadsheet_id
                    ? googleSheetsClient.buildSpreadsheetUrl(r.spreadsheet_id, null, r.sheet_row_number)
                    : "",
            };
        }
        return map;
    },

    async getOverviewStats() {
        const apps = await CareerModel.listApplications().catch(() => []);
        const statusMap = await this.getSyncStatusMap();
        const config = await this.getConfig();

        const todayStr = formatDateTimeInZone(new Date(), config.timezone || "Asia/Kolkata").date;
        let synced = 0;
        let pending = 0;
        let failed = 0;
        let processing = 0;
        let notSynced = 0;
        let todaysApplications = 0;

        for (const app of apps) {
            const st = statusMap[String(app.id)]?.syncStatus || "not_synced";
            if (st === "synced") synced++;
            else if (st === "pending") pending++;
            else if (st === "failed") failed++;
            else if (st === "processing") processing++;
            else notSynced++;

            if (app.createdAt) {
                const appDate = formatDateTimeInZone(app.createdAt, config.timezone || "Asia/Kolkata").date;
                if (appDate === todayStr) todaysApplications++;
            }
        }

        return {
            totalApplications: apps.length,
            synced,
            pending,
            failed,
            processing,
            notSynced,
            todaysApplications,
            lastSuccessfulSyncAt: config.lastSuccessfulSyncAt || null,
        };
    },

    async listSyncLogs({ limit = 50, status = "", applicationId = "" } = {}) {
        if (!isDBConnected()) return [];
        const config = await this.getConfig();
        const where = ["integration_id = ?"];
        const params = [config.id];
        if (status) {
            where.push("status = ?");
            params.push(status);
        }
        if (applicationId) {
            where.push("application_id = ?");
            params.push(String(applicationId));
        }
        params.push(Math.max(1, Math.min(200, Number(limit) || 50)));

        const rows = await query(
            `SELECT id, application_id, event_type, status, message, error_code,
                    sheet_row_number, attempt_number, duration_ms, actor, created_at
             FROM google_sheets_sync_logs
             WHERE ${where.join(" AND ")}
             ORDER BY created_at DESC
             LIMIT ?`,
            params
        ).catch(() => []);

        return (rows || []).map((r) => ({
            id: r.id,
            applicationId: r.application_id,
            eventType: r.event_type,
            status: r.status,
            message: r.message,
            errorCode: r.error_code,
            sheetRowNumber: r.sheet_row_number,
            attemptNumber: r.attempt_number,
            durationMs: r.duration_ms,
            actor: r.actor,
            createdAt: r.created_at,
        }));
    },

    async deleteApplicationFromSheet(applicationId, { actor = "admin_delete" } = {}) {
        if (!isDBConnected() || !applicationId) return { deleted: false };
        const strId = String(applicationId);
        let config = null;
        try {
            config = await this.getConfig();
            await query(
                "DELETE FROM google_sheets_sync_jobs WHERE integration_id = ? AND application_id = ?",
                [config.id, strId]
            ).catch(() => {});

            if (!config.spreadsheetId || !config.isEnabled) {
                return { deleted: false, reason: "disabled" };
            }

            const res = await deleteApplicationRowWithClient({ config, applicationId: strId });
            await logEvent({
                integrationId: config.id,
                applicationId: strId,
                eventType: "sync_deleted",
                status: res.deleted ? "success" : "info",
                message: res.deleted
                    ? `Removed deleted application from row ${res.rowNumber} in "${res.sheetTitle}"`
                    : `Cleared sync job; application not in sheet (${res.reason})`,
                sheetRowNumber: res.rowNumber || null,
                actor,
            });
            return res;
        } catch (err) {
            const safeMsg = googleSheetsClient.sanitizeErrorMessage(err);
            console.warn("[googleSheetsSyncService] deleteApplicationFromSheet warning:", safeMsg);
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
