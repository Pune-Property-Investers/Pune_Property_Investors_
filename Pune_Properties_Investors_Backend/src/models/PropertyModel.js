import { query } from "../config/db.js";
import { cache } from "../utils/cache.js";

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
    const numeric = row.numeric_price ?? row.numericPrice;
    const numericPrice = numeric == null ? null : Number(numeric);
    const bedrooms = Array.isArray(parsedBhk) ? Number(parsedBhk[0]) || 0 : Number(parsedBhk) || 0;
    const meta = parseJsonSafe(row.details_meta, {}) ?? {};
    const floorPlans = parseJsonSafe(row.floor_plans, []);
    return {
        ...meta,
        id: String(row.id),
        slug: row.slug,
        title: row.title,
        developer: row.developer,
        developerLogoSize: Number(row.developer_logo_size) || 100,
        projectName: meta.projectName ?? "",
        location: row.location,
        locality: row.locality,
        city: row.city,
        propertyCategory: row.property_category || row.propertyCategory,
        propertyType: row.property_type || row.propertyType,
        purpose: row.purpose,
        price: numericPrice ?? row.price,
        priceLabel: meta.priceLabel ?? row.price,
        numericPrice,
        bhk: Array.isArray(parsedBhk) && parsedBhk.length === 1 ? parsedBhk[0] : parsedBhk,
        bedrooms: meta.bedrooms !== undefined ? Number(meta.bedrooms) : bedrooms,
        area: row.area,
        status: ["Published", "Draft"].includes(row.status) ? "" : row.status,
        publicationStatus: meta.publicationStatus ?? (row.status === "Draft" ? "Draft" : "Published"),
        possession: row.possession?.trim() ?? "",
        isNewLaunch: Boolean(Number(row.is_new_launch ?? row.isNewLaunch)),
        isFeatured: Boolean(Number(row.is_featured ?? row.isFeatured)),
        featured: Boolean(Number(row.is_featured ?? row.isFeatured)),
        isTrending: Boolean(Number(row.is_trending ?? row.isTrending)),
        isVisible: row.is_visible !== undefined && row.is_visible !== null
            ? Boolean(Number(row.is_visible))
            : (meta.isVisible !== undefined ? Boolean(meta.isVisible) : true),
        displayOrder: row.display_order !== undefined && row.display_order !== null
            ? (Number(row.display_order) || 0)
            : (Number(meta.displayOrder) || 0),
        verified: Boolean(Number(row.verified)),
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
        videoUrl: row.video_url ?? row.videoUrl,
        description: row.description,
        amenities: parseStringOrJsonArray(row.amenities, []),
        floorPlans: Array.isArray(floorPlans) ? floorPlans : [],
        createdAt: row.created_at || row.createdAt
    };
}

function buildDetailsMeta(src = {}) {
    return {
        configuration: src.configuration ?? "",
        availableFlats: src.availableFlats ?? "",
        landArea: src.landArea ?? "",
        towersCount: src.towersCount ?? src.towers ?? "",
        towers: src.towers ?? src.towersCount ?? "",
        floorsCount: src.floorsCount ?? "",
        reraId: src.reraId ?? "",
        developerLogo: src.developerLogo ?? "",
        priceLabel: src.priceLabel ?? "",
        bedrooms: src.bedrooms !== undefined ? Number(src.bedrooms) : undefined,
        bathrooms: src.bathrooms !== undefined ? Number(src.bathrooms) : undefined,
        furnishing: src.furnishing ?? "",
        projectName: src.projectName ?? "",
        areaUnit: src.areaUnit,
        brochureUrl: src.brochureUrl,
        googleMapUrl: src.googleMapUrl ?? "",
        publicationStatus: src.publicationStatus,
        cardImageAdjustments: Array.isArray(src.cardImageAdjustments) ? src.cardImageAdjustments : [],
        aboutPopupDetails: src.aboutPopupDetails ?? "",
        popupBhkDetails: src.popupBhkDetails ?? "",
        popupPriceDetails: src.popupPriceDetails ?? "",
        popupHighlights: src.popupHighlights ?? "",
        possessionDetails: src.possessionDetails ?? "",
        towersList: Array.isArray(src.towersList) ? src.towersList : [],
        popupFaqs: Array.isArray(src.popupFaqs) ? src.popupFaqs : [],
        isVisible: src.isVisible !== undefined ? Boolean(src.isVisible) : true,
        displayOrder: Number(src.displayOrder) || 0,
    };
}

