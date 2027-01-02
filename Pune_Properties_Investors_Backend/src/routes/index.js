import { Router } from "express";
import propertyRoutes from "./propertyRoutes.js";
import enquiryRoutes from "./enquiryRoutes.js";
import authRoutes from "./authRoutes.js";
import floorPlanRoutes from "./floorPlanRoutes.js";
import settingsRoutes from "./settingsRoutes.js";
import projectRoutes from "./projectRoutes.js";
import featuredProjectRoutes from "./featuredProjectRoutes.js";
import featuredPropertyRoutes from "./featuredPropertyRoutes.js";
import propertyShortRoutes from "./propertyShortRoutes.js";
import upcomingProjectRoutes from "./upcomingProjectRoutes.js";
import newLaunchRoutes from "./newLaunchRoutes.js";
import locationRoutes from "./locationRoutes.js";
import developerRoutes from "./developerRoutes.js";
import workflowRoutes from "./workflowRoutes.js";
import trustStatRoutes from "./trustStatRoutes.js";
import trustHighlightRoutes from "./trustHighlightRoutes.js";
import advertisementRoutes from "./advertisementRoutes.js";
import testimonialRoutes from "./testimonialRoutes.js";
import heroSettingRoutes from "./heroSettingRoutes.js";
import heroTrustBadgeRoutes from "./heroTrustBadgeRoutes.js";
import contactSettingRoutes from "./contactSettingRoutes.js";
import advertisementPopupRoutes from "./advertisementPopupRoutes.js";
import articleRoutes from "./articleRoutes.js";
import careerRoutes from "./careerRoutes.js";
import contentRoutes from "./contentRoutes.js";
import uploadRoutes from "./uploadRoutes.js";
import crmRoutes from "./crmRoutes.js";
import partnerRoutes from "./partnerRoutes.js";
import seoRoutes from "./seoRoutes.js";
import seoTeamRoutes from "./seoTeamRoutes.js";
import enrichmentRoutes from "./enrichmentRoutes.js";
import trashRoutes from "./trashRoutes.js";
import googleSheetsRoutes from "./googleSheetsRoutes.js";
import v2Routes from "./v2Routes.js";
import { renderSuccess } from "../views/responseView.js";
import { isDBConnected, pingDB, query } from "../config/db.js";
import { verifyToken, requireAdmin, requireSuperAdmin } from "../middlewares/authMiddleware.js";
import { adminActivityLogger, enrichActivityRows } from "../middlewares/adminActivityLogger.js";

const apiRouter = Router();

// Health check endpoint
apiRouter.get("/health", async (req, res) => {
    const dbStatus = await pingDB();
    return renderSuccess(
        res,
        {
            status: "OK",
            timestamp: new Date().toISOString(),
            uptimeSeconds: Math.floor(process.uptime()),
            service: "Pune Property Investors Secured Backend API",
            database: dbStatus.connected ? "MySQL Connected" : "In-Memory Safe Fallback Mode",
            dbLatencyMs: dbStatus.latencyMs,
            security: "Protected with JWT, Helmet, CORS & Rate-Limiting"
        },
        "API is healthy and secure"
    );
});

// Log authenticated admin write operations for Recent Activities
apiRouter.use(adminActivityLogger);

