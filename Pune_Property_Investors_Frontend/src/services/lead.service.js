import { apiRequest } from "./api";

export const leadService = {
    async list(params = {}) {
        const query = new URLSearchParams(params).toString();
        return apiRequest(`/leads${query ? `?${query}` : ""}`);
    },

    async create(payload) {
        return apiRequest("/leads", {
            method: "POST",
            body: JSON.stringify(payload),
        });
    },

    async update(id, payload) {
        return apiRequest(`/leads/${id}`, {
            method: "PATCH",
            body: JSON.stringify(payload),
        });
    },

    async remove(id) {
        return apiRequest(`/leads/${id}`, { method: "DELETE" });
    },
};
