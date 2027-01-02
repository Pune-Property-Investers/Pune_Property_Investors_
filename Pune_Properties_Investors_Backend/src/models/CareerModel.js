import { query } from "../config/db.js";

function parseImageAdjustment(raw) {
    const def = { zoom: 100, posX: 50, posY: 50 };
    if (!raw) return def;
    try {
        const obj = typeof raw === "string" ? JSON.parse(raw) : raw;
        if (!obj || typeof obj !== "object") return def;
        return {
            zoom: Math.min(200, Math.max(50, Number(obj.zoom) || 100)),
            posX: obj.posX !== undefined ? Math.min(100, Math.max(0, Number(obj.posX))) : 50,
            posY: obj.posY !== undefined ? Math.min(100, Math.max(0, Number(obj.posY))) : 50,
        };
    } catch {
        return def;
    }
}

function formatJobRow(row) {
    if (!row) return null;
    return {
        id: row.id,
        title: row.title || "",
        category: row.category ?? row.department ?? "",
        department: row.department ?? row.category ?? "",
        location: row.location ?? "",
        genderCriteria: row.gender_criteria || "",
        salary: row.salary || "",
        image: row.image || "",
        imageAdjustment: parseImageAdjustment(row.image_adjustment),
        experience: row.experience || "",
        type: row.type ?? "",
        status: row.status ?? "",
        description: row.description || "",
        requirements: row.requirements || "",
        isVisible: row.is_visible === undefined || row.is_visible === null ? true : Boolean(Number(row.is_visible)),
        displayOrder: Number(row.display_order) || 0,
        createdAt: row.created_at,
        updatedAt: row.updated_at,
    };
}

export const CareerModel = {
    async listJobs({ includeHidden = false } = {}) {
        const rows = await query("SELECT * FROM jobs ORDER BY id DESC");
        let list = Array.isArray(rows) ? rows.map(formatJobRow) : [];
        if (!includeHidden) {
            list = list.filter(j => j.isVisible && j.status.trim().toLowerCase() === "open");
        }
        list.sort((a, b) => {
            const oa = Number(a.displayOrder) > 0 ? Number(a.displayOrder) : Number.MAX_SAFE_INTEGER;
            const ob = Number(b.displayOrder) > 0 ? Number(b.displayOrder) : Number.MAX_SAFE_INTEGER;
            if (oa !== ob) return oa - ob;
            return Number(b.id) - Number(a.id);
        });
        return list;
    },

    async createJob(payload) {
        if (!payload.title?.trim()) throw Object.assign(new Error("Job title is required"), { statusCode: 400 });
        const dept = payload.department ?? payload.category ?? "";
        const result = await query(
            `INSERT INTO jobs (title, category, department, location, gender_criteria, salary, image, image_adjustment, experience, type, status, description, requirements, is_visible, display_order)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                payload.title.trim(),
                dept,
                dept,
                payload.location ?? "",
                payload.genderCriteria || "",
                payload.salary || "",
                payload.image || "",
                JSON.stringify(parseImageAdjustment(payload.imageAdjustment)),
                payload.experience ?? "",
                payload.type ?? "",
                payload.status || "Open",
                payload.description || "",
                payload.requirements || "",
                payload.isVisible !== false ? 1 : 0,
                Math.max(0, Math.round(Number(payload.displayOrder) || 0)),
            ]
        );
        const rows = await query("SELECT * FROM jobs WHERE id = ? LIMIT 1", [result.insertId]);
        return rows && rows.length > 0 ? formatJobRow(rows[0]) : { id: result.insertId, ...payload };
    },

    async updateJob(id, payload) {
        const updates = [];
        const values = [];
        const setCol = (col, val) => {
            updates.push(`${col} = ?`);
            values.push(val);
        };
        if (payload.title !== undefined) setCol("title", payload.title);
        if (payload.department !== undefined || payload.category !== undefined) {
            const dept = payload.department ?? payload.category;
            setCol("department", dept);
            setCol("category", dept);
        }
        if (payload.location !== undefined) setCol("location", payload.location);
        if (payload.genderCriteria !== undefined) setCol("gender_criteria", payload.genderCriteria);
        if (payload.salary !== undefined) setCol("salary", payload.salary);
        if (payload.image !== undefined) setCol("image", payload.image);
        if (payload.imageAdjustment !== undefined) {
            setCol("image_adjustment", JSON.stringify(parseImageAdjustment(payload.imageAdjustment)));
        }
        if (payload.experience !== undefined) setCol("experience", payload.experience);
        if (payload.type !== undefined) setCol("type", payload.type);
        if (payload.status !== undefined) setCol("status", payload.status);
        if (payload.description !== undefined) setCol("description", payload.description);
        if (payload.requirements !== undefined) setCol("requirements", payload.requirements);
        if (payload.isVisible !== undefined) setCol("is_visible", payload.isVisible ? 1 : 0);
        if (payload.displayOrder !== undefined) setCol("display_order", Math.max(0, Math.round(Number(payload.displayOrder) || 0)));

        if (updates.length > 0) {
            values.push(id);
            await query(`UPDATE jobs SET ${updates.join(", ")} WHERE id = ?`, values);
        }
        const rows = await query("SELECT * FROM jobs WHERE id = ? LIMIT 1", [id]);
        return rows && rows.length > 0 ? formatJobRow(rows[0]) : null;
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
        const activeMax = current.reduce((m, a) => Math.max(m, Number(a.id) || 0), 0);
        const [trashRows, syncRows] = await Promise.all([
            query(
                "SELECT MAX(CAST(original_id AS UNSIGNED)) AS max_id FROM trash_bin WHERE module_key = 'career_applications' AND original_id REGEXP '^[0-9]+$'"
            ).catch(() => []),
            query(
                `SELECT MAX(CAST(application_id AS UNSIGNED)) AS max_id
                 FROM google_sheets_sync_jobs
                 WHERE integration_id = (SELECT id FROM google_sheets_integrations WHERE integration_key = 'job_applications' LIMIT 1)
                 AND application_id REGEXP '^[0-9]+$'`
            ).catch(() => []),
        ]);
        const trashMax = Number(trashRows?.[0]?.max_id || 0);
        const syncMax = Number(syncRows?.[0]?.max_id || 0);
        const nextId = Math.max(activeMax, trashMax, syncMax) + 1;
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
    },

    async deleteApplication(id) {
        const current = await this.listApplications();
        const updated = current.filter((app) => String(app.id) !== String(id));
        if (updated.length !== current.length) {
            await query(
                `INSERT INTO settings (section_key, section_data)
                 VALUES ('career_applications', ?)
                 ON DUPLICATE KEY UPDATE section_data = VALUES(section_data), updated_at = CURRENT_TIMESTAMP`,
                [JSON.stringify(updated)]
            );
            return true;
        }
        return false;
    }
};
