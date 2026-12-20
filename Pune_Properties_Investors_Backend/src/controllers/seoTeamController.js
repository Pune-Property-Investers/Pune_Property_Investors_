import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import validator from "validator";
import { query } from "../config/db.js";
import { renderSuccess, renderError } from "../views/responseView.js";
import { ALL_SEO_PERMISSIONS, resolveUserPermissions, SEO_ROLES } from "../config/seoPermissions.js";

const VALID_TEAM_ROLES = new Set([SEO_ROLES.SEO, SEO_ROLES.SEO_MANAGER, SEO_ROLES.SEO_EXECUTIVE]);

function sanitizeTeamMember(row) {
    const parsedPerms = typeof row.permissions === "string" ? JSON.parse(row.permissions || "null") : row.permissions;
    const parsedLocs = typeof row.assigned_locations === "string" ? JSON.parse(row.assigned_locations || "[]") : (row.assigned_locations || []);
    return {
        id: row.id,
        name: row.name,
        email: row.email,
        role: row.role,
        status: row.status || "active",
        assignedLocations: Array.isArray(parsedLocs) ? parsedLocs : [],
        dailyTarget: Number(row.daily_target || 5),
        permissions: resolveUserPermissions(row.role, parsedPerms),
        customPermissions: parsedPerms || {},
        lastLoginAt: row.last_login_at,
        createdAt: row.created_at,
        assignedTasksCount: Number(row.assigned_tasks_count || 0),
        completedTasksCount: Number(row.completed_tasks_count || 0),
        assignedPagesCount: Number(row.assigned_pages_count || 0),
    };
}

/**
 * GET /api/admin/seo-team
 */
export const listSeoTeam = async (req, res) => {
    try {
        const rows = await query(`
            SELECT a.id, a.name, a.email, a.role, a.status, a.permissions, a.assigned_locations,
                   a.daily_target, a.last_login_at, a.created_at,
                   (SELECT COUNT(*) FROM seo_tasks t WHERE t.assigned_to = a.id) AS assigned_tasks_count,
                   (SELECT COUNT(*) FROM seo_tasks t WHERE t.assigned_to = a.id AND t.status IN ('completed', 'published', 'approved')) AS completed_tasks_count,
                   (SELECT COUNT(*) FROM seo_pages p WHERE p.assigned_to = a.id) AS assigned_pages_count
            FROM admins a
            WHERE UPPER(REPLACE(TRIM(COALESCE(a.role, '')), ' ', '_')) NOT IN ('SUPER_ADMIN', 'ADMIN', 'SUPERADMIN')
            ORDER BY a.created_at DESC
        `);

        return renderSuccess(
            res,
            {
                members: (rows || []).map(sanitizeTeamMember),
                availablePermissions: ALL_SEO_PERMISSIONS,
            },
            "SEO team members retrieved"
        );
    } catch (error) {
        return renderError(res, error.message, 500);
    }
};

/**
 * POST /api/admin/seo-team
 */
export const createSeoMember = async (req, res) => {
    try {
        let { name, email, password, role = SEO_ROLES.SEO, permissions = null, assignedLocations = [], dailyTarget = 5 } = req.body;

        if (!name || !email || !password || password.length < 8) {
            return renderError(res, "Name, valid email, and password (min 8 characters) are required", 400);
        }

        email = validator.normalizeEmail(email.trim()) || email.trim();
        if (!validator.isEmail(email)) {
            return renderError(res, "Please provide a valid email address", 400);
        }

        if (!VALID_TEAM_ROLES.has(role)) {
            return renderError(res, "Invalid role specified", 400);
        }

        const existing = await query("SELECT id FROM admins WHERE email = ? LIMIT 1", [email]);
        if (existing && existing.length > 0) {
            return renderError(res, "An account with this email already exists", 409);
        }

        const passwordHash = await bcrypt.hash(password, 12);
        const result = await query(
            `INSERT INTO admins (name, email, password_hash, role, status, permissions, assigned_locations, daily_target, invited_by)
             VALUES (?, ?, ?, ?, 'active', ?, ?, ?, ?)`,
            [
                name.trim(),
                email,
                passwordHash,
                role,
                permissions ? JSON.stringify(permissions) : null,
                JSON.stringify(Array.isArray(assignedLocations) ? assignedLocations : []),
                Math.max(1, Number(dailyTarget || 5)),
                req.user.id,
            ]
        );

        await query(
            `INSERT INTO seo_activity_logs (user_id, user_email, user_role, action, resource_type, resource_id, details, ip_address)
             VALUES (?, ?, ?, 'seo_member_created', 'seo_team', ?, ?, ?)`,
            [req.user.id, req.user.email, req.user.role, String(result.insertId), JSON.stringify({ email, role }), req.ip]
        ).catch(() => {});

        const created = await query("SELECT * FROM admins WHERE id = ? LIMIT 1", [result.insertId]);
        return renderSuccess(res, sanitizeTeamMember(created[0]), "SEO team member created successfully", 201);
    } catch (error) {
        return renderError(res, error.message, 500);
    }
};

