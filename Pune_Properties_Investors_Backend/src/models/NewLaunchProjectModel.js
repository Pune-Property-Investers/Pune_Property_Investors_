import { query } from "../config/db.js";

function parseJsonField(val) {
    if (!val) return [];
    if (Array.isArray(val)) return val;
    if (typeof val === "string") {
        try {
            return JSON.parse(val);
        } catch (_) {
            return [];
        }
    }
    return [];
}

function mapRowToNewLaunch(row) {
    if (!row) return null;
    const gallery = parseJsonField(row.gallery);
    const images = gallery.length > 0 ? gallery : (row.image_url ? [row.image_url] : []);
    const mobileGallery = parseJsonField(row.mobile_gallery);

    return {
        id: row.id,
        slug: row.slug || String(row.id),
        name: row.name,
        title: row.name,
        developer: row.developer,
        developerLogo: row.developer_logo || "",
        developerLogoSize: Number(row.developer_logo_size) || 125,
        location: row.location,
        areaLocality: row.area_locality || "",
        type: row.property_type || "",
        propertyType: row.property_type || "",
        typeBadge: row.badge || "",
        configuration: row.configuration || "",
        area: row.area || "",
        price: row.price,
        numericPrice: row.numeric_price || 0,
        rate: row.emi || "",
        emi: row.emi || "",
        offer: row.offer || "",
        status: row.status || "",
        badge: row.badge || "",
        possession: row.possession || "",
        rera: row.rera_number || "",
        reraNumber: row.rera_number || "",
        towers: row.towers || "",
        totalUnits: row.total_units || "",
        image: row.image_url || row.image || "",
        imageUrl: row.image_url || row.image || "",
        images: images,
        gallery: gallery,
        imageAdjustments: parseJsonField(row.image_adjustments),
        mobileImages: mobileGallery,
        mobileGallery: mobileGallery,
        mobileImageAdjustments: parseJsonField(row.mobile_image_adjustments),
        highlights: parseJsonField(row.highlights),
        description: row.description || "",
        isFeatured: Boolean(row.is_active),
        link: `/properties/${row.slug || row.id}`,
        displayOrder: row.display_order || row.id || 0,
        isActive: Boolean(row.is_active),
        createdAt: row.created_at,
        updatedAt: row.updated_at
    };
}

