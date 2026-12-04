import { query } from "../config/db.js";

function mapRowToFeaturedProperty(row) {
    if (!row) return null;

    let parsedSiteImages = [];
    if (typeof row.site_images === "string") {
        try {
            parsedSiteImages = JSON.parse(row.site_images);
        } catch (_) {
            parsedSiteImages = [];
        }
    } else if (Array.isArray(row.site_images)) {
        parsedSiteImages = row.site_images;
    }

    return {
        id: row.id,
        name: row.name,
        brandName: row.brand_name || row.brandName || "",
        location: row.location || "",
        localityName: row.locality_name || row.localityName || "",
        youtubeId: row.youtube_id || row.youtubeId || "",
        startSeconds: row.start_seconds ?? (row.startSeconds ?? 0),
        youtubeUrl: row.youtube_url || row.youtubeUrl || "",
        title: row.title || "",
        tagline: row.tagline || "",
        completion: row.completion || "Under Construction",
        completionSub: row.completion_sub || row.completionSub || "MahaRERA",
        configurations: row.configurations || "",
        configSub: row.config_sub || row.configSub || "",
        carpet: row.carpet || "",
        carpetSub: row.carpet_sub || row.carpetSub || "",
        price: row.price || "",
        priceSub: row.price_sub || row.priceSub || "Direct Price",
        badge: row.badge || "SAMPLE FLAT TOUR",
        whatsappNumber: row.whatsapp_number || row.whatsappNumber || "",
        slug: row.slug || row.property_slug || row.propertySlug || String(row.id),
        propertySlug: row.slug || row.property_slug || row.propertySlug || String(row.id),
        thumbnail: row.thumbnail_url || row.thumbnail || "",
        thumbnailUrl: row.thumbnail_url || row.thumbnail || "",
        siteImages: parsedSiteImages,
        displayOrder: row.display_order ?? (row.displayOrder ?? 0),
        isActive: Boolean(row.is_active ?? true),
        createdAt: row.created_at,
        updatedAt: row.updated_at
    };
}

