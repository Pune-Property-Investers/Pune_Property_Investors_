import { query } from "../config/db.js";

function formatWorkflowStep(row) {
    if (!row) return null;
    return {
        id: row.id,
        stepNumber: row.step_number ?? (row.stepNumber ?? row.id),
        title: row.title || "",
        description: row.description || "",
        iconName: row.icon_name || row.iconName || "MapPin",
        isActive: Boolean(row.is_active ?? true),
        displayOrder: row.display_order ?? (row.displayOrder ?? 0),
        createdAt: row.created_at,
        updatedAt: row.updated_at
    };
}

export const WorkflowModel = {
    async list(filters = {}) {
        let sql = "SELECT * FROM workflow_steps WHERE 1=1";
        const params = [];

        if (filters.isActive !== undefined) {
            sql += " AND is_active = ?";
            params.push(filters.isActive ? 1 : 0);
        } else if (!filters.all) {
            sql += " AND is_active = 1";
        }

        sql += " ORDER BY step_number ASC, display_order ASC, id ASC";

        const rows = await query(sql, params);
        return (rows || []).map(formatWorkflowStep);
    },

    async getById(id) {
        const rows = await query("SELECT * FROM workflow_steps WHERE id = ?", [id]);
        return rows && rows.length > 0 ? formatWorkflowStep(rows[0]) : null;
    },

    async create(payload) {
        const sql = `
            INSERT INTO workflow_steps (
                step_number, title, description, icon_name, is_active, display_order
            ) VALUES (?, ?, ?, ?, ?, ?)
        `;
        const params = [
            payload.stepNumber ?? (payload.step_number ?? 1),
            payload.title,
            payload.description || "",
            payload.iconName || payload.icon_name || "MapPin",
            payload.isActive !== undefined ? (payload.isActive ? 1 : 0) : 1,
            payload.displayOrder ?? (payload.display_order ?? 0)
        ];
        const res = await query(sql, params);
        return this.getById(res.insertId);
    },

    async update(id, payload) {
        const fields = [];
        const params = [];

        if (payload.stepNumber !== undefined || payload.step_number !== undefined) {
            fields.push("step_number = ?");
            params.push(payload.stepNumber ?? payload.step_number);
        }
        if (payload.title !== undefined) { fields.push("title = ?"); params.push(payload.title); }
        if (payload.description !== undefined) { fields.push("description = ?"); params.push(payload.description); }
        if (payload.iconName !== undefined || payload.icon_name !== undefined) {
            fields.push("icon_name = ?");
            params.push(payload.iconName || payload.icon_name);
        }
        if (payload.isActive !== undefined) { fields.push("is_active = ?"); params.push(payload.isActive ? 1 : 0); }
        if (payload.displayOrder !== undefined) { fields.push("display_order = ?"); params.push(payload.displayOrder); }
        fields.push("updated_at = CURRENT_TIMESTAMP");

        if (fields.length > 0) {
            params.push(id);
            await query(`UPDATE workflow_steps SET ${fields.join(", ")} WHERE id = ?`, params);
        }
        return this.getById(id);
    },

    async delete(id) {
        await query("DELETE FROM workflow_steps WHERE id = ?", [id]);
        return true;
    }
};
