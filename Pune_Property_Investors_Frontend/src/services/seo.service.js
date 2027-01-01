import { apiRequest } from "./api.js";
import { seoApiRequest, setSeoAuthSession, clearSeoAuthSession } from "./seoApi.js";

export const seoService = {
    // Auth
    async login({ email, password, remember = true }) {
        const data = await seoApiRequest("/seo/auth/login", {
            method: "POST",
            body: JSON.stringify({ email, password }),
        });
        if (data?.token) {
            setSeoAuthSession(data.token, data.user, remember);
        }
        return data;
    },
    async logout() {
        try {
            await seoApiRequest("/seo/auth/logout", { method: "POST" });
        } catch {
            // Ignore network error on logout
        } finally {
            clearSeoAuthSession();
        }
    },
    async getProfile() {
        return seoApiRequest("/seo/auth/me");
    },
    async changePassword(payload) {
        return seoApiRequest("/seo/auth/change-password", {
            method: "POST",
            body: JSON.stringify(payload),
        });
    },
    async forgotPassword(email) {
        return seoApiRequest("/seo/auth/forgot-password", {
            method: "POST",
            body: JSON.stringify({ email }),
        });
    },
    async resetPassword(payload) {
        return seoApiRequest("/seo/auth/reset-password", {
            method: "POST",
            body: JSON.stringify(payload),
        });
    },

    // Dashboard & Registry
    async getDashboard(params = {}) {
        const q = new URLSearchParams(params).toString();
        return seoApiRequest(`/seo/dashboard${q ? `?${q}` : ""}`);
    },
    async syncPages() {
        return seoApiRequest("/seo/pages/sync", { method: "POST" });
    },
    async listPages(params = {}) {
        const q = new URLSearchParams(params).toString();
        return seoApiRequest(`/seo/pages${q ? `?${q}` : ""}`);
    },
    async createPage(payload) {
        return seoApiRequest("/seo/pages", { method: "POST", body: JSON.stringify(payload) });
    },
    async listProperties(params = {}) {
        const q = new URLSearchParams(params).toString();
        return seoApiRequest(`/seo/properties${q ? `?${q}` : ""}`);
    },
    async getPropertyDetail(id) {
        return seoApiRequest(`/seo/properties/${encodeURIComponent(id)}`);
    },
    async getPageMetadata(pageId) {
        return seoApiRequest(`/seo/pages/${pageId}/metadata`);
    },
    async savePageDraft(pageId, payload) {
        return seoApiRequest(`/seo/pages/${pageId}/draft`, {
            method: "PATCH",
            body: JSON.stringify(payload),
        });
    },
    async submitPage(pageId) {
        return seoApiRequest(`/seo/pages/${pageId}/submit`, { method: "POST" });
    },
    async approvePage(pageId, payload) {
        return seoApiRequest(`/seo/pages/${pageId}/approve`, {
            method: "POST",
            body: JSON.stringify(payload),
        });
    },
    async publishPage(pageId) {
        return seoApiRequest(`/seo/pages/${pageId}/publish`, { method: "POST" });
    },
    async listRevisions(pageId) {
        return seoApiRequest(`/seo/pages/${pageId}/revisions`);
    },
    async restoreRevision(pageId, revisionId) {
        return seoApiRequest(`/seo/pages/${pageId}/restore`, {
            method: "POST",
            body: JSON.stringify({ revisionId }),
        });
    },

    // Keywords
    async listKeywords() {
        return seoApiRequest("/seo/keywords");
    },
    async createKeyword(payload) {
        return seoApiRequest("/seo/keywords", { method: "POST", body: JSON.stringify(payload) });
    },
    async getCannibalization() {
        return seoApiRequest("/seo/keywords/cannibalization");
    },

    // Templates & Bulk
    async listTemplates() {
        return seoApiRequest("/seo/templates");
    },
    async saveTemplate(payload) {
        return seoApiRequest("/seo/templates", { method: "POST", body: JSON.stringify(payload) });
    },
    async runBulkJob(payload) {
        return seoApiRequest("/seo/bulk-jobs", { method: "POST", body: JSON.stringify(payload) });
    },
    async listBulkJobs() {
        return seoApiRequest("/seo/bulk-jobs");
    },

    // Internal Links & Media
    async listInternalLinks() {
        return seoApiRequest("/seo/internal-links");
    },
    async createInternalLink(payload) {
        return seoApiRequest("/seo/internal-links", { method: "POST", body: JSON.stringify(payload) });
    },
    async updateInternalLink(id, status) {
        return seoApiRequest(`/seo/internal-links/${id}`, {
            method: "PATCH",
            body: JSON.stringify({ status }),
        });
    },
    async listMedia() {
        return seoApiRequest("/seo/media");
    },
    async saveMedia(payload) {
        return seoApiRequest("/seo/media", { method: "POST", body: JSON.stringify(payload) });
    },

    // Technical SEO
    async runAudit(payload = {}) {
        return seoApiRequest("/seo/audits", { method: "POST", body: JSON.stringify(payload) });
    },
    async listAudits() {
        return seoApiRequest("/seo/audits");
    },
    async updateAuditIssue(id, payload) {
        return seoApiRequest(`/seo/audit-issues/${id}`, {
            method: "PATCH",
            body: JSON.stringify(payload),
        });
    },
    async listRedirects() {
        return seoApiRequest("/seo/redirects");
    },
    async createRedirect(payload) {
        return seoApiRequest("/seo/redirects", { method: "POST", body: JSON.stringify(payload) });
    },
    async deleteRedirect(id) {
        return seoApiRequest(`/seo/redirects/${id}`, { method: "DELETE" });
    },
    async getIndexing() {
        return seoApiRequest("/seo/indexing");
    },
    async runPageSpeed(payload) {
        return seoApiRequest("/seo/pagespeed", {
            method: "POST",
            body: JSON.stringify(payload),
            timeoutMs: 90000,
        });
    },

    // Integrations & Analytics
    async listIntegrations() {
        return seoApiRequest("/seo/integrations");
    },
    async updateIntegration(provider, payload) {
        return seoApiRequest(`/seo/integrations/${provider}`, {
            method: "PUT",
            body: JSON.stringify(payload),
        });
    },
    async syncGsc(payload = {}) {
        return seoApiRequest("/seo/integrations/gsc/sync", {
            method: "POST",
            body: JSON.stringify(payload),
        });
    },
    async getPerformance(days = 30) {
        return seoApiRequest(`/seo/performance?days=${days}`);
    },
    async getLeadsReport(days = 30) {
        return seoApiRequest(`/seo/leads-report?days=${days}`);
    },

    // Tasks, Team, Notifications, Activity, Settings
    async listTasks(mine = false) {
        return seoApiRequest(`/seo/tasks${mine ? "?mine=true" : ""}`);
    },
    async createTask(payload) {
        return seoApiRequest("/seo/tasks", { method: "POST", body: JSON.stringify(payload) });
    },
    async updateTask(id, payload) {
        return seoApiRequest(`/seo/tasks/${id}`, { method: "PATCH", body: JSON.stringify(payload) });
    },
    async getTeamPerformance() {
        return seoApiRequest("/seo/team-performance");
    },
    async listNotifications() {
        return seoApiRequest("/seo/notifications");
    },
    async markNotificationRead(id) {
        return seoApiRequest(`/seo/notifications/${id}/read`, { method: "PATCH" });
    },
    async listActivity() {
        return seoApiRequest("/seo/activity");
    },
    async getSettings() {
        return seoApiRequest("/seo/settings");
    },
    async saveSettings(key, value) {
        return seoApiRequest("/seo/settings", {
            method: "PUT",
            body: JSON.stringify({ key, value }),
        });
    },
};

export const adminSeoTeamService = {
    async list() {
        return apiRequest("/admin/seo-team");
    },
    async create(payload) {
        return apiRequest("/admin/seo-team", { method: "POST", body: JSON.stringify(payload) });
    },
    async update(id, payload) {
        return apiRequest(`/admin/seo-team/${id}`, { method: "PATCH", body: JSON.stringify(payload) });
    },
    async revokeSessions(id) {
        return apiRequest(`/admin/seo-team/${id}/revoke-sessions`, { method: "POST" });
    },
    async generateResetToken(id) {
        return apiRequest(`/admin/seo-team/${id}/reset-password-token`, { method: "POST" });
    },
};
