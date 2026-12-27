import "../config/env.js";
import jwt from "jsonwebtoken";
import { query, isDBConnected } from "../config/db.js";
import { hasSeoPermission, resolveUserPermissions, SEO_ROLES } from "../config/seoPermissions.js";

const DEFAULT_FALLBACK_SECRET = "ppi_secure_jwt_secret_key_2026_super_safe";
export const JWT_SECRET = process.env.JWT_SECRET || DEFAULT_FALLBACK_SECRET;

if (process.env.NODE_ENV === "production" && !process.env.JWT_SECRET) {
    console.warn("⚠️ SECURITY WARNING: JWT_SECRET environment variable is not set in production. Set a strong secret in Hostinger!");
}

function normalizeRole(rawRole) {
    const cleaned = String(rawRole || "").trim().toUpperCase().replace(/[\s-]+/g, "_");
    if (cleaned === "SUPERADMIN") return "SUPER_ADMIN";
    return cleaned;
}

/**
 * Middleware: Verify Bearer JWT Token & active session state.
 */
export const verifyToken = async (req, res, next) => {
    try {
        const authHeader = req.headers["authorization"] || req.headers["Authorization"];
        if (!authHeader) {
            return res.status(401).json({
                success: false,
                message: "Access Denied: Missing Authorization header"
            });
        }

        const parts = authHeader.split(" ");
        if (parts.length !== 2 || parts[0] !== "Bearer") {
            return res.status(401).json({
                success: false,
                message: "Access Denied: Malformed token format (Bearer <token> required)"
            });
        }

        const token = parts[1];
        const decoded = jwt.verify(token, JWT_SECRET);

        if (isDBConnected() && decoded?.id) {
            try {
                const rows = await query(
                    "SELECT id, name, email, role, status, permissions, assigned_locations, daily_target, token_version FROM admins WHERE id = ? LIMIT 1",
                    [decoded.id]
                );
                if (!rows || rows.length === 0) {
                    return res.status(401).json({ success: false, message: "Access Denied: Account no longer exists" });
                }
                const dbUser = rows[0];
                if (dbUser.status === "inactive") {
                    return res.status(403).json({ success: false, message: "Account is deactivated. Contact administrator." });
                }
                if (decoded.tokenVersion !== undefined && Number(dbUser.token_version || 1) !== Number(decoded.tokenVersion)) {
                    return res.status(401).json({ success: false, message: "Session has been revoked. Please sign in again." });
                }
                const parsedPerms = typeof dbUser.permissions === "string"
                    ? JSON.parse(dbUser.permissions || "null")
                    : dbUser.permissions;
                const parsedLocs = typeof dbUser.assigned_locations === "string"
                    ? JSON.parse(dbUser.assigned_locations || "[]")
                    : (dbUser.assigned_locations || []);

                const normalizedRole = normalizeRole(dbUser.role);
                req.user = {
                    ...decoded,
                    id: dbUser.id,
                    name: dbUser.name,
                    email: dbUser.email,
                    role: normalizedRole,
                    status: dbUser.status || "active",
                    assignedLocations: Array.isArray(parsedLocs) ? parsedLocs : [],
                    dailyTarget: Number(dbUser.daily_target || 5),
                    permissions: resolveUserPermissions(normalizedRole, parsedPerms),
                };
                return next();
            } catch {
                req.user = {
                    ...decoded,
                    permissions: resolveUserPermissions(decoded.role, decoded.permissions),
                };
                return next();
            }
        }

        req.user = {
            ...decoded,
            permissions: resolveUserPermissions(decoded.role, decoded.permissions),
        };
        next();
    } catch {
        return res.status(401).json({
            success: false,
            message: "Access Denied: Invalid or expired token"
        });
    }
};

/**
 * Middleware: Verify Main Admin Panel Privileges (excludes SEO_MANAGER / SEO_EXECUTIVE)
 */
export const requireAdmin = (req, res, next) => {
    if (!req.user || (req.user.role !== SEO_ROLES.ADMIN && req.user.role !== SEO_ROLES.SUPER_ADMIN)) {
        return res.status(403).json({
            success: false,
            message: "Forbidden: Administrative privileges required"
        });
    }
    next();
};

/**
 * Middleware: Verify SEO Workspace access (any authorized SEO or Admin role)
 */
export const requireSeoWorkspace = (req, res, next) => {
    const allowed = new Set([
        SEO_ROLES.SUPER_ADMIN,
        SEO_ROLES.ADMIN,
        SEO_ROLES.SEO,
        SEO_ROLES.SEO_MANAGER,
        SEO_ROLES.SEO_EXECUTIVE,
    ]);
    if (!req.user || !allowed.has(req.user.role)) {
        return res.status(403).json({
            success: false,
            message: "Forbidden: SEO Workspace access required"
        });
    }
    next();
};

/**
 * Middleware factory: Enforce granular SEO permission server-side
 */
export const requireSeoPermission = (permission) => (req, res, next) => {
    if (!hasSeoPermission(req.user, permission)) {
        return res.status(403).json({
            success: false,
            message: `Forbidden: Missing required permission (${permission})`
        });
    }
    next();
};

/**
 * Middleware: Strict Super Admin Only (for Trash Bin & Recovery System)
 */
export const requireSuperAdmin = (req, res, next) => {
    if (!req.user || req.user.role !== SEO_ROLES.SUPER_ADMIN) {
        return res.status(403).json({
            success: false,
            message: "Forbidden: Super Admin privileges required"
        });
    }
    next();
};