// Resource routes
apiRouter.use("/auth", authRoutes);
apiRouter.use("/properties", propertyRoutes);
apiRouter.use("/enquiries", enquiryRoutes);
apiRouter.use("/leads", enquiryRoutes); // Alias for frontend leadService compatibility
apiRouter.use("/floor-plans", floorPlanRoutes);
apiRouter.use("/settings", settingsRoutes);
apiRouter.use("/projects", projectRoutes);
apiRouter.use("/featured-projects", featuredProjectRoutes);
apiRouter.use("/featured-properties", featuredPropertyRoutes);
apiRouter.use("/property-shorts", propertyShortRoutes);
apiRouter.use("/upcoming-projects", upcomingProjectRoutes);
apiRouter.use("/new-launches", newLaunchRoutes);
apiRouter.use("/locations", locationRoutes);
apiRouter.use("/developers", developerRoutes);
apiRouter.use("/workflow-steps", workflowRoutes);
apiRouter.use("/trust-stats", trustStatRoutes);
apiRouter.use("/trust-highlights", trustHighlightRoutes);
apiRouter.use("/advertisements", advertisementRoutes);
apiRouter.use("/testimonials", testimonialRoutes);
apiRouter.use("/hero-settings", heroSettingRoutes);
apiRouter.use("/hero-trust-badges", heroTrustBadgeRoutes);
apiRouter.use("/contact-settings", contactSettingRoutes);
apiRouter.use("/advertisement-popup-settings", advertisementPopupRoutes);
apiRouter.use("/articles", articleRoutes);
apiRouter.use("/news", articleRoutes);
apiRouter.use("/careers", careerRoutes);
apiRouter.use("/content", contentRoutes);
apiRouter.use("/uploads", uploadRoutes);
apiRouter.use("/crm", crmRoutes);
apiRouter.use("/v1/partner", partnerRoutes);
apiRouter.use("/seo", seoRoutes);
apiRouter.use("/admin/seo-team", seoTeamRoutes);
apiRouter.use("/admin/enrichment", enrichmentRoutes);
apiRouter.use("/admin/trash", trashRoutes);
apiRouter.use("/admin/integrations/google-sheets", googleSheetsRoutes);
apiRouter.use("/v2", v2Routes);

