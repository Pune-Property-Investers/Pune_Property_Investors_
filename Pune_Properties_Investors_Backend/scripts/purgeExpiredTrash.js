import "../src/config/env.js";
import { connectDB, closeDB } from "../src/config/db.js";
import { TrashService } from "../src/services/trashService.js";

async function run() {
    try {
        await connectDB();
        const result = await TrashService.purgeExpired({ batchSize: 200 });
        console.log(JSON.stringify({
            level: "info",
            event: "trash_cron_purge_completed",
            purgedCount: result.purgedCount,
            timestamp: new Date().toISOString(),
        }));
        process.exitCode = 0;
    } catch (err) {
        console.error(JSON.stringify({
            level: "error",
            event: "trash_cron_purge_failed",
            error: err.message,
            timestamp: new Date().toISOString(),
        }));
        process.exitCode = 1;
    } finally {
        await closeDB();
    }
}

run();
