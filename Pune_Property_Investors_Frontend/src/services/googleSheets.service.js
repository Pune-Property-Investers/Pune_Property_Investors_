import { apiRequest } from "./api";

const BASE = "/admin/integrations/google-sheets/job-applications";

export const googleSheetsService = {
    async getSettings() {
        return apiRequest(`${BASE}/settings`, { skipCache: true });
    },

    async saveSettings(payload) {
        return apiRequest(`${BASE}/settings`, {
            method: "PUT",
            body: JSON.stringify(payload),
        });
    },

    async saveCredentials(payload) {
        return apiRequest(`${BASE}/credentials`, {
            method: "PUT",
            body: JSON.stringify(payload),
        });
    },

    async clearCredentials() {
        return apiRequest(`${BASE}/credentials`, {
            method: "DELETE",
        });
    },

    async testConnection() {
        return apiRequest(`${BASE}/test-connection`, { method: "POST" });
    },

    async validateMapping() {
        return apiRequest(`${BASE}/validate-mapping`, { method: "POST" });
    },

    async sendTestApplication() {
        return apiRequest(`${BASE}/send-test`, { method: "POST" });
    },

    async syncPending() {
        return apiRequest(`${BASE}/sync-pending`, { method: "POST" });
    },

    async retryFailed() {
        return apiRequest(`${BASE}/retry-failed`, { method: "POST" });
    },

    async getHistoricalPreview(filters = {}) {
        return apiRequest(`${BASE}/historical-preview`, {
            method: "POST",
            body: JSON.stringify(filters),
        });
    },

    async startHistoricalSync(filters = {}) {
        return apiRequest(`${BASE}/historical-sync`, {
            method: "POST",
            body: JSON.stringify(filters),
        });
    },

    async syncBulk(applicationIds = []) {
        return apiRequest(`${BASE}/sync-bulk`, {
            method: "POST",
            body: JSON.stringify({ applicationIds }),
        });
    },

    async syncSingle(applicationId) {
        return apiRequest(`${BASE}/${encodeURIComponent(String(applicationId))}/sync`, {
            method: "POST",
        });
    },

    async getStatusMap() {
        return apiRequest(`${BASE}/status-map`, { skipCache: true });
    },

    async getLogs(params = {}) {
        const qs = new URLSearchParams(
            Object.entries(params).filter(([, v]) => v !== undefined && v !== null && String(v) !== "")
        ).toString();
        return apiRequest(`${BASE}/logs${qs ? `?${qs}` : ""}`, { skipCache: true });
    },
};
