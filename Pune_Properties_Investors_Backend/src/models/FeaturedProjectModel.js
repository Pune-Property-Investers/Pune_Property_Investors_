import { query } from "../config/db.js";

function mapRowToFeaturedProject(row) {
    if (!row) return null;

    let parsedAmenities = [];
    if (typeof row.amenities === "string") {
        try {
            parsedAmenities = JSON.parse(row.amenities);
        } catch (_) {
            parsedAmenities = [];
        }
    } else if (Array.isArray(row.amenities)) {
        parsedAmenities = row.amenities;
    }

    let parsedImageUrls = [];
    if (typeof row.image_urls === "string") {
        try {
            parsedImageUrls = JSON.parse(row.image_urls);
        } catch (_) {
            parsedImageUrls = [];
        }
    } else if (Array.isArray(row.image_urls)) {
        parsedImageUrls = row.image_urls;
    }

    const primaryImage = row.image_url || row.image || (parsedImageUrls[0] || "");

    return {
        id: row.id,
        slug: row.slug || String(row.id),
        name: row.name,
        developer: row.developer,
        logo: row.logo_url || row.logo || "",
        logoUrl: row.logo_url || row.logo || "",
        logoSize: Number(row.logo_size) || 100,
        domain: row.domain || "parasbuildtech.com",
        logoBrand: row.logo_brand || row.developer || "",
        logoSub: row.logo_sub || "",
        location: row.location,
        price: row.price,
        priceValue: row.numeric_price || 0,
        propertyType: row.property_type || "Residential",
        configuration: row.configuration || "",
        subtitle: row.subtitle || "",
        area: row.area || "",
        status: row.status || "Under Construction",
        possession: row.possession || "Under Construction",
        reraId: row.rera_id || "RERA Approved",
        image: primaryImage,
        imageUrls: parsedImageUrls.length > 0 ? parsedImageUrls : (primaryImage ? [primaryImage] : []),
        badge: row.badge || "Featured",
        description: row.description || "",
        amenities: parsedAmenities,
        displayOrder: row.display_order || row.id || 0,
        isActive: Boolean(row.is_active),
        createdAt: row.created_at,
        updatedAt: row.updated_at
    };
}

