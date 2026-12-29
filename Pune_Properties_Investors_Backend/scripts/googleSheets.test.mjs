import test from "node:test";
import assert from "node:assert/strict";
import {
    extractSpreadsheetId,
    buildSpreadsheetUrl,
    sanitizeSheetCell,
    sanitizeErrorMessage,
    classifyGoogleSheetsError,
    columnIndexToLetter,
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
} from "../src/services/googleSheetsSyncService.js";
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
