import { Router } from "express";
import { verifyToken, requireSeoWorkspace, requireSeoPermission } from "../middlewares/authMiddleware.js";
import {
    seoLogin,
    seoGetMe,
    seoLogout,
    seoChangePassword,
    seoForgotPassword,
    seoResetPassword,
} from "../controllers/seoAuthController.js";
import {
    getSeoDashboard,
    syncRegistry,
    listSeoPages,
    createSeoPage,
    listSeoProperties,
    getSeoPropertyDetail,
    getPageMetadata,
    savePageDraft,
    submitPageForApproval,
    approvePage,
    publishPage,
    listPageRevisions,
    restorePageRevision,
    resolvePublicSeo,
} from "../controllers/seoController.js";
import {
    listKeywords,
    createKeyword,
    detectKeywordCannibalization,
    listTemplates,
    saveTemplate,
    runBulkSeoJob,
    listBulkJobs,
    listInternalLinks,
    createInternalLink,
    updateInternalLinkStatus,
    listSeoMedia,
    upsertSeoMedia,
    triggerAudit,
    listAudits,
    updateAuditIssue,
    listRedirects,
    createRedirect,
    deleteRedirect,
    resolveRedirectPublic,
    getSitemap,
    getIndexingOverview,
    listIntegrations,
    updateIntegration,
    syncGsc,
    runPageSpeed,
    getPerformanceReport,
    getOrganicLeadsReport,
    listTasks,
    createTask,
    updateTask,
    getTeamPerformance,
    listNotifications,
    markNotificationRead,
    listActivityLogs,
    getSeoSettings,
    saveSeoSettings,
    getRobotsTxt,
} from "../controllers/seoOpsController.js";

const router = Router();

// Flip SEO_PANEL_ENABLED=true in environment (or change default below) to re-enable SEO Panel APIs
const SEO_PANEL_ENABLED = process.env.SEO_PANEL_ENABLED === "true";

const requireSeoPanelEnabled = (req, res, next) => {
    if (!SEO_PANEL_ENABLED) {
        return res.status(503).json({
            success: false,
            message: "SEO Panel is currently disabled",
        });
    }
    next();
};

// Public SEO endpoints (Auth + Published SEO resolution + Sitemap + Robots + Redirects)
router.post("/auth/login", requireSeoPanelEnabled, seoLogin);
router.post("/auth/forgot-password", requireSeoPanelEnabled, seoForgotPassword);
router.post("/auth/reset-password", requireSeoPanelEnabled, seoResetPassword);

router.get("/public/resolve", resolvePublicSeo);
router.get("/redirects/resolve", resolveRedirectPublic);
router.get("/sitemap.xml", getSitemap);
router.get("/sitemaps/:type", getSitemap);
router.get("/robots.txt", getRobotsTxt);

// Authenticated SEO Workspace routes
router.use(requireSeoPanelEnabled, verifyToken, requireSeoWorkspace);

router.get("/auth/me", seoGetMe);
router.post("/auth/logout", seoLogout);
router.post("/auth/change-password", seoChangePassword);

router.get("/dashboard", requireSeoPermission("seo.dashboard.view"), getSeoDashboard);

// Page Registry & Properties
router.post("/pages/sync", requireSeoPermission("seo.pages.view"), syncRegistry);
router.get("/pages", requireSeoPermission("seo.pages.view"), listSeoPages);
router.post("/pages", requireSeoPermission("seo.pages.edit_draft"), createSeoPage);
router.get("/properties", requireSeoPermission("seo.pages.view"), listSeoProperties);
router.get("/properties/:id", requireSeoPermission("seo.pages.view"), getSeoPropertyDetail);

