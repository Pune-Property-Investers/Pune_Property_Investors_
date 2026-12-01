import { apiRequest } from "./api.js";

export const upcomingProjectService = {
    async list(params = {}) {
        const query = new URLSearchParams(params).toString();
        return apiRequest(`/upcoming-projects${query ? `?${query}` : ""}`);
    },

    async getFeatured() {
        return apiRequest("/upcoming-projects/featured");
    },

    async getById(id) {
        return apiRequest(`/upcoming-projects/${id}`);
    },

    async create(payload) {
        return apiRequest("/upcoming-projects", {
            method: "POST",
            body: JSON.stringify(payload),
        });
    },

    async update(id, payload) {
        return apiRequest(`/upcoming-projects/${id}`, {
            method: "PATCH",
            body: JSON.stringify(payload),
        });
    },

    async delete(id) {
        return apiRequest(`/upcoming-projects/${id}`, {
            method: "DELETE",
        });
    },
};
