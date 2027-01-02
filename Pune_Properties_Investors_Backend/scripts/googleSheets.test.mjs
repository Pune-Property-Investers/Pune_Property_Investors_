import test from "node:test";
import assert from "node:assert/strict";
import {
    extractSpreadsheetId,
    buildSpreadsheetUrl,
    sanitizeSheetCell,
    sanitizeErrorMessage,
    classifyGoogleSheetsError,
    columnIndexToLetter,
    googleSheetsClient,
} from "../src/services/googleSheetsClient.js";
import {
    DEFAULT_HEADERS,
    DEFAULT_COLUMN_MAPPING,
    formatDateTimeInZone,
    getCanonicalApplicationId,
    mapApplicationStatus,
    normalizeApplicationRecord,
    buildSheetRowValues,
    syncRecordWithClient,
    deleteApplicationRowWithClient,
} from "../src/services/googleSheetsSyncService.js";
import {
    LEAD_COLUMN_MAPPING,
    LEAD_HEADERS,
    syncLeadWithClient,
    deleteLeadRowWithClient,
} from "../src/services/propertyLeadsSheetsService.js";
import {
    savePrivateResume,
    resolvePrivateResumePath,
    getSafeDownloadFilename,
} from "../src/services/privateResumeStorage.js";
import fs from "node:fs";

test("extractSpreadsheetId handles full URLs and raw IDs", () => {
    assert.equal(
        extractSpreadsheetId("https://docs.google.com/spreadsheets/d/1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms/edit#gid=0"),
        "1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms"
    );
    assert.equal(
        extractSpreadsheetId("1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms"),
        "1BxiMVs0XRA5nFMdKvBdBZjgmUUqptlbs74OgvE2upms"
    );
    assert.equal(extractSpreadsheetId("invalid"), "");
    assert.equal(extractSpreadsheetId(""), "");
});

test("buildSpreadsheetUrl generates valid link with optional gid and row", () => {
    assert.equal(
        buildSpreadsheetUrl("ABC123456789012345678", 0, 12),
        "https://docs.google.com/spreadsheets/d/ABC123456789012345678/edit#gid=0&range=A12"
    );
});

test("sanitizeSheetCell neutralizes formula injection and forces text for mobile", () => {
    assert.equal(sanitizeSheetCell("=IMPORTXML(\"http://evil\")"), "'=IMPORTXML(\"http://evil\")");
    assert.equal(sanitizeSheetCell("+cmd|' /C calc'!A0"), "'+cmd|' /C calc'!A0");
    assert.equal(sanitizeSheetCell("-2+3"), "'-2+3");
    assert.equal(sanitizeSheetCell("@SUM(A1:A2)"), "'@SUM(A1:A2)");
    assert.equal(sanitizeSheetCell("+91 9876543210", { forceText: true }), "'+91 9876543210");
    assert.equal(sanitizeSheetCell("09876543210", { forceText: true }), "'09876543210");
    assert.equal(sanitizeSheetCell("Normal Candidate"), "Normal Candidate");
});

test("sanitizeErrorMessage redacts private keys and bearer tokens", () => {
    const raw = "Failed with Bearer secretToken123 and ya29.abcXYZ123 and -----BEGIN PRIVATE KEY-----\nMIIEv...\n-----END PRIVATE KEY-----";
    const safe = sanitizeErrorMessage(new Error(raw));
    assert.ok(!safe.includes("secretToken123"));
    assert.ok(!safe.includes("ya29.abcXYZ123"));
    assert.ok(!safe.includes("MIIEv"));
});

test("classifyGoogleSheetsError separates permanent config errors from retryable errors", () => {
    assert.deepEqual(classifyGoogleSheetsError({ statusCode: 403, message: "The caller does not have permission" }).permanent, true);
    assert.deepEqual(classifyGoogleSheetsError({ statusCode: 404, message: "Requested entity was not found" }).permanent, true);
    assert.deepEqual(classifyGoogleSheetsError({ code: "WORKSHEET_NOT_FOUND", message: "not found" }).permanent, true);
    assert.deepEqual(classifyGoogleSheetsError({ code: "MISSING_CREDENTIALS", message: "credentials missing" }).permanent, true);
    assert.deepEqual(classifyGoogleSheetsError({ statusCode: 429, retryAfterSec: 120, message: "Quota exceeded" }), {
        code: "QUOTA_EXCEEDED",
        permanent: false,
        retryAfterSec: 120,
    });
    assert.deepEqual(classifyGoogleSheetsError({ statusCode: 503, message: "Service unavailable" }).permanent, false);
    assert.deepEqual(classifyGoogleSheetsError({ code: "ETIMEDOUT", message: "timed out" }).permanent, false);
});

