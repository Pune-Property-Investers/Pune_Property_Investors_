import { logEnvStatus } from "./config/env.js";
import app from "./app.js";
import { connectDB, closeDB, isDBConnected } from "./config/db.js";
import { PartnerWebhookService } from "./services/partnerWebhookService.js";
import { TrashService } from "./services/trashService.js";
import { GoogleSheetsSyncService } from "./services/googleSheetsSyncService.js";
import { PropertyLeadsSheetsService } from "./services/propertyLeadsSheetsService.js";

const rawPort = process.env.PORT || 5000;
const isNamedPipeOrSocket = isNaN(Number(rawPort));
const REQUEST_TIMEOUT_MS = Number(process.env.REQUEST_TIMEOUT_MS || 30000);

let server = null;
let isShuttingDown = false;

const initDatabaseWithRetry = async () => {
    const pool = await connectDB();
    if (!pool && !isDBConnected() && !isShuttingDown) {
        // Retry once after 5s in case MySQL was still warming up on container start
        setTimeout(async () => {
            if (!isShuttingDown && !isDBConnected()) {
                await connectDB();
            }
        }, 5000).unref();
    }
};

const startServer = () => {
    logEnvStatus();
    // Begin MySQL connection immediately so incoming requests await connectPromise if still connecting
    initDatabaseWithRetry().catch(() => {});

    // Non-overlapping webhook retry sweep (60s cadence, DB-leased for safety on Hostinger)
    const scheduleWebhookSweep = () => {
        setTimeout(async () => {
            if (!isShuttingDown && isDBConnected()) {
                await PartnerWebhookService.processDueDeliveries({ batchSize: 10 }).catch(() => {});
            }
            if (!isShuttingDown) {
                scheduleWebhookSweep();

    // Non-overlapping 15-day Trash Bin expiration sweep (runs 15s after boot, then hourly)
    const scheduleTrashPurge = (delayMs = 3600000) => {
        setTimeout(async () => {
            if (!isShuttingDown && isDBConnected()) {
                try {
                    const res = await TrashService.purgeExpired({ batchSize: 50 });
                    if (res?.purgedCount > 0) {
                        console.log(JSON.stringify({
                            level: "info",
                            event: "trash_auto_purge",
                            purgedCount: res.purgedCount,
                            timestamp: new Date().toISOString()
                        }));
                    }
                } catch (err) {
                    console.error(JSON.stringify({
                        level: "error",
                        event: "trash_auto_purge_error",
                        error: err.message,
                        timestamp: new Date().toISOString()
                    }));
                }
            }
            if (!isShuttingDown) {
                scheduleTrashPurge(3600000);
            }
        }, delayMs).unref();
    };
    scheduleTrashPurge(15000);
            }
        }, 60000).unref();
    };
    scheduleWebhookSweep();

    // Non-overlapping Google Sheets retry sweep (60s cadence, MySQL GET_LOCK protected)
    const scheduleGoogleSheetsSweep = (delayMs = 30000) => {
        setTimeout(async () => {
            if (!isShuttingDown && isDBConnected()) {
                await GoogleSheetsSyncService.processDueSyncJobs({
                    batchSize: 15,
                    actor: "server_sweep",
                }).catch((err) => {
                    console.error(JSON.stringify({
                        level: "error",
                        event: "google_sheets_sweep_error",
                        error: err?.message || "Unknown error",
                        timestamp: new Date().toISOString(),
                    }));
                });
                await PropertyLeadsSheetsService.processDueSyncJobs({
                    batchSize: 15,
                    actor: "server_sweep",
                }).catch((err) => {
                    console.error(JSON.stringify({
                        level: "error",
                        event: "google_sheets_leads_sweep_error",
                        error: err?.message || "Unknown error",
                        timestamp: new Date().toISOString(),
                    }));
                });
            }
            if (!isShuttingDown) {
                scheduleGoogleSheetsSweep(60000);
            }
        }, delayMs).unref();
    };
    scheduleGoogleSheetsSweep(30000);

    // Non-overlapping 15-day Trash Bin expiration sweep (runs 15s after boot, then hourly)
    const scheduleTrashPurge = (delayMs = 3600000) => {
        setTimeout(async () => {
            if (!isShuttingDown && isDBConnected()) {
                try {
                    const res = await TrashService.purgeExpired({ batchSize: 50 });
                    if (res?.purgedCount > 0) {
                        console.log(JSON.stringify({
                            level: "info",
                            event: "trash_auto_purge",
                            purgedCount: res.purgedCount,
                            timestamp: new Date().toISOString()
                        }));
                    }
                } catch (err) {
                    console.error(JSON.stringify({
                        level: "error",
                        event: "trash_auto_purge_error",
                        error: err.message,
                        timestamp: new Date().toISOString()
                    }));
                }
            }
            if (!isShuttingDown) {
                scheduleTrashPurge(3600000);
            }
        }, delayMs).unref();
    };
    scheduleTrashPurge(15000);

    const onListening = () => {
        console.log(
            JSON.stringify({
                level: "info",
                event: "server_started",
                port: isNamedPipeOrSocket ? rawPort : Number(rawPort),
                env: process.env.NODE_ENV || "development",
                pid: process.pid,
                timestamp: new Date().toISOString()
            })
        );
    };

    if (isNamedPipeOrSocket) {
        server = app.listen(rawPort, onListening);
    } else {
        server = app.listen(Number(rawPort), "0.0.0.0", onListening);
    }

    // Align timeouts with Nginx/Hostinger reverse proxy to prevent premature 502/503s
    server.keepAliveTimeout = 65000;
    server.headersTimeout = 66000;
    server.requestTimeout = REQUEST_TIMEOUT_MS;
};

const gracefulShutdown = async (signal) => {
    if (isShuttingDown) return;
    isShuttingDown = true;
    console.log(JSON.stringify({ level: "info", event: "shutdown_initiated", signal, timestamp: new Date().toISOString() }));

    const forceExitTimer = setTimeout(() => {
        console.error("Forced shutdown after timeout");
        process.exit(1);
    }, 10000);
    forceExitTimer.unref();

    try {
        if (server) {
            await new Promise((resolve) => server.close(resolve));
        }
        await closeDB();
        clearTimeout(forceExitTimer);
        process.exit(0);
    } catch (err) {
        console.error("Error during graceful shutdown:", err);
        process.exit(1);
    }
};

process.on("SIGTERM", () => gracefulShutdown("SIGTERM"));
process.on("SIGINT", () => gracefulShutdown("SIGINT"));

process.on("unhandledRejection", (reason) => {
    console.error(
        JSON.stringify({
            level: "error",
            event: "unhandled_rejection",
            message: reason instanceof Error ? reason.message : String(reason),
            timestamp: new Date().toISOString()
        })
    );
});

process.on("uncaughtException", (err) => {
    console.error(
        JSON.stringify({
            level: "fatal",
            event: "uncaught_exception",
            message: err.message,
            timestamp: new Date().toISOString()
        })
    );
    gracefulShutdown("uncaughtException");
});

startServer();
