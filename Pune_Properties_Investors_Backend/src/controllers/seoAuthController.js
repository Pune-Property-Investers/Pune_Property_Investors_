import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import validator from "validator";
import { query } from "../config/db.js";
import { JWT_SECRET } from "../middlewares/authMiddleware.js";
import { renderSuccess, renderError } from "../views/responseView.js";
import { resolveUserPermissions, SEO_ROLES } from "../config/seoPermissions.js";

const MAX_FAILED_ATTEMPTS = 5;
const LOCK_DURATION_MINUTES = 15;
function normalizeRole(rawRole) {
    const cleaned = String(rawRole || "").trim().toUpperCase().replace(/[\s-]+/g, "_");
    if (cleaned === "SUPERADMIN") return "SUPER_ADMIN";
    return cleaned;
}

const ALLOWED_SEO_ROLES = new Set([
    SEO_ROLES.SUPER_ADMIN,
    SEO_ROLES.ADMIN,
    SEO_ROLES.SEO,
    SEO_ROLES.SEO_MANAGER,
    SEO_ROLES.SEO_EXECUTIVE,
]);

async function recordAuthActivity({ userId, email, role, action, details, ip }) {
    try {
        await query(
            `INSERT INTO seo_activity_logs (user_id, user_email, user_role, action, resource_type, details, ip_address)
             VALUES (?, ?, ?, ?, 'auth', ?, ?)`,
            [userId || null, email || null, role || null, action, JSON.stringify(details || {}), ip || null]
        );
    } catch {
        // Non-blocking audit log
    }
}

/**
 * POST /api/seo/auth/login
 * Dedicated SEO Workspace authentication endpoint.
 */
export const seoLogin = async (req, res) => {
    try {
        let { email, password } = req.body;
        if (!email || !password) {
            return renderError(res, "Email and password are required", 400);
        }

        email = validator.normalizeEmail(email.trim()) || email.trim();

        const results = await query(
            `SELECT id, name, email, password_hash, role, status, permissions, assigned_locations, daily_target,
                    token_version, failed_login_attempts, locked_until
             FROM admins WHERE email = ? LIMIT 1`,
            [email]
        );

        const user = results && results.length > 0 ? results[0] : null;
        if (!user) {
            await recordAuthActivity({ email, action: "seo_login_failed", details: { reason: "unknown_email" }, ip: req.ip });
            return renderError(res, "Invalid email or password", 401);
        }

        if (user.status === "inactive") {
            await recordAuthActivity({ userId: user.id, email: user.email, role: user.role, action: "seo_login_blocked", details: { reason: "inactive" }, ip: req.ip });
            return renderError(res, "Your account is deactivated. Please contact your administrator.", 403);
        }

        if (user.locked_until && new Date(user.locked_until) > new Date()) {
            return renderError(res, "Account temporarily locked due to multiple failed login attempts. Try again later.", 429);
        }

        const normalizedRole = normalizeRole(user.role);
        if (!ALLOWED_SEO_ROLES.has(normalizedRole)) {
            return renderError(res, `You are not authorized to access the SEO Workspace (role: ${user.role || "none"}).`, 403);
        }

        const isMatch = await bcrypt.compare(password, user.password_hash);
        if (!isMatch) {
            const attempts = Number(user.failed_login_attempts || 0) + 1;
            const lockUntil = attempts >= MAX_FAILED_ATTEMPTS
                ? new Date(Date.now() + LOCK_DURATION_MINUTES * 60_000)
                : null;
            await query(
                "UPDATE admins SET failed_login_attempts = ?, locked_until = ? WHERE id = ?",
                [attempts, lockUntil, user.id]
            ).catch(() => {});
            await recordAuthActivity({ userId: user.id, email: user.email, role: user.role, action: "seo_login_failed", details: { attempts }, ip: req.ip });
            return renderError(res, "Invalid email or password", 401);
        }

        await query(
            "UPDATE admins SET failed_login_attempts = 0, locked_until = NULL, last_login_at = CURRENT_TIMESTAMP WHERE id = ?",
            [user.id]
        ).catch(() => {});

        const parsedPerms = typeof user.permissions === "string" ? JSON.parse(user.permissions || "null") : user.permissions;
        const parsedLocs = typeof user.assigned_locations === "string" ? JSON.parse(user.assigned_locations || "[]") : (user.assigned_locations || []);
        const permissions = resolveUserPermissions(normalizedRole, parsedPerms);

        const token = jwt.sign(
            {
                id: user.id,
                email: user.email,
                name: user.name,
                role: normalizedRole,
                scope: "seo",
                tokenVersion: Number(user.token_version || 1),
            },
            JWT_SECRET,
            { expiresIn: "24h" }
        );

        await recordAuthActivity({ userId: user.id, email: user.email, role: normalizedRole, action: "seo_login_success", details: { scope: "seo" }, ip: req.ip });

        return renderSuccess(
            res,
            {
                token,
                user: {
                    id: user.id,
                    name: user.name,
                    email: user.email,
                    role: normalizedRole,
                    scope: "seo",
                    permissions,
                    assignedLocations: Array.isArray(parsedLocs) ? parsedLocs : [],
                    dailyTarget: Number(user.daily_target || 5),
                },
            },
            "SEO Workspace authentication successful"
        );
    } catch (error) {
        console.error("SEO login error:", error);
        return renderError(res, "Internal authentication failure", 500);
    }
};

