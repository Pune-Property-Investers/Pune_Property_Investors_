import fs from "fs";
import path from "path";
import crypto from "crypto";
import { query } from "../config/db.js";
import { TrashService } from "../services/trashService.js";
import { convertPortrait, PortraitConversionError } from "../services/portraitConversionService.js";
import { renderSuccess, renderError } from "../views/responseView.js";
import {
    MEDIA_STORAGE_DIR,
    CHUNKS_TEMP_DIR,
    ensureMediaDirectories,
    sanitizeSegment,
    sanitizeFilenameBase,
    formatBytes,
    validateMediaBuffer,
    processAndOptimizeImage,
    archiveImageOriginal,
    storeResponsiveMedia,
    buildFolderPath,
    normalizeFolderPath,
    buildPublicMediaUrl,
    safeUnlinkStoredFile,
    moveStoredFileToTrash,
    restoreStoredFileFromTrash,
    deleteTrashedFile,
    getDiskStorageStats,
} from "../config/mediaStorage.js";

function mapMediaRow(row) {
    if (!row) return null;
    return {
        id: String(row.id),
        name: row.name,
        originalName: row.original_name || row.name,
        url: row.url,
        type: row.type || "image",
        mimeType: row.mime_type || "",
        size: row.size || formatBytes(row.file_size_bytes || 0),
        fileSizeBytes: Number(row.file_size_bytes || 0),
        developerSlug: row.developer_slug || "general",
        projectId: row.project_id || null,
        projectSlug: row.project_slug || "common",
        folderPath: row.folder_path || "general/common",
        storagePath: row.storage_path || null,
        width: row.width ? Number(row.width) : null,
        height: row.height ? Number(row.height) : null,
        deletedAt: row.deleted_at || null,
        createdAt: row.created_at,
        updatedAt: row.updated_at || row.created_at,
    };
}

