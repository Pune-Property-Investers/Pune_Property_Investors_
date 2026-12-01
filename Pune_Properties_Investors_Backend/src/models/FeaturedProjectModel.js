import { query, isDBConnected } from "../config/db.js";
import { projects as defaultProjects } from "../../../Pune_Property_Investors_Frontend/src/data/projects.js";

const charoliFeaturedProjects = [
    {
        id: "fp-pwc-miami",
        slug: "pwc-miami",
        name: "PWC Miami",
        developer: "Pride Group",
        logo: "https://www.google.com/s2/favicons?domain=prideworldcity.com&sz=128",
        logoUrl: "https://www.google.com/s2/favicons?domain=prideworldcity.com&sz=128",
        domain: "prideworldcity.com",
        logoBrand: "PRIDE GROUP",
        location: "Charoli, Pune",
        price: "₹91 Lacs - 2.96 Cr",
        priceValue: 9100000,
        propertyType: "Residential Apartment",
        configuration: "2, 3 & 4.5 BHK",
        subtitle: "10-Acre Luxury Enclave • 9 Towers • 3+23 Storeys",
        area: "785 - 2260 sq.ft.",
        status: "Under Construction",
        possession: "Dec 2027 - Dec 2028",
        reraId: "P52100048921",
        image: "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=1200&q=85",
        badge: "Charoli Flagship",
        description: "Expansive 10-acre landmark township in Charoli featuring 9 high-rise towers of 3+23 storeys with world-class clubhouse and sundecks.",
        amenities: ["Grand Clubhouse", "Swimming Pool", "High-Speed Lifts", "Kids Play Area", "24/7 Security", "Jogging Track"],
        displayOrder: 1,
        isActive: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
    },
    {
        id: "fp-pwc-boston",
        slug: "pwc-boston",
        name: "PWC Boston",
        developer: "Pride Group",
        logo: "https://www.google.com/s2/favicons?domain=prideworldcity.com&sz=128",
        logoUrl: "https://www.google.com/s2/favicons?domain=prideworldcity.com&sz=128",
        domain: "prideworldcity.com",
        logoBrand: "PRIDE GROUP",
        location: "Charoli, Pune",
        price: "₹69.99 - 76 Lacs",
        priceValue: 6999000,
        propertyType: "Residential",
        configuration: "2 BHK",
        subtitle: "Modern High-Rise Smart Living • Charoli",
        area: "673 - 726 sq.ft.",
        status: "Under Construction",
        possession: "Dec 2027",
        reraId: "P52100049210",
        image: "https://images.unsplash.com/photo-1574362848149-11496d93a7c7?auto=format&fit=crop&w=1200&q=85",
        badge: "Smart 2 BHK",
        description: "Contemporary 2 BHK apartments in Charoli offering efficient layouts, cross ventilation, and easy access to Pune Airport.",
        amenities: ["Clubhouse", "Children's Play Area", "Gymnasium", "Landscape Garden", "Covered Parking"],
        displayOrder: 2,
        isActive: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
    },
    {
        id: "fp-pwc-wellington",
        slug: "pwc-wellington",
        name: "PWC Wellington",
        developer: "Pride Group",
        logo: "https://www.google.com/s2/favicons?domain=prideworldcity.com&sz=128",
        logoUrl: "https://www.google.com/s2/favicons?domain=prideworldcity.com&sz=128",
        domain: "prideworldcity.com",
        logoBrand: "PRIDE GROUP",
        location: "Charoli, Pune",
        price: "₹1.15 - 1.40 Cr",
        priceValue: 11500000,
        propertyType: "Residential",
        configuration: "3 BHK (L) & 3 BHK (XL)",
        subtitle: "12-Acre Master Township • 14 Towers • 3+23 Storeys",
        area: "1,059 - 1,160 sq.ft.",
        status: "Under Construction",
        possession: "Dec 2026",
        reraId: "P52100048325",
        image: "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=85",
        badge: "Ready 2026",
        description: "Expansive 3 BHK large and extra-large residences with panoramic open vistas across 12 lush green acres in Charoli.",
        amenities: ["Olympic Sized Pool", "Badminton Court", "Rooftop Deck", "Multipurpose Hall", "EV Charging"],
        displayOrder: 3,
        isActive: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
    },
    {
        id: "fp-pwc-montreal",
        slug: "pwc-montreal",
        name: "PWC Montreal",
        developer: "Pride Group",
        logo: "https://www.google.com/s2/favicons?domain=prideworldcity.com&sz=128",
        logoUrl: "https://www.google.com/s2/favicons?domain=prideworldcity.com&sz=128",
        domain: "prideworldcity.com",
        logoBrand: "PRIDE GROUP",
        location: "Charoli, Pune",
        price: "₹74 - 95 Lacs",
        priceValue: 7400000,
        propertyType: "Residential",
        configuration: "2 & 3 BHK",
        subtitle: "Contemporary Living • G+14 Towers • Pride World City",
        area: "710 - 890 sq.ft.",
        status: "Under Construction",
        possession: "June 2027",
        reraId: "P52100049830",
        image: "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=1200&q=85",
        badge: "Popular Choice",
        description: "Thoughtfully crafted 2 and 3 BHK family residences offering peaceful surroundings and prime infrastructure access in Charoli.",
        amenities: ["Party Lawn", "Fitness Centre", "Indoor Games", "Senior Citizen Corner", "24/7 Security"],
        displayOrder: 4,
        isActive: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
    },
    {
        id: "fp-pwc-long-island",
        slug: "pwc-long-island",
        name: "PWC Long Island",
        developer: "Pride Group",
        logo: "https://www.google.com/s2/favicons?domain=prideworldcity.com&sz=128",
        logoUrl: "https://www.google.com/s2/favicons?domain=prideworldcity.com&sz=128",
        domain: "prideworldcity.com",
        logoBrand: "PRIDE GROUP",
        location: "Charoli, Pune",
        price: "₹1.50 - 2.20 Cr",
        priceValue: 15000000,
        propertyType: "Residential",
        configuration: "3 & 4 BHK Luxury Suites",
        subtitle: "Ultra-Luxury Living • Sky Lounge & Private Decks",
        area: "1,350 - 1,980 sq.ft.",
        status: "Under Construction",
        possession: "Dec 2027",
        reraId: "P52100050120",
        image: "https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=1200&q=85",
        badge: "Ultra Luxury",
        description: "Bespoke high-end living in Charoli with expansive floor plates, designer fittings, and private sundecks.",
        amenities: ["Infinity Pool", "Private Theatre", "Spa & Wellness", "Sky Lounge", "Concierge Service"],
        displayOrder: 5,
        isActive: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
    },
    {
        id: "fp-river-nest",
        slug: "river-nest",
        name: "River Nest",
        developer: "River Nest Developers",
        logo: "/images/logos/river-nest.png",
        logoUrl: "/images/logos/river-nest.png",
        domain: "rivernestcharoli.com",
        logoBrand: "RIVER NEST",
        location: "Charoli, Pune",
        price: "₹52 Lacs - 81 Lacs",
        priceValue: 5200000,
        propertyType: "Riverside Residences",
        configuration: "2 & 3 BHK",
        subtitle: "9-Acre Riverfront Living • B+G+22 Storeys • 7 Towers",
        area: "635 - 945 sq.ft.",
        status: "Under Construction",
        possession: "March 2027",
        reraId: "P52100051234",
        image: "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1200&q=85",
        badge: "Riverfront Living",
        description: "Picturesque 9-acre riverfront gated township with 7 modern towers, panoramic nature views, and excellent connectivity to Pune airport.",
        amenities: ["Riverfront Promenade", "Infinity Edge Pool", "Gymnasium", "Landscape Gardens", "Party Hall"],
        displayOrder: 6,
        isActive: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
    },
    {
        id: "fp-radhe-anantam",
        slug: "radhe-anantam",
        name: "Radhe Anantam",
        developer: "Radhe Group",
        logo: "https://www.google.com/s2/favicons?domain=radhegroup.in&sz=128",
        logoUrl: "https://www.google.com/s2/favicons?domain=radhegroup.in&sz=128",
        domain: "radhegroup.in",
        logoBrand: "RADHE",
        location: "Charoli, Pune",
        price: "₹53 Lacs - 77 Lacs",
        priceValue: 5300000,
        propertyType: "Residential",
        configuration: "2 & 3 BHK",
        subtitle: "3-Acre Gated Living • B+G+14 Storeys • 4 Towers",
        area: "687 - 1,033 sq.ft.",
        status: "Under Construction",
        possession: "Dec 2028",
        reraId: "P52100051890",
        image: "https://images.unsplash.com/photo-1570129477492-45c003edd2be?auto=format&fit=crop&w=1200&q=85",
        badge: "New Launch",
        description: "Gated 3-acre haven featuring 4 residential towers of B+G+14 storeys with clubhouse, serene gardens, and modern amenities.",
        amenities: ["Clubhouse", "Children's Play Area", "Multipurpose Hall", "Landscaped Garden", "CCTV Surveillance"],
        displayOrder: 7,
        isActive: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
    },
    {
        id: "fp-kamalraj-akshardham",
        slug: "kamalraj-akshardham",
        name: "Kamalraj Akshardham",
        developer: "Kamalraj Group",
        logo: "/images/logos/kamalraj.png",
        logoUrl: "/images/logos/kamalraj.png",
        domain: "kamalrajgroup.com",
        logoBrand: "KAMALRAJ",
        location: "Charoli, Pune",
        price: "₹63 Lacs - 1.69 Cr",
        priceValue: 6300000,
        propertyType: "Luxury Suites & Penthouses",
        configuration: "2, 2.5, 3 BHK & Penthouse",
        subtitle: "2.1-Acre Premium Living • G+13 Towers • 3 Blocks",
        area: "754 - 2,152 sq.ft.",
        status: "Under Construction",
        possession: "Dec 2026",
        reraId: "P52100052301",
        image: "https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=1200&q=85",
        badge: "Ready Soon (2026)",
        description: "Exclusive lifestyle residences and sky penthouses spanning up to 2,152 sq.ft in a prime 2.1-acre Charoli development with swift possession in 2026.",
        amenities: ["Sky Penthouse Terraces", "Senior Citizen Corner", "Gym", "Banquet Hall", "Covered Car Parking"],
        displayOrder: 8,
        isActive: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
    },
    {
        id: "fp-topaz",
        slug: "topaz",
        name: "Topaz",
        developer: "Topaz Developers",
        logo: "/images/logos/topaz.jpg",
        logoUrl: "/images/logos/topaz.jpg",
        domain: "topazpune.com",
        logoBrand: "TOPAZ",
        location: "Charoli, Pune",
        price: "₹60 Lacs - 92 Lacs",
        priceValue: 6000000,
        propertyType: "High-Rise Apartments",
        configuration: "2 & 3 BHK",
        subtitle: "6.5-Acre Gated Community • B+G+23 Towers",
        area: "702 - 990 sq.ft.",
        status: "Under Construction",
        possession: "Dec 2030",
        reraId: "P52100049811",
        image: "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1200&q=85",
        badge: "Hot Investment",
        description: "Modern gated high-rise residential project across 6.5 acres featuring 4 elegant towers of B+G+23 storeys in prime Charoli.",
        amenities: ["Clubhouse", "Multipurpose Court", "Yoga Deck", "Children Play Zone", "CCTV Surveillance"],
        displayOrder: 9,
        isActive: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
    },
    {
        id: "fp-sai-ananta",
        slug: "sai-ananta",
        name: "Sai Ananta",
        developer: "Sai Procon",
        logo: "/images/logos/sai-ananta.png",
        logoUrl: "/images/logos/sai-ananta.png",
        domain: "saiprocon.com",
        logoBrand: "SAI PROCON",
        location: "Charoli, Pune",
        price: "₹76 Lacs - 1.06 Cr",
        priceValue: 7600000,
        propertyType: "High-Rise Sky Living",
        configuration: "2 & 3 BHK",
        subtitle: "3-Acre High-Rise Towers • B2+B1+G+P+29 Storeys",
        area: "850 - 1,135 sq.ft.",
        status: "Under Construction",
        possession: "Dec 2031",
        reraId: "P52100053120",
        image: "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=1200&q=85",
        badge: "29 Storeys Sky Living",
        description: "Majestic 29-storey high-rise skyline towers in Charoli offering breathtaking views, podiuim parking, and luxury amenities.",
        amenities: ["Podium Clubhouse", "Sky Lounge", "Infinity Swimming Pool", "Jogging Track", "24/7 Security"],
        displayOrder: 10,
        isActive: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
    },
    {
        id: "fp-shaligram-green-stone",
        slug: "shaligram-green-stone",
        name: "Shaligram Green Stone",
        developer: "Shaligram Group",
        logo: "/images/logos/shaligram.png",
        logoUrl: "/images/logos/shaligram.png",
        domain: "shaligramgroup.com",
        logoBrand: "SHALIGRAM",
        location: "Charoli, Pune",
        price: "₹76 Lacs - 1.05 Cr",
        priceValue: 7600000,
        propertyType: "Residential Township",
        configuration: "2 & 3 BHK",
        subtitle: "6-Acre Township • 3B+G+25 Storeys • 5 Towers",
        area: "800 - 1,150 sq.ft.",
        status: "Under Construction",
        possession: "Dec 2029",
        reraId: "P52100052840",
        image: "https://images.unsplash.com/photo-1564013799919-ab600027ffc6?auto=format&fit=crop&w=1200&q=85",
        badge: "High-Rise Luxury",
        description: "Sprawling 6-acre green development with 5 iconic towers of 3B+G+25 storeys, offering world-class community living in Charoli.",
        amenities: ["Grand Clubhouse", "Tennis Court", "Swimming Pool", "Green Park", "EV Charging Points"],
        displayOrder: 11,
        isActive: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
    },
    {
        id: "fp-pionner-lumina",
        slug: "pionner-lumina",
        name: "Pionner Lumina",
        developer: "Pioneer Group",
        logo: "https://www.google.com/s2/favicons?domain=pioneergroup.co.in&sz=128",
        logoUrl: "https://www.google.com/s2/favicons?domain=pioneergroup.co.in&sz=128",
        domain: "pioneergroup.co.in",
        logoBrand: "PIONEER",
        location: "Charoli, Pune",
        price: "₹50 Lacs - 74 Lacs",
        priceValue: 5000000,
        propertyType: "Residential",
        configuration: "2 & 3 BHK",
        subtitle: "1.5-Acre Gated Living • B+G+14 Storeys • 2 Towers",
        area: "668 - 980 sq.ft.",
        status: "Under Construction",
        possession: "Dec 2028",
        reraId: "P52100051990",
        image: "https://images.unsplash.com/photo-1600566753376-12c8ab7fb75b?auto=format&fit=crop&w=1200&q=85",
        badge: "Smart Pricing",
        description: "Comfortable and value-optimized 2 & 3 BHK boutique residences in Charoli with 2 modern B+G+14 towers.",
        amenities: ["Rooftop Amenities", "Gymnasium", "Children Play Area", "Power Backup", "24/7 Security"],
        displayOrder: 12,
        isActive: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
    }
];