export const FeaturedProjectModel = {
    async list(filters = {}) {
        let sql = "SELECT * FROM featured_projects WHERE is_active = 1";
        const params = [];

        if (filters.status) {
            sql += " AND status = ?";
            params.push(filters.status);
        }
        if (filters.developer) {
            sql += " AND developer = ?";
            params.push(filters.developer);
        }

        sql += " ORDER BY updated_at DESC, created_at DESC, id DESC";

        const rows = await query(sql, params);
        return (rows || []).map(mapRowToFeaturedProject);
    },

    async getById(idOrSlug) {
        const rows = await query(
            "SELECT * FROM featured_projects WHERE id = ? OR slug = ? LIMIT 1",
            [idOrSlug, idOrSlug]
        );
        return rows && rows.length > 0 ? mapRowToFeaturedProject(rows[0]) : null;
    },

    async create(payload) {
        const slug =
            payload.slug ||
            (payload.name || "")
                .toLowerCase()
                .trim()
                .replace(/[^a-z0-9]+/g, "-")
                .replace(/^-+|-+$/g, "");

        const imageUrlsInput = Array.isArray(payload.imageUrls)
            ? payload.imageUrls
            : Array.isArray(payload.image_urls)
                ? payload.image_urls
                : (payload.image || payload.imageUrl ? [payload.image || payload.imageUrl] : []);

        const parsedLogoSize = Number(payload.logoSize ?? payload.logo_size);
        const safeLogoSize = Number.isFinite(parsedLogoSize)
            ? Math.min(180, Math.max(50, Math.round(parsedLogoSize)))
            : 100;

        const res = await query(
            `INSERT INTO featured_projects (
                slug, name, developer, logo_url, logo_size, domain, logo_brand, logo_sub,
                location, price, numeric_price, property_type, configuration,
                subtitle, area, status, possession, rera_id, image_url, image_urls,
                badge, description, amenities, display_order, is_active
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                slug,
                payload.name || "New Featured Project",
                payload.developer || "Prime Developer",
                payload.logo || payload.logoUrl || "",
                safeLogoSize,
                payload.domain || "punepropertyinvestor.com",
                payload.logoBrand || payload.developer || "",
                payload.logoSub || "",
                payload.location || "Pune",
                payload.price || "Price on Request",
                Number(payload.priceValue || payload.numericPrice) || 0,
                payload.propertyType || "Residential",
                payload.configuration || "2 & 3 BHK",
                payload.subtitle || "",
                payload.area || "",
                payload.status || "Under Construction",
                payload.possession || "Under Construction",
                payload.reraId || "RERA Approved",
                payload.image || payload.imageUrl || imageUrlsInput[0] || "",
                JSON.stringify(imageUrlsInput),
                payload.badge || "Featured",
                payload.description || "",
                JSON.stringify(Array.isArray(payload.amenities) ? payload.amenities : []),
                Number(payload.displayOrder) || 0,
                payload.isActive !== undefined ? (payload.isActive ? 1 : 0) : 1
            ]
        );
        return this.getById(res.insertId);
    },

    async update(id, payload) {
        const imageUrlsVal = Array.isArray(payload.imageUrls)
            ? JSON.stringify(payload.imageUrls)
            : Array.isArray(payload.image_urls)
                ? JSON.stringify(payload.image_urls)
                : null;

        const rawLogoSize = payload.logoSize ?? payload.logo_size;
        const safeLogoSize =
            rawLogoSize !== undefined && rawLogoSize !== null && rawLogoSize !== ""
                ? Math.min(180, Math.max(50, Math.round(Number(rawLogoSize) || 100)))
                : null;

        await query(
            `UPDATE featured_projects SET
                name = COALESCE(?, name),
                developer = COALESCE(?, developer),
                logo_url = COALESCE(?, logo_url),
                logo_size = COALESCE(?, logo_size),
                domain = COALESCE(?, domain),
                location = COALESCE(?, location),
                price = COALESCE(?, price),
                numeric_price = COALESCE(?, numeric_price),
                property_type = COALESCE(?, property_type),
                configuration = COALESCE(?, configuration),
                subtitle = COALESCE(?, subtitle),
                area = COALESCE(?, area),
                status = COALESCE(?, status),
                possession = COALESCE(?, possession),
                rera_id = COALESCE(?, rera_id),
                image_url = COALESCE(?, image_url),
                image_urls = COALESCE(?, image_urls),
                badge = COALESCE(?, badge),
                description = COALESCE(?, description),
                amenities = COALESCE(?, amenities),
                display_order = COALESCE(?, display_order),
                is_active = COALESCE(?, is_active),
                updated_at = CURRENT_TIMESTAMP
            WHERE id = ?`,
            [
                payload.name ?? null,
                payload.developer ?? null,
                (payload.logo || payload.logoUrl) ?? null,
                safeLogoSize,
                payload.domain ?? null,
                payload.location ?? null,
                payload.price ?? null,
                (payload.priceValue !== undefined || payload.numericPrice !== undefined)
                    ? Number(payload.priceValue || payload.numericPrice)
                    : null,
                payload.propertyType ?? null,
                payload.configuration ?? null,
                payload.subtitle ?? null,
                payload.area ?? null,
                payload.status ?? null,
                payload.possession ?? null,
                payload.reraId ?? null,
                (payload.image || payload.imageUrl) ?? null,
                imageUrlsVal,
                payload.badge ?? null,
                payload.description ?? null,
                payload.amenities ? JSON.stringify(payload.amenities) : null,
                payload.displayOrder !== undefined ? Number(payload.displayOrder) : null,
                payload.isActive !== undefined ? (payload.isActive ? 1 : 0) : null,
                id
            ]
        );
        return this.getById(id);
    },

    async delete(id) {
        const res = await query("DELETE FROM featured_projects WHERE id = ?", [id]);
        return Boolean(res && res.affectedRows > 0);
    }
};
