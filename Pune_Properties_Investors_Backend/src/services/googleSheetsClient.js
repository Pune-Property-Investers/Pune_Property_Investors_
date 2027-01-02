import crypto from "crypto";
import fs from "fs";

const GOOGLE_TOKEN_URL = "https://oauth2.googleapis.com/token";
const GOOGLE_SHEETS_API_BASE = "https://sheets.googleapis.com/v4/spreadsheets";
const SHEETS_SCOPE = "https://www.googleapis.com/auth/spreadsheets";
const DEFAULT_TIMEOUT_MS = Number(process.env.GOOGLE_SHEETS_TIMEOUT_MS || 15000);

// In-memory token cache (never logged or returned in API responses)
let cachedToken = {
    accessToken: null,
    expiresAt: 0,
    email: null,
};

/**
 * Extracts a Google Spreadsheet ID from either a full URL or raw ID.
 */
export function extractSpreadsheetId(input) {
    const raw = String(input || "").trim();
    if (!raw) return "";
    const urlMatch = raw.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/i);
    if (urlMatch && urlMatch[1]) return urlMatch[1];
    if (/^[a-zA-Z0-9-_]{20,}$/.test(raw)) return raw;
    return "";
}

/**
 * Builds the canonical Google Sheets URL for viewing a spreadsheet/tab/row.
 */
export function buildSpreadsheetUrl(spreadsheetId, sheetGid = null, rowNumber = null) {
    if (!spreadsheetId) return "";
    let url = `https://docs.google.com/spreadsheets/d/${encodeURIComponent(spreadsheetId)}/edit`;
    const hashParts = [];
    if (sheetGid !== null && sheetGid !== undefined && String(sheetGid) !== "") {
        hashParts.push(`gid=${encodeURIComponent(String(sheetGid))}`);
    }
    if (rowNumber && Number(rowNumber) > 0) {
        hashParts.push(`range=A${Number(rowNumber)}`);
    }
    if (hashParts.length > 0) {
        url += `#${hashParts.join("&")}`;
    }
    return url;
}

// In-memory runtime fallback credentials (loaded from encrypted DB row when env vars are missing)
let runtimeCredentials = { email: "", privateKey: "" };