export async function persistUploadedFile(req, fileObj, meta = {}) {
    const validation = validateMediaBuffer(fileObj.buffer, fileObj.originalname, fileObj.mimetype);
    let finalBuffer = fileObj.buffer;
    let finalExt = validation.ext;
    let finalMime = validation.safeMime;
    let width = null;
    let height = null;

    if (meta.portrait && (validation.mediaType !== "image" || validation.isAnimatedGif)) {
        throw new PortraitConversionError("Choose a JPEG, PNG, WebP or AVIF photo for portrait conversion.", 422);
    }
    if (validation.mediaType === "image") {
        const optimized = meta.portrait
            ? await convertPortrait(fileObj.buffer, fileObj.originalname, validation.safeMime)
            : await processAndOptimizeImage(fileObj.buffer, validation);
        finalBuffer = optimized.buffer;
        finalExt = optimized.ext;
        finalMime = optimized.mimeType;
        width = optimized.width;
        height = optimized.height;
    }

    const customFolder = normalizeFolderPath(meta.folderPath);
    const folderParts = customFolder ? customFolder.split("/") : [];
    const developerSlug = folderParts[0] || sanitizeSegment(meta.developerSlug, "general");
    const projectSlug = folderParts[1] || (customFolder ? "root" : sanitizeSegment(meta.projectSlug || meta.projectId, "common"));
    const folderPath = customFolder || buildFolderPath(developerSlug, projectSlug);
    const targetDir = path.join(MEDIA_STORAGE_DIR, folderPath);
    fs.mkdirSync(targetDir, { recursive: true });

    const version = crypto.randomBytes(12).toString("hex");
    const id = `${Date.now()}-${version.slice(0, 8)}`;
    const sourceName = sanitizeFilenameBase(meta.name || fileObj.originalname);
    const baseName = meta.portrait ? sourceName + "-portrait-4k" : sourceName;
    const shouldGenerateResponsive = !meta.portrait && validation.mediaType === "image" &&
        finalBuffer !== fileObj.buffer && Boolean(width);
    const variantMarker = shouldGenerateResponsive ? `--w${width}` : "";
    const storedFileName = `${baseName}${variantMarker}--v${version}${finalExt}`;
    const relativePath = `${folderPath}/${storedFileName}`;
    const fullDiskPath = path.join(MEDIA_STORAGE_DIR, relativePath);

    await fs.promises.writeFile(fullDiskPath, finalBuffer, { flag: "wx" });

    const url = buildPublicMediaUrl(req, relativePath);
    const bytes = finalBuffer.length;
    const sizeLabel = formatBytes(bytes);
    const displayName = (!meta.portrait && (meta.name || "").trim()) || `${baseName}${finalExt}`;

    try {
        await query(
            `INSERT INTO media (
                id, name, original_name, url, type, mime_type, size, file_size_bytes,
                developer_slug, project_id, project_slug, folder_path, storage_path, width, height
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                id,
                displayName,
                fileObj.originalname || displayName,
                url,
                validation.mediaType,
                finalMime,
                sizeLabel,
                bytes,
                developerSlug,
                meta.projectId ? String(meta.projectId) : null,
                projectSlug,
                folderPath,
                relativePath,
                width,
                height,
            ]
        );
    } catch (error) {
        await fs.promises.unlink(fullDiskPath).catch(() => {});
        throw error;
    }

    if (shouldGenerateResponsive || meta.portrait) {
        setImmediate(() => {
            const jobs = [archiveImageOriginal(fileObj.buffer, version, validation.ext)];
            if (shouldGenerateResponsive) jobs.push(storeResponsiveMedia(fileObj.buffer, version));
            void Promise.allSettled(jobs);
        });
    }

    const rows = await query("SELECT * FROM media WHERE id = ? LIMIT 1", [id]);
    return mapMediaRow(rows?.[0]);
}

export const listMedia = async (req, res, next) => {
    try {
        const { type, developer, projectId, projectSlug, folder, search, trashed } = req.query;
        const showTrashed = String(trashed || "").toLowerCase() === "true";
        const conditions = [showTrashed ? "deleted_at IS NOT NULL" : "deleted_at IS NULL"];
        const params = [];

        if (type && type !== "all") {
            conditions.push("type = ?");
            params.push(type);
        }
        if (folder && folder !== "all") {
            const cleanFolder = normalizeFolderPath(folder);
            if (cleanFolder) {
                conditions.push("(folder_path = ? OR folder_path LIKE ?)");
                params.push(cleanFolder, `${cleanFolder}/%`);
            }
        }
        if (developer && developer !== "all") {
            conditions.push("developer_slug = ?");
            params.push(sanitizeSegment(developer, "general"));
        }
        if (projectId && projectId !== "all") {
            conditions.push("project_id = ?");
            params.push(String(projectId));
        }
        if (projectSlug && projectSlug !== "all") {
            conditions.push("project_slug = ?");
            params.push(sanitizeSegment(projectSlug, "common"));
        }
        if (search && String(search).trim()) {
            const like = `%${String(search).trim()}%`;
            conditions.push("(name LIKE ? OR original_name LIKE ? OR folder_path LIKE ? OR url LIKE ?)");
            params.push(like, like, like, like);
        }

        const whereClause = `WHERE ${conditions.join(" AND ")}`;
        const orderCol = showTrashed ? "deleted_at DESC" : "created_at DESC";
        const rows = await query(
            `SELECT * FROM media ${whereClause} ORDER BY ${orderCol}`,
            params
        );
        return renderSuccess(res, (rows || []).map(mapMediaRow), "Media retrieved successfully");
    } catch (err) {
        next(err);
    }
};

export const getStorageStats = async (req, res, next) => {
    try {
        const [disk, summaryRows, trashRows, folderRows] = await Promise.all([
            getDiskStorageStats(),
            query(`
                SELECT
                    COUNT(*) AS totalFiles,
                    COALESCE(SUM(file_size_bytes), 0) AS totalMediaBytes,
                    SUM(CASE WHEN type = 'image' THEN 1 ELSE 0 END) AS imageCount,
                    SUM(CASE WHEN type = 'video' THEN 1 ELSE 0 END) AS videoCount,
                    SUM(CASE WHEN type = 'document' THEN 1 ELSE 0 END) AS documentCount,
                    COALESCE(SUM(CASE WHEN type = 'image' THEN file_size_bytes ELSE 0 END), 0) AS imageBytes,
                    COALESCE(SUM(CASE WHEN type = 'video' THEN file_size_bytes ELSE 0 END), 0) AS videoBytes,
                    COALESCE(SUM(CASE WHEN type = 'document' THEN file_size_bytes ELSE 0 END), 0) AS documentBytes
                FROM media
                WHERE deleted_at IS NULL
            `),
            query(`SELECT COUNT(*) AS trashedCount FROM media WHERE deleted_at IS NOT NULL`),
            query(`
                SELECT developer_slug AS developerSlug, project_slug AS projectSlug,
                       COUNT(*) AS count, COALESCE(SUM(file_size_bytes), 0) AS bytes
                FROM media
                WHERE deleted_at IS NULL
                GROUP BY developer_slug, project_slug
                ORDER BY bytes DESC
                LIMIT 20
            `),
        ]);

        const summary = summaryRows?.[0] || {};
        const trashedCount = Number(trashRows?.[0]?.trashedCount || 0);
        return renderSuccess(
            res,
            {
                disk,
                media: {
                    totalFiles: Number(summary.totalFiles || 0),
                    trashedCount,
                    totalBytes: Number(summary.totalMediaBytes || 0),
                    totalFormatted: formatBytes(summary.totalMediaBytes || 0),
                    counts: {
                        image: Number(summary.imageCount || 0),
                        video: Number(summary.videoCount || 0),
                        document: Number(summary.documentCount || 0),
                    },
                    bytesByType: {
                        image: Number(summary.imageBytes || 0),
                        video: Number(summary.videoBytes || 0),
                        document: Number(summary.documentBytes || 0),
                    },
                },
                folders: (folderRows || []).map((f) => ({
                    developerSlug: f.developerSlug || "general",
                    projectSlug: f.projectSlug || "common",
                    count: Number(f.count || 0),
                    bytes: Number(f.bytes || 0),
                })),
            },
            "Storage statistics retrieved"
        );
    } catch (err) {
        next(err);
    }
};

export const handleUpload = async (req, res, next) => {
    try {
        ensureMediaDirectories();
        const files = [];
        if (req.file) files.push(req.file);
        if (Array.isArray(req.files)) files.push(...req.files);

        const meta = {
            name: req.body?.name,
            folderPath: req.body?.folderPath,
            developerSlug: req.body?.developerSlug || req.body?.developer,
            projectId: req.body?.projectId,
            projectSlug: req.body?.projectSlug,
            portrait: req.body?.portrait === "true",
        };

        if (files.length > 0) {
            const createdList = [];
            for (const f of files) {
                const saved = await persistUploadedFile(req, f, meta);
                createdList.push(saved);
            }
            const data = createdList.length === 1 && !Array.isArray(req.files) ? createdList[0] : createdList;
            return renderSuccess(res, data, "Media uploaded successfully", 201);
        }

        if (meta.portrait) {
            return renderError(res, "Choose a local photo for portrait conversion.", 400);
        }

        // External URL registration fallback
        const externalUrl = req.body?.url || req.body?.dataUrl;
        if (!externalUrl) {
            return renderError(res, "A file or external URL is required", 400);
        }

        const id = `${Date.now()}-${crypto.randomBytes(3).toString("hex")}`;
        const filename = (req.body?.name || "").trim() || `external-${id}`;
        const type = req.body?.type || "image";
        const developerSlug = sanitizeSegment(meta.developerSlug, "general");
        const projectSlug = sanitizeSegment(meta.projectSlug || meta.projectId, "common");
        const folderPath = buildFolderPath(developerSlug, projectSlug);

        await query(
            `INSERT INTO media (
                id, name, original_name, url, type, size, file_size_bytes,
                developer_slug, project_id, project_slug, folder_path
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                id,
                filename,
                filename,
                externalUrl,
                type,
                req.body?.size || "External",
                0,
                developerSlug,
                meta.projectId ? String(meta.projectId) : null,
                projectSlug,
                folderPath,
            ]
        );

        const rows = await query("SELECT * FROM media WHERE id = ? LIMIT 1", [id]);
        return renderSuccess(res, mapMediaRow(rows?.[0]), "External media added", 201);
    } catch (err) {
        if (err instanceof PortraitConversionError) {
            return renderError(res, err.message, err.statusCode);
        }
        next(err);
    }
};

