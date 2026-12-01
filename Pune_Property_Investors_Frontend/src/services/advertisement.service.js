import { apiRequest } from "./api.js";

export const advertisementService = {
    async list(params = {}) {
        const query = new URLSearchParams(params).toString();
        return apiRequest(`/advertisements${query ? `?${query}` : ""}`);
    },

    async getById(id) {
        return apiRequest(`/advertisements/${id}`);
    },

    async create(payload) {
        return apiRequest("/advertisements", {
            method: "POST",
            body: JSON.stringify(payload),
        });
    },

    async update(id, payload) {
        return apiRequest(`/advertisements/${id}`, {
            method: "PATCH",
            body: JSON.stringify(payload),
        });
    },

    async remove(id) {
        return apiRequest(`/advertisements/${id}`, { method: "DELETE" });
    },
};
