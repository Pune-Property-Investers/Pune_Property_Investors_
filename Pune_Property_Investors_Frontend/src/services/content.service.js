import { apiRequest, buildApiUrl } from "./api";

export const contentService = {
    async getHomepage() {
        return apiRequest("/content/homepage");
    },

    async saveHomepageDraft(draftPayload) {
        return apiRequest("/content/homepage/draft", {
            method: "PUT",
            body: JSON.stringify(draftPayload),
        });
    },

    async publishHomepage(payload) {
        return apiRequest("/content/homepage/publish", {
            method: "POST",
            body: JSON.stringify(payload),
        });
    },

    async publishAllToLiveSite() {
        return apiRequest("/content/homepage/publish", {
            method: "POST",
            body: JSON.stringify({}),
        });
    },

    async revertChanges(mode = "original") {
        return apiRequest("/content/homepage/revert", {
            method: "POST",
            body: JSON.stringify({ mode }),
        });
    },

    async publishSection(sectionKey) {
        return apiRequest(`/content/sections/${sectionKey}/publish`, {
            method: "POST",
        });
    },

    async retrieveSection(sectionKey, mode = "original") {
        return apiRequest(`/content/sections/${sectionKey}/retrieve`, {
            method: "POST",
            body: JSON.stringify({ mode }),
        });
    },

    async listShorts() {
        return apiRequest("/content/shorts");
    },

    async saveShorts(shorts) {
        return apiRequest("/content/shorts/bulk", {
            method: "PUT",
            body: JSON.stringify({ shorts }),
        });
    },

    async listTestimonials() {
        return apiRequest("/content/testimonials");
    },

    async saveTestimonials(testimonials) {
        return apiRequest("/content/testimonials/bulk", {
            method: "PUT",
            body: JSON.stringify({ testimonials }),
        });
    },

    async listAds() {
        return apiRequest("/content/advertisements");
    },

    async saveAds(advertisements) {
        return apiRequest("/content/advertisements/bulk", {
            method: "PUT",
            body: JSON.stringify({ advertisements }),
        });
    },

    async listInsightsSlides() {
        return apiRequest("/content/insights-slides");
    },

    async saveInsightsSlides(slides) {
        return apiRequest("/content/insights-slides/bulk", {
            method: "PUT",
            body: JSON.stringify({ slides }),
        });
    },

    async getPageBackgrounds() {
        return apiRequest("/content/page-backgrounds");
    },

    async savePageBackgrounds(payload) {
        return apiRequest("/content/page-backgrounds", {
            method: "PUT",
            body: JSON.stringify(payload),
        });
    },

    async getFestivalCelebration() {
        return apiRequest("/content/festival-celebration");
    },

    async saveFestivalCelebration(payload) {
        return apiRequest("/content/festival-celebration", {
            method: "PUT",
            body: JSON.stringify(payload),
        });
    },

    async getUniversalReelThumbnail() {
        return apiRequest("/content/universal-reel-thumbnail");
    },

    async saveUniversalReelThumbnail(payload) {
        return apiRequest("/content/universal-reel-thumbnail", {
            method: "PUT",
            body: JSON.stringify(payload),
        });
    },

    async getFestivalPopup() {
        return apiRequest("/content/festival-popup");
    },

    async saveFestivalPopup(festivalPopup) {
        return apiRequest("/content/festival-popup", {
            method: "PUT",
            body: JSON.stringify(festivalPopup),
        });
    },

    async getDashboardOverview() {
        return apiRequest("/dashboard/overview");
    },

    async getDashboardActivities(params = {}) {
        const qs = new URLSearchParams();
        if (params.month) qs.set("month", params.month);
        if (params.search) qs.set("search", params.search);
        if (params.page) qs.set("page", String(params.page));
        if (params.limit) qs.set("limit", String(params.limit));
        const queryStr = qs.toString();
        return apiRequest(`/dashboard/activities${queryStr ? `?${queryStr}` : ""}`);
    },

    async downloadDashboardActivitiesCsv({ month = "", search = "" } = {}) {
        const qs = new URLSearchParams({ format: "csv" });
        if (month) qs.set("month", month);
        if (search) qs.set("search", search);

        const token =
            typeof window !== "undefined"
                ? window.localStorage.getItem("ppi_admin_token") || window.sessionStorage.getItem("ppi_admin_token")
                : null;

        const res = await fetch(buildApiUrl(`/dashboard/activities?${qs.toString()}`), {
            method: "GET",
            headers: token ? { Authorization: `Bearer ${token}` } : {},
            credentials: "include",
        });

        if (!res.ok) {
            throw new Error("Failed to download activity CSV report");
        }

        const blob = await res.blob();
        const url = window.URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `admin-activity-report-${month || "all"}.csv`;
        document.body.appendChild(a);
        a.click();
        a.remove();
        window.URL.revokeObjectURL(url);
    },
};
