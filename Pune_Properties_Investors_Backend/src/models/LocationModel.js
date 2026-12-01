import { query } from "../config/db.js";

function mapRowToLocality(row) {
    if (!row) return null;
    return {
        id: row.id,
        slug: row.slug || String(row.id),
        name: row.name,
        zone: row.zone || "West Pune",
        subtitle: row.subtitle || row.description || "",
        description: row.description || row.subtitle || "",
        avgRate: row.avg_rate || (row.avg_price_per_sqft ? `₹${row.avg_price_per_sqft.toLocaleString("en-IN")} / sq.ft` : "₹8,500 / sq.ft"),
        numericAvgRate: row.numeric_avg_rate || row.avg_price_per_sqft || 0,
        listingsCount: "Verified",
        image: row.image_url || row.image || "",
        searchLocation: row.search_location || row.name,
        isFeatured: Boolean(row.is_featured),
        displayOrder: row.display_order || row.id || 0,
        createdAt: row.created_at,
        updatedAt: row.updated_at
    };
}

export const LocationModel = {
    async list(filters = {}) {
        let sql = "SELECT * FROM localities";
        const conditions = [];
        const params = [];

        if (filters.zone) {
            conditions.push("zone = ?");
            params.push(filters.zone);
        }
        if (filters.isFeatured !== undefined) {
            conditions.push("is_featured = ?");
            params.push(filters.isFeatured ? 1 : 0);
        }

        if (conditions.length > 0) {
            sql += " WHERE " + conditions.join(" AND ");
        }
        sql += " ORDER BY updated_at DESC, created_at DESC, id DESC";

        const rows = await query(sql, params);
        return (rows || []).map(mapRowToLocality);
    },

    async getById(idOrSlug) {
        const rows = await query(
            "SELECT * FROM localities WHERE id = ? OR slug = ? LIMIT 1",
            [idOrSlug, idOrSlug]
        );
        return rows && rows.length > 0 ? mapRowToLocality(rows[0]) : null;
    },

    async create(payload) {
        const slug =
            payload.slug ||
            (payload.name || "")
                .toLowerCase()
                .trim()
                .replace(/[^a-z0-9]+/g, "-")
                .replace(/^-+|-+$/g, "");

        const res = await query(
            `INSERT INTO localities (
                slug, name, zone, subtitle, description,
                avg_rate, numeric_avg_rate, image_url, search_location,
                is_featured, display_order
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                slug,
                payload.name || "Unnamed Locality",
                payload.zone || "West Pune",
                payload.subtitle || "",
                payload.description || "",
                payload.avgRate || "₹8,500 / sq.ft",
                Number(payload.numericAvgRate) || 8500,
                payload.image || payload.image_url || "",
                payload.searchLocation || payload.name || "Pune",
                payload.isFeatured ? 1 : 0,
                Number(payload.displayOrder) || 0
            ]
        );
        return this.getById(res.insertId);
    },

    async update(id, payload) {
        await query(
            `UPDATE localities SET
                name = COALESCE(?, name),
                zone = COALESCE(?, zone),
                subtitle = COALESCE(?, subtitle),
                description = COALESCE(?, description),
                avg_rate = COALESCE(?, avg_rate),
                numeric_avg_rate = COALESCE(?, numeric_avg_rate),
                image_url = COALESCE(?, image_url),
                search_location = COALESCE(?, search_location),
                is_featured = COALESCE(?, is_featured),
                display_order = COALESCE(?, display_order),
                updated_at = CURRENT_TIMESTAMP
            WHERE id = ?`,
            [
                payload.name ?? null,
                payload.zone ?? null,
                payload.subtitle ?? null,
                payload.description ?? null,
                payload.avgRate ?? null,
                payload.numericAvgRate !== undefined ? Number(payload.numericAvgRate) : null,
                payload.image ?? payload.image_url ?? null,
                payload.searchLocation ?? null,
                payload.isFeatured !== undefined ? (payload.isFeatured ? 1 : 0) : (payload.featured !== undefined ? (payload.featured ? 1 : 0) : null),
                payload.displayOrder !== undefined ? Number(payload.displayOrder) : null,
                id
            ]
        );
        return this.getById(id);
    },

    async delete(id) {
        const res = await query("DELETE FROM localities WHERE id = ?", [id]);
        return Boolean(res && res.affectedRows > 0);
    }
};
