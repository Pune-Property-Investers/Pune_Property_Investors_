import { apiRequest } from "./api";

export const careerService = {
    async listJobs(params = {}) {
        const qs = new URLSearchParams(params).toString();
        return apiRequest(`/careers/jobs${qs ? `?${qs}` : ""}`);
    },

    async createJob(payload) {
        return apiRequest("/careers/jobs", { method: "POST", body: JSON.stringify(payload) });
    },

    async updateJob(id, payload) {
        return apiRequest(`/careers/jobs/${id}`, { method: "PATCH", body: JSON.stringify(payload) });
    },

    async removeJob(id) {
        return apiRequest(`/careers/jobs/${id}`, { method: "DELETE" });
    },

    async listApplications() {
        return apiRequest("/careers/applications");
    },

    async createApplication(payload) {
        return apiRequest("/careers/applications", { method: "POST", body: JSON.stringify(payload) });
    },

    async updateApplication(id, payload) {
        return apiRequest(`/careers/applications/${id}`, { method: "PATCH", body: JSON.stringify(payload) });
    },
};
