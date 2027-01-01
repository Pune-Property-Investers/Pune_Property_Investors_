import express from "express";
import apiRoutes from "./routes/index.js";
import { applySecurity } from "./config/security.js";
import { errorHandler } from "./middlewares/errorHandler.js";
import { compressionMiddleware } from "./middlewares/compression.js";
import { renderError } from "./views/responseView.js";
import { pingDB } from "./config/db.js";
import { cache } from "./utils/cache.js";
import { MEDIA_STORAGE_DIR } from "./config/mediaStorage.js";

const app = express();

// 1. Security Headers (Helmet + CSP), CORS, and Global API Rate Limiter
applySecurity(app);

// 1b. Zero-dependency Brotli/Gzip response compression for JSON/text payloads (>1 KB)
app.use(compressionMiddleware({ threshold: 1024 }));

// 2. Body Parsers before routes (bounded payload size)
app.use(express.json({ limit: "2mb" }));
app.use(express.urlencoded({ extended: true, limit: "2mb" }));

// 3. Configurable Request Timeout (prevents hung connections from causing proxy 503s)
const API_TIMEOUT_MS = Number(process.env.API_TIMEOUT_MS || 25000);
const UPLOAD_TIMEOUT_MS = Number(process.env.UPLOAD_TIMEOUT_MS || 120000);
app.use((req, res, next) => {
    const isLongRunning = req.path.startsWith("/api/uploads") || req.path.startsWith("/api/seo/pagespeed");
    const timeoutMs = isLongRunning ? UPLOAD_TIMEOUT_MS : API_TIMEOUT_MS;
    res.setTimeout(timeoutMs, () => {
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
    "/api/floor-plans/enquiries",
    "/api/careers/applications",
    "/api/admin/integrations/google-sheets",
    "/api/crm",
    "/api/v1/partner"
];

app.use("/api", (req, res, next) => {
    if (req.method === "GET" || req.method === "HEAD") {
        const requestPath = `${req.baseUrl}${req.path}`.toLowerCase();
        const isPrivate = Boolean(req.get("Authorization")) || PRIVATE_CACHE_PREFIXES.some(
            (prefix) => requestPath === prefix || requestPath.startsWith(`${prefix}/`),
        );
        if (isPrivate) {
            res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate");
        } else {
            res.setHeader("Cache-Control", "public, max-age=60, stale-while-revalidate=300");
            res.setHeader("X-PPI-Data-Version", String(cache.getVersion()));
        }
    } else if (["POST", "PUT", "PATCH", "DELETE"].includes(req.method)) {
        res.setHeader("Cache-Control", "no-store");
        res.on("finish", () => {
            if (res.statusCode < 400) {
                const seg = `${req.path || ""}`.split("/").filter(Boolean)[0] || "";
                // Skip version bumps on private lead/auth/enquiry writes so public caches stay warm
                const privateWrite = ["auth", "enquiries", "leads", "crm", "v1"].includes(seg.toLowerCase());
                if (!privateWrite) {
                    cache.invalidate(seg || undefined);
                }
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
    dotfiles: "ignore",
    acceptRanges: true,
    setHeaders: (res, filePath) => {
        const versioned = /--v[0-9a-f]{24}\.[a-z0-9]+$/i.test(filePath);
        res.setHeader("Cache-Control", versioned
            ? "public, max-age=31536000, immutable"
            : "public, max-age=3600, must-revalidate");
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