/**
 * GET /api/seo/auth/me
 */
export const seoGetMe = async (req, res) => {
    if (!req.user) return renderError(res, "Not authenticated", 401);
    return renderSuccess(res, req.user, "SEO profile retrieved");
};

/**
 * POST /api/seo/auth/logout
 * Revokes active token by incrementing token_version.
 */
export const seoLogout = async (req, res) => {
    try {
        if (req.user?.id) {
            await query("UPDATE admins SET token_version = COALESCE(token_version, 1) + 1 WHERE id = ?", [req.user.id]).catch(() => {});
            await recordAuthActivity({
                userId: req.user.id,
                email: req.user.email,
                role: req.user.role,
                action: "seo_logout",
                ip: req.ip,
            });
        }
        return renderSuccess(res, { loggedOut: true }, "Logged out and session revoked");
    } catch (error) {
        return renderError(res, error.message, 500);
    }
};

/**
 * POST /api/seo/auth/change-password
 */
export const seoChangePassword = async (req, res) => {
    try {
        const { currentPassword, newPassword } = req.body;
        if (!currentPassword || !newPassword || newPassword.length < 8) {
            return renderError(res, "New password must be at least 8 characters", 400);
        }

        const results = await query("SELECT password_hash FROM admins WHERE id = ? LIMIT 1", [req.user.id]);
        if (!results || results.length === 0) {
            return renderError(res, "Account not found", 404);
        }

        const isMatch = await bcrypt.compare(currentPassword, results[0].password_hash);
        if (!isMatch) {
            return renderError(res, "Current password is incorrect", 400);
        }

        const newHash = await bcrypt.hash(newPassword, 12);
        await query("UPDATE admins SET password_hash = ?, token_version = COALESCE(token_version, 1) + 1 WHERE id = ?", [newHash, req.user.id]);
        await recordAuthActivity({ userId: req.user.id, email: req.user.email, role: req.user.role, action: "seo_password_changed", ip: req.ip });

        return renderSuccess(res, { changed: true }, "Password updated. Please sign in again.");
    } catch (error) {
        return renderError(res, error.message, 500);
    }
};

/**
 * POST /api/seo/auth/forgot-password
 */
export const seoForgotPassword = async (req, res) => {
    try {
        let { email } = req.body;
        if (!email) return renderError(res, "Email is required", 400);
        email = validator.normalizeEmail(email.trim()) || email.trim();

        const rows = await query("SELECT id, email, status FROM admins WHERE email = ? LIMIT 1", [email]);
        if (rows && rows.length > 0 && rows[0].status !== "inactive") {
            const rawToken = crypto.randomBytes(32).toString("hex");
            const hashedToken = crypto.createHash("sha256").update(rawToken).digest("hex");
            const expires = new Date(Date.now() + 60 * 60_000);
            await query(
                "UPDATE admins SET password_reset_token = ?, password_reset_expires = ? WHERE id = ?",
                [hashedToken, expires, rows[0].id]
            );
            await recordAuthActivity({ userId: rows[0].id, email: rows[0].email, action: "seo_password_reset_requested", ip: req.ip });
        }

        return renderSuccess(
            res,
            { requested: true },
            "If an active account exists for that email, a password reset instruction has been generated. Contact your Super Admin if you need an immediate reset link."
        );
    } catch (error) {
        return renderError(res, error.message, 500);
    }
};

/**
 * POST /api/seo/auth/reset-password
 */
export const seoResetPassword = async (req, res) => {
    try {
        const { token, newPassword } = req.body;
        if (!token || !newPassword || newPassword.length < 8) {
            return renderError(res, "Valid reset token and password (min 8 chars) are required", 400);
        }

        const hashedToken = crypto.createHash("sha256").update(String(token).trim()).digest("hex");
        const rows = await query(
            "SELECT id, email, role FROM admins WHERE password_reset_token = ? AND password_reset_expires > NOW() LIMIT 1",
            [hashedToken]
        );

        if (!rows || rows.length === 0) {
            return renderError(res, "Invalid or expired password reset token", 400);
        }

        const newHash = await bcrypt.hash(newPassword, 12);
        await query(
            `UPDATE admins
             SET password_hash = ?, password_reset_token = NULL, password_reset_expires = NULL,
                 failed_login_attempts = 0, locked_until = NULL, token_version = COALESCE(token_version, 1) + 1
             WHERE id = ?`,
            [newHash, rows[0].id]
        );
        await recordAuthActivity({ userId: rows[0].id, email: rows[0].email, role: rows[0].role, action: "seo_password_reset_completed", ip: req.ip });

        return renderSuccess(res, { reset: true }, "Password has been reset successfully.");
    } catch (error) {
        return renderError(res, error.message, 500);
    }
};
