import express from "express";
import cors from "cors";
import helmet from "helmet";
import apiRoutes from "./routes/index.js";
import { errorHandler } from "./middlewares/errorHandler.js";
import { renderError } from "./views/responseView.js";
import { blockAttackProbes, createRateLimiter } from "./config/security.js";
import { pingDB } from "./config/db.js";
import { cache } from "./utils/cache.js";

const app = express();

// Trust Hostinger/Nginx reverse proxy so req.ip reflects the real client IP
app.set("trust proxy", 1);
app.disable("x-powered-by");

// 1. Block automated scanner/exploit probes (e.g., /xmlrpc.php, /.env, /.git) early
app.use(blockAttackProbes);

// 2. CORS Configuration with 24h preflight cache (eliminates redundant OPTIONS requests)
const allowedOrigins = [
    "https://puneproperty.ppiinfra.com",
    "https://puneproperties.ppiinfra.com",
    "http://localhost:3000",
    "http://127.0.0.1:3000",
    "http://localhost:3001",
    "http://127.0.0.1:3001"
];

if (process.env.FRONTEND_URL) {
    process.env.FRONTEND_URL.split(",").forEach((url) => {
        const trimmed = url.trim();
        if (trimmed && !allowedOrigins.includes(trimmed)) {
            allowedOrigins.push(trimmed);
        }
    });
}

app.use(
    cors({
        origin: function (origin, callback) {
            if (
                !origin ||
                allowedOrigins.includes(origin) ||
                /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)
            ) {
                callback(null, true);
            } else {
                callback(new Error("CORS origin not allowed"));
            }
        },
        credentials: true,
        methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
        allowedHeaders: ["Content-Type", "Authorization", "X-Requested-With"],
        maxAge: 86400,
        optionsSuccessStatus: 204
    })
);

// 3. Helmet HTTP Security Headers
app.use(
    helmet({
        crossOriginEmbedderPolicy: false,
        crossOriginResourcePolicy: { policy: "cross-origin" }
    })
);

// 4. Body Parsers before routes (bounded payload size)
app.use(express.json({ limit: "2mb" }));
app.use(express.urlencoded({ extended: true, limit: "2mb" }));

// 5. Configurable Request Timeout (prevents hung connections from causing proxy 503s)
const API_TIMEOUT_MS = Number(process.env.API_TIMEOUT_MS || 25000);
app.use((req, res, next) => {
    res.setTimeout(API_TIMEOUT_MS, () => {
        if (!res.headersSent) {
            return renderError(res, "Request timed out", 504);
        }
    });
    next();
});

// 6. Structured Request Logger
app.use((req, res, next) => {
    const start = Date.now();
    res.on("finish", () => {
        if (req.path === "/health") return;
        const durationMs = Date.now() - start;
        console.log(
            JSON.stringify({
                level: res.statusCode >= 500 ? "error" : res.statusCode >= 400 ? "warn" : "info",
                method: req.method,
                url: req.originalUrl,
                status: res.statusCode,
                durationMs,
                ip: req.ip,
                timestamp: new Date().toISOString()
            })
        );
    });
    next();
});

// 7. Global API Rate Limiting (production)
app.use("/api", createRateLimiter(300, 15 * 60 * 1000));

// 8. Cache-Control & Automatic Cache Invalidation on Admin Mutations
const PRIVATE_CACHE_PREFIXES = [
    "/api/auth",
    "/api/enquiries",
    "/api/leads",
    "/api/dashboard",
    "/api/uploads",
    "/api/floor-plans/enquiries"
];

app.use("/api", (req, res, next) => {
    if (req.method === "GET") {
        const isPrivate = PRIVATE_CACHE_PREFIXES.some((prefix) => req.originalUrl.startsWith(prefix));
        if (isPrivate) {
            res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate");
        } else {
            res.setHeader("Cache-Control", "public, max-age=60, stale-while-revalidate=300");
        }
    } else if (["POST", "PUT", "PATCH", "DELETE"].includes(req.method)) {
        res.setHeader("Cache-Control", "no-store");
        res.on("finish", () => {
            if (res.statusCode < 400) {
                cache.invalidate();
            }
        });
    }
    next();
});

// 9. Health Check Endpoint (Root)
app.get("/health", async (req, res) => {
    const dbStatus = await pingDB();
    res.status(200).json({
        status: "ok",
        service: "ppi-backend",
        uptimeSeconds: Math.floor(process.uptime()),
        db: dbStatus
    });
});

// Root Welcome Endpoint
app.get("/", (req, res) => {
    res.json({
        name: "Pune Property Investors API",
        version: "1.0.0",
        docs: "/api/health"
    });
});

// 10. API Routes
app.use("/api", apiRoutes);

// 11. 404 Handler
app.use((req, res) => {
    return renderError(res, `Route ${req.originalUrl} not found`, 404);
});

// 12. Central Error Handler
app.use(errorHandler);

export default app;
