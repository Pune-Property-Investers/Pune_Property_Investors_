import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import sharp from "sharp";
import { RESPONSIVE_WIDTHS, writeImageVariants } from "../utils/imageVariants.js";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const LOCAL_DEV_STORAGE_DIR = path.resolve(__dirname, "../../uploads");

function resolvePersistentStorageDir() {
    const envDir = (process.env.MEDIA_STORAGE_DIR || "").trim();
    if (envDir) return path.resolve(envDir);

    // Hostinger Node.js deploys into <domain_root>/hbuilds/versions/<hash>/...
    // Storing uploads inside hbuilds/ causes every GitHub redeploy to lose uploaded files.
    // Place default storage in <domain_root>/ppi_media_uploads so files persist across deploys.
    const normalized = __dirname.replace(/\\/g, "/");
    const hbuildsIdx = normalized.indexOf("/hbuilds/");
    if (hbuildsIdx > 0) {
        const domainRoot = normalized.slice(0, hbuildsIdx);
        return path.join(domainRoot, "ppi_media_uploads");
    }

    return LOCAL_DEV_STORAGE_DIR;
}

export const MEDIA_STORAGE_DIR = resolvePersistentStorageDir();

export const CHUNKS_TEMP_DIR = path.join(MEDIA_STORAGE_DIR, ".chunks");
const MEDIA_ORIGINALS_DIR = path.resolve(
    (process.env.MEDIA_ORIGINALS_DIR || "").trim() ||
    path.join(path.dirname(MEDIA_STORAGE_DIR), `${path.basename(MEDIA_STORAGE_DIR)}-originals`)
);

export async function archiveImageOriginal(buffer, id, extension) {
    const relativeToPublic = path.relative(MEDIA_STORAGE_DIR, MEDIA_ORIGINALS_DIR);
    if (!relativeToPublic || (!path.isAbsolute(relativeToPublic) && !relativeToPublic.startsWith(`..${path.sep}`) && relativeToPublic !== "..")) {
        throw new Error("MEDIA_ORIGINALS_DIR must be outside the public media directory");
    }
    await fs.promises.mkdir(MEDIA_ORIGINALS_DIR, { recursive: true });
    await fs.promises.writeFile(path.join(MEDIA_ORIGINALS_DIR, `${id}${extension}`), buffer, { flag: "wx" });
}

export async function storeResponsiveMedia(buffer, version) {
    const directory = path.join(MEDIA_STORAGE_DIR, "_responsive", version);
    return writeImageVariants(buffer, RESPONSIVE_WIDTHS.general, async (width, render) => {
        await fs.promises.mkdir(directory, { recursive: true });
        const data = await render();
        await fs.promises.writeFile(path.join(directory, `${width}--v${version}.webp`), data, { flag: "wx" });
    });
}

export const MAX_IMAGE_BYTES = (Number(process.env.MAX_IMAGE_MB) || 15) * 1024 * 1024;
export const MAX_VIDEO_BYTES = (Number(process.env.MAX_VIDEO_MB) || 1024) * 1024 * 1024;
export const MAX_PDF_BYTES = (Number(process.env.MAX_PDF_MB) || 25) * 1024 * 1024;

function copyMissingFilesRecursive(srcDir, destDir) {
    if (!fs.existsSync(srcDir)) return;
    let entries = [];
    try {
        entries = fs.readdirSync(srcDir, { withFileTypes: true });
    } catch {
        return;
    }
    for (const entry of entries) {
        if (entry.name.startsWith(".")) continue; // skip .chunks
        const srcPath = path.join(srcDir, entry.name);
        const destPath = path.join(destDir, entry.name);
        if (entry.isDirectory()) {
            fs.mkdirSync(destPath, { recursive: true });
            copyMissingFilesRecursive(srcPath, destPath);
        } else if (entry.isFile() && !fs.existsSync(destPath)) {
            try {
                fs.mkdirSync(destDir, { recursive: true });
                fs.copyFileSync(srcPath, destPath);
            } catch {
                // ignore non-fatal copy error
            }
        }
    }
}

let legacyRecoveryRan = false;
function recoverLegacyHostingerUploads() {
    if (legacyRecoveryRan) return;
    legacyRecoveryRan = true;

    const normalized = __dirname.replace(/\\/g, "/");
    const hbuildsIdx = normalized.indexOf("/hbuilds/");
    if (hbuildsIdx <= 0) return;

    const versionsDir = path.join(normalized.slice(0, hbuildsIdx), "hbuilds", "versions");
    if (!fs.existsSync(versionsDir)) return;

    try {
        const versionFolders = fs.readdirSync(versionsDir, { withFileTypes: true });
        for (const vf of versionFolders) {
            if (!vf.isDirectory()) continue;
            const candidateUploads = path.join(versionsDir, vf.name, "uploads");
            if (candidateUploads !== MEDIA_STORAGE_DIR && fs.existsSync(candidateUploads)) {
                copyMissingFilesRecursive(candidateUploads, MEDIA_STORAGE_DIR);
            }
        }
    } catch {
        // non-fatal
    }
}