export const handleChunkUpload = async (req, res, next) => {
    try {
        ensureMediaDirectories();
        const chunkFile = req.file;
        if (!chunkFile || !chunkFile.buffer) {
            return renderError(res, "Chunk binary is required", 400);
        }

        const uploadId = sanitizeSegment(req.body?.uploadId, "");
        const chunkIndex = Number(req.body?.chunkIndex);
        const totalChunks = Number(req.body?.totalChunks);
        const fileName = String(req.body?.fileName || "video.mp4");
        const mimeType = String(req.body?.mimeType || "video/mp4");

        if (!uploadId || !Number.isInteger(chunkIndex) || !Number.isInteger(totalChunks) || totalChunks < 1) {
            return renderError(res, "Invalid chunk metadata (uploadId, chunkIndex, totalChunks)", 400);
        }

        const uploadChunkDir = path.join(CHUNKS_TEMP_DIR, uploadId);
        fs.mkdirSync(uploadChunkDir, { recursive: true });
        await fs.promises.writeFile(path.join(uploadChunkDir, `${chunkIndex}.part`), chunkFile.buffer);

        // If more chunks remain, acknowledge partial progress
        const receivedParts = fs.readdirSync(uploadChunkDir).filter((f) => f.endsWith(".part"));
        if (receivedParts.length < totalChunks) {
            return renderSuccess(
                res,
                {
                    completed: false,
                    uploadId,
                    receivedChunks: receivedParts.length,
                    totalChunks,
                },
                "Chunk received"
            );
        }

        // Assemble all chunks in order
        const buffers = [];
        for (let i = 0; i < totalChunks; i += 1) {
            const partPath = path.join(uploadChunkDir, `${i}.part`);
            if (!fs.existsSync(partPath)) {
                return renderError(res, `Missing chunk ${i} during assembly`, 400);
            }
            buffers.push(await fs.promises.readFile(partPath));
        }

        const assembledBuffer = Buffer.concat(buffers);
        // Clean temp chunks
        fs.rmSync(uploadChunkDir, { recursive: true, force: true });

        const saved = await persistUploadedFile(
            req,
            {
                buffer: assembledBuffer,
                originalname: fileName,
                mimetype: mimeType,
            },
            {
                name: req.body?.name || fileName,
                folderPath: req.body?.folderPath,
                developerSlug: req.body?.developerSlug,
                projectId: req.body?.projectId,
                projectSlug: req.body?.projectSlug,
                portrait: req.body?.portrait === "true",
            }
        );

        return renderSuccess(res, { completed: true, media: saved }, "Chunked upload completed", 201);
    } catch (err) {
        if (err instanceof PortraitConversionError) {
            return renderError(res, err.message, err.statusCode);
        }
        next(err);
    }
};