apiRouter.get("/dashboard/overview", verifyToken, requireSuperAdmin, async (req, res, next) => {
    try {
        if (!isDBConnected()) {
            return renderSuccess(res, {
                totalProperties: 0,
                totalProjects: 0,
                totalLeads: 0,
                totalArticles: 0,
                totalJobs: 0,
                stats: {
                    totalProperties: 0,
                    totalLocations: 0,
                    totalProjects: 0,
                    totalDevelopers: 0,
                    newLeads: 0,
                    totalLeads: 0,
                    publishedArticles: 0,
                    totalArticles: 0,
                    openJobs: 0,
                    totalJobs: 0,
                },
                recentLeads: [],
                recentProperties: [],
                activities: [],
            }, "Database disconnected");
        }

        const [
            props,
            projs,
            leads,
            newLeadsRes,
            arts,
            pubArtsRes,
            jobs,
            openJobsRes,
            locs,
            devs,
            recentLeadsRows,
            recentPropsRows,
            recentArtsRows,
            adminActivityRows,
        ] = await Promise.all([
            query("SELECT COUNT(*) as c FROM properties").catch(() => [{ c: 0 }]),
            query("SELECT COUNT(*) as c FROM projects").catch(() => [{ c: 0 }]),
            query("SELECT COUNT(*) as c FROM enquiries").catch(() => [{ c: 0 }]),
            query("SELECT COUNT(*) as c FROM enquiries WHERE LOWER(COALESCE(status, 'New')) = 'new'").catch(() => [{ c: 0 }]),
            query("SELECT COUNT(*) as c FROM articles").catch(() => [{ c: 0 }]),
            query("SELECT COUNT(*) as c FROM articles WHERE LOWER(COALESCE(status, 'Published')) != 'draft'").catch(() => [{ c: 0 }]),
            query("SELECT COUNT(*) as c FROM jobs").catch(() => [{ c: 0 }]),
            query("SELECT COUNT(*) as c FROM jobs WHERE LOWER(COALESCE(status, 'Open')) IN ('open', 'active', 'published')").catch(() => [{ c: 0 }]),
            query("SELECT COUNT(*) as c FROM localities").catch(() => [{ c: 0 }]),
            query("SELECT COUNT(*) as c FROM developers").catch(() => [{ c: 0 }]),
            query(
                `SELECT id, name, phone, property_title, locality, budget, status, follow_up_date, created_at
                 FROM enquiries
                 ORDER BY created_at DESC
                 LIMIT 6`
            ).catch(() => []),
            query(
                `SELECT id, title, developer, location, locality, property_type, price, image, status, is_visible, created_at, updated_at
                 FROM properties
                 ORDER BY COALESCE(updated_at, created_at) DESC
                 LIMIT 6`
            ).catch(() => []),
            query(
                `SELECT id, title, author, category, status, created_at
                 FROM articles
                 ORDER BY id DESC
                 LIMIT 5`
            ).catch(() => []),
            query(
                `SELECT id, actor_name, actor_email, actor_role, method, path, resource, action, created_at
                 FROM admin_activity_logs
                 ORDER BY created_at DESC, id DESC
                 LIMIT 10`
            ).catch(() => []),
        ]);

        const totalProperties = Number(props?.[0]?.c || 0);
        const totalProjects = Number(projs?.[0]?.c || 0);
        const totalLeads = Number(leads?.[0]?.c || 0);
        const newLeads = Number(newLeadsRes?.[0]?.c || 0);
        const totalArticles = Number(arts?.[0]?.c || 0);
        const publishedArticles = Number(pubArtsRes?.[0]?.c || 0);
        const totalJobs = Number(jobs?.[0]?.c || 0);
        const openJobs = Number(openJobsRes?.[0]?.c || 0);
        const totalLocations = Number(locs?.[0]?.c || 0);
        const totalDevelopers = Number(devs?.[0]?.c || 0);

        const formatDate = (val) => {
            if (!val) return "";
            const d = new Date(val);
            if (Number.isNaN(d.getTime())) return String(val);
            return d.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Kolkata" });
        };

        const formatDateTime = (val) => {
            if (!val) return "";
            const d = new Date(val);
            if (Number.isNaN(d.getTime())) return String(val);
            return d.toLocaleString("en-IN", {
                day: "numeric",
                month: "short",
                year: "numeric",
                hour: "2-digit",
                minute: "2-digit",
                hour12: true,
                timeZone: "Asia/Kolkata",
            });
        };

        const recentLeads = (recentLeadsRows || []).map((l) => ({
            id: l.id,
            name: l.name || "Unnamed Lead",
            phone: l.phone || "—",
            propertyTitle: l.property_title || "General Enquiry",
            locality: l.locality || "Pune",
            budget: l.budget || "Not specified",
            status: l.status || "New",
            followUpDate: l.follow_up_date ? formatDate(l.follow_up_date) : null,
            createdAt: l.created_at,
        }));

        const recentProperties = (recentPropsRows || []).map((p) => ({
            id: p.id,
            title: p.title || "Untitled Property",
            projectName: p.developer || "",
            location: p.location || p.locality || "Pune",
            propertyType: p.property_type || "Apartment",
            price: p.price || "On Request",
            priceLabel: p.price || "On Request",
            image: p.image || "",
            publicationStatus: p.is_visible === 0 ? "Hidden" : (p.status || "Published"),
            createdAt: p.created_at,
        }));

        const formatRole = (role) => {
            if (!role) return "";
            return String(role)
                .toLowerCase()
                .replace(/_/g, " ")
                .replace(/\b\w/g, (c) => c.toUpperCase());
        };

        const enrichedAdminRows = await enrichActivityRows(adminActivityRows || []);

        const loggedAdminActivities = enrichedAdminRows.map((row) => {
            const roleLabel = formatRole(row.actor_role);
            return {
                id: `adm-${row.id}`,
                action: row.action,
                actor: roleLabel ? `${row.actor_name} (${roleLabel})` : row.actor_name,
                time: formatDateTime(row.created_at),
                sortTs: new Date(row.created_at || 0).getTime(),
            };
        });

        const legacyFallbackActivities =
            loggedAdminActivities.length > 0
                ? []
                : [
                    ...(recentArtsRows || []).slice(0, 3).map((a) => ({
                        id: `art-${a.id}`,
                        action: `${a.status === "Draft" ? "Drafted" : "Published"} insight: ${a.title}`,
                        actor: a.author || "PPI Editorial",
                        time: formatDateTime(a.created_at),
                        sortTs: new Date(a.created_at || 0).getTime(),
                    })),
                    ...(recentPropsRows || []).slice(0, 3).map((p) => ({
                        id: `prop-${p.id}`,
                        action: `Updated property: ${p.title}`,
                        actor: p.developer || "Inventory",
                        time: formatDateTime(p.updated_at || p.created_at),
                        sortTs: new Date(p.updated_at || p.created_at || 0).getTime(),
                    })),
                ];

        const activityItems = [
            ...loggedAdminActivities,
            ...(recentLeadsRows || []).slice(0, 3).map((l) => ({
                id: `lead-${l.id}`,
                action: `New enquiry from ${l.name || "Visitor"}${l.property_title ? ` for ${l.property_title}` : ""}`,
                actor: "CRM Leads",
                time: formatDateTime(l.created_at),
                sortTs: new Date(l.created_at || 0).getTime(),
            })),
            ...legacyFallbackActivities,
        ]
            .sort((a, b) => b.sortTs - a.sortTs)
            .slice(0, 8)
            .map(({ sortTs, ...rest }) => rest);

        return renderSuccess(res, {
            totalProperties,
            totalProjects,
            totalLeads,
            totalArticles,
            totalJobs,
            stats: {
                totalProperties,
                totalLocations,
                totalProjects,
                totalDevelopers,
                newLeads,
                totalLeads,
                publishedArticles,
                totalArticles,
                openJobs,
                totalJobs,
            },
            recentLeads,
            recentProperties,
            activities: activityItems,
        }, "Dashboard overview retrieved successfully");
    } catch (err) {
        next(err);
    }
});

