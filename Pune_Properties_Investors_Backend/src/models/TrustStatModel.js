import { query } from "../config/db.js";

function formatTrustStat(row) {
    if (!row) return null;
    const target = Number(row.target_value ?? (row.targetValue ?? row.target ?? 0));
    return {
        id: row.id,
        statKey: row.stat_key || row.statKey || `stat-${row.id}`,
        label: row.label || "",
        target: target,
        targetValue: target,
        suffix: row.suffix !== undefined ? row.suffix : " +",
        iconName: row.icon_name || row.iconName || "Users",
        displayOrder: row.display_order ?? (row.displayOrder ?? 0),
        isActive: Boolean(row.is_active ?? true),
        createdAt: row.created_at,
        updatedAt: row.updated_at
    };
}

export const TrustStatModel = {
    async list(filters = {}) {
        let sql = "SELECT * FROM trust_stats WHERE 1=1";
        const params = [];

        if (filters.isActive !== undefined) {
            sql += " AND is_active = ?";
            params.push(filters.isActive ? 1 : 0);
        } else if (!filters.all) {
            sql += " AND is_active = 1";
        }

        sql += " ORDER BY updated_at DESC, created_at DESC, id DESC";

        const rows = await query(sql, params);
        return (rows || []).map(formatTrustStat);
    },

    async getById(id) {
        let sql = "SELECT * FROM trust_stats WHERE id = ?";
        if (!/^\d+$/.test(String(id))) {
            sql = "SELECT * FROM trust_stats WHERE stat_key = ?";
        }
        const rows = await query(sql, [id]);
        return rows && rows.length > 0 ? formatTrustStat(rows[0]) : null;
    },

    async create(payload) {
        const statKey = payload.statKey || payload.stat_key || (payload.label || "stat").toLowerCase().replace(/[^a-z0-9]+/g, "-");
        const sql = `
            INSERT INTO trust_stats (
                stat_key, label, target_value, suffix, icon_name, display_order, is_active
            ) VALUES (?, ?, ?, ?, ?, ?, ?)
        `;
        const params = [
            statKey,
            payload.label,
            Number(payload.targetValue ?? payload.target ?? 0),
            payload.suffix !== undefined ? payload.suffix : " +",
            payload.iconName || payload.icon_name || "Users",
            payload.displayOrder ?? (payload.display_order ?? 0),
            payload.isActive !== undefined ? (payload.isActive ? 1 : 0) : 1
        ];
        const res = await query(sql, params);
        return this.getById(res.insertId);
    },

    async update(id, payload) {
        const fields = [];
        const params = [];

        if (payload.statKey !== undefined || payload.stat_key !== undefined) {
            fields.push("stat_key = ?");
            params.push(payload.statKey || payload.stat_key);
        }
        if (payload.label !== undefined) { fields.push("label = ?"); params.push(payload.label); }
        if (payload.targetValue !== undefined || payload.target !== undefined) {
            fields.push("target_value = ?");
            params.push(Number(payload.targetValue ?? payload.target));
        }
        if (payload.suffix !== undefined) { fields.push("suffix = ?"); params.push(payload.suffix); }
        if (payload.iconName !== undefined || payload.icon_name !== undefined) {
            fields.push("icon_name = ?");
            params.push(payload.iconName || payload.icon_name);
        }
        if (payload.displayOrder !== undefined) { fields.push("display_order = ?"); params.push(payload.displayOrder); }
        if (payload.isActive !== undefined) { fields.push("is_active = ?"); params.push(payload.isActive ? 1 : 0); }
        fields.push("updated_at = CURRENT_TIMESTAMP");

        if (fields.length > 0) {
            params.push(id);
            await query(`UPDATE trust_stats SET ${fields.join(", ")} WHERE id = ?`, params);
        }
        return this.getById(id);
    },

    async delete(id) {
        await query("DELETE FROM trust_stats WHERE id = ?", [id]);
        return true;
    }
};