export function setRuntimeCredentials({ email = "", privateKey = "" } = {}) {
    const cleanedKey = String(privateKey || "")
        .trim()
        .replace(/^["']|["']$/g, "")
        .replace(/\\n/g, "\n")
        .trim();
    runtimeCredentials = {
        email: String(email || "").trim(),
        privateKey: cleanedKey,
    };
    clearTokenCache();
}

/**
 * Loads Google Service Account credentials strictly from server-side env vars,
 * an optional protected key file, or encrypted runtime credentials from DB.
 * Never exposes private key.
 */
export function getServiceAccountCredentials() {
    let email = (process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL || "").trim();
    let privateKey = (process.env.GOOGLE_SERVICE_ACCOUNT_PRIVATE_KEY || "").trim();
    let source = "env";

    if ((!email || !privateKey) && process.env.GOOGLE_SERVICE_ACCOUNT_KEY_FILE) {
        try {
            const keyPath = process.env.GOOGLE_SERVICE_ACCOUNT_KEY_FILE.trim();
            if (keyPath && fs.existsSync(keyPath)) {
                const parsed = JSON.parse(fs.readFileSync(keyPath, "utf8"));
                if (!email && parsed.client_email) email = String(parsed.client_email).trim();
                if (!privateKey && parsed.private_key) privateKey = String(parsed.private_key).trim();
                source = "key_file";
            }
        } catch {
            return { configured: false, email: "", privateKey: "", source: "none", error: "Failed to read service account key file." };
        }
    }

    if ((!email || !privateKey) && runtimeCredentials.email && runtimeCredentials.privateKey) {
        email = runtimeCredentials.email;
        privateKey = runtimeCredentials.privateKey;
        source = "admin_panel";
    }

    if (privateKey) {
        // Support escaped "\n" in single-line env vars and accidental wrapping quotes
        privateKey = privateKey.replace(/^["']|["']$/g, "").replace(/\\n/g, "\n").trim();
    }

    if (!email || !privateKey) {
        return { configured: false, email: email || "", privateKey: "", source: "none" };
    }

    const looksValidKey = privateKey.includes("BEGIN PRIVATE KEY") || privateKey.includes("BEGIN RSA PRIVATE KEY");
    if (!looksValidKey) {
        return {
            configured: false,
            email,
            privateKey: "",
            source,
            error: "Service account private key format is invalid.",
        };
    }

    return { configured: true, email, privateKey, source };
}

/**
 * Safe public info about credentials (NEVER includes private key or token).
 */
export function getServiceAccountPublicInfo() {
    const creds = getServiceAccountCredentials();
    return {
        configured: Boolean(creds.configured),
        email: creds.email || "",
        source: creds.source || "none",
        error: creds.error || null,
    };
}

/**
 * Neutralizes spreadsheet formula injection (CWE-1236) and preserves text strings.
 */
export function sanitizeSheetCell(value, { forceText = false } = {}) {
    if (value === undefined || value === null) return "";
    let str = String(value).replace(/\r\n/g, "\n").replace(/\r/g, "\n");
    if (str === "") return "";

    if (forceText) {
        // Leading apostrophe forces Google Sheets to store value as plain text
        // (preserving country codes, leading zeros, and neutralizing formulas).
        return str.startsWith("'") ? str : `'${str}`;
    }

    if (/^[=+\-@\t\r]/.test(str)) {
        return `'${str}`;
    }
    return str;
}

/**
 * Sanitizes error messages so credentials, tokens, or stack dumps never leak.
 */
export function sanitizeErrorMessage(err) {
    const raw = err?.message || String(err || "Unknown Google Sheets error");
    return raw
        .replace(/-----BEGIN[^-]+-----[\s\S]*?-----END[^-]+-----/g, "[REDACTED_KEY]")
        .replace(/ya29\.[a-zA-Z0-9\-_]+/g, "[REDACTED_TOKEN]")
        .replace(/Bearer\s+[a-zA-Z0-9\-_.]+/gi, "Bearer [REDACTED]")
        .slice(0, 400);
}

/**
 * Classifies Google API errors into permanent configuration errors vs. retryable transient errors.
 */
export function classifyGoogleSheetsError(err) {
    const status = Number(err?.statusCode || err?.status || 0);
    const code = String(err?.code || "").toUpperCase();
    const msg = sanitizeErrorMessage(err).toLowerCase();

    if (code === "MISSING_CREDENTIALS" || msg.includes("service account credentials")) {
        return { code: "INVALID_CREDENTIALS", permanent: true, retryAfterSec: null };
    }
    if (code === "MISSING_CONFIG" || code === "INVALID_SPREADSHEET_ID") {
        return { code: code || "MISSING_CONFIG", permanent: true, retryAfterSec: null };
    }
    if (code === "WORKSHEET_NOT_FOUND" || msg.includes("unable to parse range")) {
        return { code: "WORKSHEET_NOT_FOUND", permanent: true, retryAfterSec: null };
    }
    if (code === "INVALID_COLUMN_MAPPING") {
        return { code: "INVALID_COLUMN_MAPPING", permanent: true, retryAfterSec: null };
    }
    if (status === 404 || msg.includes("requested entity was not found")) {
        return { code: "SPREADSHEET_NOT_FOUND", permanent: true, retryAfterSec: null };
    }
    if (status === 403 || msg.includes("permission") || msg.includes("caller does not have permission")) {
        return { code: "PERMISSION_DENIED", permanent: true, retryAfterSec: null };
    }
    if (status === 401 || msg.includes("invalid_grant") || msg.includes("invalid jwt")) {
        return { code: "INVALID_CREDENTIALS", permanent: true, retryAfterSec: null };
    }
    if (status === 429 || msg.includes("quota exceeded") || msg.includes("rate limit")) {
        const retryAfter = Number(err?.retryAfterSec || 0) || null;
        return { code: "QUOTA_EXCEEDED", permanent: false, retryAfterSec: retryAfter };
    }
    if (code === "ABORT_ERR" || code === "ETIMEDOUT" || msg.includes("timed out") || msg.includes("timeout")) {
        return { code: "NETWORK_TIMEOUT", permanent: false, retryAfterSec: null };
    }
    if (status >= 500 || msg.includes("unavailable") || msg.includes("econnreset") || msg.includes("fetch failed")) {
        return { code: "API_UNAVAILABLE", permanent: false, retryAfterSec: null };
    }

    return { code: code || "SYNC_ERROR", permanent: status >= 400 && status < 500, retryAfterSec: null };
}

function base64UrlEncode(input) {
    return Buffer.from(input)
        .toString("base64")
        .replace(/=/g, "")
        .replace(/\+/g, "-")
        .replace(/\//g, "_");
}

function createSignedJwt(email, privateKey) {
    const now = Math.floor(Date.now() / 1000);
    const header = { alg: "RS256", typ: "JWT" };
    const claimSet = {
        iss: email,
        scope: SHEETS_SCOPE,
        aud: GOOGLE_TOKEN_URL,
        iat: now,
        exp: now + 3600,
    };

    const encodedHeader = base64UrlEncode(JSON.stringify(header));
    const encodedClaim = base64UrlEncode(JSON.stringify(claimSet));
    const signingInput = `${encodedHeader}.${encodedClaim}`;

    const signer = crypto.createSign("RSA-SHA256");
    signer.update(signingInput);
    signer.end();
    const signature = signer.sign(privateKey)
        .toString("base64")
        .replace(/=/g, "")
        .replace(/\+/g, "-")
        .replace(/\//g, "_");

    return `${signingInput}.${signature}`;
}

async function fetchWithTimeout(url, options = {}, timeoutMs = DEFAULT_TIMEOUT_MS) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    try {
        return await fetch(url, { ...options, signal: controller.signal });
    } catch (err) {
        if (err?.name === "AbortError") {
            const timeoutErr = new Error(`Google Sheets request timed out after ${timeoutMs}ms`);
            timeoutErr.code = "ETIMEDOUT";
            throw timeoutErr;
        }
        throw err;
    } finally {
        clearTimeout(timer);
    }
}

export async function getAccessToken({ forceRefresh = false } = {}) {
    const creds = getServiceAccountCredentials();
    if (!creds.configured) {
        const err = new Error(creds.error || "Google service account credentials are not configured on the server.");
        err.code = "MISSING_CREDENTIALS";
        err.statusCode = 400;
        throw err;
    }

    const now = Date.now();
    if (
        !forceRefresh &&
        cachedToken.accessToken &&
        cachedToken.email === creds.email &&
        cachedToken.expiresAt - 60000 > now
    ) {
        return cachedToken.accessToken;
    }

    const assertion = createSignedJwt(creds.email, creds.privateKey);
    const body = new URLSearchParams({
        grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
        assertion,
    });

    const resp = await fetchWithTimeout(GOOGLE_TOKEN_URL, {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: body.toString(),
    });

    const text = await resp.text();
    let json = {};
    try {
        json = JSON.parse(text);
    } catch {
        // Leave empty
    }

    if (!resp.ok || !json.access_token) {
        const err = new Error(json.error_description || json.error || `Failed to obtain Google OAuth token (HTTP ${resp.status})`);
        err.statusCode = resp.status;
        err.code = "INVALID_CREDENTIALS";
        throw err;
    }

    cachedToken = {
        accessToken: json.access_token,
        expiresAt: now + (Number(json.expires_in) || 3600) * 1000,
        email: creds.email,
    };

    return cachedToken.accessToken;
}

export function clearTokenCache() {
    cachedToken = { accessToken: null, expiresAt: 0, email: null };
}

async function sheetsRequest(url, options = {}) {
    const token = await getAccessToken();
    const resp = await fetchWithTimeout(url, {
        ...options,
        headers: {
            Authorization: `Bearer ${token}`,
            "Content-Type": "application/json",
            ...(options.headers || {}),
        },
    });

    const rawText = await resp.text();
    let data = {};
    if (rawText) {
        try {
            data = JSON.parse(rawText);
        } catch {
            data = { raw: rawText };
        }
    }

    if (!resp.ok) {
        const message =
            data?.error?.message ||
            data?.error_description ||
            `Google Sheets API error (HTTP ${resp.status})`;
        const err = new Error(sanitizeErrorMessage(message));
        err.statusCode = resp.status;
        const retryAfterHeader = resp.headers?.get?.("retry-after");
        if (retryAfterHeader) {
            const parsed = Number(retryAfterHeader);
            if (Number.isFinite(parsed) && parsed > 0) {
                err.retryAfterSec = parsed;
            }
        }
        throw err;
    }

    return data;
}

function escapeSheetTitleForRange(title) {
    const safe = String(title || "Job Applications").replace(/'/g, "''");
    return `'${safe}'`;
}

export function columnIndexToLetter(indexZeroBased) {
    let col = Number(indexZeroBased) + 1;
    let letter = "";
    while (col > 0) {
        const rem = (col - 1) % 26;
        letter = String.fromCharCode(65 + rem) + letter;
        col = Math.floor((col - 1) / 26);
    }
    return letter || "A";
}

export const googleSheetsClient = {
    extractSpreadsheetId,
    buildSpreadsheetUrl,
    getServiceAccountCredentials,
    getServiceAccountPublicInfo,
    setRuntimeCredentials,
    sanitizeSheetCell,
    sanitizeErrorMessage,
    classifyGoogleSheetsError,
    columnIndexToLetter,
    clearTokenCache,

    async getSpreadsheetMetadata(spreadsheetId) {
        const fields = "spreadsheetId,properties.title,sheets(properties(sheetId,title,gridProperties))";
        return sheetsRequest(
            `${GOOGLE_SHEETS_API_BASE}/${encodeURIComponent(spreadsheetId)}?fields=${encodeURIComponent(fields)}`
        );
    },

    async getValues(spreadsheetId, worksheetName, rangeA1) {
        const range = `${escapeSheetTitleForRange(worksheetName)}!${rangeA1}`;
        const data = await sheetsRequest(
            `${GOOGLE_SHEETS_API_BASE}/${encodeURIComponent(spreadsheetId)}/values/${encodeURIComponent(range)}?valueRenderOption=UNFORMATTED_VALUE`
        );
        return Array.isArray(data?.values) ? data.values : [];
    },

    async updateValues(spreadsheetId, worksheetName, rangeA1, values, valueInputOption = "USER_ENTERED") {
        const range = `${escapeSheetTitleForRange(worksheetName)}!${rangeA1}`;
        return sheetsRequest(
            `${GOOGLE_SHEETS_API_BASE}/${encodeURIComponent(spreadsheetId)}/values/${encodeURIComponent(range)}?valueInputOption=${valueInputOption}`,
            {
                method: "PUT",
                body: JSON.stringify({ values }),
            }
        );
    },

    async appendRow(spreadsheetId, worksheetName, values, startCol = "A", valueInputOption = "USER_ENTERED") {
        const endCol = columnIndexToLetter(Math.max(0, values.length - 1));
        const range = `${escapeSheetTitleForRange(worksheetName)}!${startCol}:${endCol}`;
        return sheetsRequest(
            `${GOOGLE_SHEETS_API_BASE}/${encodeURIComponent(spreadsheetId)}/values/${encodeURIComponent(range)}:append?valueInputOption=${valueInputOption}&insertDataOption=INSERT_ROWS`,
            {
                method: "POST",
                body: JSON.stringify({ values: [values] }),
            }
        );
    },

    /**
     * Finds the true next completely empty row (checking all columns, not just col A)
     * and writes strictly into that row so existing/manual/partially-edited rows are never overwritten.
     */
    async appendToNextEmptyRow(
        spreadsheetId,
        worksheetName,
        values,
        { sheetId = null, gridRowCount = null, startCol = "A", dataStartRow = 2, valueInputOption = "USER_ENTERED" } = {}
    ) {
        const endCol = columnIndexToLetter(Math.max(0, values.length - 1));
        const scanEndCol = columnIndexToLetter(Math.max(values.length - 1, 25)); // Scan at least A..Z
        const safeStartRow = Math.max(2, Number(dataStartRow) || 2);
        const existingRows = await this.getValues(spreadsheetId, worksheetName, `${startCol}${safeStartRow}:${scanEndCol}50000`);

        let lastOccupiedOffset = -1;
        for (let i = existingRows.length - 1; i >= 0; i--) {
            const row = existingRows[i];
            if (Array.isArray(row) && row.some((cell) => String(cell ?? "").trim().length > 0)) {
                lastOccupiedOffset = i;
                break;
            }
        }

        const targetRow = lastOccupiedOffset >= 0 ? safeStartRow + lastOccupiedOffset + 1 : safeStartRow;

        // Expand sheet grid if we would write past the bottom row
        if (sheetId !== null && sheetId !== undefined && Number(gridRowCount) > 0 && targetRow > Number(gridRowCount)) {
            await this.batchUpdate(spreadsheetId, [{
                appendDimension: {
                    sheetId,
                    dimension: "ROWS",
                    length: Math.max(100, targetRow - Number(gridRowCount) + 50),
                },
            }]);
        }

        const rangeA1 = `${startCol}${targetRow}:${endCol}${targetRow}`;
        await this.updateValues(spreadsheetId, worksheetName, rangeA1, [values], valueInputOption);
        return {
            updates: {
                updatedRange: `${escapeSheetTitleForRange(worksheetName)}!${rangeA1}`,
            },
            rowNumber: targetRow,
        };
    },

    /**
     * Deletes a single data row (1-based). Refuses to delete header row (row 1).
     */
    async deleteRow(spreadsheetId, sheetId, rowNumber) {
        const target = Number(rowNumber);
        if (sheetId === null || sheetId === undefined || !Number.isInteger(target) || target < 2) {
            return false;
        }
        await this.batchUpdate(spreadsheetId, [{
            deleteDimension: {
                range: {
                    sheetId,
                    dimension: "ROWS",
                    startIndex: target - 1,
                    endIndex: target,
                },
            },
        }]);
        return true;
    },

    async batchUpdate(spreadsheetId, requests) {
        if (!Array.isArray(requests) || requests.length === 0) return null;
        return sheetsRequest(
            `${GOOGLE_SHEETS_API_BASE}/${encodeURIComponent(spreadsheetId)}:batchUpdate`,
            {
                method: "POST",
                body: JSON.stringify({ requests }),
            }
        );
    },

    /**
     * Applies clean professional formatting for a newly initialized empty worksheet:
     * - Bold white text on dark blue header row
     * - Frozen header row
     * - Auto filter
     * - Column widths
     * - Text format for Mobile Number column
     * - Dropdown validation for Application Status column
     * - Conditional formatting for statuses
     */
    async formatNewWorksheet(spreadsheetId, sheetId, headers, { statusColIndex = -1, mobileColIndex = -1, dateColIndex = -1, timeColIndex = -1 } = {}) {
        const colCount = Math.max(headers.length, 1);
        const requests = [
            // Header row background & white bold text
            {
                repeatCell: {
                    range: { sheetId, startRowIndex: 0, endRowIndex: 1, startColumnIndex: 0, endColumnIndex: colCount },
                    cell: {
                        userEnteredFormat: {
                            backgroundColor: { red: 0.06, green: 0.17, blue: 0.36 },
                            textFormat: {
                                foregroundColor: { red: 1, green: 1, blue: 1 },
                                bold: true,
                                fontSize: 10,
                            },
                            horizontalAlignment: "LEFT",
                            verticalAlignment: "MIDDLE",
                            wrapStrategy: "WRAP",
                        },
                    },
                    fields: "userEnteredFormat(backgroundColor,textFormat,horizontalAlignment,verticalAlignment,wrapStrategy)",
                },
            },
            // Header row height
            {
                updateDimensionProperties: {
                    range: { sheetId, dimension: "ROWS", startIndex: 0, endIndex: 1 },
                    properties: { pixelSize: 38 },
                    fields: "pixelSize",
                },
            },
            // Freeze row 1
            {
                updateSheetProperties: {
                    properties: { sheetId, gridProperties: { frozenRowCount: 1 } },
                    fields: "gridProperties.frozenRowCount",
                },
            },
            // Basic filter across header columns
            {
                setBasicFilter: {
                    filter: {
                        range: { sheetId, startRowIndex: 0, startColumnIndex: 0, endColumnIndex: colCount },
                    },
                },
            },
            // Banded rows (alternating colours)
            {
                addBanding: {
                    bandedRange: {
                        range: { sheetId, startRowIndex: 0, endRowIndex: 1000, startColumnIndex: 0, endColumnIndex: colCount },
                        rowProperties: {
                            headerColor: { red: 0.06, green: 0.17, blue: 0.36 },
                            firstBandColor: { red: 1, green: 1, blue: 1 },
                            secondBandColor: { red: 0.96, green: 0.97, blue: 0.99 },
                        },
                    },
                },
            },
        ];

        // Sensible column widths
        const widthByLabel = {
            "Application ID": 150,
            "Application Date": 130,
            "Application Time": 115,
            "Candidate Full Name": 190,
            "Mobile Number": 150,
            "Email Address": 230,
            "Applied Job Position": 210,
            Department: 160,
            "Total Experience": 130,
            Gender: 110,
            "Preferred Branch": 155,
            "Resume Link": 260,
            "Cover Note / Message": 280,
            "Cover Letter / Message": 280,
            "Application Source": 140,
            "Application Status": 170,
            "HR Remarks": 260,
            "Last Synced At": 165,
        };

        headers.forEach((label, idx) => {
            requests.push({
                updateDimensionProperties: {
                    range: { sheetId, dimension: "COLUMNS", startIndex: idx, endIndex: idx + 1 },
                    properties: { pixelSize: widthByLabel[label] || 155 },
                    fields: "pixelSize",
                },
            });
        });

        if (mobileColIndex >= 0) {
            requests.push({
                repeatCell: {
                    range: { sheetId, startRowIndex: 1, endRowIndex: 5000, startColumnIndex: mobileColIndex, endColumnIndex: mobileColIndex + 1 },
                    cell: { userEnteredFormat: { numberFormat: { type: "TEXT" } } },
                    fields: "userEnteredFormat.numberFormat",
                },
            });
        }
        if (dateColIndex >= 0) {
            requests.push({
                repeatCell: {
                    range: { sheetId, startRowIndex: 1, endRowIndex: 5000, startColumnIndex: dateColIndex, endColumnIndex: dateColIndex + 1 },
                    cell: { userEnteredFormat: { numberFormat: { type: "TEXT" } } },
                    fields: "userEnteredFormat.numberFormat",
                },
            });
        }
        if (timeColIndex >= 0) {
            requests.push({
                repeatCell: {
                    range: { sheetId, startRowIndex: 1, endRowIndex: 5000, startColumnIndex: timeColIndex, endColumnIndex: timeColIndex + 1 },
                    cell: { userEnteredFormat: { numberFormat: { type: "TEXT" } } },
                    fields: "userEnteredFormat.numberFormat",
                },
            });
        }

        if (statusColIndex >= 0) {
            const statuses = [
                "New Application",
                "Under Review",
                "Shortlisted",
                "Interview Scheduled",
                "Interview Completed",
                "Selected",
                "Rejected",
                "On Hold",
                "Joined",
            ];
            requests.push({
                setDataValidation: {
                    range: { sheetId, startRowIndex: 1, endRowIndex: 5000, startColumnIndex: statusColIndex, endColumnIndex: statusColIndex + 1 },
                    rule: {
                        condition: {
                            type: "ONE_OF_LIST",
                            values: statuses.map((v) => ({ userEnteredValue: v })),
                        },
                        showCustomUi: true,
                        strict: false,
                    },
                },
            });

            const statusColors = [
                ["New Application", { red: 0.86, green: 0.92, blue: 1.0 }, { red: 0.11, green: 0.31, blue: 0.72 }],
                ["Under Review", { red: 0.99, green: 0.95, blue: 0.78 }, { red: 0.57, green: 0.36, blue: 0.05 }],
                ["Shortlisted", { red: 0.86, green: 0.98, blue: 0.90 }, { red: 0.08, green: 0.45, blue: 0.24 }],
                ["Interview Scheduled", { red: 0.92, green: 0.88, blue: 1.0 }, { red: 0.38, green: 0.18, blue: 0.72 }],
                ["Interview Completed", { red: 0.88, green: 0.95, blue: 0.98 }, { red: 0.07, green: 0.38, blue: 0.52 }],
                ["Selected", { red: 0.80, green: 0.96, blue: 0.85 }, { red: 0.06, green: 0.42, blue: 0.20 }],
                ["Joined", { red: 0.73, green: 0.94, blue: 0.81 }, { red: 0.05, green: 0.38, blue: 0.18 }],
                ["Rejected", { red: 0.99, green: 0.88, blue: 0.88 }, { red: 0.65, green: 0.12, blue: 0.12 }],
                ["On Hold", { red: 0.94, green: 0.95, blue: 0.96 }, { red: 0.28, green: 0.33, blue: 0.41 }],
            ];

            statusColors.forEach(([text, bg, fg], idx) => {
                requests.push({
                    addConditionalFormatRule: {
                        index: idx,
                        rule: {
                            ranges: [{ sheetId, startRowIndex: 1, endRowIndex: 5000, startColumnIndex: statusColIndex, endColumnIndex: statusColIndex + 1 }],
                            booleanRule: {
                                condition: {
                                    type: "TEXT_EQ",
                                    values: [{ userEnteredValue: text }],
                                },
                                format: {
                                    backgroundColor: bg,
                                    textFormat: { foregroundColor: fg, bold: true },
                                },
                            },
                        },
                    },
                });
            });
        }

        await this.batchUpdate(spreadsheetId, requests);
    },
};