export const updateMedia = async (req, res, next) => {
    try {
        const { id } = req.params;
        const existingRows = await query("SELECT * FROM media WHERE id = ? AND deleted_at IS NULL LIMIT 1", [String(id)]);
        if (!existingRows || existingRows.length === 0) {
            return renderError(res, "Media item not found", 404);
        }
        const existing = existingRows[0];

        // Optional file replacement
        if (req.file) {
            const validation = validateMediaBuffer(req.file.buffer, req.file.originalname, req.file.mimetype);
            let finalBuffer = req.file.buffer;
            let finalExt = validation.ext;
            let finalMime = validation.safeMime;
            let width = null;
            let height = null;

            if (validation.mediaType === "image") {
                const optimized = await processAndOptimizeImage(req.file.buffer, validation);
                finalBuffer = optimized.buffer;
                finalExt = optimized.ext;
                finalMime = optimized.mimeType;
                width = optimized.width;
                height = optimized.height;
            }

            const customFolder = normalizeFolderPath(req.body?.folderPath);
            const folderParts = customFolder ? customFolder.split("/") : [];
            const developerSlug = folderParts[0] || sanitizeSegment(req.body?.developerSlug || existing.developer_slug, "general");
            const projectSlug = folderParts[1] || (customFolder ? "root" : sanitizeSegment(req.body?.projectSlug || existing.project_slug, "common"));
            const folderPath = customFolder || existing.folder_path || buildFolderPath(developerSlug, projectSlug);
            const targetDir = path.join(MEDIA_STORAGE_DIR, folderPath);
            fs.mkdirSync(targetDir, { recursive: true });

            const baseName = sanitizeFilenameBase(req.body?.name || existing.name || req.file.originalname);
            const version = crypto.randomBytes(12).toString("hex");
            let variantMarker = "";
            if (validation.mediaType === "image" && finalBuffer !== req.file.buffer) {
                await archiveImageOriginal(req.file.buffer, version, validation.ext);
                const variants = await storeResponsiveMedia(req.file.buffer, version);
                if (variants.length > 0) variantMarker = `--w${width}`;
            }
            const storedFileName = `${baseName}${variantMarker}--v${version}${finalExt}`;
            const relativePath = `${folderPath}/${storedFileName}`;
            await fs.promises.writeFile(path.join(MEDIA_STORAGE_DIR, relativePath), finalBuffer, { flag: "wx" });

            const url = buildPublicMediaUrl(req, relativePath);
            const bytes = finalBuffer.length;

            await query(
                `UPDATE media SET
                    name = ?, original_name = ?, url = ?, type = ?, mime_type = ?,
                    size = ?, file_size_bytes = ?, developer_slug = ?, project_id = ?,
                    project_slug = ?, folder_path = ?, storage_path = ?, width = ?, height = ?
                 WHERE id = ?`,
                [
                    (req.body?.name || "").trim() || existing.name,
                    req.file.originalname || existing.original_name,
                    url,
                    validation.mediaType,
                    finalMime,
                    formatBytes(bytes),
                    bytes,
                    developerSlug,
                    req.body?.projectId !== undefined ? (req.body.projectId || null) : existing.project_id,
                    projectSlug,
                    folderPath,
                    relativePath,
                    width,
                    height,
                    String(id),
                ]
            );
            // Keep the previous public file available to listings that already reference it.
        } else {
            // Metadata rename / folder move (also moves stored file on disk and updates URL)
            const nextName = req.body?.name !== undefined ? String(req.body.name).trim() : existing.name;
            const customFolder = req.body?.folderPath !== undefined ? normalizeFolderPath(req.body.folderPath) : "";
            const folderParts = customFolder ? customFolder.split("/") : [];
            const developerSlug = folderParts[0] || (
                req.body?.developerSlug !== undefined
                    ? sanitizeSegment(req.body.developerSlug, "general")
                    : (existing.developer_slug || "general")
            );
            const projectSlug = folderParts[1] || (customFolder ? "root" : (
                req.body?.projectSlug !== undefined
                    ? sanitizeSegment(req.body.projectSlug, "common")
                    : (existing.project_slug || "common")
            ));
            const folderPath = customFolder || (
                req.body?.developerSlug !== undefined || req.body?.projectSlug !== undefined
                    ? buildFolderPath(developerSlug, projectSlug)
                    : (existing.folder_path || buildFolderPath(developerSlug, projectSlug))
            );

            let nextStoragePath = existing.storage_path;
            let nextUrl = existing.url;

            if (existing.storage_path && folderPath !== existing.folder_path) {
                const oldAbs = path.join(MEDIA_STORAGE_DIR, existing.storage_path);
                const fileName = path.posix.basename(existing.storage_path);
                const relNew = `${folderPath}/${fileName}`;
                const newAbs = path.join(MEDIA_STORAGE_DIR, relNew);
                if (fs.existsSync(oldAbs)) {
                    fs.mkdirSync(path.dirname(newAbs), { recursive: true });
                    try {
                        await fs.promises.rename(oldAbs, newAbs);
                    } catch {
                        await fs.promises.copyFile(oldAbs, newAbs);
                        await fs.promises.unlink(oldAbs);
                    }
                    nextStoragePath = relNew;
                    nextUrl = buildPublicMediaUrl(req, relNew);
                }
            }

            await query(
                `UPDATE media SET name = ?, url = ?, storage_path = ?, developer_slug = ?, project_id = ?, project_slug = ?, folder_path = ? WHERE id = ?`,
                [
                    nextName || existing.name,
                    nextUrl,
                    nextStoragePath,
                    developerSlug,
                    req.body?.projectId !== undefined ? (req.body.projectId || null) : existing.project_id,
                    projectSlug,
                    folderPath,
                    String(id),
                ]
            );
        }

        const updatedRows = await query("SELECT * FROM media WHERE id = ? LIMIT 1", [String(id)]);
        return renderSuccess(res, mapMediaRow(updatedRows?.[0]), "Media updated successfully");
    } catch (err) {
        next(err);
    }
};

