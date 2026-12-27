import { query } from "../config/db.js";

function formatUpcomingProject(row) {
    if (!row) return null;

    return {
        id: row.id,
        slug: row.slug || String(row.id),
        title: row.title || "",
        brandSubtext: row.brand_subtext || row.brandSubtext || "",
        developer: row.developer || "",
        location: row.location || "",
        locality: row.locality || "",
        badgeText: row.badge_text || row.badgeText || "",
        reraStatus: row.rera_status || row.reraStatus || "",
        youtubeUrl: row.youtube_url || row.youtubeUrl || "",
        youtubeId: row.youtube_id || row.youtubeId || "",
        videoStartSeconds: row.video_start_seconds ?? (row.videoStartSeconds ?? 0),
        configurations: row.configurations || "",
        configurationsSub: row.configurations_sub || row.configurationsSub || "",
        price: row.price || "",
        priceSub: row.price_sub || row.priceSub || "",
        launchTimeline: row.launch_timeline || row.launchTimeline || "",
        launchTimelineSub: row.launch_timeline_sub || row.launchTimelineSub || "",
        eyebrow: row.eyebrow || "",
        heading: row.heading || "Upcoming Project Showcase",
        subtitle: row.subtitle || "",
        whatsappNumber: row.whatsapp_number || row.whatsappNumber || "917398174444",
        isActive: Boolean(row.is_active ?? true),
        isFeatured: Boolean(row.is_featured ?? false),
        displayOrder: row.display_order ?? (row.displayOrder ?? 0),
        createdAt: row.created_at,
        updatedAt: row.updated_at,
    };
}

