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
        if (payload instanceof FormData) {
            return apiRequest("/careers/applications", { method: "POST", body: payload });
        }

        const hasFile =
            payload?.resume &&
            typeof File !== "undefined" &&
            (payload.resume instanceof File || payload.resume instanceof Blob);

        if (hasFile) {
            const formData = new FormData();
            Object.entries(payload).forEach(([key, value]) => {
                if (value === undefined || value === null) return;
                if (key === "resume") {
                    formData.append("resume", value, value.name || "resume.pdf");
                } else {
                    formData.append(key, String(value));
                }
            });
            return apiRequest("/careers/applications", { method: "POST", body: formData });
        }

        return apiRequest("/careers/applications", { method: "POST", body: JSON.stringify(payload) });
    },

    async updateApplication(id, payload) {
        return apiRequest(`/careers/applications/${id}`, { method: "PATCH", body: JSON.stringify(payload) });
    },

    async removeApplication(id) {
        return apiRequest(`/careers/applications/${id}`, { method: "DELETE" });
    },
};
