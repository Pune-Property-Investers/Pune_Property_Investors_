import { query } from "../config/db.js";

function formatHero(row) {
    if (!row) return null;
    return {
        id: row.id,
        eyebrow: row.eyebrow || "",
        headingLine1: row.heading_line1 || "",
        headingLine2: row.heading_line2 || "",
        subtitle: row.subtitle || "",
        videoUrl: row.video_url || "",
        backgroundImage: row.background_image || null,
        primaryCtaText: row.primary_cta_text || "Explore Verified Properties",
        primaryCtaUrl: row.primary_cta_url || "/buy",
        showCategoryTabs: Boolean(row.show_category_tabs ?? true),
        showSearchCard: Boolean(row.show_search_card ?? true),
        isActive: Boolean(row.is_active ?? true),
        createdAt: row.created_at,
        updatedAt: row.updated_at,
    };
}

function formatBadge(row) {
    if (!row) return null;
    return {
        id: row.id,
        badgeKey: row.badge_key || "",
        strongText: row.strong_text || "",
        labelText: row.label_text || "",
        iconName: row.icon_name || "ShieldCheck",
        displayOrder: Number(row.display_order ?? 0),
        isActive: Boolean(row.is_active ?? true),
        createdAt: row.created_at,
        updatedAt: row.updated_at,
    };
}

export const HeroSettingModel = {
    async getSettings() {
        const rows = await query("SELECT * FROM hero_settings ORDER BY id ASC LIMIT 1");
        return rows && rows.length > 0 ? formatHero(rows[0]) : null;
    },

    async updateSettings(payload) {
        const fields = [];
        const params = [];

        if (payload.eyebrow !== undefined) { fields.push("eyebrow = ?"); params.push(payload.eyebrow); }
        if (payload.headingLine1 !== undefined || payload.heading_line1 !== undefined) {
            fields.push("heading_line1 = ?");
            params.push(payload.headingLine1 ?? payload.heading_line1);
        }
        if (payload.headingLine2 !== undefined || payload.heading_line2 !== undefined) {
            fields.push("heading_line2 = ?");
            params.push(payload.headingLine2 ?? payload.heading_line2);
        }
        if (payload.subtitle !== undefined) { fields.push("subtitle = ?"); params.push(payload.subtitle); }
        if (payload.videoUrl !== undefined || payload.video_url !== undefined) {
            fields.push("video_url = ?");
            params.push(payload.videoUrl ?? payload.video_url);
        }
        if (payload.backgroundImage !== undefined || payload.background_image !== undefined) {
            fields.push("background_image = ?");
            params.push(payload.backgroundImage ?? payload.background_image);
        }
        if (payload.primaryCtaText !== undefined || payload.primary_cta_text !== undefined) {
            fields.push("primary_cta_text = ?");
            params.push(payload.primaryCtaText ?? payload.primary_cta_text);
        }
        if (payload.primaryCtaUrl !== undefined || payload.primary_cta_url !== undefined) {
            fields.push("primary_cta_url = ?");
            params.push(payload.primaryCtaUrl ?? payload.primary_cta_url);
        }
        if (payload.showCategoryTabs !== undefined || payload.show_category_tabs !== undefined) {
            fields.push("show_category_tabs = ?");
            params.push((payload.showCategoryTabs ?? payload.show_category_tabs) ? 1 : 0);
        }
        if (payload.showSearchCard !== undefined || payload.show_search_card !== undefined) {
            fields.push("show_search_card = ?");
            params.push((payload.showSearchCard ?? payload.show_search_card) ? 1 : 0);
        }
        if (payload.isActive !== undefined || payload.is_active !== undefined) {
            fields.push("is_active = ?");
            params.push((payload.isActive ?? payload.is_active) ? 1 : 0);
        }
        fields.push("updated_at = CURRENT_TIMESTAMP");

        if (fields.length > 0) {
            params.push(1);
            await query(`UPDATE hero_settings SET ${fields.join(", ")} WHERE id = ?`, params);
        }
        return this.getSettings();
    },

    async listBadges(filters = {}) {
        let sql = "SELECT * FROM hero_trust_badges WHERE 1=1";
        const params = [];

        if (filters.isActive !== undefined) {
            sql += " AND is_active = ?";
            params.push(filters.isActive ? 1 : 0);
        } else if (!filters.all) {
            sql += " AND is_active = 1";
        }

        sql += " ORDER BY updated_at DESC, created_at DESC, id DESC";
        const rows = await query(sql, params);
        return (rows || []).map(formatBadge);
    },

    async getBadgeById(id) {
        const rows = await query("SELECT * FROM hero_trust_badges WHERE id = ?", [id]);
        return rows && rows.length > 0 ? formatBadge(rows[0]) : null;
    },

    async createBadge(payload) {
        const sql = `
            INSERT INTO hero_trust_badges (badge_key, strong_text, label_text, icon_name, display_order, is_active)
            VALUES (?, ?, ?, ?, ?, ?)
        `;
        const params = [
            payload.badgeKey || payload.badge_key || `badge-${Date.now()}`,
            payload.strongText || payload.strong_text || "",
            payload.labelText || payload.label_text || "",
            payload.iconName || payload.icon_name || "ShieldCheck",
            Number(payload.displayOrder ?? payload.display_order ?? 0),
            payload.isActive !== false ? 1 : 0,
        ];
        const result = await query(sql, params);
        return this.getBadgeById(result.insertId);
    },

    async updateBadge(id, payload) {
        const fields = [];
        const params = [];

        if (payload.strongText !== undefined || payload.strong_text !== undefined) {
            fields.push("strong_text = ?");
            params.push(payload.strongText ?? payload.strong_text);
        }
        if (payload.labelText !== undefined || payload.label_text !== undefined) {
            fields.push("label_text = ?");
            params.push(payload.labelText ?? payload.label_text);
        }
        if (payload.iconName !== undefined || payload.icon_name !== undefined) {
            fields.push("icon_name = ?");
            params.push(payload.iconName ?? payload.icon_name);
        }
        if (payload.displayOrder !== undefined || payload.display_order !== undefined) {
            fields.push("display_order = ?");
            params.push(Number(payload.displayOrder ?? payload.display_order));
        }
        if (payload.isActive !== undefined || payload.is_active !== undefined) {
            fields.push("is_active = ?");
            params.push((payload.isActive ?? payload.is_active) ? 1 : 0);
        }
        fields.push("updated_at = CURRENT_TIMESTAMP");

        if (fields.length > 0) {
            params.push(id);
            await query(`UPDATE hero_trust_badges SET ${fields.join(", ")} WHERE id = ?`, params);
        }
        return this.getBadgeById(id);
    },

    async deleteBadge(id) {
        await query("DELETE FROM hero_trust_badges WHERE id = ?", [id]);
        return true;
    },

    async getFullHero() {
        const [settings, badges] = await Promise.all([
            this.getSettings(),
            this.listBadges({ isActive: true }),
        ]);
        return {
            ...(settings || {}),
            trustBadges: badges,
        };
    },
};
