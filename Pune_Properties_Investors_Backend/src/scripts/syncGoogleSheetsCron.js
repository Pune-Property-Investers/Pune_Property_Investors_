/**
 * Hostinger-compatible Cron Job Script for Google Sheets Sync & Retries.
 * Uses a MySQL advisory lock (GET_LOCK) to prevent overlapping executions.
 *
 * Example Hostinger Cron Command (every 2 minutes):
 *   node /path/to/Pune_Properties_Investors_Backend/src/scripts/syncGoogleSheetsCron.js
 */
import "../config/env.js";
import { connectDB, closeDB } from "../config/db.js";
import { GoogleSheetsSyncService } from "../services/googleSheetsSyncService.js";
import { PropertyLeadsSheetsService } from "../services/propertyLeadsSheetsService.js";

async function main() {
    try {
        await connectDB();
        const batchSize = Number(process.env.GOOGLE_SHEETS_CRON_BATCH_SIZE || 25);
        const [jobsResult, leadsResult] = await Promise.all([
            GoogleSheetsSyncService.processDueSyncJobs({ batchSize, actor: "hostinger_cron" }),
            PropertyLeadsSheetsService.processDueSyncJobs({ batchSize, actor: "hostinger_cron" }),
        ]);
        console.log(JSON.stringify({
            level: "info",
            event: "google_sheets_cron_finished",
            jobApplications: jobsResult,
            propertyLeads: leadsResult,
            timestamp: new Date().toISOString(),
        }));
    } catch (err) {
        console.error(JSON.stringify({
            level: "error",
            event: "google_sheets_cron_failed",
            error: err?.message || "Unknown error",
            timestamp: new Date().toISOString(),
        }));
        process.exitCode = 1;
    } finally {
        await closeDB();
    }
}

main();