export const listFolders = async (req, res, next) => {
    try {
        ensureMediaDirectories();
        const folderMap = new Map();

        // 1. Scan disk directories (up to 5 levels deep, excluding .chunks & _responsive)
        const walkDirs = (dir, prefix = "", depth = 0) => {
            if (depth >= 5 || !fs.existsSync(dir)) return;
            const entries = fs.readdirSync(dir, { withFileTypes: true });
            for (const entry of entries) {
                if (!entry.isDirectory() || entry.name.startsWith(".") || entry.name.startsWith("_")) continue;
                const rel = prefix ? `${prefix}/${entry.name}` : entry.name;
                if (!folderMap.has(rel)) {
                    folderMap.set(rel, { path: rel, fileCount: 0, totalBytes: 0 });
                }
                walkDirs(path.join(dir, entry.name), rel, depth + 1);
            }
        };
        walkDirs(MEDIA_STORAGE_DIR);

        // 2. Merge folder counts from MySQL media table
        const rows = await query(`
            SELECT folder_path AS folderPath, COUNT(*) AS fileCount, COALESCE(SUM(file_size_bytes), 0) AS totalBytes
            FROM media
            WHERE deleted_at IS NULL AND folder_path IS NOT NULL AND folder_path != ''
            GROUP BY folder_path
        `);
        for (const r of rows || []) {
            const fp = normalizeFolderPath(r.folderPath);
            if (!fp) continue;
            const existing = folderMap.get(fp) || { path: fp, fileCount: 0, totalBytes: 0 };
            existing.fileCount = Number(r.fileCount || 0);
            existing.totalBytes = Number(r.totalBytes || 0);
            folderMap.set(fp, existing);
        }

        const folders = Array.from(folderMap.values()).sort((a, b) => a.path.localeCompare(b.path));
        return renderSuccess(res, folders, "Media folders retrieved");
    } catch (err) {
        next(err);
    }
};

