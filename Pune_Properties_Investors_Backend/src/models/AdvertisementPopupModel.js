import { query } from "../config/db.js";

function formatSettings(row) {
    if (!row) return null;
    return {
        id: row.id,
        isEnabled: Boolean(row.is_enabled ?? true),
        delaySeconds: Number(row.delay_seconds ?? 3),
        autoMute: Boolean(row.auto_mute ?? true),
        sourceType: row.source_type || "shorts",
        pinnedVideoId: row.pinned_video_id || null,
        pinnedTitle: row.pinned_title || "Featured Property Reel",
        pinnedLink: row.pinned_link || "/shorts",
        createdAt: row.created_at,
        updatedAt: row.updated_at,
    };
}

export class AdvertisementPopupModel {
    static async getSettings() {
        const rows = await query("SELECT * FROM advertisement_popup_settings ORDER BY id ASC LIMIT 1");
        return rows && rows.length > 0 ? formatSettings(rows[0]) : null;
    }

    static async updateSettings(data) {
        const current = (await this.getSettings()) || {};
        const isEnabled = data.isEnabled !== undefined ? (data.isEnabled ? 1 : 0) : (current.isEnabled !== false ? 1 : 0);
        const delaySeconds = data.delaySeconds !== undefined ? Number(data.delaySeconds) : (current.delaySeconds ?? 3);
        const autoMute = data.autoMute !== undefined ? (data.autoMute ? 1 : 0) : (current.autoMute !== false ? 1 : 0);
        const sourceType = data.sourceType !== undefined ? data.sourceType : (current.sourceType || "shorts");
        const pinnedVideoId = data.pinnedVideoId !== undefined ? data.pinnedVideoId : (current.pinnedVideoId || null);
        const pinnedTitle = data.pinnedTitle !== undefined ? data.pinnedTitle : (current.pinnedTitle || "Featured Property Reel");
        const pinnedLink = data.pinnedLink !== undefined ? data.pinnedLink : (current.pinnedLink || "/shorts");

        const existingRows = await query("SELECT id FROM advertisement_popup_settings LIMIT 1");
        const existing = existingRows && existingRows[0];
        if (existing) {
            await query(
                `UPDATE advertisement_popup_settings
                 SET is_enabled = ?, delay_seconds = ?, auto_mute = ?, source_type = ?,
                     pinned_video_id = ?, pinned_title = ?, pinned_link = ?
                 WHERE id = ?`,
                [
                    isEnabled,
                    delaySeconds,
                    autoMute,
                    sourceType,
                    pinnedVideoId,
                    pinnedTitle,
                    pinnedLink,
                    existing.id,
                ]
            );
        } else {
            await query(
                `INSERT INTO advertisement_popup_settings (
                    id, is_enabled, delay_seconds, auto_mute, source_type,
                    pinned_video_id, pinned_title, pinned_link
                ) VALUES (1, ?, ?, ?, ?, ?, ?, ?)`,
                [
                    isEnabled,
                    delaySeconds,
                    autoMute,
                    sourceType,
                    pinnedVideoId,
                    pinnedTitle,
                    pinnedLink,
                ]
            );
        }

        return this.getSettings();
    }
}
