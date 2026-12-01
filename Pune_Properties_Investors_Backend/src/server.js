import { logEnvStatus } from "./config/env.js";
import app from "./app.js";
import { connectDB, closeDB, isDBConnected } from "./config/db.js";

const rawPort = process.env.PORT || 5000;
const isNamedPipeOrSocket = isNaN(Number(rawPort));
const REQUEST_TIMEOUT_MS = Number(process.env.REQUEST_TIMEOUT_MS || 30000);

<<<<<<< HEAD
let server = null;
let isShuttingDown = false;
=======
const startServer = async () => {
    logEnvStatus();

    try {
        await connectDB();
    } catch (err) {
        console.error(`❌ Fatal startup error: ${err.message}`);
        process.exit(1);
    }
>>>>>>> 25f88a42d6d9eb5674d093aa52760b3e9452a2a7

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
        // Connect to MySQL without blocking HTTP port binding
        initDatabaseWithRetry();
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
