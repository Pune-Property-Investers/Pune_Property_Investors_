import { apiRequest } from "./api";

export const featuredProjectService = {
    async list(params = {}) {
        const query = new URLSearchParams(params).toString();
        return apiRequest(`/featured-projects${query ? `?${query}` : ""}`);
    },

    async getById(id) {
        return apiRequest(`/featured-projects/${id}`);
    },

    async create(payload) {
        return apiRequest("/featured-projects", {
            method: "POST",
            body: JSON.stringify(payload),
        });
    },

    async update(id, payload) {
        return apiRequest(`/featured-projects/${id}`, {
            method: "PATCH",
            body: JSON.stringify(payload),
        });
    },

    async remove(id) {
        return apiRequest(`/featured-projects/${id}`, { method: "DELETE" });
    },
};
