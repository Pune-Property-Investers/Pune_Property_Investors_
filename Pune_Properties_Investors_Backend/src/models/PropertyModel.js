import { query } from "../config/db.js";
import { cache } from "../utils/cache.js";

function formatRow(row) {
    if (!row) return null;
    const parsedBhk = typeof row.bhk === "string" ? JSON.parse(row.bhk || "[]") : row.bhk || [];
    const numericPrice = Number(row.numeric_price || row.numericPrice || 0);
    const bedrooms = Array.isArray(parsedBhk) ? Number(parsedBhk[0]) || 0 : Number(parsedBhk) || 0;
    return {
        id: String(row.id),
        slug: row.slug,
        title: row.title,
        developer: row.developer,
        developerLogoSize: Number(row.developer_logo_size) || 100,
        projectName: row.developer,
        location: row.location,
        locality: row.locality,
        city: row.city,
        propertyCategory: row.property_category || row.propertyCategory,
        propertyType: row.property_type || row.propertyType,
        purpose: row.purpose,
        price: numericPrice > 0 ? numericPrice : row.price,
        priceLabel: row.price,
        numericPrice,
        bhk: Array.isArray(parsedBhk) && parsedBhk.length === 1 ? parsedBhk[0] : parsedBhk,
        bedrooms,
        area: row.area,
        status: row.status,
        possession: row.possession,
        isNewLaunch: Boolean(row.is_new_launch || row.isNewLaunch),
        isFeatured: Boolean(row.is_featured || row.isFeatured),
        featured: Boolean(row.is_featured || row.isFeatured),
        isTrending: Boolean(row.is_trending || row.isTrending),
        verified: Boolean(row.verified),
        badge: row.badge,
        image: row.image,
        cardImages: (() => {
            try {
                if (typeof row.card_images === "string") {
                    return row.card_images.startsWith("[") ? JSON.parse(row.card_images) : row.card_images.split(",").map((s) => s.trim()).filter(Boolean);
                }
                return Array.isArray(row.card_images) ? row.card_images : (row.image ? [row.image] : []);
            } catch {
                return row.image ? [row.image] : [];
            }
        })(),
        images: (() => {
            try {
                if (typeof row.images === "string") {
                    return row.images.startsWith("[") ? JSON.parse(row.images) : row.images.split(",").map((s) => s.trim()).filter(Boolean);
                }
                return Array.isArray(row.images) ? row.images : (row.image ? [row.image] : []);
            } catch {
                return row.image ? [row.image] : [];
            }
        })(),
        videoUrl: row.video_url || row.videoUrl,
        description: row.description,
        amenities: typeof row.amenities === "string" ? JSON.parse(row.amenities || "[]") : row.amenities || [],
        createdAt: row.created_at || row.createdAt
    };
}

export const PropertyModel = {
    async findAll() {
        return cache.getOrSet("properties:all", 60_000, async () => {
            const rows = await query("SELECT * FROM properties ORDER BY created_at DESC");
            return Array.isArray(rows) ? rows.map(formatRow) : [];
        });
    },

    async findBySlugOrId(identifier) {
        const rows = await query(
            "SELECT * FROM properties WHERE slug = ? OR id = ? LIMIT 1",
            [identifier, identifier]
        );
        return rows && rows.length > 0 ? formatRow(rows[0]) : null;
    },

    async create(propertyData) {
        const id = String(Date.now());
        await query(
            `INSERT INTO properties (
                id, slug, title, developer, developer_logo_size, location, locality, city,
                property_category, property_type, purpose, price, numeric_price,
                bhk, area, status, possession, is_new_launch, is_featured, is_trending,
                verified, badge, image, card_images, images, video_url, description, amenities
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                id,
                propertyData.slug || id,
                propertyData.title,
                propertyData.developer || "",
                Number(propertyData.developerLogoSize) || 100,
                propertyData.location || "",
                propertyData.locality || "",
                propertyData.city || "Pune",
                propertyData.propertyCategory || "residential",
                propertyData.propertyType || "Apartment",
                propertyData.purpose || "buy",
                propertyData.price || "",
                propertyData.numericPrice || 0,
                JSON.stringify(propertyData.bhk || []),
                propertyData.area || "",
                propertyData.status || "Under Construction",
                propertyData.possession || "",
                propertyData.isNewLaunch ? 1 : 0,
                propertyData.isFeatured ? 1 : 0,
                propertyData.isTrending ? 1 : 0,
                propertyData.verified ? 1 : 0,
                propertyData.badge || "",
                propertyData.image || "",
                JSON.stringify(propertyData.cardImages || []),
                JSON.stringify(propertyData.images || []),
                propertyData.videoUrl || "",
                propertyData.description || "",
                JSON.stringify(propertyData.amenities || [])
            ]
        );
        return this.findBySlugOrId(id);
    },

    async update(id, updateData) {
        const existing = await this.findBySlugOrId(id);
        if (!existing) return null;

        const merged = { ...existing, ...updateData };
        await query(
            `UPDATE properties SET
                title = ?, developer = ?, developer_logo_size = ?, location = ?, locality = ?, city = ?,
                property_category = ?, property_type = ?, purpose = ?, price = ?, numeric_price = ?,
                bhk = ?, area = ?, status = ?, possession = ?, is_new_launch = ?, is_featured = ?, is_trending = ?,
                verified = ?, badge = ?, image = ?, card_images = ?, images = ?, video_url = ?, description = ?, amenities = ?
            WHERE id = ?`,
            [
                merged.title,
                merged.developer || "",
                Number(merged.developerLogoSize) || 100,
                merged.location || "",
                merged.locality || "",
                merged.city || "Pune",
                merged.propertyCategory || "residential",
                merged.propertyType || "Apartment",
                merged.purpose || "buy",
                merged.price || "",
                merged.numericPrice || 0,
                JSON.stringify(merged.bhk || []),
                merged.area || "",
                merged.status || "Under Construction",
                merged.possession || "",
                merged.isNewLaunch ? 1 : 0,
                merged.isFeatured ? 1 : 0,
                merged.isTrending ? 1 : 0,
                merged.verified ? 1 : 0,
                merged.badge || "",
                merged.image || "",
                JSON.stringify(merged.cardImages || []),
                JSON.stringify(merged.images || []),
                merged.videoUrl || "",
                merged.description || "",
                JSON.stringify(merged.amenities || []),
                id
            ]
        );
        return this.findBySlugOrId(id);
    },

    async delete(id) {
        const result = await query("DELETE FROM properties WHERE id = ?", [id]);
        return Boolean(result && result.affectedRows > 0);
    }
};