async function expandGoogleMapShortUrl(rawUrl) {
    const trimmed = String(rawUrl || "").trim();
    if (!trimmed) return "";
    if (!/^https?:\/\/(maps\.app\.goo\.gl|goo\.gl\/maps|g\.co\/)/i.test(trimmed)) {
        return trimmed;
    }
    try {
        const res = await fetch(trimmed, {
            method: "GET",
            redirect: "follow",
            signal: AbortSignal.timeout(5000),
        });
        return res?.url || trimmed;
    } catch {
        return trimmed;
    }
}

export const PropertyModel = {
    async findAll() {
        // 30s short-TTL memory cache with instant invalidation on create/update/delete/restore
        return cache.getOrSet("properties:all", 30_000, async () => {
            const rows = await query("SELECT * FROM properties ORDER BY created_at DESC");
            return rows.map(formatRow);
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
        if (propertyData?.googleMapUrl) {
            propertyData.googleMapUrl = await expandGoogleMapShortUrl(propertyData.googleMapUrl);
        }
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
                propertyData.title,
                propertyData.developer || "",
                Number(propertyData.developerLogoSize) || 100,
                propertyData.location || "",
                propertyData.locality || "",
                propertyData.city ?? "",
                propertyData.propertyCategory || "residential",
                propertyData.propertyType ?? "",
                propertyData.purpose || "buy",
                propertyData.price ?? "",
                propertyData.numericPrice ?? null,
                JSON.stringify(propertyData.bhk ?? []),
                propertyData.area ?? "",
                propertyData.status ?? "",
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

    async update(id, patch) {
        // Only update supplied fields. A visibility toggle must not rewrite media,
        // formatted prices or another editor's metadata from an earlier read.
        const columns = {
            title: "title", developer: "developer", developerLogoSize: "developer_logo_size",
            location: "location", locality: "locality", city: "city", propertyCategory: "property_category",
            propertyType: "property_type", purpose: "purpose", price: "price", numericPrice: "numeric_price",
            bhk: "bhk", area: "area", status: "status", possession: "possession", isNewLaunch: "is_new_launch",
            isFeatured: "is_featured", isTrending: "is_trending", isVisible: "is_visible",
            displayOrder: "display_order", verified: "verified", badge: "badge", image: "image",
            cardImages: "card_images", images: "images", floorPlans: "floor_plans",
            videoUrl: "video_url", description: "description", amenities: "amenities",
        };
        const assignments = [];
        const values = [];
        for (const [field, column] of Object.entries(columns)) {
            const value = patch[field];
            if (value === undefined) continue;
            assignments.push(column + " = ?");
            values.push(Array.isArray(value) ? JSON.stringify(value) : value);
        }
        if (patch.googleMapUrl !== undefined) {
            patch.googleMapUrl = await expandGoogleMapShortUrl(patch.googleMapUrl);
        }
        const meta = {};
        for (const field of Object.keys(buildDetailsMeta())) {
            if (patch[field] !== undefined) meta[field] = patch[field];
        }
        if (Object.keys(meta).length) {
            assignments.push("details_meta = JSON_MERGE_PATCH(COALESCE(NULLIF(details_meta, ''), '{}'), ?)");
            values.push(JSON.stringify(meta));
        }
        if (assignments.length) {
            await query("UPDATE properties SET " + assignments.join(", ") + " WHERE id = ?", [...values, id]);
            cache.invalidate("properties:");
        }
        return this.findBySlugOrId(id);
    },

    async delete(id) {
        const result = await query("DELETE FROM properties WHERE id = ?", [id]);
        cache.invalidate("properties:");
        return Boolean(result && result.affectedRows > 0);
    }
};
