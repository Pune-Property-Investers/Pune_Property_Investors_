import { query } from "../config/db.js";

function extractYtId(url, fallbackId = "") {
    if (!url) return fallbackId;
    const m = String(url).match(/(?:shorts\/|v=|youtu\.be\/|\/embed\/)([a-zA-Z0-9_-]{11})/);
    return m ? m[1] : fallbackId;
}

function mapRowToReel(row) {
    if (!row) return null;
    const ytId = row.youtube_id || extractYtId(row.youtube_url);
    const likesCount = row.likes_count || 0;
    const likesFormatted = likesCount >= 1000 ? `${(likesCount / 1000).toFixed(1)}K` : String(likesCount);

    return {
        id: row.id,
        slug: row.slug || String(row.id),
        title: row.title,
        displayTitle: row.display_title || row.title,
        duration: row.duration || "1:30",
        location: row.location || "",
        price: row.price || "",
        configurations: row.configurations || "",
        developer: row.developer || "",
        youtubeUrl: row.youtube_url || "",
        youtubeId: ytId,
        thumbnail: row.thumbnail_url || "",
        thumbnailUrl: row.thumbnail_url || "",
        likes: likesFormatted,
        likesCount: likesCount,
        description: row.description || "",
        isVisible: Boolean(row.is_visible ?? true),
        displayOrder: row.display_order ?? 0,
        propertyId: row.property_id || null,
        createdAt: row.created_at,
        updatedAt: row.updated_at
    };
}

export const PropertyShortModel = {
    async list(filters = {}) {
        let sql = "SELECT * FROM property_shorts WHERE 1=1";
        const params = [];

        if (filters.isVisible === "all" || filters.includeHidden === "true") {
            // Include both visible and hidden shorts (used by Admin ShortsManager)
        } else if (filters.isVisible !== undefined) {
            sql += " AND is_visible = ?";
            params.push(filters.isVisible === "false" || filters.isVisible === false || filters.isVisible === "0" ? 0 : 1);
        } else {
            sql += " AND is_visible = 1";
        }

        if (filters.developer) {
            sql += " AND developer = ?";
            params.push(filters.developer);
        }

        if (filters.location) {
            sql += " AND location LIKE ?";
            params.push(`%${filters.location}%`);
        }

        sql += " ORDER BY display_order ASC, updated_at DESC, created_at DESC, id DESC";

        const rows = await query(sql, params);
        return (rows || []).map(mapRowToReel);
    },

    async getById(idOrSlug) {
        const rows = await query(
            "SELECT * FROM property_shorts WHERE id = ? OR slug = ? LIMIT 1",
            [idOrSlug, idOrSlug]
        );
        return rows && rows.length > 0 ? mapRowToReel(rows[0]) : null;
    },

    async create(data) {
        const slug = data.slug || (data.title ? data.title.toLowerCase().replace(/[^a-z0-9]+/g, "-") : `short-${Date.now()}`);
        const ytId = data.youtubeId || extractYtId(data.youtubeUrl);
        const thumb = data.thumbnailUrl || data.thumbnail || "";

        const result = await query(
            `INSERT INTO property_shorts (
                slug, title, display_title, duration, location, price,
                configurations, developer, youtube_url, youtube_id,
                thumbnail_url, likes_count, description, is_visible, display_order, property_id
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                slug,
                data.title,
                data.displayTitle || data.title,
                data.duration || "1:30",
                data.location || "",
                data.price || "",
                data.configurations || "",
                data.developer || "",
                data.youtubeUrl || "",
                ytId,
                thumb,
                data.likesCount || 0,
                data.description || "",
                data.isVisible !== undefined ? (data.isVisible ? 1 : 0) : 1,
                data.displayOrder || 0,
                data.propertyId || null
            ]
        );
        return this.getById(result.insertId);
    },

    async update(id, data) {
        const fields = [];
        const params = [];

        if (data.slug !== undefined) { fields.push("slug = ?"); params.push(data.slug); }
        if (data.title !== undefined) { fields.push("title = ?"); params.push(data.title); }
        if (data.displayTitle !== undefined) { fields.push("display_title = ?"); params.push(data.displayTitle); }
        if (data.duration !== undefined) { fields.push("duration = ?"); params.push(data.duration); }
        if (data.location !== undefined) { fields.push("location = ?"); params.push(data.location); }
        if (data.price !== undefined) { fields.push("price = ?"); params.push(data.price); }
        if (data.configurations !== undefined) { fields.push("configurations = ?"); params.push(data.configurations); }
        if (data.developer !== undefined) { fields.push("developer = ?"); params.push(data.developer); }
        if (data.youtubeUrl !== undefined) {
            fields.push("youtube_url = ?");
            params.push(data.youtubeUrl);
            fields.push("youtube_id = ?");
            params.push(extractYtId(data.youtubeUrl, data.youtubeId));
        }
        if (data.youtubeId !== undefined && !data.youtubeUrl) {
            fields.push("youtube_id = ?");
            params.push(data.youtubeId);
        }
        if (data.thumbnail !== undefined || data.thumbnailUrl !== undefined) {
            fields.push("thumbnail_url = ?");
            params.push(data.thumbnailUrl || data.thumbnail);
        }
        if (data.likesCount !== undefined) { fields.push("likes_count = ?"); params.push(data.likesCount); }
        if (data.description !== undefined) { fields.push("description = ?"); params.push(data.description); }
        if (data.isVisible !== undefined) { fields.push("is_visible = ?"); params.push(data.isVisible ? 1 : 0); }
        if (data.displayOrder !== undefined) { fields.push("display_order = ?"); params.push(data.displayOrder); }
        if (data.propertyId !== undefined) { fields.push("property_id = ?"); params.push(data.propertyId); }
        fields.push("updated_at = CURRENT_TIMESTAMP");

        if (fields.length > 0) {
            params.push(id);
            await query(`UPDATE property_shorts SET ${fields.join(", ")} WHERE id = ?`, params);
        }
        return this.getById(id);
    },

    async delete(id) {
        await query("DELETE FROM property_shorts WHERE id = ?", [id]);
        return true;
    }
};
