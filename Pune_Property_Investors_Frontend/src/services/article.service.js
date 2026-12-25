import { apiRequest } from "./api";

export const articleService = {
    async listAdmin() {
        return apiRequest("/articles?includeHidden=true");
    },

    async list(type) {
        return apiRequest(`/articles${type ? `?type=${type}` : ""}`);
    },

    async create(payload) {
        return apiRequest("/articles", { method: "POST", body: JSON.stringify(payload) });
    },

    async update(id, payload) {
        return apiRequest(`/articles/${id}`, { method: "PATCH", body: JSON.stringify(payload) });
    },

    async remove(id) {
        return apiRequest(`/articles/${id}`, { method: "DELETE" });
    },

    async listNews() {
        return apiRequest("/news");
    },

    async createNews(payload) {
        return apiRequest("/news", { method: "POST", body: JSON.stringify(payload) });
    },

    async updateNews(id, payload) {
        return apiRequest(`/news/${id}`, { method: "PATCH", body: JSON.stringify(payload) });
    },

    async removeNews(id) {
        return apiRequest(`/news/${id}`, { method: "DELETE" });
    },
};
