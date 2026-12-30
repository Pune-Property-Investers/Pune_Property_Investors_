import { apiRequest } from "./api";

const BASE = "/admin/integrations/google-sheets/property-leads";

export const propertyLeadsSheetsService = {
    async getSettings() {
        return apiRequest(`${BASE}/settings`, { skipCache: true });
    },

    async saveSettings(payload) {
        return apiRequest(`${BASE}/settings`, {
            method: "PUT",
            body: JSON.stringify(payload),
        });
    },

    async testConnection() {
        return apiRequest(`${BASE}/test-connection`, { method: "POST" });
    },

    async validateMapping() {
        return apiRequest(`${BASE}/validate-mapping`, { method: "POST" });
    },

    async sendTestLead() {
        return apiRequest(`${BASE}/send-test`, { method: "POST" });
    },

    async syncPending() {
        return apiRequest(`${BASE}/sync-pending`, { method: "POST" });
    },

    async retryFailed() {
        return apiRequest(`${BASE}/retry-failed`, { method: "POST" });
    },

    async syncExisting(payload = { mode: "unsynced", limit: 100 }) {
        return apiRequest(`${BASE}/sync-existing`, {
            method: "POST",
            body: JSON.stringify(payload),
        });
    },

    async syncSingle(leadId) {
        return apiRequest(`${BASE}/${encodeURIComponent(String(leadId))}/sync`, {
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
