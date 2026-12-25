import { apiRequest } from "./api.js";

export const propertyService = {
    async links() {
        return propertyService.list({ view: "links" });
    },
    async list(params = {}) {
        const query = new URLSearchParams(params).toString();
        const result = await apiRequest("/properties" + (query ? "?" + query : ""));
        if (!Array.isArray(result)) throw new Error("Invalid property list");
        return result;
    },

    async getById(id) {
        const key = String(id).trim();
        const item = await apiRequest("/properties/" + encodeURIComponent(key));
        if (!item || (String(item.id) !== key && item.slug?.toLowerCase() !== key.toLowerCase())) {
            throw new Error("Unexpected property response");
        }
        return item;
    },

    async create(payload) {
        const res = await apiRequest("/properties", {
            method: "POST",
            body: JSON.stringify(payload),
        });
        return res;
    },

    async update(id, payload) {
        const res = await apiRequest(`/properties/${id}`, {
            method: "PATCH",
            body: JSON.stringify(payload),
        });
        return res;
    },

    async remove(id) {
        const res = await apiRequest(`/properties/${id}`, { method: "DELETE" });
        return res;
    },
};
