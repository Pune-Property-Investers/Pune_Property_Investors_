import { apiRequest } from "./api";

export const developerService = {
    async list() {
        return apiRequest("/developers");
    },

    async create(payload) {
        return apiRequest("/developers", {
            method: "POST",
            body: JSON.stringify(payload),
        });
    },

    async update(id, payload) {
        return apiRequest(`/developers/${id}`, {
            method: "PATCH",
            body: JSON.stringify(payload),
        });
    },

    async remove(id) {
        return apiRequest(`/developers/${id}`, { method: "DELETE" });
    },
};
