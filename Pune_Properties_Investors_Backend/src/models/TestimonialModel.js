import { query } from "../config/db.js";

function formatTestimonial(row) {
    if (!row) return null;
    return {
        id: row.id,
        name: row.name || "",
        role: row.role || "Homebuyer",
        location: row.location || "Pune",
        rating: Number(row.rating ?? 5),
        text: row.text || "",
        avatarUrl: row.avatar_url || row.avatarUrl || null,
        projectName: row.project_name || row.projectName || null,
        displayOrder: Number(row.display_order ?? 0),
        isActive: Boolean(row.is_active ?? true),
        createdAt: row.created_at,
        updatedAt: row.updated_at,
    };
}

export const TestimonialModel = {
    async list(filters = {}) {
        let sql = "SELECT * FROM testimonials WHERE 1=1";
        const params = [];

        if (filters.isActive !== undefined) {
            sql += " AND is_active = ?";
            params.push(filters.isActive ? 1 : 0);
        } else if (!filters.all) {
            sql += " AND is_active = 1";
        }

        sql += " ORDER BY updated_at DESC, created_at DESC, id DESC";

        const rows = await query(sql, params);
        return (rows || []).map(formatTestimonial);
    },

    async getById(id) {
        const rows = await query("SELECT * FROM testimonials WHERE id = ?", [id]);
        return rows && rows.length > 0 ? formatTestimonial(rows[0]) : null;
    },

    async create(payload) {
        const sql = `
            INSERT INTO testimonials (name, role, location, rating, text, avatar_url, project_name, display_order, is_active)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
        `;
        const params = [
            payload.name || "Customer",
            payload.role || "Homebuyer",
            payload.location || "Pune",
            Number(payload.rating ?? 5),
            payload.text || "",
            payload.avatarUrl || payload.avatar_url || null,
            payload.projectName || payload.project_name || null,
            Number(payload.displayOrder ?? 0),
            payload.isActive !== false ? 1 : 0,
        ];
        const result = await query(sql, params);
        return this.getById(result.insertId);
    },

    async update(id, payload) {
        const fields = [];
        const params = [];

        if (payload.name !== undefined) { fields.push("name = ?"); params.push(payload.name); }
        if (payload.role !== undefined) { fields.push("role = ?"); params.push(payload.role); }
        if (payload.location !== undefined) { fields.push("location = ?"); params.push(payload.location); }
        if (payload.rating !== undefined) { fields.push("rating = ?"); params.push(Number(payload.rating)); }
        if (payload.text !== undefined) { fields.push("text = ?"); params.push(payload.text); }
        if (payload.avatarUrl !== undefined || payload.avatar_url !== undefined) {
            fields.push("avatar_url = ?");
            params.push(payload.avatarUrl || payload.avatar_url);
        }
        if (payload.projectName !== undefined || payload.project_name !== undefined) {
            fields.push("project_name = ?");
            params.push(payload.projectName || payload.project_name);
        }
        if (payload.displayOrder !== undefined || payload.display_order !== undefined) {
            fields.push("display_order = ?");
            params.push(Number(payload.displayOrder ?? payload.display_order));
        }
        if (payload.isActive !== undefined || payload.is_active !== undefined) {
            fields.push("is_active = ?");
            params.push((payload.isActive ?? payload.is_active) ? 1 : 0);
        }
        fields.push("updated_at = CURRENT_TIMESTAMP");

        if (fields.length > 0) {
            params.push(id);
            await query(`UPDATE testimonials SET ${fields.join(", ")} WHERE id = ?`, params);
        }
        return this.getById(id);
    },

    async delete(id) {
        await query("DELETE FROM testimonials WHERE id = ?", [id]);
        return true;
    },
};
