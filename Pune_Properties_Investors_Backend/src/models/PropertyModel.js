import { query } from "../config/db.js";
import { cache } from "../utils/cache.js";

let propertyColumnsEnsured = false;
async function ensurePropertyColumns() {
    if (propertyColumnsEnsured) return;
    const statements = [
        "ALTER TABLE properties ADD COLUMN developer_logo_size INT DEFAULT 100",
        "ALTER TABLE properties ADD COLUMN card_images LONGTEXT NULL",
        "ALTER TABLE properties ADD COLUMN floor_plans LONGTEXT NULL",
        "ALTER TABLE properties ADD COLUMN details_meta LONGTEXT NULL",
        "ALTER TABLE properties ADD COLUMN is_visible TINYINT(1) DEFAULT 1",
        "ALTER TABLE properties ADD COLUMN display_order INT DEFAULT 0",
    ];
    let allOk = true;
    for (const stmt of statements) {
        try {
            await query(stmt);
        } catch (err) {
            if (!/Duplicate column/i.test(err?.message || "")) {
                allOk = false;
            }
        }
    }
    if (allOk) {
        propertyColumnsEnsured = true;
    }
}

function parseJsonSafe(val, fallback) {
    if (!val) return fallback;
    if (typeof val === "object") return val;
    if (typeof val === "string") {
        try {
            return JSON.parse(val);
        } catch {
            return fallback;
        }
    }
    return fallback;
}

function parseStringOrJsonArray(val, fallback = []) {
    if (Array.isArray(val)) return val;
    if (typeof val === "string") {
        const trimmed = val.trim();
        if (!trimmed) return fallback;
        try {
            const parsed = JSON.parse(trimmed);
            return Array.isArray(parsed) ? parsed : [parsed];
        } catch {
            return trimmed.split(",").map((s) => s.trim()).filter(Boolean);
        }
    }
    return val ?? fallback;
}

function formatRow(row) {
    if (!row) return null;
    const parsedBhk = parseStringOrJsonArray(row.bhk, []);
    const numericPrice = Number(row.numeric_price || row.numericPrice || 0);
    const bedrooms = Array.isArray(parsedBhk) ? Number(parsedBhk[0]) || 0 : Number(parsedBhk) || 0;
    const meta = parseJsonSafe(row.details_meta, {});
    const floorPlans = parseJsonSafe(row.floor_plans, []);
    return {
        ...meta,
        id: String(row.id),
        slug: row.slug,
        title: row.title,
        developer: row.developer,
        developerLogoSize: Number(row.developer_logo_size) || 100,
        projectName: meta.projectName || row.developer,
        location: row.location,
        locality: row.locality,
        city: row.city,
        propertyCategory: row.property_category || row.propertyCategory,
        propertyType: row.property_type || row.propertyType,
        purpose: row.purpose,
        price: numericPrice > 0 ? numericPrice : row.price,
        priceLabel: meta.priceLabel || row.price,
        numericPrice,
        bhk: Array.isArray(parsedBhk) && parsedBhk.length === 1 ? parsedBhk[0] : parsedBhk,
        bedrooms: meta.bedrooms !== undefined ? Number(meta.bedrooms) : bedrooms,
        area: row.area,
        status: row.status,
        possession: row.possession,
        isNewLaunch: Boolean(row.is_new_launch || row.isNewLaunch),
        isFeatured: Boolean(row.is_featured || row.isFeatured),
        featured: Boolean(row.is_featured || row.isFeatured),
        isTrending: Boolean(row.is_trending || row.isTrending),
        isVisible: row.is_visible !== undefined && row.is_visible !== null
            ? Boolean(Number(row.is_visible))
            : (meta.isVisible !== undefined ? Boolean(meta.isVisible) : true),
        displayOrder: row.display_order !== undefined && row.display_order !== null
            ? (Number(row.display_order) || 0)
            : (Number(meta.displayOrder) || 0),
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
        amenities: parseStringOrJsonArray(row.amenities, []),
        floorPlans: Array.isArray(floorPlans) ? floorPlans : [],
        createdAt: row.created_at || row.createdAt
    };
}

function buildDetailsMeta(src = {}) {
    return {
        configuration: src.configuration || "",
        availableFlats: src.availableFlats || "",
        landArea: src.landArea || "",
        towersCount: src.towersCount || src.towers || "",
        towers: src.towers || src.towersCount || "",
        floorsCount: src.floorsCount || "",
        reraId: src.reraId || "",
        developerLogo: src.developerLogo || "",
        priceLabel: src.priceLabel || "",
        bedrooms: src.bedrooms !== undefined ? Number(src.bedrooms) : undefined,
        bathrooms: src.bathrooms !== undefined ? Number(src.bathrooms) : undefined,
        furnishing: src.furnishing || "",
        projectName: src.projectName || src.developer || "",
        cardImageAdjustments: Array.isArray(src.cardImageAdjustments) ? src.cardImageAdjustments : [],
        aboutPopupDetails: src.aboutPopupDetails || "",
        popupBhkDetails: src.popupBhkDetails || "",
        popupPriceDetails: src.popupPriceDetails || "",
        popupHighlights: src.popupHighlights || "",
        possessionDetails: src.possessionDetails || "",
        towersList: Array.isArray(src.towersList) ? src.towersList : [],
        popupFaqs: Array.isArray(src.popupFaqs) ? src.popupFaqs : [],
        isVisible: src.isVisible !== undefined ? Boolean(src.isVisible) : true,
        displayOrder: Number(src.displayOrder) || 0,
    };
}

