import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import validator from "validator";
import { query } from "../config/db.js";
import { JWT_SECRET } from "../middlewares/authMiddleware.js";
import { renderSuccess, renderError } from "../views/responseView.js";
import { SEO_ROLES } from "../config/seoPermissions.js";

const MAX_FAILED_ATTEMPTS = 5;
const LOCK_DURATION_MINUTES = 15;

/**
 * POST /api/auth/login
 * Validates credentials for Main Admin Panel (SUPER_ADMIN / ADMIN only).
 * SEO_MANAGER and SEO_EXECUTIVE are strictly rejected here and must use /seo/login.
 */
export const login = async (req, res) => {
    try {
        let { email, password } = req.body;

        if (!email || !password) {
            return renderError(res, "Email and password are required", 400);
        }

        email = validator.normalizeEmail(email.trim()) || email.trim();

        const results = await query(
            "SELECT id, name, email, password_hash, role, status, token_version, failed_login_attempts, locked_until FROM admins WHERE email = ? LIMIT 1",
            [email]
        );

        const adminUser = results && results.length > 0 ? results[0] : null;
        if (!adminUser) {
            return renderError(res, "Invalid email or password", 401);
        }

        if (adminUser.status === "inactive") {
            return renderError(res, "Your account has been deactivated. Contact Super Admin.", 403);
        }

        if (adminUser.locked_until && new Date(adminUser.locked_until) > new Date()) {
            return renderError(res, "Account temporarily locked due to multiple failed login attempts. Try again later.", 429);
        }

        if (adminUser.role !== SEO_ROLES.ADMIN && adminUser.role !== SEO_ROLES.SUPER_ADMIN) {
            return renderError(res, "SEO team members must sign in via the dedicated SEO Workspace (/seo/login).", 403);
        }

        const isMatch = await bcrypt.compare(password, adminUser.password_hash);
        if (!isMatch) {
            const attempts = Number(adminUser.failed_login_attempts || 0) + 1;
            const lockUntil = attempts >= MAX_FAILED_ATTEMPTS
                ? new Date(Date.now() + LOCK_DURATION_MINUTES * 60_000)
                : null;
            await query(
                "UPDATE admins SET failed_login_attempts = ?, locked_until = ? WHERE id = ?",
                [attempts, lockUntil, adminUser.id]
            ).catch(() => {});
            return renderError(res, "Invalid email or password", 401);
        }

        await query(
            "UPDATE admins SET failed_login_attempts = 0, locked_until = NULL, last_login_at = CURRENT_TIMESTAMP WHERE id = ?",
            [adminUser.id]
        ).catch(() => {});

        const token = jwt.sign(
            {
                id: adminUser.id,
                email: adminUser.email,
                name: adminUser.name,
                role: adminUser.role,
                scope: "admin",
                tokenVersion: Number(adminUser.token_version || 1),
            },
            JWT_SECRET,
            { expiresIn: "24h" }
        );

        return renderSuccess(
            res,
            {
                token,
                user: {
                    id: adminUser.id,
                    name: adminUser.name,
                    email: adminUser.email,
                    role: adminUser.role,
                    scope: "admin",
                }
            },
            "Authentication successful"
        );
    } catch (error) {
        console.error("Login controller error:", error);
        return renderError(res, "Internal authentication failure", 500);
    }
};

/**
 * GET /api/auth/me
 */
export const getMe = async (req, res) => {
    try {
        if (!req.user) {
            return renderError(res, "Not authenticated", 401);
        }
        return renderSuccess(res, req.user, "Admin profile retrieved");
    } catch (error) {
        return renderError(res, error.message, 500);
    }
};

/**
 * POST /api/auth/change-password
 */
export const changePassword = async (req, res) => {
    try {
        const { currentPassword, newPassword } = req.body;
        const adminId = req.user.id;

        if (!currentPassword || !newPassword || newPassword.length < 8) {
            return renderError(res, "New password must be at least 8 characters", 400);
        }

        const results = await query(
            "SELECT password_hash FROM admins WHERE id = ? LIMIT 1",
            [adminId]
        );

        if (!results || results.length === 0) {
            return renderError(res, "Admin account not found", 404);
        }

        const isMatch = await bcrypt.compare(currentPassword, results[0].password_hash);
        if (!isMatch) {
            return renderError(res, "Current password does not match", 400);
        }

        const newHash = await bcrypt.hash(newPassword, 12);
        await query("UPDATE admins SET password_hash = ?, token_version = COALESCE(token_version, 1) + 1 WHERE id = ?", [newHash, adminId]);

        return renderSuccess(res, { success: true }, "Password changed successfully");
    } catch (error) {
        return renderError(res, error.message, 500);
    }
};
