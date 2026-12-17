import { apiRequest, buildApiUrl, getAuthToken, clearApiCache } from "./api";

const CHUNK_THRESHOLD_BYTES = 700 * 1024; // 700 KB (safely under Hostinger 1 MB proxy limit)
const CHUNK_SIZE_BYTES = 512 * 1024; // 512 KB per chunk (+ multipart headers stays < 600 KB)

function sleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
}

function sendFormDataWithProgress(url, formData, onProgress) {
    return new Promise((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open("POST", url);
        xhr.timeout = 120000;
        const token = getAuthToken();
        if (token) {
            xhr.setRequestHeader("Authorization", `Bearer ${token}`);
        }
        xhr.upload.onprogress = (event) => {
            if (event.lengthComputable && typeof onProgress === "function") {
                onProgress(Math.min(99, Math.round((event.loaded / event.total) * 100)));
            }
        };
        xhr.onload = () => {
            try {
                const json = JSON.parse(xhr.responseText || "{}");
                if (xhr.status >= 200 && xhr.status < 300) {
                    if (typeof onProgress === "function") onProgress(100);
                    resolve(json?.data !== undefined ? json.data : json);
                } else {
                    reject(new Error(json?.message || json?.error || `Upload failed (${xhr.status})`));
                }
            } catch {
                reject(new Error(`Upload failed with status ${xhr.status}`));
            }
        };
        xhr.onerror = () => reject(new Error("Network error during upload"));
        xhr.ontimeout = () => reject(new Error("Upload timed out"));
        xhr.send(formData);
    });
}

async function sendFormDataWithRetry(url, buildFormData, onProgress, maxRetries = 2) {
    let lastErr;
    for (let attempt = 0; attempt <= maxRetries; attempt += 1) {
        try {
            return await sendFormDataWithProgress(url, buildFormData(), onProgress);
        } catch (err) {
            lastErr = err;
            const isTransient = /network error|timed out/i.test(err?.message || "");
            if (!isTransient || attempt === maxRetries) {
                throw err;
            }
            await sleep(500 * (attempt + 1));
        }
    }
    throw lastErr;
}