router.get("/pages/:id/metadata", requireSeoPermission("seo.pages.view"), getPageMetadata);
router.patch("/pages/:id/draft", requireSeoPermission("seo.pages.edit_draft"), savePageDraft);
router.post("/pages/:id/submit", requireSeoPermission("seo.pages.submit"), submitPageForApproval);
router.post("/pages/:id/approve", requireSeoPermission("seo.pages.approve"), approvePage);
router.post("/pages/:id/publish", requireSeoPermission("seo.pages.publish"), publishPage);
router.get("/pages/:id/revisions", requireSeoPermission("seo.pages.view"), listPageRevisions);
router.post("/pages/:id/restore", requireSeoPermission("seo.pages.restore_revision"), restorePageRevision);

// Keywords
router.get("/keywords", requireSeoPermission("seo.keywords.manage"), listKeywords);
router.post("/keywords", requireSeoPermission("seo.keywords.manage"), createKeyword);
router.get("/keywords/cannibalization", requireSeoPermission("seo.keywords.manage"), detectKeywordCannibalization);

// Templates & Bulk Ops
router.get("/templates", requireSeoPermission("seo.templates.manage"), listTemplates);
router.post("/templates", requireSeoPermission("seo.templates.manage"), saveTemplate);
router.post("/bulk-jobs", requireSeoPermission("seo.bulk.execute"), runBulkSeoJob);
router.get("/bulk-jobs", requireSeoPermission("seo.bulk.execute"), listBulkJobs);

// Internal Links & Media SEO
router.get("/internal-links", requireSeoPermission("seo.internal_links.manage"), listInternalLinks);
router.post("/internal-links", requireSeoPermission("seo.internal_links.manage"), createInternalLink);
router.patch("/internal-links/:id", requireSeoPermission("seo.internal_links.manage"), updateInternalLinkStatus);
router.get("/media", requireSeoPermission("seo.media.edit"), listSeoMedia);
router.post("/media", requireSeoPermission("seo.media.edit"), upsertSeoMedia);

// Technical SEO (Audits, Redirects, Indexing, PageSpeed)
router.post("/audits", requireSeoPermission("seo.audits.run"), triggerAudit);
router.get("/audits", requireSeoPermission("seo.audits.view"), listAudits);
router.patch("/audit-issues/:id", requireSeoPermission("seo.audits.view"), updateAuditIssue);
router.get("/redirects", requireSeoPermission("seo.redirects.manage"), listRedirects);
router.post("/redirects", requireSeoPermission("seo.redirects.manage"), createRedirect);
router.delete("/redirects/:id", requireSeoPermission("seo.redirects.manage"), deleteRedirect);
router.get("/indexing", requireSeoPermission("seo.pages.view"), getIndexingOverview);
router.post("/pagespeed", requireSeoPermission("seo.audits.view"), runPageSpeed);

// Integrations & Analytics
router.get("/integrations", requireSeoPermission("seo.analytics.view"), listIntegrations);
router.put("/integrations/:provider", requireSeoPermission("seo.integrations.manage"), updateIntegration);
router.post("/integrations/gsc/sync", requireSeoPermission("seo.integrations.manage"), syncGsc);
router.get("/performance", requireSeoPermission("seo.analytics.view"), getPerformanceReport);
router.get("/leads-report", requireSeoPermission("seo.leads_aggregate.view"), getOrganicLeadsReport);

// Tasks, Team Performance, Notifications, Activity, Settings
router.get("/tasks", requireSeoPermission("seo.tasks.view"), listTasks);
router.post("/tasks", requireSeoPermission("seo.tasks.manage"), createTask);
router.patch("/tasks/:id", requireSeoPermission("seo.tasks.view"), updateTask);
router.get("/team-performance", requireSeoPermission("seo.team.view"), getTeamPerformance);
router.get("/notifications", listNotifications);
router.patch("/notifications/:id/read", markNotificationRead);
router.get("/activity", requireSeoPermission("seo.pages.view"), listActivityLogs);
router.get("/settings", requireSeoPermission("seo.pages.view"), getSeoSettings);
router.put("/settings", requireSeoPermission("seo.robots.manage"), saveSeoSettings);

export default router;
