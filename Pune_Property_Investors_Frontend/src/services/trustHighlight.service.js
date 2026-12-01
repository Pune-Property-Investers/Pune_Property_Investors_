import { apiRequest } from "./api.js";

export const trustHighlightService = {
    async list(params = {}) {
        const query = new URLSearchParams(params).toString();
        return apiRequest(`/trust-highlights${query ? `?${query}` : ""}`);
    },

    async getById(id) {
        return apiRequest(`/trust-highlights/${id}`);
    },

    async create(payload) {
        return apiRequest("/trust-highlights", {
            method: "POST",
            body: JSON.stringify(payload),
        });
    },

    async update(id, payload) {
        return apiRequest(`/trust-highlights/${id}`, {
            method: "PATCH",
            body: JSON.stringify(payload),
        });
    },

    async delete(id) {
        return apiRequest(`/trust-highlights/${id}`, { method: "DELETE" });
    },
};
