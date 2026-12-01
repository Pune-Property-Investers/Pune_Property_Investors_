import { query } from "../config/db.js";
import { renderSuccess, renderError } from "../views/responseView.js";

export const listMedia = async (req, res, next) => {
    try {
        const { type } = req.query;
        const sql =
            type && type !== "all"
                ? "SELECT * FROM media WHERE type = ? ORDER BY created_at DESC"
                : "SELECT * FROM media ORDER BY created_at DESC";
        const rows = await query(sql, type && type !== "all" ? [type] : []);
        return renderSuccess(res, rows || [], "Media retrieved successfully");
    } catch (err) {
        next(err);
    }
};

export const handleUpload = async (req, res, next) => {
    try {
        const id = String(Date.now());
        const filename = req.body?.name || `upload-${id}`;
        const url = req.body?.url || req.body?.dataUrl;

        if (!url) {
            return renderError(res, "Media url or dataUrl is required", 400);
        }

        const type = req.body?.type || "image";
        const size = req.body?.size || "500 KB";

        await query(
            "INSERT INTO media (id, name, url, type, size) VALUES (?, ?, ?, ?, ?)",
            [id, filename, url, type, size]
        );

        const rows = await query("SELECT * FROM media WHERE id = ? LIMIT 1", [id]);
        const created = rows && rows.length > 0 ? rows[0] : { id, name: filename, url, type, size };
        return renderSuccess(res, created, "File uploaded successfully", 201);
    } catch (err) {
        next(err);
    }
};

export const deleteMedia = async (req, res, next) => {
    try {
        const { id } = req.params;
        await query("DELETE FROM media WHERE id = ?", [String(id)]);
        return renderSuccess(res, null, "Media deleted successfully");
    } catch (err) {
        next(err);
    }
};