export const createFolder = async (req, res, next) => {
    try {
        ensureMediaDirectories();
        const raw = req.body?.folderPath || [req.body?.parentFolder, req.body?.folderName].filter(Boolean).join("/");
        const cleanFolder = normalizeFolderPath(raw);
        if (!cleanFolder) {
            return renderError(res, "Valid folder name is required (letters, numbers, - and _)", 400);
        }
        const targetDir = path.join(MEDIA_STORAGE_DIR, cleanFolder);
        if (!targetDir.startsWith(MEDIA_STORAGE_DIR)) {
            return renderError(res, "Invalid folder path", 400);
        }
        await fs.promises.mkdir(targetDir, { recursive: true });
        return renderSuccess(res, { path: cleanFolder, fileCount: 0, totalBytes: 0 }, "Folder created successfully", 201);
    } catch (err) {
        next(err);
    }
};

export const deleteFolder = async (req, res, next) => {
    try {
        ensureMediaDirectories();
        const raw = req.query?.folder || req.body?.folderPath || "";
        const cleanFolder = normalizeFolderPath(raw);
        if (!cleanFolder || cleanFolder.startsWith("_") || cleanFolder.startsWith(".")) {
            return renderError(res, "Valid folder path is required", 400);
        }

        const folderMedia = await query(
            "SELECT id, storage_path FROM media WHERE deleted_at IS NULL AND (folder_path = ? OR folder_path LIKE ?)",
            [cleanFolder, `${cleanFolder}/%`]
        );
        for (const row of folderMedia || []) {
            if (row.storage_path) {
                moveStoredFileToTrash(row.storage_path, row.id);
            }
        }

        const targetDir = path.resolve(MEDIA_STORAGE_DIR, cleanFolder);
        if (!targetDir.startsWith(MEDIA_STORAGE_DIR + path.sep)) {
            return renderError(res, "Invalid folder path", 400);
        }

        if (fs.existsSync(targetDir)) {
            await fs.promises.rm(targetDir, { recursive: true, force: true });
        }

        await query(
            "UPDATE media SET deleted_at = NOW() WHERE deleted_at IS NULL AND (folder_path = ? OR folder_path LIKE ?)",
            [cleanFolder, `${cleanFolder}/%`]
        );

        return renderSuccess(res, { path: cleanFolder }, "Folder moved to recovery trash");
    } catch (err) {
        next(err);
    }
};

