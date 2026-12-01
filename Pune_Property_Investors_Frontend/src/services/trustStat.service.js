import { apiRequest } from "./api.js";

export const trustStatService = {
    async list(params = {}) {
        const query = new URLSearchParams(params).toString();
        return apiRequest(`/trust-stats${query ? `?${query}` : ""}`);
    },

    async getById(id) {
        return apiRequest(`/trust-stats/${id}`);
    },

    async create(payload) {
        return apiRequest("/trust-stats", {
            method: "POST",
            body: JSON.stringify(payload),
        });
    },

    async update(id, payload) {
        return apiRequest(`/trust-stats/${id}`, {
            method: "PATCH",
            body: JSON.stringify(payload),
        });
    },

    async remove(id) {
        return apiRequest(`/trust-stats/${id}`, { method: "DELETE" });
    },
};