test("formatDateTimeInZone produces DD/MM/YYYY and HH:mm:ss in Asia/Kolkata", () => {
    // 2026-12-29T10:30:45Z -> 2026-12-29 16:00:45 IST (+05:30)
    const out = formatDateTimeInZone("2026-12-29T10:30:45.000Z", "Asia/Kolkata");
    assert.equal(out.date, "29/12/2026");
    assert.equal(out.time, "16:00:45");
});

test("getCanonicalApplicationId formats IDs deterministically and preserves TEST IDs", () => {
    assert.equal(getCanonicalApplicationId({ id: 7 }), "PPI-APP-00007");
    assert.equal(getCanonicalApplicationId({ id: "TEST-123" }), "TEST-123");
    assert.equal(getCanonicalApplicationId({ applicationId: "PPI-APP-00999" }), "PPI-APP-00999");
});

test("mapApplicationStatus maps website stages to Google Sheet dropdown values", () => {
    assert.equal(mapApplicationStatus("New"), "New Application");
    assert.equal(mapApplicationStatus("Shortlisted"), "Shortlisted");
    assert.equal(mapApplicationStatus("Interview"), "Interview Scheduled");
    assert.equal(mapApplicationStatus("Hired"), "Joined");
    assert.equal(mapApplicationStatus("Rejected"), "Rejected");
});

test("buildSheetRowValues aligns with exact Career form A–Q headers, keeps mobile as text, and sanitizes formulas", () => {
    const normalized = normalizeApplicationRecord(
        {
            id: 42,
            name: "=MALICIOUS_NAME",
            phone: "+91 9876543210",
            email: "candidate@example.com",
            jobTitle: "Sales Manager",
            experience: "4 Years",
            gender: "Male",
            preferredBranch: "Kharadi",
            resumeUrl: "https://drive.google.com/file/d/abc/view",
            note: "Available immediately",
            source: "Website Careers",
            status: "New",
            createdAt: "2026-12-29T10:30:45.000Z",
        },
        { department: "Sales & Advisory", timeZone: "Asia/Kolkata", syncedAt: "2026-12-29T10:31:00.000Z" }
    );

    const row = buildSheetRowValues(normalized, DEFAULT_HEADERS, DEFAULT_COLUMN_MAPPING);
    assert.equal(row.length, 17);
    assert.equal(row[0], "PPI-APP-00042");
    assert.equal(row[1], "'29/12/2026");
    assert.equal(row[2], "'16:00:45");
    assert.equal(row[3], "'=MALICIOUS_NAME");
    assert.equal(row[4], "'+91 9876543210");
    assert.equal(row[5], "candidate@example.com");
    assert.equal(row[6], "Sales Manager");
    assert.equal(row[7], "Sales & Advisory");
    assert.equal(row[8], "4 Years");
    assert.equal(row[9], "Male");
    assert.equal(row[10], "Kharadi");
    assert.equal(row[11], "https://drive.google.com/file/d/abc/view");
    assert.equal(row[12], "Available immediately");
    assert.equal(row[13], "Website Careers");
    assert.equal(row[14], "New Application");
    assert.equal(row[15], ""); // HR Remarks always left blank on insert
});

