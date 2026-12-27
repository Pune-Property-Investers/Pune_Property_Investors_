import { apiRequest } from "./api";

export const trashService = {
    async getSummary() {
        return apiRequest("/admin/trash/summary");
    },

    async list(params = {}) {
        const clean = {};
        Object.entries(params).forEach(([k, v]) => {
            if (v !== undefined && v !== null && String(v).trim() !== "") {
                clean[k] = String(v);
            }
        });
        const qs = new URLSearchParams(clean).toString();
        return apiRequest(`/admin/trash${qs ? `?${qs}` : ""}`);
    },

    async getById(id) {
        return apiRequest(`/admin/trash/${id}`);
    },

    async restore(id) {
        return apiRequest(`/admin/trash/${id}/restore`, { method: "POST" });
    },

    async bulkRestore(ids) {
        return apiRequest("/admin/trash/bulk-restore", {
            method: "POST",
            body: JSON.stringify({ ids }),
        });
    },

    async restoreSection(moduleKey) {
        return apiRequest("/admin/trash/restore-section", {
            method: "POST",
            body: JSON.stringify({ moduleKey }),
        });
    },

    async permanentDelete(id) {
        return apiRequest(`/admin/trash/${id}`, { method: "DELETE" });
    },

    async bulkPermanentDelete(ids, confirmText) {
        return apiRequest("/admin/trash/bulk-delete", {
            method: "POST",
            body: JSON.stringify({ ids, confirmText }),
        });
    },

    async emptyTrash(confirmText, moduleKey = null) {
        return apiRequest("/admin/trash/empty", {
            method: "POST",
            body: JSON.stringify({ confirmText, ...(moduleKey ? { moduleKey } : {}) }),
        });
    },

    async listAuditLogs(params = {}) {
        const clean = {};
        Object.entries(params).forEach(([k, v]) => {
            if (v !== undefined && v !== null && String(v).trim() !== "") {
                clean[k] = String(v);
            }
        });
        const qs = new URLSearchParams(clean).toString();
        return apiRequest(`/admin/trash/audit-logs${qs ? `?${qs}` : ""}`);
    },
};
