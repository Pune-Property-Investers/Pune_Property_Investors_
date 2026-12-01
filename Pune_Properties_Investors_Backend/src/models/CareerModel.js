import { query } from "../config/db.js";

export const CareerModel = {
    async listJobs() {
        const rows = await query("SELECT * FROM jobs ORDER BY id DESC");
        return Array.isArray(rows) ? rows : [];
    },

    async createJob(payload) {
        const result = await query(
            `INSERT INTO jobs (title, category, location, experience, type, status, description)
             VALUES (?, ?, ?, ?, ?, ?, ?)`,
            [
                payload.title || "Open Position",
                payload.category || "General",
                payload.location || "Pune",
                payload.experience || "1-3 years",
                payload.type || "Full Time",
                payload.status || "Open",
                payload.description || ""
            ]
        );
        const rows = await query("SELECT * FROM jobs WHERE id = ? LIMIT 1", [result.insertId]);
        return rows && rows.length > 0 ? rows[0] : { id: result.insertId, ...payload };
    },

    async updateJob(id, payload) {
        const map = {
            title: "title",
            category: "category",
            location: "location",
            experience: "experience",
            type: "type",
            status: "status",
            description: "description"
        };
        const updates = [];
        const values = [];
        for (const [k, col] of Object.entries(map)) {
            if (payload[k] !== undefined) {
                updates.push(`${col} = ?`);
                values.push(payload[k]);
            }
        }
        if (updates.length > 0) {
            values.push(id);
            await query(`UPDATE jobs SET ${updates.join(", ")} WHERE id = ?`, values);
        }
        const rows = await query("SELECT * FROM jobs WHERE id = ? LIMIT 1", [id]);
        return rows && rows.length > 0 ? rows[0] : null;
    },

    async deleteJob(id) {
        await query("DELETE FROM jobs WHERE id = ?", [id]);
        return true;
    },

    async listApplications() {
        const rows = await query("SELECT section_data FROM settings WHERE section_key = 'career_applications' LIMIT 1");
        if (rows && rows.length > 0 && rows[0].section_data) {
            const parsed = typeof rows[0].section_data === "string" ? JSON.parse(rows[0].section_data) : rows[0].section_data;
            if (Array.isArray(parsed)) return parsed;
        }
        return [];
    },

    async createApplication(payload) {
        const current = await this.listApplications();
        const nextId = current.reduce((m, a) => Math.max(m, Number(a.id) || 0), 0) + 1;
        const created = { id: nextId, ...payload, createdAt: new Date().toISOString() };
        const updated = [created, ...current];
        await query(
            `INSERT INTO settings (section_key, section_data)
             VALUES ('career_applications', ?)
             ON DUPLICATE KEY UPDATE section_data = VALUES(section_data), updated_at = CURRENT_TIMESTAMP`,
            [JSON.stringify(updated)]
        );
        return created;
    },

    async updateApplication(id, payload) {
        const current = await this.listApplications();
        let updatedItem = null;
        const updated = current.map((app) => {
            if (String(app.id) === String(id)) {
                updatedItem = { ...app, ...payload, updatedAt: new Date().toISOString() };
                return updatedItem;
            }
            return app;
        });
        if (updatedItem) {
            await query(
                `INSERT INTO settings (section_key, section_data)
                 VALUES ('career_applications', ?)
                 ON DUPLICATE KEY UPDATE section_data = VALUES(section_data), updated_at = CURRENT_TIMESTAMP`,
                [JSON.stringify(updated)]
            );
        }
        return updatedItem;
    }
};
