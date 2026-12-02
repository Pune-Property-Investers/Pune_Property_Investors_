import express from "express";
import apiRoutes from "./routes/index.js";
import { applySecurity } from "./config/security.js";
import { errorHandler } from "./middlewares/errorHandler.js";
import { renderError } from "./views/responseView.js";
import { pingDB } from "./config/db.js";
import { cache } from "./utils/cache.js";
import { MEDIA_STORAGE_DIR } from "./config/mediaStorage.js";

const app = express();

// 1. Security Headers (Helmet + CSP), CORS, and Global API Rate Limiter
applySecurity(app);

// 2. Body Parsers before routes (bounded payload size)
app.use(express.json({ limit: "2mb" }));
app.use(express.urlencoded({ extended: true, limit: "2mb" }));

// 3. Configurable Request Timeout (prevents hung connections from causing proxy 503s)
const API_TIMEOUT_MS = Number(process.env.API_TIMEOUT_MS || 25000);
app.use((req, res, next) => {
    res.setTimeout(API_TIMEOUT_MS, () => {
        if (!res.headersSent) {
            return renderError(res, "Request timed out", 504);
        }
    });
    next();
});

// 4. Structured Request Logger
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

// 5. Cache-Control & Automatic Cache Invalidation on Admin Mutations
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

// 6. Health Check Endpoint (Root)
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

// 7. Serve Hostinger Local Media Storage with browser caching & video range streaming
const mediaStaticOptions = {
    maxAge: "30d",
    immutable: true,
    acceptRanges: true,
    setHeaders: (res) => {
        res.setHeader("X-Content-Type-Options", "nosniff");
        res.setHeader("Cross-Origin-Resource-Policy", "cross-origin");
    },
};
app.use("/media", express.static(MEDIA_STORAGE_DIR, mediaStaticOptions));
app.use("/uploads", express.static(MEDIA_STORAGE_DIR, mediaStaticOptions));

// 8. API Routes
app.use("/api", apiRoutes);

// 8. 404 Handler
app.use((req, res) => {
    return renderError(res, `Route ${req.originalUrl} not found`, 404);
});

// 9. Central Error Handler
app.use(errorHandler);

export default app;
