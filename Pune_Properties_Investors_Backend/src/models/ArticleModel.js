import { query } from "../config/db.js";

function toSlug(title = "") {
    return String(title).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");
}

export const ArticleModel = {
    async list(type) {
        const sql = type ? "SELECT * FROM articles WHERE type = ? ORDER BY id DESC" : "SELECT * FROM articles ORDER BY id DESC";
        const rows = await query(sql, type ? [type] : []);
        return Array.isArray(rows) ? rows.map((r) => ({ ...r, publishDate: r.date, readTime: r.read_time ?? r.readTime })) : [];
    },

    async getById(id) {
        const rows = await query("SELECT * FROM articles WHERE slug = ? OR id = ? ORDER BY slug = ? DESC LIMIT 1", [id, /^\d+$/.test(String(id)) ? id : null, id]);
        return rows && rows.length > 0 ? { ...rows[0], publishDate: rows[0].date, readTime: rows[0].read_time ?? rows[0].readTime } : null;
    },

    async create(payload) {
        if (!payload.title?.trim()) throw Object.assign(new Error("Title is required"), { statusCode: 400 });
        const slug = payload.slug || `${toSlug(payload.title || "article")}-${Date.now()}`;
        const result = await query(
            `INSERT INTO articles (type, title, slug, category, author, date, read_time, status, image, excerpt, content)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                payload.type || "blog",
                payload.title.trim(),
                slug,
                payload.category ?? "",
                payload.author ?? "",
                payload.publishDate ?? payload.date ?? "",
                payload.readTime ?? payload.read_time ?? "",
                payload.status || "Published",
                payload.image || "",
                payload.excerpt || "",
                payload.content || ""
            ]
        );
        return this.getById(result.insertId);
    },

    async update(id, payload) {
        const map = {
            type: "type",
            title: "title",
            slug: "slug",
            category: "category",
            author: "author",
            date: "date",
            readTime: "read_time",
            read_time: "read_time",
            status: "status",
            image: "image",
            excerpt: "excerpt",
            content: "content"
        };
        if (payload.publishDate !== undefined) payload = { ...payload, date: payload.publishDate };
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
            await query(`UPDATE articles SET ${updates.join(", ")} WHERE id = ?`, values);
        }
        return this.getById(id);
    },

    async delete(id) {
        await query("DELETE FROM articles WHERE id = ?", [id]);
        return true;
    }
};