export const moveFolders = async (req, res, next) => {
    try {
        ensureMediaDirectories();
        const rawSources = Array.isArray(req.body?.sourceFolders)
            ? req.body.sourceFolders
            : (req.body?.sourceFolder ? [req.body.sourceFolder] : []);
        const rawTarget = req.body?.targetParent ?? "";
        const targetParent = rawTarget ? normalizeFolderPath(rawTarget) : "";

        if (rawTarget && !targetParent) {
            return renderError(res, "Invalid target folder path", 400);
        }
        if (rawSources.length === 0) {
            return renderError(res, "Select at least one folder to move", 400);
        }

        const moved = [];
        for (const rawSrc of rawSources) {
            const cleanSrc = normalizeFolderPath(rawSrc);
            if (!cleanSrc || cleanSrc.startsWith("_") || cleanSrc.startsWith(".")) continue;

            const baseName = path.posix.basename(cleanSrc);
            const nextPath = targetParent ? `${targetParent}/${baseName}` : baseName;
            if (nextPath === cleanSrc || nextPath.startsWith(`${cleanSrc}/`)) {
                continue; // skip self or moving into own descendant
            }

            const srcAbs = path.resolve(MEDIA_STORAGE_DIR, cleanSrc);
            const destAbs = path.resolve(MEDIA_STORAGE_DIR, nextPath);
            if (
                !srcAbs.startsWith(MEDIA_STORAGE_DIR + path.sep) ||
                !destAbs.startsWith(MEDIA_STORAGE_DIR + path.sep)
            ) {
                continue;
            }

            if (fs.existsSync(srcAbs)) {
                fs.mkdirSync(path.dirname(destAbs), { recursive: true });
                if (!fs.existsSync(destAbs)) {
                    try {
                        await fs.promises.rename(srcAbs, destAbs);
                    } catch {
                        await fs.promises.cp(srcAbs, destAbs, { recursive: true });
                        await fs.promises.rm(srcAbs, { recursive: true, force: true });
                    }
                } else {
                    await fs.promises.cp(srcAbs, destAbs, { recursive: true, force: false });
                    await fs.promises.rm(srcAbs, { recursive: true, force: true });
                }
            } else {
                fs.mkdirSync(destAbs, { recursive: true });
            }

            const affectedRows = await query(
                "SELECT id, folder_path, storage_path FROM media WHERE deleted_at IS NULL AND (folder_path = ? OR folder_path LIKE ?)",
                [cleanSrc, `${cleanSrc}/%`]
            );

            for (const row of affectedRows || []) {
                const oldFp = row.folder_path || cleanSrc;
                const suffixFp = oldFp.slice(cleanSrc.length);
                const newFp = `${nextPath}${suffixFp}`;
                const parts = newFp.split("/");
                const devSlug = parts[0] || "general";
                const projSlug = parts[1] || "common";

                let newSp = row.storage_path || "";
                let newUrl = null;
                if (newSp && (newSp === cleanSrc || newSp.startsWith(`${cleanSrc}/`))) {
                    newSp = `${nextPath}${newSp.slice(cleanSrc.length)}`;
                    newUrl = buildPublicMediaUrl(req, newSp);
                }

                if (newUrl) {
                    await query(
                        "UPDATE media SET folder_path = ?, storage_path = ?, url = ?, developer_slug = ?, project_slug = ? WHERE id = ?",
                        [newFp, newSp, newUrl, devSlug, projSlug, String(row.id)]
                    );
                } else {
                    await query(
                        "UPDATE media SET folder_path = ?, developer_slug = ?, project_slug = ? WHERE id = ?",
                        [newFp, devSlug, projSlug, String(row.id)]
                    );
                }
            }

            moved.push({ from: cleanSrc, to: nextPath });
        }

        return renderSuccess(res, { moved }, `Moved ${moved.length} folder(s)`);
    } catch (err) {
        next(err);
    }
};