export function ensureMediaDirectories() {
    fs.mkdirSync(MEDIA_STORAGE_DIR, { recursive: true });
    fs.mkdirSync(CHUNKS_TEMP_DIR, { recursive: true });
    recoverLegacyHostingerUploads();
}

ensureMediaDirectories();

const BLOCKED_EXTENSIONS = new Set([
    ".php", ".php3", ".php4", ".php5", ".phtml", ".phar",
    ".js", ".mjs", ".cjs", ".jsx", ".ts", ".tsx",
    ".html", ".htm", ".xhtml", ".svg", ".xml",
    ".exe", ".dll", ".bat", ".cmd", ".sh", ".ps1",
    ".py", ".rb", ".pl", ".cgi", ".asp", ".aspx", ".jsp",
    ".htaccess", ".env"
]);

export function sanitizeSegment(value, fallback = "general") {
    const cleaned = String(value || "")
        .toLowerCase()
        .trim()
        .replace(/[^a-z0-9_-]+/g, "-")
        .replace(/^-+|-+$/g, "")
        .slice(0, 80);
    return cleaned || fallback;
}

export function sanitizeFilenameBase(originalName = "file") {
    const ext = path.extname(originalName);
    const base = path.basename(originalName, ext);
    return sanitizeSegment(base, "media");
}

export function formatBytes(bytes = 0) {
    const num = Number(bytes) || 0;
    if (num < 1024) return `${num} B`;
    if (num < 1024 * 1024) return `${(num / 1024).toFixed(1)} KB`;
    if (num < 1024 * 1024 * 1024) return `${(num / (1024 * 1024)).toFixed(2)} MB`;
    return `${(num / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

/**
 * Validates file extension, MIME type, and binary magic bytes to prevent malicious uploads.
 */
export function validateMediaBuffer(buffer, originalName = "", mimeType = "") {
    if (!buffer || !Buffer.isBuffer(buffer) || buffer.length < 4) {
        const err = new Error("Empty or unreadable file buffer");
        err.statusCode = 400;
        throw err;
    }

    const ext = path.extname(String(originalName || "")).toLowerCase();
    if (BLOCKED_EXTENSIONS.has(ext)) {
        const err = new Error(`Blocked unsafe file extension: ${ext}`);
        err.statusCode = 400;
        throw err;
    }

    const mime = String(mimeType || "").toLowerCase();

    // Magic-byte signatures
    const isJpeg = buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
    const isPng =
        buffer[0] === 0x89 &&
        buffer[1] === 0x50 &&
        buffer[2] === 0x4e &&
        buffer[3] === 0x47;
    const isGif =
        buffer.subarray(0, 6).toString("ascii") === "GIF87a" ||
        buffer.subarray(0, 6).toString("ascii") === "GIF89a";
    const isWebp =
        buffer.length >= 12 &&
        buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
        buffer.subarray(8, 12).toString("ascii") === "WEBP";
    const isPdf = buffer.subarray(0, 5).toString("ascii") === "%PDF-";
    const isWebm =
        buffer[0] === 0x1a &&
        buffer[1] === 0x45 &&
        buffer[2] === 0xdf &&
        buffer[3] === 0xa3;
    const ftypBrand =
        buffer.length >= 12 && buffer.subarray(4, 8).toString("ascii") === "ftyp"
            ? buffer.subarray(8, 12).toString("ascii").toLowerCase()
            : "";
    const isAvif = ftypBrand === "avif" || ftypBrand === "avis";
    const isMp4OrMov =
        Boolean(ftypBrand) &&
        !isAvif &&
        (mime.startsWith("video/") || [".mp4", ".m4v", ".mov"].includes(ext) || ["isom", "mp41", "mp42", "qt  ", "avc1", "m4v "].includes(ftypBrand));

    if (isJpeg || isPng || isGif || isWebp || isAvif) {
        if (buffer.length > MAX_IMAGE_BYTES) {
            const err = new Error(`Image exceeds ${MAX_IMAGE_BYTES / (1024 * 1024)} MB limit`);
            err.statusCode = 400;
            throw err;
        }
        return {
            mediaType: "image",
            ext: isJpeg ? ".jpg" : isPng ? ".png" : isGif ? ".gif" : isWebp ? ".webp" : ".avif",
            safeMime: isJpeg
                ? "image/jpeg"
                : isPng
                    ? "image/png"
                    : isGif
                        ? "image/gif"
                        : isWebp
                            ? "image/webp"
                            : "image/avif",
            isAnimatedGif: isGif,
        };
    }

    if (isMp4OrMov || isWebm) {
        if (buffer.length > MAX_VIDEO_BYTES) {
            const err = new Error(`Video exceeds ${MAX_VIDEO_BYTES / (1024 * 1024)} MB limit`);
            err.statusCode = 400;
            throw err;
        }
        return {
            mediaType: "video",
            ext: isWebm ? ".webm" : ".mp4",
            safeMime: isWebm ? "video/webm" : "video/mp4",
            isAnimatedGif: false,
        };
    }

    if (isPdf) {
        if (buffer.length > MAX_PDF_BYTES) {
            const err = new Error(`PDF exceeds ${MAX_PDF_BYTES / (1024 * 1024)} MB limit`);
            err.statusCode = 400;
            throw err;
        }
        return {
            mediaType: "document",
            ext: ".pdf",
            safeMime: "application/pdf",
            isAnimatedGif: false,
        };
    }

    const err = new Error("Unsupported or invalid file signature. Allowed: JPG, PNG, WebP, AVIF, MP4, WebM, MOV, PDF.");
    err.statusCode = 400;
    throw err;
}

/**
 * Automatically converts supported raster images to optimized WebP without significant quality loss.
 */
export async function processAndOptimizeImage(buffer, validation) {
    if (validation.isAnimatedGif) {
        return {
            buffer,
            ext: ".gif",
            mimeType: "image/gif",
            width: null,
            height: null,
        };
    }

    try {
        const source = sharp(buffer);
        if (((await source.metadata()).pages || 1) > 1) {
            return { buffer, ext: validation.ext, mimeType: validation.safeMime, width: null, height: null };
        }
        const { data, info } = await source
            .autoOrient()
            .webp({ quality: 84, effort: 4 })
            .toBuffer({ resolveWithObject: true });

        return {
            buffer: data,
            ext: ".webp",
            mimeType: "image/webp",
            width: info?.width || null,
            height: info?.height || null,
        };
    } catch {
        // Safe fallback if sharp cannot process a specific image variant
        return {
            buffer,
            ext: validation.ext,
            mimeType: validation.safeMime,
            width: null,
            height: null,
        };
    }
}

export function buildFolderPath(developerSlug = "", projectSlug = "") {
    const dev = sanitizeSegment(developerSlug, "general");
    const proj = sanitizeSegment(projectSlug, "common");
    return `${dev}/${proj}`;
}

export function normalizeFolderPath(rawPath = "") {
    const parts = String(rawPath || "")
        .split(/[\\/]+/)
        .map((p) => sanitizeSegment(p, ""))
        .filter((p) => p && p !== "chunks" && p !== ".chunks")
        .slice(0, 3);
    return parts.join("/");
}

export function buildPublicMediaUrl(req, relativePath) {
    const cleanRel = String(relativePath || "").replace(/^\/+/, "");
    const configuredBase = (process.env.MEDIA_BASE_URL || "").trim().replace(/\/+$/, "");
    if (configuredBase) {
        return `${configuredBase}/${cleanRel}`;
    }

    const forwardedProto = String(req.headers["x-forwarded-proto"] || "").split(",")[0].trim();
    const protocol = forwardedProto || (process.env.NODE_ENV === "production" ? "https" : req.protocol || "http");
    const host = req.get("host") || `localhost:${process.env.PORT || 5000}`;
    return `${protocol}://${host}/media/${cleanRel}`;
}