export const UpcomingProjectModel = {
    async getAll(filters = {}) {
        let sql = "SELECT * FROM upcoming_projects WHERE 1=1";
        const params = [];

        if (filters.isActive !== undefined) {
            sql += " AND is_active = ?";
            params.push(filters.isActive ? 1 : 0);
        } else if (!filters.all) {
            sql += " AND is_active = 1";
        }

        if (filters.isFeatured !== undefined) {
            sql += " AND is_featured = ?";
            params.push(filters.isFeatured ? 1 : 0);
        }

        if (filters.locality) {
            sql += " AND locality LIKE ?";
            params.push(`%${filters.locality}%`);
        }

        sql += " ORDER BY updated_at DESC, created_at DESC, id DESC";

        const rows = await query(sql, params);
        return (rows || []).map(formatUpcomingProject);
    },

    async getFeatured() {
        const rows = await query(
            "SELECT * FROM upcoming_projects WHERE is_active = 1 AND is_featured = 1 ORDER BY updated_at DESC, created_at DESC LIMIT 1"
        );
        if (rows && rows.length > 0) {
            return formatUpcomingProject(rows[0]);
        }
        return null;
    },

    async getById(id) {
        const rows = await query("SELECT * FROM upcoming_projects WHERE id = ?", [id]);
        return rows && rows.length > 0 ? formatUpcomingProject(rows[0]) : null;
    },

    async getBySlug(slug) {
        const rows = await query("SELECT * FROM upcoming_projects WHERE slug = ?", [slug]);
        return rows && rows.length > 0 ? formatUpcomingProject(rows[0]) : null;
    },

    async create(data) {
        const title = String(data.title || "Upcoming Project").trim();
        let baseSlug = (
            data.slug ||
            title
                .toLowerCase()
                .replace(/[^a-z0-9]+/g, "-")
                .replace(/(^-|-$)/g, "") ||
            "upcoming-project"
        ).slice(0, 175);

        const existingSlug = await query("SELECT id FROM upcoming_projects WHERE slug = ? LIMIT 1", [baseSlug]);
        const slug = existingSlug && existingSlug.length > 0
            ? `${baseSlug}-${Date.now().toString().slice(-5)}`
            : baseSlug;

        const youtubeUrl = String(data.youtubeUrl || data.youtube_url || "").trim();
        let youtubeId = String(data.youtubeId || data.youtube_id || "").trim();
        if (!youtubeId && youtubeUrl) {
            const m = youtubeUrl.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/);
            if (m?.[1]) youtubeId = m[1];
        }

        const sql = `
            INSERT INTO upcoming_projects (
                slug, title, brand_subtext, developer, location, locality,
                badge_text, rera_status, youtube_url, youtube_id, video_start_seconds,
                configurations, configurations_sub, price, price_sub,
                launch_timeline, launch_timeline_sub, eyebrow, heading, subtitle,
                whatsapp_number, is_active, is_featured, display_order
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
        `;
        const params = [
            slug,
            title,
            data.brandSubtext || data.brand_subtext || null,
            data.developer || null,
            String(data.location || data.locality || "Pune").trim(),
            data.locality || null,
            data.badgeText || data.badge_text || "",
            data.reraStatus || data.rera_status || "",
            youtubeUrl,
            youtubeId,
            Number(data.videoStartSeconds ?? (data.video_start_seconds ?? 0)) || 0,
            data.configurations || null,
            data.configurationsSub || data.configurations_sub || null,
            data.price || null,
            data.priceSub || data.price_sub || null,
            data.launchTimeline || data.launch_timeline || null,
            data.launchTimelineSub || data.launch_timeline_sub || null,
            data.eyebrow || "",
            data.heading || "Upcoming Project Showcase",
            data.subtitle || null,
            data.whatsappNumber || data.whatsapp_number || "917398174444",
            data.isActive !== undefined ? (data.isActive ? 1 : 0) : 1,
            data.isFeatured !== undefined ? (data.isFeatured ? 1 : 0) : 0,
            Number(data.displayOrder ?? (data.display_order ?? 0)) || 0,
        ];

        const result = await query(sql, params);
        return this.getById(result.insertId);
    },

    async update(id, data) {
        const fields = [];
        const params = [];

        if (data.title !== undefined) { fields.push("title = ?"); params.push(data.title); }
        if (data.slug !== undefined) { fields.push("slug = ?"); params.push(data.slug); }
        if (data.brandSubtext !== undefined || data.brand_subtext !== undefined) {
            fields.push("brand_subtext = ?");
            params.push(data.brandSubtext ?? data.brand_subtext ?? null);
        }
        if (data.developer !== undefined) { fields.push("developer = ?"); params.push(data.developer ?? null); }
        if (data.location !== undefined) { fields.push("location = ?"); params.push(data.location ?? "Pune"); }
        if (data.locality !== undefined) { fields.push("locality = ?"); params.push(data.locality ?? null); }
        if (data.badgeText !== undefined || data.badge_text !== undefined) {
            fields.push("badge_text = ?");
            params.push(data.badgeText ?? data.badge_text ?? "");
        }
        if (data.reraStatus !== undefined || data.rera_status !== undefined) {
            fields.push("rera_status = ?");
            params.push(data.reraStatus ?? data.rera_status ?? "");
        }
        if (data.youtubeUrl !== undefined || data.youtube_url !== undefined) {
            fields.push("youtube_url = ?");
            params.push(data.youtubeUrl ?? data.youtube_url ?? "");
        }
        if (data.youtubeId !== undefined || data.youtube_id !== undefined) {
            fields.push("youtube_id = ?");
            params.push(data.youtubeId ?? data.youtube_id ?? "");
        }
        if (data.videoStartSeconds !== undefined || data.video_start_seconds !== undefined) {
            fields.push("video_start_seconds = ?");
            params.push(Number(data.videoStartSeconds ?? data.video_start_seconds ?? 0) || 0);
        }
        if (data.configurations !== undefined) { fields.push("configurations = ?"); params.push(data.configurations ?? null); }
        if (data.configurationsSub !== undefined || data.configurations_sub !== undefined) {
            fields.push("configurations_sub = ?");
            params.push(data.configurationsSub ?? data.configurations_sub ?? null);
        }
        if (data.price !== undefined) { fields.push("price = ?"); params.push(data.price ?? null); }
        if (data.priceSub !== undefined || data.price_sub !== undefined) {
            fields.push("price_sub = ?");
            params.push(data.priceSub ?? data.price_sub ?? null);
        }
        if (data.launchTimeline !== undefined || data.launch_timeline !== undefined) {
            fields.push("launch_timeline = ?");
            params.push(data.launchTimeline ?? data.launch_timeline ?? null);
        }
        if (data.launchTimelineSub !== undefined || data.launch_timeline_sub !== undefined) {
            fields.push("launch_timeline_sub = ?");
            params.push(data.launchTimelineSub ?? data.launch_timeline_sub ?? null);
        }
        if (data.eyebrow !== undefined) { fields.push("eyebrow = ?"); params.push(data.eyebrow ?? ""); }
        if (data.heading !== undefined) { fields.push("heading = ?"); params.push(data.heading ?? "Upcoming Project Showcase"); }
        if (data.subtitle !== undefined) { fields.push("subtitle = ?"); params.push(data.subtitle ?? null); }
        if (data.whatsappNumber !== undefined || data.whatsapp_number !== undefined) {
            fields.push("whatsapp_number = ?");
            params.push(data.whatsappNumber ?? data.whatsapp_number ?? "917398174444");
        }
        if (data.isActive !== undefined) { fields.push("is_active = ?"); params.push(data.isActive ? 1 : 0); }
        if (data.isFeatured !== undefined) { fields.push("is_featured = ?"); params.push(data.isFeatured ? 1 : 0); }
        if (data.displayOrder !== undefined) { fields.push("display_order = ?"); params.push(data.displayOrder); }
        fields.push("updated_at = CURRENT_TIMESTAMP");

        if (fields.length > 0) {
            params.push(id);
            await query(`UPDATE upcoming_projects SET ${fields.join(", ")} WHERE id = ?`, params);
        }
        return this.getById(id);
    },

    async delete(id) {
        await query("DELETE FROM upcoming_projects WHERE id = ?", [id]);
        return true;
    },
};
