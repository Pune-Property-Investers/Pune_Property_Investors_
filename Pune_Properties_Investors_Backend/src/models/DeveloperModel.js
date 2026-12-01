import { query } from "../config/db.js";

function formatDeveloper(row) {
    if (!row) return null;
    return {
        id: row.id,
        name: row.name || "",
        slug: row.slug || (row.name ? row.name.toLowerCase().replace(/[^a-z0-9]+/g, "-") : String(row.id)),
        domain: row.domain || "",
        logoUrl: row.logo_url || row.logoUrl || (row.domain ? `https://www.google.com/s2/favicons?domain=${row.domain}&sz=128` : ""),
        website: row.website || (row.domain ? `https://${row.domain}` : ""),
        phone: row.phone || "+91 73981 74444",
        email: row.email || "",
        experienceYears: row.experience_years ?? (row.experienceYears ?? 10),
        totalProjects: row.total_projects ?? (row.totalProjects ?? 5),
        description: row.description || "",
        isActive: Boolean(row.is_active ?? true),
        displayOrder: row.display_order ?? (row.displayOrder ?? 0),
        createdAt: row.created_at,
        updatedAt: row.updated_at
    };
}

export const DeveloperModel = {
    async list(filters = {}) {
        let sql = "SELECT * FROM developers WHERE 1=1";
        const params = [];

        if (filters.isActive !== undefined) {
            sql += " AND is_active = ?";
            params.push(filters.isActive ? 1 : 0);
        } else if (!filters.all) {
            sql += " AND is_active = 1";
        }

        sql += " ORDER BY updated_at DESC, created_at DESC, id DESC";

        const rows = await query(sql, params);
        return (rows || []).map(formatDeveloper);
    },

    async getById(id) {
        if (!/^\d+$/.test(String(id))) {
            const rows = await query(
                "SELECT * FROM developers WHERE slug = ? OR LOWER(name) = LOWER(?)",
                [id, id]
            );
            return rows && rows.length > 0 ? formatDeveloper(rows[0]) : null;
        }
        const rows = await query("SELECT * FROM developers WHERE id = ?", [id]);
        return rows && rows.length > 0 ? formatDeveloper(rows[0]) : null;
    },

    async create(payload) {
        const slug = payload.slug || (payload.name || "developer").toLowerCase().replace(/[^a-z0-9]+/g, "-");
        const sql = `
            INSERT INTO developers (
                name, slug, domain, logo_url, website, phone, email,
                experience_years, total_projects, description, is_active, display_order
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `;
        const params = [
            payload.name,
            slug,
            payload.domain || null,
            payload.logoUrl || payload.logo_url || null,
            payload.website || null,
            payload.phone || "+91 73981 74444",
            payload.email || null,
            payload.experienceYears ?? (payload.experience_years ?? 10),
            payload.totalProjects ?? (payload.total_projects ?? 5),
            payload.description || null,
            payload.isActive !== undefined ? (payload.isActive ? 1 : 0) : 1,
            payload.displayOrder ?? (payload.display_order ?? 0)
        ];
        const res = await query(sql, params);
        return this.getById(res.insertId);
    },

    async update(id, payload) {
        const fields = [];
        const params = [];

        if (payload.name !== undefined) { fields.push("name = ?"); params.push(payload.name); }
        if (payload.slug !== undefined) { fields.push("slug = ?"); params.push(payload.slug); }
        if (payload.domain !== undefined) { fields.push("domain = ?"); params.push(payload.domain); }
        if (payload.logoUrl !== undefined || payload.logo_url !== undefined) {
            fields.push("logo_url = ?");
            params.push(payload.logoUrl || payload.logo_url);
        }
        if (payload.website !== undefined) { fields.push("website = ?"); params.push(payload.website); }
        if (payload.phone !== undefined) { fields.push("phone = ?"); params.push(payload.phone); }
        if (payload.email !== undefined) { fields.push("email = ?"); params.push(payload.email); }
        if (payload.experienceYears !== undefined || payload.experience_years !== undefined) {
            fields.push("experience_years = ?");
            params.push(payload.experienceYears ?? payload.experience_years);
        }
        if (payload.totalProjects !== undefined || payload.total_projects !== undefined) {
            fields.push("total_projects = ?");
            params.push(payload.totalProjects ?? payload.total_projects);
        }
        if (payload.description !== undefined) { fields.push("description = ?"); params.push(payload.description); }
        if (payload.isActive !== undefined) { fields.push("is_active = ?"); params.push(payload.isActive ? 1 : 0); }
        if (payload.displayOrder !== undefined) { fields.push("display_order = ?"); params.push(payload.displayOrder); }
        fields.push("updated_at = CURRENT_TIMESTAMP");

        if (fields.length > 0) {
            params.push(id);
            await query(`UPDATE developers SET ${fields.join(", ")} WHERE id = ?`, params);
        }
        return this.getById(id);
    },

    async delete(id) {
        await query("DELETE FROM developers WHERE id = ?", [id]);
        return true;
    }
};