export function safeUnlinkStoredFile(storagePath) {
    if (!storagePath) return;
    try {
        const resolved = path.resolve(MEDIA_STORAGE_DIR, storagePath);
        if (resolved.startsWith(MEDIA_STORAGE_DIR) && fs.existsSync(resolved)) {
            fs.unlinkSync(resolved);
        }
    } catch {
        // Ignore cleanup errors
    }
}

export async function getDiskStorageStats() {
    ensureMediaDirectories();
    const quotaGb = Number(process.env.MEDIA_STORAGE_QUOTA_GB || 0);
    try {
        const stats = await fs.promises.statfs(MEDIA_STORAGE_DIR);
        const blockSize = Number(stats.bsize || 4096);
        const diskTotal = Number(stats.blocks || 0) * blockSize;
        const diskAvailable = Number(stats.bavail ?? stats.bfree ?? 0) * blockSize;
        const totalBytes = quotaGb > 0 ? quotaGb * 1024 * 1024 * 1024 : diskTotal;
        const availableBytes = quotaGb > 0 ? Math.min(totalBytes, diskAvailable) : diskAvailable;
        const usedDiskBytes = Math.max(0, totalBytes - availableBytes);
        return {
            supported: true,
            totalBytes,
            availableBytes,
            usedDiskBytes,
            storageDir: MEDIA_STORAGE_DIR,
            mediaDomain: (process.env.MEDIA_BASE_URL || "").trim() || null,
        };
    } catch {
        return {
            supported: false,
            totalBytes: quotaGb > 0 ? quotaGb * 1024 * 1024 * 1024 : null,
            availableBytes: null,
            usedDiskBytes: null,
            storageDir: MEDIA_STORAGE_DIR,
            mediaDomain: (process.env.MEDIA_BASE_URL || "").trim() || null,
        };
    }
}
