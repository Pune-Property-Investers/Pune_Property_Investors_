import { apiRequest } from "./api.js";

export const heroSettingService = {
    async get(params = { full: true }) {
        const query = new URLSearchParams(params).toString();
        return apiRequest(`/hero-settings${query ? `?${query}` : ""}`);
    },

    async update(payload) {
        return apiRequest("/hero-settings", {
            method: "PUT",
            body: JSON.stringify(payload),
        });
    },

    async listBadges(params = {}) {
        const query = new URLSearchParams(params).toString();
        return apiRequest(`/hero-settings/badges${query ? `?${query}` : ""}`);
    },
};