export const deleteMedia = async (req, res, next) => {
    try {
        const { id } = req.params;
        const permanent = String(req.query?.permanent || "").toLowerCase() === "true";
        const rows = await query("SELECT * FROM media WHERE id = ? LIMIT 1", [String(id)]);
        if (!rows || rows.length === 0) {
            return renderError(res, "Media item not found", 404);
        }
        const row = rows[0];

        if (permanent) {
            if (row.storage_path) {
                safeUnlinkStoredFile(row.storage_path);
            }
            deleteTrashedFile(id);
            await query("DELETE FROM media WHERE id = ?", [String(id)]);
            return renderSuccess(res, null, "Media permanently deleted");
        }

        if (row.storage_path) {
            moveStoredFileToTrash(row.storage_path, id);
        }
        const trashRes = await TrashService.softDelete({
            moduleKey: "media",
            id: String(id),
            actor: req.user,
            reason: req.body?.reason || req.query?.reason,
        });
        return renderSuccess(res, trashRes || { id: String(id) }, "Media moved to Trash Bin");
    } catch (err) {
        next(err);
    }
};

export const restoreMedia = async (req, res, next) => {
    try {
        const { id } = req.params;
        const rows = await query("SELECT * FROM media WHERE id = ? AND deleted_at IS NOT NULL LIMIT 1", [String(id)]);
        if (!rows || rows.length === 0) {
            return renderError(res, "Deleted media item not found", 404);
        }
        const row = rows[0];

        if (row.storage_path) {
            const restored = restoreStoredFileFromTrash(row.storage_path, id);
            const expectedPath = path.resolve(MEDIA_STORAGE_DIR, row.storage_path);
            if (!restored && !fs.existsSync(expectedPath)) {
                return renderError(res, "Stored file could not be found in recovery trash", 404);
            }
        }

        await query("UPDATE media SET deleted_at = NULL WHERE id = ?", [String(id)]);
        const updatedRows = await query("SELECT * FROM media WHERE id = ? LIMIT 1", [String(id)]);
        return renderSuccess(res, mapMediaRow(updatedRows?.[0]), "Media recovered successfully");
    } catch (err) {
        next(err);
    }
};

export const emptyTrash = async (req, res, next) => {
    try {
        const trashedRows = await query("SELECT id, storage_path FROM media WHERE deleted_at IS NOT NULL");
        for (const row of trashedRows || []) {
            if (row.storage_path) {
                safeUnlinkStoredFile(row.storage_path);
            }
            deleteTrashedFile(row.id);
        }
        await query("DELETE FROM media WHERE deleted_at IS NOT NULL");
        return renderSuccess(res, { deletedCount: (trashedRows || []).length }, "Recovery trash emptied");
    } catch (err) {
        next(err);
    }
};