test("syncRecordWithClient initializes empty worksheet, appends once, and prevents duplicate retry appends", async () => {
    const store = {
        headers: [],
        rows: [],
        formatted: false,
    };

    const mockClient = {
        columnIndexToLetter,
        sanitizeSheetCell,
        getServiceAccountCredentials: () => ({ configured: true, email: "bot@example.iam.gserviceaccount.com", privateKey: "mock" }),
        async getSpreadsheetMetadata() {
            return {
                properties: { title: "PPI Jobs Test Sheet" },
                sheets: [{ properties: { sheetId: 101, title: "Job Applications" } }],
            };
        },
        async getValues(_id, _tab, range) {
            if (range.startsWith("A1:AZ1")) return store.headers.length ? [store.headers] : [];
            // Column lookup for Application ID
            return store.rows.map((r) => [r[0]]);
        },
        async updateValues(_id, _tab, _range, values) {
            store.headers = [...values[0]];
        },
        async formatNewWorksheet() {
            store.formatted = true;
        },
        async appendRow(_id, tab, values) {
            store.rows.push(values);
            const rowNum = store.rows.length + 1;
            return { updates: { updatedRange: `'${tab}'!A${rowNum}:V${rowNum}` } };
        },
    };

    const config = {
        spreadsheetId: "1MockSpreadsheetId1234567890",
        worksheetName: "Job Applications",
        headerRow: 1,
        dataStartRow: 2,
        timezone: "Asia/Kolkata",
        columnMapping: DEFAULT_COLUMN_MAPPING,
    };

    const app = {
        id: 101,
        name: "Priya Patil",
        phone: "09822001122",
        email: "priya@example.com",
        jobTitle: "Pre Sales Executive",
        experience: "2 Years",
        preferredBranch: "Kharadi",
        createdAt: "2026-12-29T10:00:00.000Z",
    };

    // 1. First sync creates headers, formats sheet, and appends row 2
    const first = await syncRecordWithClient({ client: mockClient, config, application: app, department: "Sales" });
    assert.equal(first.skippedDuplicate, false);
    assert.equal(first.rowNumber, 2);
    assert.equal(store.formatted, true);
    assert.equal(store.rows.length, 1);

    // 2. Simulate timeout retry after append succeeded -> reconciles ID and skips duplicate!
    const retry = await syncRecordWithClient({ client: mockClient, config, application: app, department: "Sales", forceReconcile: true });
    assert.equal(retry.skippedDuplicate, true);
    assert.equal(retry.rowNumber, 2);
    assert.equal(store.rows.length, 1);

    // 3. Same candidate applying for a DIFFERENT job position gets a new Application ID and IS appended
    const secondJob = await syncRecordWithClient({
        client: mockClient,
        config,
        application: { ...app, id: 102, jobTitle: "HR Executive" },
        department: "HR",
    });
    assert.equal(secondJob.skippedDuplicate, false);
    assert.equal(secondJob.rowNumber, 3);
    assert.equal(store.rows.length, 2);
});

test("privateResumeStorage stores privately, blocks path traversal, and sanitizes filenames", () => {
    const key = savePrivateResume(Buffer.from("%PDF-1.4 test"), "My../../Resume?.pdf", "app-99");
    assert.ok(key);
    const resolved = resolvePrivateResumePath(key);
    assert.ok(resolved && fs.existsSync(resolved));
    assert.equal(resolvePrivateResumePath("../.env"), null);
    assert.equal(resolvePrivateResumePath("..\\package.json"), null);
    assert.equal(getSafeDownloadFilename("../../evil name?.pdf"), "evil name_.pdf");
    // Clean up test file
    fs.unlinkSync(resolved);
});

test("appendToNextEmptyRow detects occupied trailing columns, expands grid, and never overwrites existing rows", async () => {
    const grid = [
        [...LEAD_HEADERS],
        ["PPI-LEAD-1", "01/01/2027", "10:00:00", "Contact"],
        // Row 3 has only a manual Sales Remark in column P (index 15) — MUST be treated as occupied!
        ["", "", "", "", "", "", "", "", "", "", "", "", "", "", "", "Manual remark only"],
    ];
    let expandedBy = 0;

    const fakeClient = {
        getValues: async (_id, _tab, range) => {
            if (range.startsWith("A2:")) return grid.slice(1);
            return [];
        },
        updateValues: async (_id, _tab, rangeA1, values) => {
            const match = rangeA1.match(/A(\d+):/);
            const rowIdx = Number(match[1]) - 1;
            grid[rowIdx] = values[0];
        },
        batchUpdate: async (_id, reqs) => {
            for (const r of reqs) {
                if (r.appendDimension) expandedBy += r.appendDimension.length;
            }
        },
    };

    const res = await googleSheetsClient.appendToNextEmptyRow.call(
        fakeClient,
        "1MockSpreadsheetId1234567890",
        "Property Leads",
        ["PPI-LEAD-2", "02/01/2027"],
        { sheetId: 10, gridRowCount: 3, startCol: "A", dataStartRow: 2 }
    );

    assert.equal(res.rowNumber, 4);
    assert.ok(expandedBy >= 1);
    assert.equal(grid[2][15], "Manual remark only"); // Row 3 preserved untouched!
    assert.equal(grid[3][0], "PPI-LEAD-2"); // Placed strictly in row 4!
});

