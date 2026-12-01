import { apiRequest } from "./api.js";

export const advertisementPopupService = {
    async getSettings() {
        return apiRequest("/advertisement-popup-settings");
    },

    async updateSettings(payload) {
        return apiRequest("/advertisement-popup-settings", {
            method: "PUT",
            body: JSON.stringify(payload),
        });
    },
};

export default advertisementPopupService;
