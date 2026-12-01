import { query } from "../config/db.js";

export const SettingsModel = {
    async getAll() {
        const rows = await query("SELECT section_key, section_data FROM settings");
        const loaded = {};
        if (Array.isArray(rows)) {
            for (const r of rows) {
                try {
                    loaded[r.section_key] = typeof r.section_data === "string"
                        ? JSON.parse(r.section_data)
                        : r.section_data;
                } catch (_) {}
            }
        }
        return loaded;
    },

    async getSection(sectionKey) {
        const rows = await query("SELECT section_data FROM settings WHERE section_key = ? LIMIT 1", [sectionKey]);
        if (rows && rows.length > 0 && rows[0].section_data !== undefined) {
            return typeof rows[0].section_data === "string"
                ? JSON.parse(rows[0].section_data)
                : rows[0].section_data;
        }
        return null;
    },

    async updateSection(sectionKey, payload) {
        const current = (await this.getSection(sectionKey)) || {};
        const merged = {
            ...current,
            ...payload
        };

        await query(
            `INSERT INTO settings (section_key, section_data)
             VALUES (?, ?)
             ON DUPLICATE KEY UPDATE section_data = VALUES(section_data), updated_at = CURRENT_TIMESTAMP`,
            [sectionKey, JSON.stringify(merged)]
        );

        return merged;
    },

    async updatePageSeo(pageKey, pageData) {
        const currentPages = (await this.getSection("pagesSeo")) || {};
        const updated = {
            ...currentPages,
            [pageKey]: {
                ...(currentPages[pageKey] || {}),
                ...pageData
            }
        };
        await this.updateSection("pagesSeo", updated);
        return updated[pageKey];
    }
};