// Full Activity Logs & Monthly CSV Report (Super Admin only)
apiRouter.get("/dashboard/activities", verifyToken, requireSuperAdmin, async (req, res, next) => {
    try {
        if (!isDBConnected()) {
            return renderSuccess(res, { items: [], total: 0, page: 1, limit: 50 }, "Database offline");
        }

        const month = String(req.query.month || "").trim();
        const search = String(req.query.search || "").trim();
        const format = String(req.query.format || "").trim().toLowerCase();
        const page = Math.max(1, Number(req.query.page) || 1);
        const limit = format === "csv" ? 5000 : Math.min(200, Math.max(10, Number(req.query.limit) || 50));
        const offset = (page - 1) * limit;

        const where = [];
        const params = [];

        if (/^\d{4}-\d{2}$/.test(month)) {
            const [y, m] = month.split("-").map(Number);
            const start = `${month}-01 00:00:00`;
            const nextDate = new Date(Date.UTC(y, m, 1));
            const nextMonth = `${nextDate.getUTCFullYear()}-${String(nextDate.getUTCMonth() + 1).padStart(2, "0")}-01 00:00:00`;
            where.push("created_at >= ? AND created_at < ?");
            params.push(start, nextMonth);
        }

        if (search) {
            const like = `%${search}%`;
            where.push("(actor_name LIKE ? OR actor_email LIKE ? OR action LIKE ? OR resource LIKE ? OR path LIKE ?)");
            params.push(like, like, like, like, like);
        }

        const whereSql = where.length > 0 ? `WHERE ${where.join(" AND ")}` : "";

        const [countRows, rawRows] = await Promise.all([
            query(`SELECT COUNT(*) AS c FROM admin_activity_logs ${whereSql}`, params),
            query(
                `SELECT id, actor_id, actor_name, actor_email, actor_role, method, path, resource, action, created_at
                 FROM admin_activity_logs
                 ${whereSql}
                 ORDER BY created_at DESC, id DESC
                 LIMIT ${limit} OFFSET ${format === "csv" ? 0 : offset}`,
                params
            ),
        ]);

        const items = await enrichActivityRows(rawRows || []);
        const total = Number(countRows?.[0]?.c || 0);

        if (format === "csv") {
            const csvEscape = (val) => {
                const s = String(val ?? "");
                const safe = /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
                return `"${safe.replace(/"/g, '""')}"`;
            };

            const header = ["Date & Time", "Admin Name", "Admin Email", "Role", "Action & Changes", "Resource", "Method", "Path"].join(",");
            const lines = items.map((row) => {
                const dt = row.created_at
                    ? new Date(row.created_at).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })
                    : "";
                return [
                    csvEscape(dt),
                    csvEscape(row.actor_name),
                    csvEscape(row.actor_email || ""),
                    csvEscape(row.actor_role || ""),
                    csvEscape(row.action),
                    csvEscape(row.resource || ""),
                    csvEscape(row.method || ""),
                    csvEscape(row.path || ""),
                ].join(",");
            });

            const csvContent = [header, ...lines].join("\r\n");
            const fileLabel = /^\d{4}-\d{2}$/.test(month) ? month : "all";
            res.setHeader("Content-Type", "text/csv; charset=utf-8");
            res.setHeader("Content-Disposition", `attachment; filename="admin-activity-report-${fileLabel}.csv"`);
            return res.status(200).send(csvContent);
        }

        return renderSuccess(
            res,
            {
                items,
                total,
                page,
                limit,
                totalPages: Math.max(1, Math.ceil(total / limit)),
            },
            "Activity logs retrieved"
        );
    } catch (err) {
        next(err);
    }
});

export default apiRouter;