/**
 * PATCH /api/admin/seo-team/:id
 */
export const updateSeoMember = async (req, res) => {
    try {
        const memberId = Number(req.params.id);
        const { name, role, status, permissions, assignedLocations, dailyTarget } = req.body;

        const existingRows = await query("SELECT * FROM admins WHERE id = ? LIMIT 1", [memberId]);
        if (!existingRows || existingRows.length === 0) {
            return renderError(res, "Team member not found", 404);
        }

        const updates = [];
        const params = [];

        if (name !== undefined) { updates.push("name = ?"); params.push(String(name).trim()); }
        if (role !== undefined && VALID_TEAM_ROLES.has(role)) { updates.push("role = ?"); params.push(role); }
        if (status !== undefined && (status === "active" || status === "inactive")) {
            updates.push("status = ?");
            params.push(status);
            if (status === "inactive") {
                updates.push("token_version = COALESCE(token_version, 1) + 1");
            }
        }
        if (permissions !== undefined) { updates.push("permissions = ?"); params.push(permissions ? JSON.stringify(permissions) : null); }
        if (assignedLocations !== undefined) { updates.push("assigned_locations = ?"); params.push(JSON.stringify(Array.isArray(assignedLocations) ? assignedLocations : [])); }
        if (dailyTarget !== undefined) { updates.push("daily_target = ?"); params.push(Math.max(1, Number(dailyTarget || 5))); }

        if (updates.length > 0) {
            params.push(memberId);
            await query(`UPDATE admins SET ${updates.join(", ")} WHERE id = ?`, params);
        }

        await query(
            `INSERT INTO seo_activity_logs (user_id, user_email, user_role, action, resource_type, resource_id, details, ip_address)
             VALUES (?, ?, ?, 'seo_member_updated', 'seo_team', ?, ?, ?)`,
            [req.user.id, req.user.email, req.user.role, String(memberId), JSON.stringify({ role, status, dailyTarget }), req.ip]
        ).catch(() => {});

        const updated = await query("SELECT * FROM admins WHERE id = ? LIMIT 1", [memberId]);
        return renderSuccess(res, sanitizeTeamMember(updated[0]), "SEO team member updated");
    } catch (error) {
        return renderError(res, error.message, 500);
    }
};

/**
 * POST /api/admin/seo-team/:id/revoke-sessions
 */
export const revokeSeoMemberSessions = async (req, res) => {
    try {
        const memberId = Number(req.params.id);
        await query("UPDATE admins SET token_version = COALESCE(token_version, 1) + 1 WHERE id = ?", [memberId]);
        await query(
            `INSERT INTO seo_activity_logs (user_id, user_email, user_role, action, resource_type, resource_id, ip_address)
             VALUES (?, ?, ?, 'seo_sessions_revoked', 'seo_team', ?, ?)`,
            [req.user.id, req.user.email, req.user.role, String(memberId), req.ip]
        ).catch(() => {});
        return renderSuccess(res, { revoked: true }, "All active sessions revoked for this user");
    } catch (error) {
        return renderError(res, error.message, 500);
    }
};

/**
 * POST /api/admin/seo-team/:id/reset-password-token
 * Generates a one-time secure reset token for the SEO user (never exposes or returns a stored password).
 */
export const generateResetToken = async (req, res) => {
    try {
        const memberId = Number(req.params.id);
        const rows = await query("SELECT id, email FROM admins WHERE id = ? LIMIT 1", [memberId]);
        if (!rows || rows.length === 0) {
            return renderError(res, "Team member not found", 404);
        }

        const rawToken = crypto.randomBytes(24).toString("hex");
        const hashedToken = crypto.createHash("sha256").update(rawToken).digest("hex");
        const expires = new Date(Date.now() + 2 * 60 * 60_000);

        await query(
            "UPDATE admins SET password_reset_token = ?, password_reset_expires = ?, token_version = COALESCE(token_version, 1) + 1 WHERE id = ?",
            [hashedToken, expires, memberId]
        );

        return renderSuccess(
            res,
            {
                resetToken: rawToken,
                expiresAt: expires.toISOString(),
                resetPath: `/seo/login?resetToken=${rawToken}`,
            },
            "One-time password reset token generated (valid for 2 hours)"
        );
    } catch (error) {
        return renderError(res, error.message, 500);
    }
};
