import { apiRequest } from "./api.js";

export const testimonialService = {
    async list(params = {}) {
        const query = new URLSearchParams(params).toString();
        return apiRequest(`/testimonials${query ? `?${query}` : ""}`);
    },

    async getById(id) {
        return apiRequest(`/testimonials/${id}`);
    },

    async create(payload) {
        return apiRequest("/testimonials", {
            method: "POST",
            body: JSON.stringify(payload),
        });
    },

    async update(id, payload) {
        return apiRequest(`/testimonials/${id}`, {
            method: "PATCH",
            body: JSON.stringify(payload),
        });
    },

    async remove(id) {
        return apiRequest(`/testimonials/${id}`, { method: "DELETE" });
    },
};
