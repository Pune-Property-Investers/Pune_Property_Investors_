import { query } from "../config/db.js";

export const ProjectModel = {
    async list() {
        const rows = await query("SELECT * FROM projects ORDER BY created_at DESC");
        return Array.isArray(rows) ? rows : [];
    },

    async getById(id) {
        const rows = await query("SELECT * FROM projects WHERE id = ? OR slug = ? LIMIT 1", [id, id]);
        return rows && rows.length > 0 ? rows[0] : null;
    },

    async create(payload) {
        const id = String(payload.id || Date.now());
        const slug = payload.slug || (payload.name || "project").toLowerCase().replace(/\s+/g, "-");
        await query(
            `INSERT INTO projects (id, name, slug, developer, location, locality, price, status, publication_status, configurations, possession_date, featured, image, description)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                id,
                payload.name,
                slug,
                payload.developer || "",
                payload.location || "",
                payload.locality || "",
                payload.price || "",
                payload.status || "Under Construction",
                payload.publicationStatus || "Published",
                payload.configurations || "",
                payload.possessionDate || "",
                payload.featured ? 1 : 0,
                payload.image || "",
                payload.description || ""
            ]
        );
        return this.getById(id);
    },

    async update(id, payload) {
        const fieldMap = {
            name: "name",
            slug: "slug",
            developer: "developer",
            location: "location",
            locality: "locality",
            price: "price",
            status: "status",
            publicationStatus: "publication_status",
            configurations: "configurations",
            possessionDate: "possession_date",
            featured: "featured",
            image: "image",
            description: "description"
        };
        const updates = [];
        const values = [];
        for (const [key, col] of Object.entries(fieldMap)) {
            if (payload[key] !== undefined) {
                updates.push(`${col} = ?`);
                values.push(key === "featured" ? (payload[key] ? 1 : 0) : payload[key]);
            }
        }
        if (updates.length > 0) {
            values.push(id);
            await query(`UPDATE projects SET ${updates.join(", ")} WHERE id = ?`, values);
        }
        return this.getById(id);
    },

    async delete(id) {
        const res = await query("DELETE FROM projects WHERE id = ?", [id]);
        return Boolean(res && res.affectedRows > 0);
    }
};