export const FeaturedPropertyModel = {
    async list(filters = {}) {
        let sql = "SELECT * FROM featured_properties WHERE 1=1";
        const params = [];

        if (filters.isActive !== undefined) {
            sql += " AND is_active = ?";
            params.push(filters.isActive ? 1 : 0);
        } else {
            sql += " AND is_active = 1";
        }

        if (filters.locality) {
            sql += " AND (locality_name = ? OR location LIKE ?)";
            params.push(filters.locality, `%${filters.locality}%`);
        }
        if (filters.brand) {
            sql += " AND brand_name = ?";
            params.push(filters.brand);
        }

        sql += " ORDER BY updated_at DESC, created_at DESC, id DESC";

        const rows = await query(sql, params);
        return (rows || []).map(mapRowToFeaturedProperty);
    },

    async getById(idOrSlug) {
        const rows = await query(
            "SELECT * FROM featured_properties WHERE id = ? OR slug = ? LIMIT 1",
            [idOrSlug, idOrSlug]
        );
        return rows && rows.length > 0 ? mapRowToFeaturedProperty(rows[0]) : null;
    },

    async create(data) {
        const siteImagesJson = JSON.stringify(data.siteImages || []);
        const slug = data.slug || data.propertySlug || (data.name ? data.name.toLowerCase().replace(/[^a-z0-9]+/g, "-") : `fp-${Date.now()}`);
        const thumbnail = data.thumbnailUrl || data.thumbnail || "";

        const result = await query(
            `INSERT INTO featured_properties (
                slug, name, brand_name, location, locality_name,
                youtube_id, start_seconds, youtube_url, title, tagline,
                completion, completion_sub, configurations, config_sub,
                carpet, carpet_sub, price, price_sub, badge, whatsapp_number,
                thumbnail_url, site_images, display_order, is_active
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                slug,
                data.name,
                data.brandName || "",
                data.location || "",
                data.localityName || "",
                data.youtubeId || "",
                data.startSeconds || 0,
                data.youtubeUrl || "",
                data.title || "",
                data.tagline || "",
                data.completion || "Under Construction",
                data.completionSub || "MahaRERA",
                data.configurations || "",
                data.configSub || "",
                data.carpet || "",
                data.carpetSub || "",
                data.price || "",
                data.priceSub || "Direct Price",
                data.badge || "SAMPLE FLAT TOUR",
                String(data.whatsappNumber || data.whatsapp_number || "").trim(),
                thumbnail,
                siteImagesJson,
                data.displayOrder || 0,
                data.isActive !== undefined ? (data.isActive ? 1 : 0) : 1
            ]
        );
        return this.getById(result.insertId);
    },

    async update(id, data) {
        const fields = [];
        const params = [];

        if (data.name !== undefined) { fields.push("name = ?"); params.push(data.name); }
        if (data.brandName !== undefined) { fields.push("brand_name = ?"); params.push(data.brandName); }
        if (data.location !== undefined) { fields.push("location = ?"); params.push(data.location); }
        if (data.localityName !== undefined) { fields.push("locality_name = ?"); params.push(data.localityName); }
        if (data.youtubeId !== undefined) { fields.push("youtube_id = ?"); params.push(data.youtubeId); }
        if (data.startSeconds !== undefined) { fields.push("start_seconds = ?"); params.push(data.startSeconds); }
        if (data.youtubeUrl !== undefined) { fields.push("youtube_url = ?"); params.push(data.youtubeUrl); }
        if (data.title !== undefined) { fields.push("title = ?"); params.push(data.title); }
        if (data.tagline !== undefined) { fields.push("tagline = ?"); params.push(data.tagline); }
        if (data.completion !== undefined) { fields.push("completion = ?"); params.push(data.completion); }
        if (data.completionSub !== undefined) { fields.push("completion_sub = ?"); params.push(data.completionSub); }
        if (data.configurations !== undefined) { fields.push("configurations = ?"); params.push(data.configurations); }
        if (data.configSub !== undefined) { fields.push("config_sub = ?"); params.push(data.configSub); }
        if (data.carpet !== undefined) { fields.push("carpet = ?"); params.push(data.carpet); }
        if (data.carpetSub !== undefined) { fields.push("carpet_sub = ?"); params.push(data.carpetSub); }
        if (data.price !== undefined) { fields.push("price = ?"); params.push(data.price); }
        if (data.priceSub !== undefined) { fields.push("price_sub = ?"); params.push(data.priceSub); }
        if (data.badge !== undefined) { fields.push("badge = ?"); params.push(data.badge); }
        if (data.whatsappNumber !== undefined || data.whatsapp_number !== undefined) {
            fields.push("whatsapp_number = ?");
            params.push(String(data.whatsappNumber ?? data.whatsapp_number ?? "").trim());
        }
        if (data.slug !== undefined || data.propertySlug !== undefined) {
            fields.push("slug = ?");
            params.push(data.slug || data.propertySlug);
        }
        if (data.thumbnail !== undefined || data.thumbnailUrl !== undefined) {
            fields.push("thumbnail_url = ?");
            params.push(data.thumbnailUrl || data.thumbnail);
        }
        if (data.siteImages !== undefined) {
            fields.push("site_images = ?");
            params.push(JSON.stringify(data.siteImages));
        }
        if (data.displayOrder !== undefined) { fields.push("display_order = ?"); params.push(data.displayOrder); }
        if (data.isActive !== undefined) { fields.push("is_active = ?"); params.push(data.isActive ? 1 : 0); }
        fields.push("updated_at = CURRENT_TIMESTAMP");

        if (fields.length > 0) {
            params.push(id);
            await query(`UPDATE featured_properties SET ${fields.join(", ")} WHERE id = ?`, params);
        }
        return this.getById(id);
    },

    async delete(id) {
        await query("DELETE FROM featured_properties WHERE id = ?", [id]);
        return true;
    }
};