export const NewLaunchProjectModel = {
    async list(filters = {}) {
        let sql = "SELECT * FROM new_launch_projects WHERE is_active = 1";
        const params = [];

        if (filters.locality) {
            sql += " AND area_locality = ?";
            params.push(filters.locality);
        }
        if (filters.developer) {
            sql += " AND developer = ?";
            params.push(filters.developer);
        }

        sql += " ORDER BY updated_at DESC, created_at DESC, id DESC";

        const rows = await query(sql, params);
        return Array.isArray(rows) ? rows.map(mapRowToNewLaunch) : [];
    },

    async getById(idOrSlug) {
        const rows = await query(
            "SELECT * FROM new_launch_projects WHERE id = ? OR slug = ? LIMIT 1",
            [idOrSlug, idOrSlug]
        );
        return rows && rows.length > 0 ? mapRowToNewLaunch(rows[0]) : null;
    },

    async create(payload) {
        const slug =
            payload.slug ||
            (payload.name || "")
                .toLowerCase()
                .trim()
                .replace(/[^a-z0-9]+/g, "-")
                .replace(/^-+|-+$/g, "");

        const parsedLogoSize = Number(payload.developerLogoSize ?? payload.developer_logo_size);
        const safeLogoSize = Number.isFinite(parsedLogoSize)
            ? Math.min(250, Math.max(50, Math.round(parsedLogoSize)))
            : 125;

        const res = await query(
            `INSERT INTO new_launch_projects (
                slug, name, developer, developer_logo, developer_logo_size, location, area_locality,
                property_type, configuration, area, price, numeric_price, emi,
                offer, status, badge, possession, rera_number, towers, total_units,
                image_url, gallery, image_adjustments, mobile_gallery, mobile_image_adjustments, highlights, description, display_order, is_active
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                slug,
                payload.name || "",
                payload.developer || "",
                payload.developerLogo || "",
                safeLogoSize,
                payload.location || "",
                payload.areaLocality || payload.locality || "",
                payload.type || payload.propertyType || "",
                payload.configuration || "",
                payload.area || "",
                payload.price ?? "",
                Number(payload.numericPrice || payload.priceValue) || 0,
                payload.emi || "",
                payload.offer || "",
                payload.status || "",
                payload.badge || "",
                payload.possession || "",
                payload.rera || payload.reraNumber || "",
                payload.towers || "",
                payload.totalUnits || "",
                payload.image || payload.imageUrl || "",
                JSON.stringify(Array.isArray(payload.gallery) ? payload.gallery : []),
                JSON.stringify(Array.isArray(payload.imageAdjustments) ? payload.imageAdjustments : []),
                JSON.stringify(Array.isArray(payload.mobileGallery) ? payload.mobileGallery : []),
                JSON.stringify(Array.isArray(payload.mobileImageAdjustments) ? payload.mobileImageAdjustments : []),
                JSON.stringify(Array.isArray(payload.highlights) ? payload.highlights : []),
                payload.description || "",
                Number(payload.displayOrder) || 0,
                payload.isActive !== undefined ? (payload.isActive ? 1 : 0) : 1
            ]
        );
        return this.getById(res.insertId);
    },

    async update(id, payload) {
        const rawLogoSize = payload.developerLogoSize ?? payload.developer_logo_size;
        const safeLogoSize =
            rawLogoSize !== undefined && rawLogoSize !== null && rawLogoSize !== ""
                ? Math.min(250, Math.max(50, Math.round(Number(rawLogoSize) || 125)))
                : null;

        await query(
            `UPDATE new_launch_projects SET
                slug = COALESCE(?, slug),
                name = COALESCE(?, name),
                developer = COALESCE(?, developer),
                developer_logo = COALESCE(?, developer_logo),
                developer_logo_size = COALESCE(?, developer_logo_size),
                location = COALESCE(?, location),
                area_locality = COALESCE(?, area_locality),
                property_type = COALESCE(?, property_type),
                configuration = COALESCE(?, configuration),
                area = COALESCE(?, area),
                price = COALESCE(?, price),
                numeric_price = COALESCE(?, numeric_price),
                emi = COALESCE(?, emi),
                offer = COALESCE(?, offer),
                status = COALESCE(?, status),
                badge = COALESCE(?, badge),
                possession = COALESCE(?, possession),
                rera_number = COALESCE(?, rera_number),
                towers = COALESCE(?, towers),
                total_units = COALESCE(?, total_units),
                image_url = COALESCE(?, image_url),
                gallery = COALESCE(?, gallery),
                image_adjustments = COALESCE(?, image_adjustments),
                mobile_gallery = COALESCE(?, mobile_gallery),
                mobile_image_adjustments = COALESCE(?, mobile_image_adjustments),
                highlights = COALESCE(?, highlights),
                description = COALESCE(?, description),
                display_order = COALESCE(?, display_order),
                is_active = COALESCE(?, is_active),
                updated_at = CURRENT_TIMESTAMP
            WHERE id = ?`,
            [
                payload.slug ?? null,
                payload.name ?? null,
                payload.developer ?? null,
                payload.developerLogo !== undefined ? payload.developerLogo : null,
                safeLogoSize,
                payload.location ?? null,
                (payload.areaLocality || payload.locality) ?? null,
                (payload.type || payload.propertyType) ?? null,
                payload.configuration ?? null,
                payload.area ?? null,
                payload.price ?? null,
                payload.numericPrice !== undefined ? Number(payload.numericPrice) : null,
                payload.emi ?? null,
                payload.offer ?? null,
                payload.status ?? null,
                payload.badge ?? null,
                payload.possession ?? null,
                (payload.rera || payload.reraNumber) ?? null,
                payload.towers ?? null,
                payload.totalUnits ?? null,
                (payload.image || payload.imageUrl) ?? null,
                payload.gallery ? JSON.stringify(payload.gallery) : null,
                payload.imageAdjustments ? JSON.stringify(payload.imageAdjustments) : null,
                payload.mobileGallery ? JSON.stringify(payload.mobileGallery) : null,
                payload.mobileImageAdjustments ? JSON.stringify(payload.mobileImageAdjustments) : null,
                payload.highlights ? JSON.stringify(payload.highlights) : null,
                payload.description ?? null,
                payload.displayOrder !== undefined ? Number(payload.displayOrder) : null,
                payload.isActive !== undefined ? (payload.isActive ? 1 : 0) : null,
                id
            ]
        );
        return this.getById(id);
    },

    async delete(id) {
        const res = await query("DELETE FROM new_launch_projects WHERE id = ?", [id]);
        return Boolean(res && res.affectedRows > 0);
    }
};