let memoryFeaturedProjects = [...charoliFeaturedProjects];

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

    return {
        id: row.id,
        slug: row.slug || String(row.id),
        name: row.name,
        developer: row.developer,
        logo: row.logo_url || row.logo || "",
        logoUrl: row.logo_url || row.logo || "",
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
        image: row.image_url || row.image || "",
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
    /**
     * Fetch list of all featured projects
     */
    async list(filters = {}) {
        if (isDBConnected()) {
            try {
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
                if (rows && rows.length > 0) {
                    return rows.map(mapRowToFeaturedProject);
                }
            } catch (err) {
                console.error("FeaturedProjectModel.list DB error:", err.message);
            }
        }
        return [...memoryFeaturedProjects];
    },

    /**
     * Fetch a single featured project by ID or Slug
     */
    async getById(idOrSlug) {
        if (isDBConnected()) {
            try {
                const rows = await query(
                    "SELECT * FROM featured_projects WHERE id = ? OR slug = ? LIMIT 1",
                    [idOrSlug, idOrSlug]
                );
                if (rows && rows.length > 0) {
                    return mapRowToFeaturedProject(rows[0]);
                }
            } catch (err) {
                console.error("FeaturedProjectModel.getById DB error:", err.message);
            }
        }
        return (
            memoryFeaturedProjects.find(
                (p) =>
                    String(p.id) === String(idOrSlug) ||
                    p.slug === idOrSlug ||
                    p.name?.toLowerCase() === String(idOrSlug).toLowerCase()
            ) || null
        );
    },

    /**
     * Create a new featured project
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
            name: payload.name || "New Featured Project",
            developer: payload.developer || "Prime Developer",
            logo_url: payload.logo || payload.logoUrl || "",
            domain: payload.domain || "punepropertyinvestor.com",
            logo_brand: payload.logoBrand || payload.developer || "",
            logo_sub: payload.logoSub || "",
            location: payload.location || "Pune",
            price: payload.price || "Price on Request",
            numeric_price: Number(payload.priceValue || payload.numericPrice) || 0,
            property_type: payload.propertyType || "Residential",
            configuration: payload.configuration || "2 & 3 BHK",
            subtitle: payload.subtitle || "",
            area: payload.area || "",
            status: payload.status || "Under Construction",
            possession: payload.possession || "Under Construction",
            rera_id: payload.reraId || "RERA Approved",
            image_url: payload.image || payload.imageUrl || "",
            badge: payload.badge || "Featured",
            description: payload.description || "",
            amenities: JSON.stringify(Array.isArray(payload.amenities) ? payload.amenities : []),
            display_order: Number(payload.displayOrder) || 0,
            is_active: payload.isActive !== undefined ? (payload.isActive ? 1 : 0) : 1
        };

        if (isDBConnected()) {
            try {
                const res = await query(
                    `INSERT INTO featured_projects (
                        slug, name, developer, logo_url, domain, logo_brand, logo_sub,
                        location, price, numeric_price, property_type, configuration,
                        subtitle, area, status, possession, rera_id, image_url,
                        badge, description, amenities, display_order, is_active
                    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                    [
                        record.slug,
                        record.name,
                        record.developer,
                        record.logo_url,
                        record.domain,
                        record.logo_brand,
                        record.logo_sub,
                        record.location,
                        record.price,
                        record.numeric_price,
                        record.property_type,
                        record.configuration,
                        record.subtitle,
                        record.area,
                        record.status,
                        record.possession,
                        record.rera_id,
                        record.image_url,
                        record.badge,
                        record.description,
                        record.amenities,
                        record.display_order,
                        record.is_active
                    ]
                );
                if (res && res.insertId) {
                    return this.getById(res.insertId);
                }
            } catch (err) {
                console.error("FeaturedProjectModel create DB error:", err.message);
            }
        }

        const nextId =
            memoryFeaturedProjects.reduce((max, item) => Math.max(max, Number(item.id) || 0), 0) + 1;
        const created = { id: nextId, ...payload, slug };
        memoryFeaturedProjects.push(created);
        return created;
    },

    /**
     * Update an existing featured project
     */
    async update(id, payload) {
        if (isDBConnected()) {
            try {
                await query(
                    `UPDATE featured_projects SET
                        name = COALESCE(?, name),
                        developer = COALESCE(?, developer),
                        logo_url = COALESCE(?, logo_url),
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
                        payload.badge ?? null,
                        payload.description ?? null,
                        payload.amenities ? JSON.stringify(payload.amenities) : null,
                        payload.displayOrder !== undefined ? Number(payload.displayOrder) : null,
                        payload.isActive !== undefined ? (payload.isActive ? 1 : 0) : null,
                        id
                    ]
                );
                return this.getById(id);
            } catch (err) {
                console.error("FeaturedProjectModel update DB error:", err.message);
            }
        }

        const idx = memoryFeaturedProjects.findIndex((p) => String(p.id) === String(id));
        if (idx !== -1) {
            memoryFeaturedProjects[idx] = { ...memoryFeaturedProjects[idx], ...payload };
            return memoryFeaturedProjects[idx];
        }
        return null;
    },

    /**
     * Delete a featured project
     */
    async delete(id) {
        if (isDBConnected()) {
            try {
                const res = await query("DELETE FROM featured_projects WHERE id = ?", [id]);
                return res && res.affectedRows > 0;
            } catch (err) {
                console.error("FeaturedProjectModel delete DB error:", err.message);
            }
        }
        const initialLen = memoryFeaturedProjects.length;
        memoryFeaturedProjects = memoryFeaturedProjects.filter((p) => String(p.id) !== String(id));
        return memoryFeaturedProjects.length < initialLen;
    }
};
