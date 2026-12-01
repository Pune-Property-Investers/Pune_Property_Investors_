import { apiRequest } from "./api.js";

export const propertyShortService = {
    async list(params = {}) {
        const query = new URLSearchParams(params).toString();
        return apiRequest(`/property-shorts${query ? `?${query}` : ""}`);
    },

    async getById(id) {
        return apiRequest(`/property-shorts/${id}`);
    },

    async create(payload) {
        return apiRequest("/property-shorts", {
            method: "POST",
            body: JSON.stringify(payload),
        });
    },

    async update(id, payload) {
        return apiRequest(`/property-shorts/${id}`, {
            method: "PATCH",
            body: JSON.stringify(payload),
        });
    },

    async remove(id) {
        return apiRequest(`/property-shorts/${id}`, { method: "DELETE" });
    },
};
