import { query, isDBConnected } from "../config/db.js";
import { newLaunchProjects as defaultNewLaunches } from "../../../Pune_Property_Investors_Frontend/src/data/newLaunchProjectsData.js";

const charoliNewLaunches = [
    {
        id: "nl-pwc-miami",
        slug: "pwc-miami",
        name: "PWC Miami Charoli",
        title: "PWC Miami Charoli",
        developer: "PWC Group",
        developerLogo: "PWC Group",
        location: "Charoli, Pune",
        areaLocality: "Charoli",
        type: "Luxury Residences",
        propertyType: "Luxury Residences",
        typeBadge: "Mega Launch",
        configuration: "2, 3 & 4.5 BHK",
        area: "785 - 2260 sq.ft",
        price: "₹91 Lacs - 2.96 Cr",
        numericPrice: 9100000,
        rate: "Starting ₹91 Lacs*",
        emi: "EMI starts ₹62,000 / mo*",
        offer: "Zero Brokerage + Launch Inaugural Allotment Privileges",
        status: "Newly Launched",
        badge: "New Launch",
        possession: "Dec 2027 - Dec 2028",
        rera: "P52100048921",
        reraNumber: "P52100048921",
        towers: "9 Towers (3+23 Storeys)",
        totalUnits: "10-Acre Master Parcel",
        image: "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=1400&q=85",
        gallery: [
            "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=1400&q=85",
            "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1400&q=85"
        ],
        highlights: ["10 Acre Grand Township", "9 High-Rise Towers (3+23)", "Duplex & 4.5 BHK Sky Suites", "Direct Connectivity to Airport"],
        description: "Charoli's most anticipated master planned development featuring 2, 3, and ultra-spacious 4.5 BHK apartments.",
        displayOrder: 1,
        isActive: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
    },
    {
        id: "nl-river-nest",
        slug: "river-nest",
        name: "River Nest Waterfront Living",
        title: "River Nest Waterfront Living",
        developer: "River Nest Developers",
        developerLogo: "River Nest",
        location: "Charoli, Pune",
        areaLocality: "Charoli",
        type: "Riverfront Condos",
        propertyType: "Riverfront Condos",
        typeBadge: "River View",
        configuration: "2 & 3 BHK",
        area: "635 - 945 sq.ft",
        price: "₹52 Lacs - 81 Lacs",
        numericPrice: 5200000,
        rate: "Starting ₹52 Lacs*",
        emi: "EMI starts ₹36,500 / mo*",
        offer: "Pre-Booking Launch Benefits & Low Down Payment",
        status: "Newly Launched",
        badge: "Launch Preview",
        possession: "March 2027",
        rera: "P52100051234",
        reraNumber: "P52100051234",
        towers: "7 Towers (B+G+22 Storeys)",
        totalUnits: "9-Acre Riverfront Township",
        image: "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1400&q=85",
        gallery: [
            "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1400&q=85",
            "https://images.unsplash.com/photo-1600566753086-00f18fb6b3ea?auto=format&fit=crop&w=1400&q=85"
        ],
        highlights: ["9 Acre Riverfront Land", "B+G+22 Storey Towers", "Unobstructed River Views", "Possession in Mar 2027"],
        description: "Enjoy peaceful riverfront living with smart layouts, green landscape gardens, and zero brokerage assistance.",
        displayOrder: 2,
        isActive: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
    },
    {
        id: "nl-kamalraj-akshardham",
        slug: "kamalraj-akshardham",
        name: "Kamalraj Akshardham Residences",
        title: "Kamalraj Akshardham Residences",
        developer: "Kamalraj Group",
        developerLogo: "Kamalraj",
        location: "Charoli, Pune",
        areaLocality: "Charoli",
        type: "Luxury Apartments & Penthouses",
        propertyType: "Luxury Apartments & Penthouses",
        typeBadge: "Fast Handover",
        configuration: "2, 2.5, 3 BHK & Penthouse",
        area: "754 - 2152 sq.ft",
        price: "₹63 Lacs - 1.69 Cr",
        numericPrice: 6300000,
        rate: "Starting ₹63 Lacs*",
        emi: "EMI starts ₹44,000 / mo*",
        offer: "Possession this year in Dec 2026!",
        status: "Newly Launched",
        badge: "Possession 2026",
        possession: "Dec 2026",
        rera: "P52100052301",
        reraNumber: "P52100052301",
        towers: "3 Towers (G+13)",
        totalUnits: "2.1 Acre Parcel",
        image: "https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=1400&q=85",
        gallery: [
            "https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=1400&q=85"
        ],
        highlights: ["Possession within months (Dec 2026)", "Grand 2152 sq.ft Penthouses", "G+13 Storey Architecture"],
        description: "Rare rapid-possession new launch opportunity with versatile configurations from 2 BHK to 2152 sq.ft penthouses.",
        displayOrder: 3,
        isActive: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
    },
    {
        id: "nl-topaz",
        slug: "topaz",
        name: "Topaz High-Rise Towers",
        title: "Topaz High-Rise Towers",
        developer: "Topaz Developers",
        developerLogo: "Topaz",
        location: "Charoli, Pune",
        areaLocality: "Charoli",
        type: "Modern Apartments",
        propertyType: "Modern Apartments",
        typeBadge: "Investor Pick",
        configuration: "2 & 3 BHK",
        area: "702 - 990 sq.ft",
        price: "₹60 Lacs - 92 Lacs",
        numericPrice: 6000000,
        rate: "Starting ₹60 Lacs*",
        emi: "EMI starts ₹42,000 / mo*",
        offer: "Flexible Builder Construction Linked Payment Plan",
        status: "Newly Launched",
        badge: "Pre-Launch",
        possession: "Dec 2030",
        rera: "P52100049811",
        reraNumber: "P52100049811",
        towers: "4 Towers (B+G+23)",
        totalUnits: "6.5 Acre Parcel",
        image: "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1400&q=85",
        gallery: [
            "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1400&q=85"
        ],
        highlights: ["6.5 Acre Landmark Development", "4 High-Rise Towers of B+G+23", "Optimal Vaastu Compliant Layouts"],
        description: "Exceptional pre-launch pricing on 2 and 3 BHK homes in an expansive 6.5-acre development in Charoli.",
        displayOrder: 4,
        isActive: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
    }
];

