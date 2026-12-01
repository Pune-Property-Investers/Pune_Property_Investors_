import { apiRequest } from "./api.js";

export const contactSettingService = {
    async get() {
        return apiRequest("/contact-settings");
    },

    async update(payload) {
        return apiRequest("/contact-settings", {
            method: "PUT",
            body: JSON.stringify(payload),
        });
    },
};

export default contactSettingService;
