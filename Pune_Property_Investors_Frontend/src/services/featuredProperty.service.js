import { apiRequest } from "./api.js";

export const featuredPropertyService = {
    async list(params = {}) {
        const query = new URLSearchParams(params).toString();
        return apiRequest(`/featured-properties${query ? `?${query}` : ""}`);
    },

    async getById(id) {
        return apiRequest(`/featured-properties/${id}`);
    },

    async create(payload) {
        return apiRequest("/featured-properties", {
            method: "POST",
            body: JSON.stringify(payload),
        });
    },

    async update(id, payload) {
        return apiRequest(`/featured-properties/${id}`, {
            method: "PATCH",
            body: JSON.stringify(payload),
        });
    },

    async remove(id) {
        return apiRequest(`/featured-properties/${id}`, { method: "DELETE" });
    },
};
