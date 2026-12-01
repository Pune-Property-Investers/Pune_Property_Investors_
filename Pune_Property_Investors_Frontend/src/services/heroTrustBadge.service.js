import { apiRequest } from "./api.js";

export const heroTrustBadgeService = {
    async list(params = {}) {
        const query = new URLSearchParams(params).toString();
        return apiRequest(`/hero-trust-badges${query ? `?${query}` : ""}`);
    },

    async getById(id) {
        return apiRequest(`/hero-trust-badges/${id}`);
    },

    async create(payload) {
        return apiRequest("/hero-trust-badges", {
            method: "POST",
            body: JSON.stringify(payload),
        });
    },

    async update(id, payload) {
        return apiRequest(`/hero-trust-badges/${id}`, {
            method: "PUT",
            body: JSON.stringify(payload),
        });
    },

    async delete(id) {
        return apiRequest(`/hero-trust-badges/${id}`, {
            method: "DELETE",
        });
    },
};