async function uploadInChunks(file, options = {}, onProgress) {
    const totalChunks = Math.ceil(file.size / CHUNK_SIZE_BYTES);
    const uploadId = `vid-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
    const url = buildApiUrl("/uploads/chunk");
    let finalMedia = null;

    for (let idx = 0; idx < totalChunks; idx += 1) {
        const start = idx * CHUNK_SIZE_BYTES;
        const end = Math.min(file.size, start + CHUNK_SIZE_BYTES);
        const chunkBlob = file.slice(start, end);

        const buildChunkFormData = () => {
            const formData = new FormData();
            formData.append("chunk", chunkBlob, file.name);
            formData.append("uploadId", uploadId);
            formData.append("chunkIndex", String(idx));
            formData.append("totalChunks", String(totalChunks));
            formData.append("fileName", file.name);
            formData.append("mimeType", file.type || "application/octet-stream");
            if (options.name) formData.append("name", options.name);
            if (options.folderPath) formData.append("folderPath", options.folderPath);
            if (options.developerSlug) formData.append("developerSlug", options.developerSlug);
            if (options.projectId) formData.append("projectId", String(options.projectId));
            if (options.projectSlug) formData.append("projectSlug", options.projectSlug);
            if (options.portrait) formData.append("portrait", "true");
            return formData;
        };

        const res = await sendFormDataWithRetry(
            url,
            buildChunkFormData,
            (chunkPct) => {
                if (typeof onProgress === "function") {
                    const overall = Math.round(((idx + chunkPct / 100) / totalChunks) * 100);
                    onProgress(Math.min(99, overall));
                }
            },
            options.portrait ? 0 : 2
        );

        if (res?.completed && res?.media) {
            finalMedia = res.media;
        }
    }

    if (typeof onProgress === "function") onProgress(100);
    clearApiCache("/uploads");
    return finalMedia;
}

export const uploadService = {
    async listMedia(params = {}) {
        const queryObj = typeof params === "string" ? { type: params } : { ...params };
        const clean = {};
        Object.entries(queryObj).forEach(([k, v]) => {
            if (v !== undefined && v !== null && v !== "" && v !== "all") {
                clean[k] = v;
            }
        });
        const qs = new URLSearchParams(clean).toString();
        return apiRequest(`/uploads${qs ? `?${qs}` : ""}`);
    },

    async listFolders() {
        return apiRequest("/uploads/folders", { cache: "no-store" });
    },

    async createFolder(folderPath) {
        const res = await apiRequest("/uploads/folders", {
            method: "POST",
            body: JSON.stringify({ folderPath }),
        });
        clearApiCache("/uploads");
        return res;
    },

    async deleteFolder(folderPath) {
        const res = await apiRequest(`/uploads/folders?folder=${encodeURIComponent(folderPath)}`, {
            method: "DELETE",
        });
        clearApiCache("/uploads");
        return res;
    },

    async moveFolders(sourceFolders = [], targetParent = "") {
        const res = await apiRequest("/uploads/folders/move", {
            method: "POST",
            body: JSON.stringify({ sourceFolders, targetParent }),
        });
        clearApiCache("/uploads");
        return res;
    },

    async getStats() {
        return apiRequest("/uploads/stats", { cache: "no-store" });
    },

    async uploadFileWithProgress(file, options = {}, onProgress) {
        if (!file) throw new Error("No file selected");

        if (file.size > CHUNK_THRESHOLD_BYTES) {
            return uploadInChunks(file, options, onProgress);
        }

        const buildSingleFormData = () => {
            const formData = new FormData();
            formData.append("file", file);
            if (options.type) formData.append("type", options.type);
            if (options.name) formData.append("name", options.name);
            if (options.folderPath) formData.append("folderPath", options.folderPath);
            if (options.developerSlug) formData.append("developerSlug", options.developerSlug);
            if (options.projectId) formData.append("projectId", String(options.projectId));
            if (options.projectSlug) formData.append("projectSlug", options.projectSlug);
            if (options.portrait) formData.append("portrait", "true");
            return formData;
        };

        const result = await sendFormDataWithRetry(
            buildApiUrl("/uploads"),
            buildSingleFormData,
            onProgress,
            options.portrait ? 0 : 2
        );
        clearApiCache("/uploads");
        return result;
    },

    async uploadFile(file, typeHint = "image", meta = {}) {
        return this.uploadFileWithProgress(file, { type: typeHint, ...meta });
    },

    async updateMedia(id, payload = {}) {
        if (payload.file) {
            const formData = new FormData();
            formData.append("file", payload.file);
            if (payload.name) formData.append("name", payload.name);
            if (payload.folderPath) formData.append("folderPath", payload.folderPath);
            if (payload.developerSlug) formData.append("developerSlug", payload.developerSlug);
            if (payload.projectId !== undefined) formData.append("projectId", String(payload.projectId || ""));
            if (payload.projectSlug) formData.append("projectSlug", payload.projectSlug);
            const res = await apiRequest(`/uploads/${id}`, {
                method: "PATCH",
                body: formData,
            });
            clearApiCache("/uploads");
            return res;
        }
        const res = await apiRequest(`/uploads/${id}`, {
            method: "PATCH",
            body: JSON.stringify(payload),
        });
        clearApiCache("/uploads");
        return res;
    },

    async addExternalMedia({ name, url, type = "video", developerSlug, projectId, projectSlug }) {
        const res = await apiRequest("/uploads/external", {
            method: "POST",
            body: JSON.stringify({ name, url, type, developerSlug, projectId, projectSlug }),
        });
        clearApiCache("/uploads");
        return res;
    },

    async listTrashedMedia() {
        return apiRequest("/uploads?trashed=true", { cache: "no-store" });
    },

    async removeMedia(id, permanent = false) {
        const res = await apiRequest(`/uploads/${id}${permanent ? "?permanent=true" : ""}`, { method: "DELETE" });
        clearApiCache("/uploads");
        return res;
    },

    async restoreMedia(id) {
        const res = await apiRequest(`/uploads/${id}/restore`, { method: "POST" });
        clearApiCache("/uploads");
        return res;
    },

    async emptyTrash() {
        const res = await apiRequest("/uploads/trash/empty", { method: "DELETE" });
        clearApiCache("/uploads");
        return res;
    },
};
