import { apiRequest } from "./api";

export const locationService = {
    async list() {
        return apiRequest("/locations");
    },

    async create(payload) {
        return apiRequest("/locations", {
            method: "POST",
            body: JSON.stringify(payload),
        });
    },

    async update(id, payload) {
        return apiRequest(`/locations/${id}`, {
            method: "PATCH",
            body: JSON.stringify(payload),
        });
    },

    async remove(id) {
        return apiRequest(`/locations/${id}`, { method: "DELETE" });
    },
};
