import { apiRequest } from "./api";

export const settingsService = {
    async getSettings() {
        return apiRequest("/settings");
    },

    async updateSection(sectionKey, payload) {
        return apiRequest(`/settings/${sectionKey}`, {
            method: "PATCH",
            body: JSON.stringify(payload),
        });
    },

    async updatePageSeo(pageKey, payload) {
        return apiRequest(`/settings/pages-seo/${pageKey}`, {
            method: "PUT",
            body: JSON.stringify(payload),
        });
    },
};
