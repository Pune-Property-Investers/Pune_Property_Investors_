import "../config/env.js";
import crypto from "crypto";
import { verifyToken, requireAdmin } from "./authMiddleware.js";

function safeEqual(a, b) {
    const bufA = Buffer.from(String(a || ""), "utf8");
    const bufB = Buffer.from(String(b || ""), "utf8");
    if (bufA.length === 0 || bufA.length !== bufB.length) return false;
    return crypto.timingSafeEqual(bufA, bufB);
}

/**
 * Allows access if either:
 * 1) Request presents a valid CRM_INBOUND_API_KEY (or CRM_API_KEY) via `x-api-key` or `Authorization: Bearer <key>`
 * 2) Request presents a valid Admin JWT
 */
export const verifyCrmOrAdmin = (req, res, next) => {
    const configuredKey = (process.env.CRM_INBOUND_API_KEY || process.env.CRM_API_KEY || "").trim();
    const headerApiKey = req.headers["x-api-key"];
    const authHeader = req.headers["authorization"] || req.headers["Authorization"] || "";
    const bearerToken = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : "";

    if (configuredKey && (safeEqual(headerApiKey, configuredKey) || safeEqual(bearerToken, configuredKey))) {
        req.crmClient = { authenticated: true };
        return next();
    }

    return verifyToken(req, res, () => requireAdmin(req, res, next));
};
