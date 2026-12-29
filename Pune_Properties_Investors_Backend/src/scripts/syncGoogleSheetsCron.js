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

async function main() {
    try {
        await connectDB();
        const result = await GoogleSheetsSyncService.processDueSyncJobs({
            batchSize: Number(process.env.GOOGLE_SHEETS_CRON_BATCH_SIZE || 25),
            actor: "hostinger_cron",
        });
        console.log(JSON.stringify({
            level: "info",
            event: "google_sheets_cron_finished",
            ...result,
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
