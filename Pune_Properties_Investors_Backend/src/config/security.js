import helmet from "helmet";
import cors from "cors";

/**
 * Security Configuration
 * Configures CORS, Helmet HTTP headers, and API Rate Limiting.
 */

export const securityConfig = {
    cors: {
        origin: (origin, callback) => {
            const rawOrigins = process.env.FRONTEND_URL
                ? process.env.FRONTEND_URL.split(",").map((o) => o.trim().replace(/\/+$/, "")).filter(Boolean)
                : [];

            const allowedOrigins = new Set([
                ...rawOrigins,
                "https://puneproperty.ppiinfra.com",
                "https://www.puneproperty.ppiinfra.com",
                "https://puneproperties.ppiinfra.com",
                "https://www.puneproperties.ppiinfra.com",
                "https://ppiinfra.com",
                "https://www.ppiinfra.com",
                "https://punepropertyinvestor.com",
                "https://www.punepropertyinvestor.com",
                "https://punepropertyinvestors.com",
                "https://www.punepropertyinvestors.com",
                "https://pune-property-investers.github.io",
                "http://localhost:3000",
                "http://127.0.0.1:3000",
                "http://localhost:3001",
                "http://127.0.0.1:3001"
            ]);

            const normalizedOrigin = origin ? origin.replace(/\/+$/, "") : "";

            // Allow requests with no origin (mobile apps, server-to-server, curl),
            // explicit allowed origins, *.ppiinfra.com, *.punepropertyinvestor(s).com, *.hostingersite.com, or localhost
            if (
                !normalizedOrigin ||
                allowedOrigins.has(normalizedOrigin) ||
                /^https:\/\/([a-z0-9-]+\.)*ppiinfra\.com$/i.test(normalizedOrigin) ||
                /^https:\/\/([a-z0-9-]+\.)*punepropert(y|ies)investors?\.com$/i.test(normalizedOrigin) ||
                /^https:\/\/[a-z0-9-]+\.hostingersite\.com$/i.test(normalizedOrigin) ||
                /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(normalizedOrigin)
            ) {
                return callback(null, true);
            }
            return callback(new Error(`CORS policy violation: Access denied for origin ${normalizedOrigin}`), false);
        },
        credentials: true,
        methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
        allowedHeaders: ["Content-Type", "Authorization", "X-Requested-With", "X-API-Key", "X-Request-Id"],
        exposedHeaders: ["X-PPI-Data-Version"],
        maxAge: 86400, // Cache OPTIONS preflight for 24 hours to eliminate redundant preflight requests
        optionsSuccessStatus: 204
    },

    helmet: {
        contentSecurityPolicy: {
            directives: {
                defaultSrc: ["'self'"],
                scriptSrc: ["'self'", "'unsafe-inline'"],
                imgSrc: ["'self'", "data:", "https://images.unsplash.com", "https://*.ytimg.com"],
                frameSrc: ["'self'", "https://www.youtube.com", "https://www.youtube-nocookie.com", "https://play.gumlet.io"],
                connectSrc: ["'self'"]
            }
        },
        crossOriginEmbedderPolicy: false,
        crossOriginResourcePolicy: { policy: "cross-origin" }
    },

    rateLimit: {
        windowMs: 15 * 60 * 1000, // 15 minutes window
        maxRequestsPerWindow: 300, // Max 300 requests per IP per 15 min window
        maxEnquiryRequests: 10     // Max 10 enquiry submissions per 15 minutes per IP
    }
};

/**
 * Blocks common automated vulnerability scanners & exploit probes (e.g. /xmlrpc.php, wp-login, .env, .git)
 */
const BLOCKED_PROBE_PATTERNS = [
    /\.php$/i,
    /^\/(wp-admin|wp-login|wp-content|wp-includes|xmlrpc|phpmyadmin|pma|adminer)/i,
    /\/(\.env|\.git|\.htaccess|\.htpasswd|\.svn|composer\.json|package\.json)/i
];

export const blockAttackProbes = (req, res, next) => {
    const reqPath = req.path || "";
    if (BLOCKED_PROBE_PATTERNS.some((pattern) => pattern.test(reqPath))) {
        return res.status(403).json({
            success: false,
            message: "Forbidden"
        });
    }
    next();
};

/**
 * In-memory sliding window rate limiter with periodic stale-entry pruning
 * Each limiter instance maintains its own isolated hit map.
 */
export const createRateLimiter = (maxHits = 300, windowMs = 15 * 60 * 1000) => {
    const ipHitMap = new Map();

    // Prune expired IP buckets every 5 minutes to prevent unbounded memory growth
    const cleanupTimer = setInterval(() => {
        const now = Date.now();
        for (const [ip, timestamps] of ipHitMap.entries()) {
            const valid = timestamps.filter((ts) => now - ts < windowMs);
            if (valid.length === 0) {
                ipHitMap.delete(ip);
            } else {
                ipHitMap.set(ip, valid);
            }
        }
    }, 5 * 60 * 1000);
    cleanupTimer.unref();

    return (req, res, next) => {
        // Never rate-limit CORS preflight or health checks
        if (req.method === "OPTIONS" || req.path === "/health") {
            return next();
        }

        // Bypass rate limiting in local development only
        if (process.env.NODE_ENV !== "production") {
            return next();
        }

        // Public read-only GET/HEAD requests should not be blocked by the strict 300/15m write/auth limit
        const reqPath = `${req.baseUrl || ""}${req.path || ""}`.toLowerCase();
        const isPublicRead =
            (req.method === "GET" || req.method === "HEAD") &&
            !req.get("Authorization") &&
            !reqPath.startsWith("/api/auth") &&
            !reqPath.startsWith("/api/admin") &&
            !reqPath.startsWith("/api/crm") &&
            !reqPath.startsWith("/api/enquiries") &&
            !reqPath.startsWith("/api/leads") &&
            !reqPath.startsWith("/api/dashboard");
        const effectiveMaxHits = isPublicRead ? Math.max(maxHits * 10, 3000) : maxHits;

        const rawIp = req.headers["cf-connecting-ip"] || req.headers["x-real-ip"] || req.ip || req.socket?.remoteAddress || "unknown_ip";
        const clientIp = String(rawIp).split(",")[0].trim() || "unknown_ip";
        const now = Date.now();

        const timestamps = ipHitMap.get(clientIp) || [];
        const validTimestamps = timestamps.filter((timestamp) => now - timestamp < windowMs);
        validTimestamps.push(now);
        ipHitMap.set(clientIp, validTimestamps);

        if (validTimestamps.length > effectiveMaxHits) {
            res.setHeader("Retry-After", String(Math.ceil(windowMs / 1000)));
            return res.status(429).json({
                success: false,
                message: "Too many requests. Please try again later.",
                retryAfterSeconds: Math.ceil(windowMs / 1000)
            });
        }

        next();
    };
};

/**
 * Applies security middlewares to Express app
 */
export const applySecurity = (app) => {
    // Trust Hostinger CDN + Nginx reverse proxy hops so req.ip reflects the real client IP
    app.set("trust proxy", true);

    // 1. Block automated scanner/exploit probes early
    app.use(blockAttackProbes);

    // 2. Helmet HTTP Security Headers
    app.use(helmet(securityConfig.helmet));

    // 3. CORS Security
    app.use(cors(securityConfig.cors));

    // 4. Global API Rate Limiter
    app.use("/api", createRateLimiter(securityConfig.rateLimit.maxRequestsPerWindow));

    // 5. Hide implementation details
    app.disable("x-powered-by");
};