test("deleteLeadRowWithClient & deleteApplicationRowWithClient delete by ID and allow clean re-sync into next empty row", async () => {
    const rows = [
        ["PPI-LEAD-10", "Old Buyer"],
        ["PPI-LEAD-99", "Test Buyer To Delete"],
        ["PPI-LEAD-11", "Real Buyer"],
    ];

    const mockClient = {
        columnIndexToLetter,
        sanitizeSheetCell,
        getServiceAccountCredentials: () => ({ configured: true, email: "bot@example.com", privateKey: "mock" }),
        async getSpreadsheetMetadata() {
            return {
                properties: { title: "Sales Sheet" },
                sheets: [{ properties: { sheetId: 77, title: "Property Leads", gridProperties: { rowCount: 100 } } }],
            };
        },
        async getValues(_id, _tab, range) {
            if (range.startsWith("A1:AZ1")) return [LEAD_HEADERS];
            return rows.map((r) => [...r]);
        },
        async updateValues(_id, _tab, rangeA1, values) {
            const match = rangeA1.match(/A(\d+):/);
            const idx = Number(match[1]) - 2;
            rows[idx] = values[0];
        },
        async deleteRow(_id, sheetId, rowNumber) {
            assert.equal(sheetId, 77);
            assert.ok(rowNumber >= 2);
            rows.splice(rowNumber - 2, 1);
            return true;
        },
        async appendToNextEmptyRow(spreadsheetId, worksheetName, values, opts) {
            return googleSheetsClient.appendToNextEmptyRow.call(this, spreadsheetId, worksheetName, values, opts);
        },
        async batchUpdate() {},
    };

    const config = {
        spreadsheetId: "1MockSpreadsheetId1234567890",
        worksheetName: "Property Leads",
        headerRow: 1,
        dataStartRow: 2,
        timezone: "Asia/Kolkata",
        columnMapping: LEAD_COLUMN_MAPPING,
    };

    // Delete lead 99 (located at row 3 in the middle!)
    const delRes = await deleteLeadRowWithClient({ client: mockClient, config, leadId: "99" });
    assert.equal(delRes.deleted, true);
    assert.equal(delRes.rowNumber, 3);
    assert.equal(rows.length, 2);
    assert.equal(rows[0][0], "PPI-LEAD-10");
    assert.equal(rows[1][0], "PPI-LEAD-11");

    // Re-syncing ID 99 now succeeds and goes into row 4 (next empty row) without collision!
    const resync = await syncLeadWithClient({
        client: mockClient,
        config,
        lead: { id: "99", name: "New Buyer After Delete", phone: "9876543210", status: "New" },
    });
    assert.equal(resync.skippedDuplicate, false);
    assert.equal(resync.rowNumber, 4);
    assert.equal(rows.length, 3);
    assert.equal(rows[2][0], "PPI-LEAD-99");

    // Job Application delete refuses non-existent ID cleanly
    const appRows = [["PPI-APP-00004", "Test App"]];
    const appClient = {
        ...mockClient,
        async getSpreadsheetMetadata() {
            return {
                properties: { title: "HR Sheet" },
                sheets: [{ properties: { sheetId: 88, title: "Job Applications", gridProperties: { rowCount: 100 } } }],
            };
        },
        async getValues(_id, _tab, range) {
            if (range.startsWith("A1:AZ1")) return [DEFAULT_HEADERS];
            return appRows.map((r) => [...r]);
        },
        async deleteRow(_id, _sheetId, rowNumber) {
            appRows.splice(rowNumber - 2, 1);
            return true;
        },
    };
    const appConfig = { ...config, worksheetName: "Job Applications", columnMapping: DEFAULT_COLUMN_MAPPING };
    const missing = await deleteApplicationRowWithClient({ client: appClient, config: appConfig, applicationId: "999" });
    assert.equal(missing.deleted, false);
    const removed = await deleteApplicationRowWithClient({ client: appClient, config: appConfig, applicationId: "4" });
    assert.equal(removed.deleted, true);
    assert.equal(removed.rowNumber, 2);
    assert.equal(appRows.length, 0);
});
