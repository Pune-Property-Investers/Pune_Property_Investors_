import crypto from "crypto";
import { query } from "../config/db.js";
import { hashApiKey } from "../utils/partnerCrypto.js";
import { renderError } from "../views/responseView.js";

const DEFAULT_PARTNER_RATE_LIMIT = Number(process.env.PARTNER_RATE_LIMIT_MAX || 120);
const DEFAULT_PARTNER_WINDOW_MS = Number(process.env.PARTNER_RATE_LIMIT_WINDOW_MS || 60 * 1000);

export const VALID_PARTNER_SCOPES = new Set([
    "leads:read",
    "leads:write",
    "webhooks:read",
    "webhooks:write"
]);

function parseScopes(rawScopes) {
    if (Array.isArray(rawScopes)) return rawScopes;
    if (typeof rawScopes === "string") {
        try {
            const parsed = JSON.parse(rawScopes);
            return Array.isArray(parsed) ? parsed : [];
        } catch {
            return rawScopes.split(",").map((s) => s.trim()).filter(Boolean);
        }
    }
    return [];
}

/**
 * Attaches a correlation requestId for structured logging and tracing.
 */
export const attachRequestId = (req, res, next) => {
    const incomingId = req.headers["x-request-id"];
    const requestId = (typeof incomingId === "string" && incomingId.trim()) || crypto.randomUUID();
    req.requestId = requestId;
    res.setHeader("X-Request-Id", requestId);
    next();
};

/**
 * Authenticates external partner requests using `X-API-Key: ppi_live_...`.
 * Stores only SHA-256 hashes in MySQL; never trusts partner_id from request body.
 */
export const authenticateApiKey = async (req, res, next) => {
    try {
        const rawKey = req.headers["x-api-key"];
        if (!rawKey || typeof rawKey !== "string" || !rawKey.trim().startsWith("ppi_live_")) {
            return renderError(res, "Unauthorized: Missing or malformed X-API-Key", 401);
        }

        const keyHash = hashApiKey(rawKey);
        const rows = await query(
            `SELECT
                k.id AS key_id,
                k.partner_id,
                k.scopes,
                k.is_active AS key_active,
                k.expires_at,
                p.partner_name,
                p.website_url,
                p.webhook_url,
                p.is_active AS partner_active
             FROM api_keys k
             INNER JOIN api_partners p ON p.id = k.partner_id
             WHERE k.key_hash = ?
             LIMIT 1`,
            [keyHash]
        );

        if (!rows || rows.length === 0) {
            return renderError(res, "Unauthorized: Invalid API key", 401);
        }

        const record = rows[0];
        if (!record.key_active) {
            return renderError(res, "Unauthorized: API key has been revoked", 401);
        }

        if (record.expires_at && new Date(record.expires_at).getTime() <= Date.now()) {
            return renderError(res, "Unauthorized: API key has expired", 401);
        }

        if (!record.partner_active) {
            return renderError(res, "Forbidden: Partner account is inactive", 403);
        }

        req.partner = {
            id: record.partner_id,
            keyId: record.key_id,
            name: record.partner_name,
            websiteUrl: record.website_url,
            webhookUrl: record.webhook_url,
            scopes: parseScopes(record.scopes)
        };

        // Update last_used_at asynchronously without blocking request latency
        query("UPDATE api_keys SET last_used_at = CURRENT_TIMESTAMP WHERE id = ?", [record.key_id]).catch(() => {});
        return next();
    } catch (error) {
        return next(error);
    }
};

/**
 * Enforces partner API scope authorization (403 Forbidden if missing).
 */
export const requireScope = (scope) => (req, res, next) => {
    if (!req.partner) {
        return renderError(res, "Unauthorized: Partner authentication required", 401);
    }
    if (!Array.isArray(req.partner.scopes) || !req.partner.scopes.includes(scope)) {
        return renderError(res, `Forbidden: Missing required scope '${scope}'`, 403);
    }
    return next();
};

/**
 * Per-partner sliding window rate limiter (429 Too Many Requests).
 */
export const createPartnerRateLimiter = (
    maxHits = DEFAULT_PARTNER_RATE_LIMIT,
    windowMs = DEFAULT_PARTNER_WINDOW_MS
) => {
    const hitMap = new Map();
    const cleanup = setInterval(() => {
        const now = Date.now();
        for (const [k, timestamps] of hitMap.entries()) {
            const valid = timestamps.filter((ts) => now - ts < windowMs);
            if (valid.length === 0) hitMap.delete(k);
            else hitMap.set(k, valid);
        }
    }, 5 * 60 * 1000);
    cleanup.unref();

    return (req, res, next) => {
        const key = req.partner?.id || req.ip || "unknown";
        const now = Date.now();
        const recent = (hitMap.get(key) || []).filter((ts) => now - ts < windowMs);

        if (recent.length >= maxHits) {
            const retryAfterSec = Math.max(1, Math.ceil((recent[0] + windowMs - now) / 1000));
            res.setHeader("Retry-After", String(retryAfterSec));
            return renderError(res, "Too Many Requests: Partner rate limit exceeded", 429);
        }

        recent.push(now);
        hitMap.set(key, recent);
        return next();
    };
};

export const partnerRateLimiter = createPartnerRateLimiter();

/**
 * Logs partner API request metrics into api_request_logs without storing PII or secrets.
 */
export const trackPartnerApiUsage = (req, res, next) => {
    const start = Date.now();
    res.on("finish", () => {
        const responseTime = Date.now() - start;
        const partnerId = req.partner?.id || null;
        const endpoint = String(req.path || req.originalUrl || "").slice(0, 255);
        query(
            `INSERT INTO api_request_logs (partner_id, request_id, endpoint, http_method, status_code, response_time)
             VALUES (?, ?, ?, ?, ?, ?)`,
            [partnerId, req.requestId || null, endpoint, req.method, res.statusCode, responseTime]
        ).catch(() => {});
    });
    next();
};
