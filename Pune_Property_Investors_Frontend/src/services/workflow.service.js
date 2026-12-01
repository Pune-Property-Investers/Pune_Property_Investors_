import { apiRequest } from "./api.js";

export const workflowService = {
    async list(params = {}) {
        const query = new URLSearchParams(params).toString();
        return apiRequest(`/workflow-steps${query ? `?${query}` : ""}`);
    },

    async getById(id) {
        return apiRequest(`/workflow-steps/${id}`);
    },

    async create(payload) {
        return apiRequest("/workflow-steps", {
            method: "POST",
            body: JSON.stringify(payload),
        });
    },

    async update(id, payload) {
        return apiRequest(`/workflow-steps/${id}`, {
            method: "PATCH",
            body: JSON.stringify(payload),
        });
    },

    async remove(id) {
        return apiRequest(`/workflow-steps/${id}`, { method: "DELETE" });
    },
};
