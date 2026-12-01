import { apiRequest } from "./api";

export const newLaunchService = {
    async list(params = {}) {
        const query = new URLSearchParams(params).toString();
        return apiRequest(`/new-launches${query ? `?${query}` : ""}`);
    },

    async getById(id) {
        return apiRequest(`/new-launches/${id}`);
    },

    async create(payload) {
        return apiRequest("/new-launches", {
            method: "POST",
            body: JSON.stringify(payload),
        });
    },

    async update(id, payload) {
        return apiRequest(`/new-launches/${id}`, {
            method: "PATCH",
            body: JSON.stringify(payload),
        });
    },

    async remove(id) {
        return apiRequest(`/new-launches/${id}`, { method: "DELETE" });
    },
};
