import { apiRequest } from "./api";

export const uploadService = {
    async listMedia(type) {
        return apiRequest(`/uploads${type ? `?type=${type}` : ""}`);
    },

    async uploadFile(file, typeHint = "image") {
        const formData = new FormData();
        formData.append("file", file);
        formData.append("type", typeHint);
        return apiRequest("/uploads", { method: "POST", body: formData });
    },

    async addExternalMedia({ name, url, type = "video" }) {
        return apiRequest("/uploads/external", {
            method: "POST",
            body: JSON.stringify({ name, url, type }),
        });
    },

    async removeMedia(id) {
        return apiRequest(`/uploads/${id}`, { method: "DELETE" });
    },
};