let memoryNewLaunches = [...charoliNewLaunches];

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

    return {
        id: row.id,
        slug: row.slug || String(row.id),
        name: row.name,
        title: row.name,
        developer: row.developer,
        developerLogo: row.developer_logo || row.developer || "",
        location: row.location,
        areaLocality: row.area_locality || "",
        type: row.property_type || "Luxury Residences",
        propertyType: row.property_type || "Luxury Residences",
        typeBadge: row.badge || "New Launch",
        configuration: row.configuration || "2 & 3 BHK",
        area: row.area || "",
        price: row.price,
        numericPrice: row.numeric_price || 0,
        rate: row.emi || "Verified Price",
        emi: row.emi || "",
        offer: row.offer || "",
        status: row.status || "Newly Launched",
        badge: row.badge || "New Launch",
        possession: row.possession || "Under Construction",
        rera: row.rera_number || "",
        reraNumber: row.rera_number || "",
        towers: row.towers || "",
        totalUnits: row.total_units || "",
        image: row.image_url || row.image || "",
        imageUrl: row.image_url || row.image || "",
        images: images,
        gallery: gallery,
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
    /**
     * Fetch all new launch projects
     */
    async list(filters = {}) {
        if (isDBConnected()) {
            try {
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
                if (Array.isArray(rows)) {
                    return rows.map(mapRowToNewLaunch);
                }
            } catch (err) {
                console.error("NewLaunchProjectModel.list DB error:", err.message);
            }
        }
        return [...memoryNewLaunches];
    },

    /**
     * Fetch a single new launch by ID or Slug
     */
    async getById(idOrSlug) {
        if (isDBConnected()) {
            try {
                const rows = await query(
                    "SELECT * FROM new_launch_projects WHERE id = ? OR slug = ? LIMIT 1",
                    [idOrSlug, idOrSlug]
                );
                if (rows && rows.length > 0) {
                    return mapRowToNewLaunch(rows[0]);
                }
            } catch (err) {
                console.error("NewLaunchProjectModel.getById DB error:", err.message);
            }
        }
        return (
            memoryNewLaunches.find(
                (p) =>
                    String(p.id) === String(idOrSlug) ||
                    p.slug === idOrSlug ||
                    p.name?.toLowerCase() === String(idOrSlug).toLowerCase()
            ) || null
        );
    },

    /**
     * Create a new launch project
     */
    async create(payload) {
        const slug =
            payload.slug ||
            (payload.name || "")
                .toLowerCase()
                .trim()
                .replace(/[^a-z0-9]+/g, "-")
                .replace(/^-+|-+$/g, "");

        const record = {
            slug,
            name: payload.name || "New Launch Project",
            developer: payload.developer || "Prime Developer",
            developer_logo: payload.developerLogo || payload.developer || "",
            location: payload.location || "Pune",
            area_locality: payload.areaLocality || payload.locality || "Pune",
            property_type: payload.type || payload.propertyType || "Luxury Residences",
            configuration: payload.configuration || "2 & 3 BHK",
            area: payload.area || "",
            price: payload.price || "Price on Request",
            numeric_price: Number(payload.numericPrice || payload.priceValue) || 0,
            emi: payload.emi || "",
            offer: payload.offer || "",
            status: payload.status || "Newly Launched",
            badge: payload.badge || "New Launch",
            possession: payload.possession || "Under Construction",
            rera_number: payload.rera || payload.reraNumber || "",
            towers: payload.towers || "",
            total_units: payload.totalUnits || "",
            image_url: payload.image || payload.imageUrl || "",
            gallery: JSON.stringify(Array.isArray(payload.gallery) ? payload.gallery : []),
            highlights: JSON.stringify(Array.isArray(payload.highlights) ? payload.highlights : []),
            description: payload.description || "",
            display_order: Number(payload.displayOrder) || 0,
            is_active: payload.isActive !== undefined ? (payload.isActive ? 1 : 0) : 1
        };

        if (isDBConnected()) {
            try {
                const res = await query(
                    `INSERT INTO new_launch_projects (
                        slug, name, developer, developer_logo, location, area_locality,
                        property_type, configuration, area, price, numeric_price, emi,
                        offer, status, badge, possession, rera_number, towers, total_units,
                        image_url, gallery, highlights, description, display_order, is_active
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                    [
                        record.slug,
                        record.name,
                        record.developer,
                        record.developer_logo,
                        record.location,
                        record.area_locality,
                        record.property_type,
                        record.configuration,
                        record.area,
                        record.price,
                        record.numeric_price,
                        record.emi,
                        record.offer,
                        record.status,
                        record.badge,
                        record.possession,
                        record.rera_number,
                        record.towers,
                        record.total_units,
                        record.image_url,
                        record.gallery,
                        record.highlights,
                        record.description,
                        record.display_order,
                        record.is_active
                    ]
                );
                if (res && res.insertId) {
                    return this.getById(res.insertId);
                }
            } catch (err) {
                console.error("NewLaunchProjectModel create DB error:", err.message);
            }
        }

        const nextId =
            memoryNewLaunches.reduce((max, item) => Math.max(max, Number(item.id) || 0), 0) + 1;
        const created = { id: nextId, ...payload, slug };
        memoryNewLaunches.push(created);
        return created;
    },

    /**
     * Update an existing new launch project
     */
    async update(id, payload) {
        if (isDBConnected()) {
            try {
                await query(
                    `UPDATE new_launch_projects SET
                        name = COALESCE(?, name),
                        developer = COALESCE(?, developer),
                        developer_logo = COALESCE(?, developer_logo),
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
                        highlights = COALESCE(?, highlights),
                        description = COALESCE(?, description),
                        display_order = COALESCE(?, display_order),
                        is_active = COALESCE(?, is_active),
                        updated_at = CURRENT_TIMESTAMP
                    WHERE id = ?`,
                    [
                        payload.name ?? null,
                        payload.developer ?? null,
                        (payload.developerLogo || payload.developer) ?? null,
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
                        payload.highlights ? JSON.stringify(payload.highlights) : null,
                        payload.description ?? null,
                        payload.displayOrder !== undefined ? Number(payload.displayOrder) : null,
                        payload.isActive !== undefined ? (payload.isActive ? 1 : 0) : null,
                        id
                    ]
                );
                return this.getById(id);
            } catch (err) {
                console.error("NewLaunchProjectModel update DB error:", err.message);
            }
        }

        const idx = memoryNewLaunches.findIndex((p) => String(p.id) === String(id));
        if (idx !== -1) {
            memoryNewLaunches[idx] = { ...memoryNewLaunches[idx], ...payload };
            return memoryNewLaunches[idx];
        }
        return null;
    },

    /**
     * Delete a new launch project
     */
    async delete(id) {
        if (isDBConnected()) {
            try {
                const res = await query("DELETE FROM new_launch_projects WHERE id = ?", [id]);
                return res && res.affectedRows > 0;
            } catch (err) {
                console.error("NewLaunchProjectModel delete DB error:", err.message);
            }
        }
        const initialLen = memoryNewLaunches.length;
        memoryNewLaunches = memoryNewLaunches.filter((p) => String(p.id) !== String(id));
        return memoryNewLaunches.length < initialLen;
    }
};
