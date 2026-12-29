import fs from "fs";
import path from "path";
import crypto from "crypto";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const backendRoot = path.resolve(__dirname, "../..");

/**
 * Private directory OUTSIDE /uploads and /media so resumes are NEVER publicly accessible.
 */
export function getPrivateResumeDir() {
    const customDir = (process.env.PRIVATE_RESUME_DIR || "").trim();
    return customDir ? path.resolve(customDir) : path.join(backendRoot, "private-resumes");
}

function ensurePrivateDir() {
    const dir = getPrivateResumeDir();
    if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true, mode: 0o700 });
    }
    return dir;
}

const ALLOWED_EXTENSIONS = new Set([".pdf", ".doc", ".docx"]);

function sanitizeExtension(originalName = "") {
    const ext = path.extname(String(originalName || "")).toLowerCase();
    return ALLOWED_EXTENSIONS.has(ext) ? ext : ".pdf";
}

function sanitizeDownloadFilename(originalName = "resume.pdf") {
    const base = path.basename(String(originalName || "resume.pdf"))
        .replace(/[^\w.\- ()]/g, "_")
        .slice(0, 120);
    return base || "resume.pdf";
}

/**
 * Saves a resume buffer to private storage and returns ONLY an opaque storage key
 * (never an internal filesystem path).
 */
export function savePrivateResume(fileBuffer, originalName, applicationId = "") {
    if (!fileBuffer || !Buffer.isBuffer(fileBuffer) || fileBuffer.length === 0) {
        return null;
    }
    const dir = ensurePrivateDir();
    const ext = sanitizeExtension(originalName);
    const safePrefix = String(applicationId || "app")
        .replace(/[^a-zA-Z0-9_-]/g, "")
        .slice(0, 32) || "app";
    const storageKey = `${safePrefix}-${Date.now()}-${crypto.randomBytes(12).toString("hex")}${ext}`;
    const targetPath = path.join(dir, storageKey);
    fs.writeFileSync(targetPath, fileBuffer, { mode: 0o600 });
    return storageKey;
}

/**
 * Resolves a stored opaque key to an absolute path strictly inside PRIVATE_RESUME_DIR.
 * Returns null if the key is invalid or attempts path traversal.
 */
export function resolvePrivateResumePath(storageKey) {
    if (!storageKey || typeof storageKey !== "string") return null;
    const cleanKey = path.basename(storageKey);
    if (cleanKey !== storageKey || cleanKey.includes("..")) return null;
    const dir = getPrivateResumeDir();
    const fullPath = path.resolve(dir, cleanKey);
    const normalizedDir = path.resolve(dir) + path.sep;
    if (!fullPath.startsWith(normalizedDir)) return null;
    if (!fs.existsSync(fullPath)) return null;
    return fullPath;
}

/**
 * Builds the absolute HTTPS URL to the authenticated resume download endpoint.
 * Never returns internal paths or short-lived signed tokens.
 */
export function buildAuthenticatedResumeUrl(applicationId) {
    const rawBase = (
        process.env.PUBLIC_API_URL ||
        process.env.BACKEND_PUBLIC_URL ||
        process.env.API_BASE_URL ||
        ""
    ).trim().replace(/\/+$/, "");

    if (!rawBase) return "";
    const apiBase = rawBase.endsWith("/api") ? rawBase : `${rawBase}/api`;
    return `${apiBase}/careers/applications/${encodeURIComponent(String(applicationId))}/resume`;
}

export function getSafeDownloadFilename(name) {
    return sanitizeDownloadFilename(name);
}
