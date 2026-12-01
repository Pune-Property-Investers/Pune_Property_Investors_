import { apiRequest } from "./api";

export const projectService = {
    async list(params = {}) {
        const query = new URLSearchParams(params).toString();
        return apiRequest(`/projects${query ? `?${query}` : ""}`);
    },

    async getById(id) {
        return apiRequest(`/projects/${id}`);
    },

    async create(payload) {
        return apiRequest("/projects", {
            method: "POST",
            body: JSON.stringify(payload),
        });
    },

    async update(id, payload) {
        return apiRequest(`/projects/${id}`, {
            method: "PATCH",
            body: JSON.stringify(payload),
        });
    },

    async remove(id) {
        return apiRequest(`/projects/${id}`, { method: "DELETE" });
    },
};