export const PropertyModel = {
    async findAll() {
        await ensurePropertyColumns();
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
        await ensurePropertyColumns();
        const id = String(Date.now());
        const detailsMeta = buildDetailsMeta(propertyData);
        await query(
            `INSERT INTO properties (
                id, slug, title, developer, developer_logo_size, location, locality, city,
                property_category, property_type, purpose, price, numeric_price,
                bhk, area, status, possession, is_new_launch, is_featured, is_trending,
                is_visible, display_order,
                verified, badge, image, card_images, images, floor_plans, details_meta, video_url, description, amenities
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                id,
                propertyData.slug || id,
                propertyData.title || "Untitled Property",
                propertyData.developer || "",
                Number(propertyData.developerLogoSize) || 100,
                propertyData.location || "",
                propertyData.locality || "",
                propertyData.city || "Pune",
                propertyData.propertyCategory || "residential",
                propertyData.propertyType || "Apartment",
                propertyData.purpose || "buy",
                propertyData.price ?? "",
                Number(propertyData.numericPrice) || 0,
                JSON.stringify(propertyData.bhk ?? []),
                propertyData.area ?? "",
                propertyData.status || "Under Construction",
                propertyData.possession || "",
                propertyData.isNewLaunch ? 1 : 0,
                propertyData.isFeatured ? 1 : 0,
                propertyData.isTrending ? 1 : 0,
                propertyData.isVisible !== false ? 1 : 0,
                Number(propertyData.displayOrder) || 0,
                propertyData.verified ? 1 : 0,
                propertyData.badge || "",
                propertyData.image || "",
                JSON.stringify(Array.isArray(propertyData.cardImages) ? propertyData.cardImages : []),
                JSON.stringify(Array.isArray(propertyData.images) ? propertyData.images : []),
                JSON.stringify(Array.isArray(propertyData.floorPlans) ? propertyData.floorPlans : []),
                JSON.stringify(detailsMeta),
                propertyData.videoUrl || "",
                propertyData.description || "",
                JSON.stringify(Array.isArray(propertyData.amenities) ? propertyData.amenities : [])
            ]
        );
        cache.invalidate("properties:");
        return this.findBySlugOrId(id);
    },

    async update(id, updateData) {
        await ensurePropertyColumns();
        const existing = await this.findBySlugOrId(id);
        if (!existing) return null;

        const merged = { ...existing, ...updateData };
        const detailsMeta = buildDetailsMeta(merged);
        const params = [
            merged.title || existing.title || "Untitled Property",
            merged.developer || "",
            Number(merged.developerLogoSize) || 100,
            merged.location || "",
            merged.locality || "",
            merged.city || "Pune",
            merged.propertyCategory || "residential",
            merged.propertyType || "Apartment",
            merged.purpose || "buy",
            merged.price ?? "",
            Number(merged.numericPrice) || 0,
            JSON.stringify(merged.bhk ?? []),
            merged.area ?? "",
            merged.status || "Under Construction",
            merged.possession || "",
            merged.isNewLaunch ? 1 : 0,
            merged.isFeatured ? 1 : 0,
            merged.isTrending ? 1 : 0,
            merged.isVisible !== false ? 1 : 0,
            Number(merged.displayOrder) || 0,
            merged.verified ? 1 : 0,
            merged.badge || "",
            merged.image || "",
            JSON.stringify(Array.isArray(merged.cardImages) ? merged.cardImages : []),
            JSON.stringify(Array.isArray(merged.images) ? merged.images : []),
            JSON.stringify(Array.isArray(merged.floorPlans) ? merged.floorPlans : []),
            JSON.stringify(detailsMeta),
            merged.videoUrl || "",
            merged.description || "",
            JSON.stringify(Array.isArray(merged.amenities) ? merged.amenities : []),
            existing.id
        ];

        const updateSql = `UPDATE properties SET
            title = ?, developer = ?, developer_logo_size = ?, location = ?, locality = ?, city = ?,
            property_category = ?, property_type = ?, purpose = ?, price = ?, numeric_price = ?,
            bhk = ?, area = ?, status = ?, possession = ?, is_new_launch = ?, is_featured = ?, is_trending = ?,
            is_visible = ?, display_order = ?,
            verified = ?, badge = ?, image = ?, card_images = ?, images = ?, floor_plans = ?, details_meta = ?, video_url = ?, description = ?, amenities = ?
        WHERE id = ?`;

        try {
            await query(updateSql, params);
        } catch (err) {
            if (/Unknown column/i.test(err?.message || "")) {
                propertyColumnsEnsured = false;
                await ensurePropertyColumns();
                await query(updateSql, params);
            } else {
                throw err;
            }
        }
        cache.invalidate("properties:");
        return this.findBySlugOrId(existing.id);
    },

    async delete(id) {
        const result = await query("DELETE FROM properties WHERE id = ?", [id]);
        cache.invalidate("properties:");
        return Boolean(result && result.affectedRows > 0);
    }
};
