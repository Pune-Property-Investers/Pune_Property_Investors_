import { query, getPool } from "../config/db.js";
import { PropertyModel } from "../models/PropertyModel.js";
import { renderSuccess, renderError } from "../views/responseView.js";
import { hasSeoPermission } from "../config/seoPermissions.js";
import {
    computeHealthScore,
    generateJsonLd,
    resolveTemplateString,
    sanitizeRichHtml,
    syncPageRegistry,
} from "../services/seoCoreService.js";
import { cache } from "../utils/cache.js";

function safeParseJson(val, fallback = {}) {
    if (!val) return fallback;
    if (typeof val === "object") return val;
    try {
        return JSON.parse(val);
    } catch {
        return fallback;
    }
}

async function logSeoActivity(req, action, resourceType, resourceId, details = {}) {
    try {
        await query(
            `INSERT INTO seo_activity_logs (user_id, user_email, user_role, action, resource_type, resource_id, details, ip_address)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                req.user?.id || null,
                req.user?.email || null,
                req.user?.role || null,
                action,
                resourceType || null,
                resourceId ? String(resourceId) : null,
                JSON.stringify(details),
                req.ip || null,
            ]
        );
    } catch { /* non-blocking */ }
}

async function createNotification({ userId, type, title, message, link }) {
    try {
        await query(
            "INSERT INTO seo_notifications (user_id, type, title, message, link) VALUES (?, ?, ?, ?, ?)",
            [userId || null, type, title, message || null, link || null]
        );
    } catch { /* non-blocking */ }
}

/**
 * GET /api/seo/dashboard
 * Real-data SEO Workspace overview (never fabricates metrics).
 */
export const getSeoDashboard = async (req, res) => {
    try {
        const { days = 30, region = "all" } = req.query;
        const safeDays = Math.min(365, Math.max(1, Number(days) || 30));

        const [
            pageStatsRows,
            propCountRows,
            issueCountRows,
            taskStatsRows,
            perfRows,
            topPagesRows,
            topKeywordsRows,
            integrationsRows,
            teamSummaryRows,
        ] = await Promise.all([
            query(`
                SELECT
                    COUNT(*) AS total_pages,
                    SUM(CASE WHEN indexability = 'index' THEN 1 ELSE 0 END) AS indexed_pages,
                    SUM(CASE WHEN indexability = 'noindex' THEN 1 ELSE 0 END) AS non_indexed_pages,
                    SUM(CASE WHEN seo_status = 'optimized' THEN 1 ELSE 0 END) AS optimized_pages,
                    SUM(CASE WHEN seo_status = 'pending' THEN 1 ELSE 0 END) AS pending_pages,
                    SUM(CASE WHEN seo_status = 'in_progress' THEN 1 ELSE 0 END) AS in_progress_pages,
                    SUM(CASE WHEN publishing_status IN ('submitted', 'under_review') THEN 1 ELSE 0 END) AS pending_approvals,
                    ROUND(AVG(health_score), 1) AS avg_health_score
                FROM seo_pages
            `),
            query("SELECT COUNT(*) AS total_properties FROM properties"),
            query("SELECT COUNT(*) AS critical_issues FROM seo_audit_issues WHERE severity = 'critical' AND resolution_status = 'open'"),
            query(`
                SELECT
                    COUNT(*) AS total_tasks,
                    SUM(CASE WHEN status IN ('completed', 'published', 'approved') THEN 1 ELSE 0 END) AS completed_tasks,
                    SUM(CASE WHEN due_date < CURDATE() AND status NOT IN ('completed', 'published', 'approved') THEN 1 ELSE 0 END) AS overdue_tasks
                FROM seo_tasks
            `),
            query(
                `SELECT
                    COALESCE(SUM(clicks), 0) AS total_clicks,
                    COALESCE(SUM(impressions), 0) AS total_impressions,
                    COALESCE(AVG(position), 0) AS avg_position,
                    COALESCE(AVG(ctr), 0) AS avg_ctr
                 FROM seo_search_performance
                 WHERE metric_date >= DATE_SUB(CURDATE(), INTERVAL ? DAY)`,
                [safeDays]
            ),
            query(
                `SELECT url, SUM(clicks) AS clicks, SUM(impressions) AS impressions, AVG(position) AS avg_position, AVG(ctr) AS avg_ctr
                 FROM seo_search_performance
                 WHERE metric_date >= DATE_SUB(CURDATE(), INTERVAL ? DAY)
                 GROUP BY url
                 ORDER BY clicks DESC
                 LIMIT 8`,
                [safeDays]
            ),
            query(
                `SELECT query_text, SUM(clicks) AS clicks, SUM(impressions) AS impressions, AVG(position) AS avg_position
                 FROM seo_search_performance
                 WHERE query_text IS NOT NULL AND metric_date >= DATE_SUB(CURDATE(), INTERVAL ? DAY)
                 GROUP BY query_text
                 ORDER BY clicks DESC
                 LIMIT 8`,
                [safeDays]
            ),
            query("SELECT provider, is_connected, last_sync_at FROM seo_integrations"),
            query(`
                SELECT a.id, a.name, a.role, a.daily_target,
                       COUNT(t.id) AS total_tasks,
                       SUM(CASE WHEN t.status IN ('completed', 'published', 'approved') THEN 1 ELSE 0 END) AS completed_tasks
                FROM admins a
                LEFT JOIN seo_tasks t ON t.assigned_to = a.id
                WHERE a.role IN ('SEO_MANAGER', 'SEO_EXECUTIVE') AND a.status = 'active'
                GROUP BY a.id
            `),
        ]);

        let regionPages = null;
        if (region === "east" || region === "west") {
            const eastLocalities = ["kharadi", "hadapsar", "mundhwa", "wagholi", "viman nagar", "koregaon park", "kalyani nagar", "magarpatta"];
            const westLocalities = ["wakad", "hinjewadi", "baner", "balewadi", "ravet", "tathawade", "punawale", "bavdhan"];
            const targets = region === "east" ? eastLocalities : westLocalities;
            const likes = targets.map(() => "LOWER(COALESCE(title, url_path)) LIKE ?").join(" OR ");
            const rRows = await query(`SELECT COUNT(*) AS cnt FROM seo_pages WHERE ${likes}`, targets.map((t) => `%${t}%`));
            regionPages = Number(rRows?.[0]?.cnt || 0);
        }

        const ps = pageStatsRows?.[0] || {};
        const pf = perfRows?.[0] || {};
        const ts = taskStatsRows?.[0] || {};

        return renderSuccess(res, {
            overview: {
                totalPages: Number(ps.total_pages || 0),
                totalProperties: Number(propCountRows?.[0]?.total_properties || 0),
                indexedPages: Number(ps.indexed_pages || 0),
                nonIndexedPages: Number(ps.non_indexed_pages || 0),
                optimizedPages: Number(ps.optimized_pages || 0),
                pendingPages: Number(ps.pending_pages || 0),
                inProgressPages: Number(ps.in_progress_pages || 0),
                pendingApprovals: Number(ps.pending_approvals || 0),
                avgHealthScore: Number(ps.avg_health_score || 0),
                criticalIssues: Number(issueCountRows?.[0]?.critical_issues || 0),
                totalTasks: Number(ts.total_tasks || 0),
                completedTasks: Number(ts.completed_tasks || 0),
                overdueTasks: Number(ts.overdue_tasks || 0),
                regionMatchingPages: regionPages,
            },
            searchConsole: {
                connected: Boolean((integrationsRows || []).find((i) => i.provider === "gsc" && i.is_connected)),
                totalClicks: Number(pf.total_clicks || 0),
                totalImpressions: Number(pf.total_impressions || 0),
                avgPosition: Number(Number(pf.avg_position || 0).toFixed(2)),
                avgCtr: Number(Number(pf.avg_ctr || 0).toFixed(4)),
                topPages: topPagesRows || [],
                topKeywords: topKeywordsRows || [],
            },
            integrations: integrationsRows || [],
            teamSummary: teamSummaryRows || [],
        }, "SEO dashboard retrieved");
    } catch (err) {
        return renderError(res, err.message, 500);
    }
};

/**
 * POST /api/seo/pages/sync
 */
export const syncRegistry = async (req, res) => {
    try {
        const result = await syncPageRegistry();
        await logSeoActivity(req, "seo_registry_synced", "seo_pages", null, result);
        return renderSuccess(res, result, `Synced ${result.synced} new pages into central SEO registry`);
    } catch (err) {
        return renderError(res, err.message, 500);
    }
};

/**
 * GET /api/seo/pages
 */
export const listSeoPages = async (req, res) => {
    try {
        const { resourceType, status, publishingStatus, indexability, search, assignedTo, page = 1, limit = 25 } = req.query;
        const safeLimit = Math.min(100, Math.max(1, Number(limit) || 25));
        const offset = (Math.max(1, Number(page) || 1) - 1) * safeLimit;

        let where = "WHERE 1=1";
        const params = [];

        if (resourceType) { where += " AND p.resource_type = ?"; params.push(resourceType); }
        if (status) { where += " AND p.seo_status = ?"; params.push(status); }
        if (publishingStatus) { where += " AND p.publishing_status = ?"; params.push(publishingStatus); }
        if (indexability) { where += " AND p.indexability = ?"; params.push(indexability); }
        if (assignedTo) { where += " AND p.assigned_to = ?"; params.push(Number(assignedTo)); }
        if (search && String(search).trim()) {
            const q = `%${String(search).trim().toLowerCase()}%`;
            where += " AND (LOWER(COALESCE(p.title, '')) LIKE ? OR LOWER(p.url_path) LIKE ?)";
            params.push(q, q);
        }

        const countRows = await query(`SELECT COUNT(*) AS total FROM seo_pages p ${where}`, params);
        const rows = await query(
            `SELECT p.*, a.name AS assigned_name, m.seo_mode, m.draft_data, m.published_data
             FROM seo_pages p
             LEFT JOIN admins a ON a.id = p.assigned_to
             LEFT JOIN seo_metadata m ON m.page_id = p.id
             ${where}
             ORDER BY p.updated_at DESC
             LIMIT ? OFFSET ?`,
            [...params, safeLimit, offset]
        );

        const formatted = (rows || []).map((r) => ({
            ...r,
            draftData: safeParseJson(r.draft_data, {}),
            publishedData: safeParseJson(r.published_data, {}),
        }));

        return renderSuccess(res, {
            items: formatted,
            total: Number(countRows?.[0]?.total || 0),
            page: Number(page) || 1,
            limit: safeLimit,
        }, "SEO pages retrieved");
    } catch (err) {
        return renderError(res, err.message, 500);
    }
};

/**
 * POST /api/seo/pages
 * Create a new approved landing / category / location SEO page record.
 */
export const createSeoPage = async (req, res) => {
    try {
        const { resourceType = "category", resourceId = null, urlPath, title, indexability = "index", assignedTo = null } = req.body;
        if (!urlPath || !String(urlPath).startsWith("/")) {
            return renderError(res, "A valid urlPath starting with '/' is required", 400);
        }

        const existing = await query("SELECT id FROM seo_pages WHERE url_path = ? LIMIT 1", [urlPath.trim()]);
        if (existing && existing.length > 0) {
            return renderError(res, "An SEO page already exists for this URL path", 409);
        }

        const resInsert = await query(
            `INSERT INTO seo_pages (resource_type, resource_id, url_path, title, indexability, assigned_to, last_modified_by, last_modified_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)`,
            [resourceType, resourceId, urlPath.trim(), title || urlPath.trim(), indexability, assignedTo || null, req.user.id]
        );

        await query(
            "INSERT INTO seo_metadata (page_id, seo_mode, draft_data, manual_overrides, updated_by) VALUES (?, 'manual', ?, '{}', ?)",
            [resInsert.insertId, JSON.stringify({ metaTitle: title || "", h1: title || "", canonicalUrl: urlPath.trim() }), req.user.id]
        );

        await logSeoActivity(req, "seo_page_created", resourceType, resInsert.insertId, { urlPath });
        return renderSuccess(res, { id: resInsert.insertId, urlPath: urlPath.trim() }, "SEO page registered", 201);
    } catch (err) {
        return renderError(res, err.message, 500);
    }
};

/**
 * GET /api/seo/properties
 * Retrieves all existing properties joined with their SEO registry & metadata status.
 */
export const listSeoProperties = async (req, res) => {
    try {
        await syncPageRegistry();
        const { location, developer, bhk, propertyType, status, seoStatus, assignedTo, search } = req.query;

        let where = "WHERE 1=1";
        const params = [];

        if (location) { where += " AND (LOWER(COALESCE(pr.locality, '')) LIKE ? OR LOWER(COALESCE(pr.location, '')) LIKE ?)"; params.push(`%${location.toLowerCase()}%`, `%${location.toLowerCase()}%`); }
        if (developer) { where += " AND LOWER(COALESCE(pr.developer, '')) LIKE ?"; params.push(`%${developer.toLowerCase()}%`); }
        if (propertyType) { where += " AND LOWER(COALESCE(pr.property_type, '')) LIKE ?"; params.push(`%${propertyType.toLowerCase()}%`); }
        if (status) { where += " AND LOWER(COALESCE(pr.status, '')) = ?"; params.push(status.toLowerCase()); }
        if (seoStatus) { where += " AND sp.seo_status = ?"; params.push(seoStatus); }
        if (assignedTo) { where += " AND sp.assigned_to = ?"; params.push(Number(assignedTo)); }
        if (search && String(search).trim()) {
            const q = `%${String(search).trim().toLowerCase()}%`;
            where += " AND (LOWER(pr.title) LIKE ? OR LOWER(COALESCE(pr.developer, '')) LIKE ? OR LOWER(COALESCE(pr.locality, '')) LIKE ?)";
            params.push(q, q, q);
        }

        const rows = await query(
            `SELECT pr.id AS property_id, pr.slug, pr.title, pr.developer, pr.location, pr.locality, pr.city,
                    pr.property_type, pr.bhk, pr.status AS construction_status, pr.price, pr.area, pr.possession, pr.image, pr.is_visible,
                    sp.id AS seo_page_id, sp.url_path, sp.seo_status, sp.indexability, sp.publishing_status,
                    sp.health_score, sp.assigned_to, sp.updated_at AS seo_updated_at,
                    a.name AS assigned_name,
                    sm.seo_mode, sm.draft_data, sm.published_data,
                    sc.word_count,
                    (SELECT COUNT(*) FROM seo_page_keywords pk WHERE pk.page_id = sp.id) AS keyword_count
             FROM properties pr
             LEFT JOIN seo_pages sp ON sp.resource_type = 'property' AND sp.resource_id = pr.id
             LEFT JOIN admins a ON a.id = sp.assigned_to
             LEFT JOIN seo_metadata sm ON sm.page_id = sp.id
             LEFT JOIN seo_content sc ON sc.page_id = sp.id
             ${where}
             ORDER BY pr.display_order ASC, pr.created_at DESC`,
            params
        );

        let items = (rows || []).map((r) => {
            const meta = safeParseJson(r.published_data || r.draft_data, {});
            return {
                propertyId: r.property_id,
                seoPageId: r.seo_page_id,
                slug: r.slug,
                urlPath: r.url_path || `/properties/${r.slug}`,
                title: r.title,
                developer: r.developer,
                location: r.location,
                locality: r.locality,
                city: r.city,
                propertyType: r.property_type,
                bhk: safeParseJson(r.bhk, r.bhk),
                constructionStatus: r.construction_status,
                price: r.price,
                image: r.image,
                isVisible: r.is_visible !== 0,
                seoStatus: r.seo_status || "pending",
                indexability: r.indexability || "index",
                publishingStatus: r.publishing_status || "draft",
                healthScore: Number(r.health_score || 0),
                assignedTo: r.assigned_to,
                assignedName: r.assigned_name || "Unassigned",
                hasMetaTitle: Boolean(meta.metaTitle),
                hasMetaDescription: Boolean(meta.metaDescription),
                hasContent: Number(r.word_count || 0) > 0,
                keywordCount: Number(r.keyword_count || 0),
                seoMode: r.seo_mode || "hybrid",
                updatedAt: r.seo_updated_at,
            };
        });

        if (bhk) {
            const bhkTarget = String(bhk).toLowerCase();
            items = items.filter((it) => JSON.stringify(it.bhk || "").toLowerCase().includes(bhkTarget));
        }

        return renderSuccess(res, items, "SEO properties retrieved");
    } catch (err) {
        return renderError(res, err.message, 500);
    }
};

/**
 * GET /api/seo/properties/:id
 * Full workspace payload for an individual property (read-only verified property info + all SEO tabs).
 */
export const getSeoPropertyDetail = async (req, res) => {
    try {
        await syncPageRegistry();
        const propId = req.params.id;
        const propRows = await query("SELECT * FROM properties WHERE id = ? OR slug = ? LIMIT 1", [propId, propId]);
        if (!propRows || propRows.length === 0) {
            return renderError(res, "Property not found", 404);
        }
        const property = propRows[0];

        const pageRows = await query(
            "SELECT * FROM seo_pages WHERE resource_type = 'property' AND resource_id = ? LIMIT 1",
            [String(property.id)]
        );
        const page = pageRows?.[0];
        if (!page) {
            return renderError(res, "SEO page record not found for property", 404);
        }

        const [metaRows, contentRows, kwRows, mediaRows, faqRows, linkRows, revRows, perfRows, issueRows] = await Promise.all([
            query("SELECT * FROM seo_metadata WHERE page_id = ? LIMIT 1", [page.id]),
            query("SELECT * FROM seo_content WHERE page_id = ? LIMIT 1", [page.id]),
            query(
                `SELECT pk.*, k.keyword, k.intent, k.target_location
                 FROM seo_page_keywords pk
                 JOIN seo_keywords k ON k.id = pk.keyword_id
                 WHERE pk.page_id = ?`,
                [page.id]
            ),
            query("SELECT * FROM seo_media WHERE page_id = ? OR (resource_type = 'property' AND resource_id = ?)", [page.id, String(property.id)]),
            query("SELECT * FROM seo_faqs WHERE page_id = ? ORDER BY display_order ASC", [page.id]),
            query("SELECT * FROM seo_internal_links WHERE source_page_id = ?", [page.id]),
            query(
                `SELECT r.*, a.name AS changed_by_name
                 FROM seo_revisions r
                 LEFT JOIN admins a ON a.id = r.changed_by
                 WHERE r.page_id = ?
                 ORDER BY r.created_at DESC
                 LIMIT 50`,
                [page.id]
            ),
            query(
                `SELECT metric_date, query_text, device, country, clicks, impressions, ctr, position
                 FROM seo_search_performance
                 WHERE url = ?
                 ORDER BY metric_date DESC
                 LIMIT 50`,
                [page.url_path]
            ),
            query("SELECT * FROM seo_audit_issues WHERE page_id = ? ORDER BY created_at DESC LIMIT 20", [page.id]),
        ]);

        const metaRow = metaRows?.[0] || {};
        const draftMeta = safeParseJson(metaRow.draft_data, {});
        const publishedMeta = safeParseJson(metaRow.published_data, {});
        const contentRow = contentRows?.[0] || {};
        const draftSections = safeParseJson(contentRow.draft_sections, {});
        const publishedSections = safeParseJson(contentRow.published_sections, {});

        const health = computeHealthScore({
            metaTitle: draftMeta.metaTitle || "",
            metaDescription: draftMeta.metaDescription || "",
            h1: draftMeta.h1 || "",
            canonicalUrl: draftMeta.canonicalUrl || page.url_path,
            urlPath: page.url_path,
            focusKeyword: draftMeta.focusKeyword || "",
            contentWordCount: Number(contentRow.word_count || 0),
            internalLinksCount: (linkRows || []).filter((l) => l.status === "approved").length,
            totalImages: (mediaRows || []).length,
            imagesWithAlt: (mediaRows || []).filter((m) => m.alt_text && m.alt_text.trim()).length,
            hasSchema: true,
            indexability: page.indexability,
        });

        const schemaPreview = generateJsonLd({
            page,
            metadata: draftMeta,
            resource: property,
            faqs: faqRows || [],
        });

        return renderSuccess(res, {
            property: {
                ...property,
                bhk: safeParseJson(property.bhk, property.bhk),
                images: safeParseJson(property.images, []),
                amenities: safeParseJson(property.amenities, []),
            },
            page,
            metadata: {
                seoMode: metaRow.seo_mode || "hybrid",
                draftData: draftMeta,
                publishedData: publishedMeta,
                manualOverrides: safeParseJson(metaRow.manual_overrides, {}),
                publishedAt: metaRow.published_at || null,
            },
            content: {
                draftSections,
                publishedSections,
                wordCount: Number(contentRow.word_count || 0),
            },
            keywords: kwRows || [],
            media: mediaRows || [],
            faqs: faqRows || [],
            internalLinks: linkRows || [],
            revisions: revRows || [],
            performance: perfRows || [],
            auditIssues: issueRows || [],
            health,
            schemaPreview,
        }, "Property SEO workspace loaded");
    } catch (err) {
        return renderError(res, err.message, 500);
    }
};

/**
 * GET /api/seo/pages/:id/metadata
 */
export const getPageMetadata = async (req, res) => {
    try {
        const pageId = Number(req.params.id);
        const [pageRows, metaRows, contentRows, faqRows, linkRows, revRows] = await Promise.all([
            query("SELECT * FROM seo_pages WHERE id = ? LIMIT 1", [pageId]),
            query("SELECT * FROM seo_metadata WHERE page_id = ? LIMIT 1", [pageId]),
            query("SELECT * FROM seo_content WHERE page_id = ? LIMIT 1", [pageId]),
            query("SELECT * FROM seo_faqs WHERE page_id = ? ORDER BY display_order ASC", [pageId]),
            query("SELECT * FROM seo_internal_links WHERE source_page_id = ?", [pageId]),
            query("SELECT * FROM seo_revisions WHERE page_id = ? ORDER BY created_at DESC LIMIT 30", [pageId]),
        ]);

        if (!pageRows || pageRows.length === 0) return renderError(res, "SEO page not found", 404);
        const page = pageRows[0];
        const meta = metaRows?.[0] || {};
        const content = contentRows?.[0] || {};

        return renderSuccess(res, {
            page,
            seoMode: meta.seo_mode || "hybrid",
            draftData: safeParseJson(meta.draft_data, {}),
            publishedData: safeParseJson(meta.published_data, {}),
            manualOverrides: safeParseJson(meta.manual_overrides, {}),
            draftSections: safeParseJson(content.draft_sections, {}),
            publishedSections: safeParseJson(content.published_sections, {}),
            wordCount: Number(content.word_count || 0),
            faqs: faqRows || [],
            internalLinks: linkRows || [],
            revisions: revRows || [],
            schemaPreview: generateJsonLd({ page, metadata: safeParseJson(meta.draft_data, {}), faqs: faqRows || [] }),
        }, "Page SEO metadata retrieved");
    } catch (err) {
        return renderError(res, err.message, 500);
    }
};

/**
 * PATCH /api/seo/pages/:id/draft
 * Saves draft SEO metadata, sanitized rich-text content sections, and FAQs.
 */
export const savePageDraft = async (req, res) => {
    try {
        const pageId = Number(req.params.id);
        const { draftData, draftSections, faqs, seoMode, indexability, followDirective, sitemapIncluded, assignedTo } = req.body;

        const pageRows = await query("SELECT * FROM seo_pages WHERE id = ? LIMIT 1", [pageId]);
        if (!pageRows || pageRows.length === 0) return renderError(res, "SEO page not found", 404);
        const page = pageRows[0];

        // Server-side permission enforcement for URL/canonical & indexing changes
        if (draftData?.canonicalUrl !== undefined && !hasSeoPermission(req.user, "seo.pages.edit_url_canonical")) {
            return renderError(res, "Forbidden: You do not have permission to modify canonical URLs", 403);
        }
        if ((indexability !== undefined || followDirective !== undefined) && !hasSeoPermission(req.user, "seo.pages.edit_indexing")) {
            return renderError(res, "Forbidden: You do not have permission to modify indexing directives", 403);
        }

        const existingMetaRows = await query("SELECT * FROM seo_metadata WHERE page_id = ? LIMIT 1", [pageId]);
        const existingDraft = safeParseJson(existingMetaRows?.[0]?.draft_data, {});
        const existingOverrides = safeParseJson(existingMetaRows?.[0]?.manual_overrides, {});

        let mergedDraft = existingDraft;
        const nextOverrides = { ...existingOverrides };
        if (draftData && typeof draftData === "object") {
            mergedDraft = { ...existingDraft, ...draftData };
            for (const k of Object.keys(draftData)) {
                nextOverrides[k] = true;
            }
        }

        const nextMode = seoMode || existingMetaRows?.[0]?.seo_mode || "hybrid";

        if (existingMetaRows && existingMetaRows.length > 0) {
            await query(
                "UPDATE seo_metadata SET seo_mode = ?, draft_data = ?, manual_overrides = ?, updated_by = ? WHERE page_id = ?",
                [nextMode, JSON.stringify(mergedDraft), JSON.stringify(nextOverrides), req.user.id, pageId]
            );
        } else {
            await query(
                "INSERT INTO seo_metadata (page_id, seo_mode, draft_data, manual_overrides, updated_by) VALUES (?, ?, ?, ?, ?)",
                [pageId, nextMode, JSON.stringify(mergedDraft), JSON.stringify(nextOverrides), req.user.id]
            );
        }

        let wordCount = 0;
        if (draftSections && typeof draftSections === "object") {
            const sanitizedSections = {};
            for (const [k, val] of Object.entries(draftSections)) {
                const clean = typeof val === "string" ? sanitizeRichHtml(val) : val;
                sanitizedSections[k] = clean;
                if (typeof clean === "string") {
                    const plain = clean.replace(/<[^>]+>/g, " ").trim();
                    wordCount += plain ? plain.split(/\s+/).length : 0;
                }
            }
            const existingContent = await query("SELECT id FROM seo_content WHERE page_id = ? LIMIT 1", [pageId]);
            if (existingContent && existingContent.length > 0) {
                await query(
                    "UPDATE seo_content SET draft_sections = ?, word_count = ?, updated_by = ? WHERE page_id = ?",
                    [JSON.stringify(sanitizedSections), wordCount, req.user.id, pageId]
                );
            } else {
                await query(
                    "INSERT INTO seo_content (page_id, draft_sections, word_count, updated_by) VALUES (?, ?, ?, ?)",
                    [pageId, JSON.stringify(sanitizedSections), wordCount, req.user.id]
                );
            }
        }

        if (Array.isArray(faqs)) {
            await query("DELETE FROM seo_faqs WHERE page_id = ?", [pageId]);
            for (let i = 0; i < faqs.length; i++) {
                const f = faqs[i];
                if (!f?.question?.trim() || !f?.answer?.trim()) continue;
                await query(
                    "INSERT INTO seo_faqs (page_id, question, answer, display_order, is_published) VALUES (?, ?, ?, ?, ?)",
                    [pageId, f.question.trim(), f.answer.trim(), i, f.is_published !== false ? 1 : 0]
                );
            }
        }

        const health = computeHealthScore({
            metaTitle: mergedDraft.metaTitle || "",
            metaDescription: mergedDraft.metaDescription || "",
            h1: mergedDraft.h1 || "",
            canonicalUrl: mergedDraft.canonicalUrl || page.url_path,
            urlPath: page.url_path,
            focusKeyword: mergedDraft.focusKeyword || "",
            contentWordCount: wordCount,
            indexability: indexability || page.indexability,
        });

        await query(
            `UPDATE seo_pages
             SET seo_status = ?, indexability = ?, follow_directive = ?, sitemap_included = ?,
                 assigned_to = COALESCE(?, assigned_to), publishing_status = 'draft',
                 health_score = ?, last_modified_by = ?, last_modified_at = CURRENT_TIMESTAMP
             WHERE id = ?`,
            [
                health.score >= 70 ? "optimized" : "in_progress",
                indexability || page.indexability,
                followDirective || page.follow_directive,
                sitemapIncluded !== undefined ? (sitemapIncluded ? 1 : 0) : page.sitemap_included,
                assignedTo !== undefined ? assignedTo : null,
                health.score,
                req.user.id,
                pageId,
            ]
        );

        await query(
            `INSERT INTO seo_revisions (page_id, changed_field, previous_value, new_value, snapshot_json, changed_by, approval_status)
             VALUES (?, 'draft_update', ?, ?, ?, ?, 'draft')`,
            [pageId, JSON.stringify(existingDraft), JSON.stringify(mergedDraft), JSON.stringify({ draftData: mergedDraft, draftSections }), req.user.id]
        );

        await logSeoActivity(req, "seo_draft_saved", page.resource_type, pageId, { healthScore: health.score });

        return renderSuccess(res, { pageId, health, draftData: mergedDraft }, "SEO draft saved");
    } catch (err) {
        return renderError(res, err.message, 500);
    }
};

/**
 * POST /api/seo/pages/:id/submit
 */
export const submitPageForApproval = async (req, res) => {
    try {
        const pageId = Number(req.params.id);
        await query("UPDATE seo_pages SET publishing_status = 'submitted', last_modified_by = ?, last_modified_at = CURRENT_TIMESTAMP WHERE id = ?", [req.user.id, pageId]);
        await logSeoActivity(req, "seo_submitted_for_approval", "seo_pages", pageId);

        const managers = await query("SELECT id FROM admins WHERE role IN ('SUPER_ADMIN', 'ADMIN', 'SEO_MANAGER') AND status = 'active'");
        for (const m of managers || []) {
            await createNotification({
                userId: m.id,
                type: "approval_requested",
                title: "SEO Content Submitted for Review",
                message: `${req.user.name} submitted page #${pageId} for approval.`,
                link: `/seo/approvals`,
            });
        }

        return renderSuccess(res, { pageId, publishingStatus: "submitted" }, "Submitted for approval");
    } catch (err) {
        return renderError(res, err.message, 500);
    }
};

/**
 * POST /api/seo/pages/:id/approve
 */
export const approvePage = async (req, res) => {
    try {
        const pageId = Number(req.params.id);
        const { action = "approve", comments = "" } = req.body;
        const nextStatus = action === "reject" ? "changes_requested" : "approved";

        await query("UPDATE seo_pages SET publishing_status = ?, last_modified_by = ?, last_modified_at = CURRENT_TIMESTAMP WHERE id = ?", [nextStatus, req.user.id, pageId]);
        await query(
            "INSERT INTO seo_revisions (page_id, changed_field, new_value, changed_by, approval_status) VALUES (?, 'approval_decision', ?, ?, ?)",
            [pageId, comments || nextStatus, req.user.id, action === "reject" ? "rejected" : "approved"]
        );
        await logSeoActivity(req, `seo_${nextStatus}`, "seo_pages", pageId, { comments });

        return renderSuccess(res, { pageId, publishingStatus: nextStatus }, `Page ${nextStatus}`);
    } catch (err) {
        return renderError(res, err.message, 500);
    }
};

/**
 * POST /api/seo/pages/:id/publish
 * Transactionally promotes draft metadata & content to published state, invalidates cache, and records revision.
 */
export const publishPage = async (req, res) => {
    const pool = getPool();
    const conn = pool ? await pool.getConnection() : null;
    try {
        const pageId = Number(req.params.id);
        if (conn) await conn.beginTransaction();

        const exec = (sql, params) => (conn ? conn.execute(sql, params).then(([r]) => r) : query(sql, params));

        const metaRows = await exec("SELECT draft_data, published_data FROM seo_metadata WHERE page_id = ? LIMIT 1", [pageId]);
        const draftData = metaRows?.[0]?.draft_data || null;
        if (draftData) {
            await exec(
                "UPDATE seo_metadata SET published_data = draft_data, published_by = ?, published_at = CURRENT_TIMESTAMP WHERE page_id = ?",
                [req.user.id, pageId]
            );
        }

        await exec(
            "UPDATE seo_content SET published_sections = draft_sections, published_by = ?, published_at = CURRENT_TIMESTAMP WHERE page_id = ?",
            [req.user.id, pageId]
        );

        await exec(
            "UPDATE seo_pages SET publishing_status = 'published', last_modified_by = ?, last_modified_at = CURRENT_TIMESTAMP WHERE id = ?",
            [req.user.id, pageId]
        );

        await exec(
            `INSERT INTO seo_revisions (page_id, changed_field, previous_value, new_value, changed_by, approval_status, is_published)
             VALUES (?, 'publish', ?, ?, ?, 'published', 1)`,
            [pageId, JSON.stringify(metaRows?.[0]?.published_data || {}), JSON.stringify(draftData || {}), req.user.id]
        );

        if (conn) await conn.commit();
        cache.invalidate();
        await logSeoActivity(req, "seo_published", "seo_pages", pageId);

        return renderSuccess(res, { pageId, publishingStatus: "published" }, "SEO changes published live");
    } catch (err) {
        if (conn) await conn.rollback().catch(() => {});
        return renderError(res, err.message, 500);
    } finally {
        if (conn) conn.release();
    }
};

/**
 * GET /api/seo/pages/:id/revisions
 */
export const listPageRevisions = async (req, res) => {
    try {
        const pageId = Number(req.params.id);
        const rows = await query(
            `SELECT r.*, a.name AS changed_by_name, a.email AS changed_by_email
             FROM seo_revisions r
             LEFT JOIN admins a ON a.id = r.changed_by
             WHERE r.page_id = ?
             ORDER BY r.created_at DESC
             LIMIT 100`,
            [pageId]
        );
        return renderSuccess(res, rows || [], "Revisions retrieved");
    } catch (err) {
        return renderError(res, err.message, 500);
    }
};

/**
 * POST /api/seo/pages/:id/restore
 */
export const restorePageRevision = async (req, res) => {
    try {
        const pageId = Number(req.params.id);
        const { revisionId } = req.body;
        const rows = await query("SELECT * FROM seo_revisions WHERE id = ? AND page_id = ? LIMIT 1", [Number(revisionId), pageId]);
        if (!rows || rows.length === 0) return renderError(res, "Revision not found", 404);

        const rev = rows[0];
        const snap = safeParseJson(rev.snapshot_json, null);
        if (snap?.draftData) {
            await query("UPDATE seo_metadata SET draft_data = ?, updated_by = ? WHERE page_id = ?", [JSON.stringify(snap.draftData), req.user.id, pageId]);
        }
        if (snap?.draftSections) {
            await query("UPDATE seo_content SET draft_sections = ?, updated_by = ? WHERE page_id = ?", [JSON.stringify(snap.draftSections), req.user.id, pageId]);
        }

        await query(
            "INSERT INTO seo_revisions (page_id, changed_field, new_value, snapshot_json, changed_by, approval_status) VALUES (?, 'restore_revision', ?, ?, ?, 'restored')",
            [pageId, `Restored revision #${revisionId}`, rev.snapshot_json, req.user.id]
        );
        await logSeoActivity(req, "seo_revision_restored", "seo_pages", pageId, { revisionId });

        return renderSuccess(res, { pageId, restoredRevisionId: revisionId }, "Revision restored to draft");
    } catch (err) {
        return renderError(res, err.message, 500);
    }
};

/**
 * GET /api/seo/public/resolve?url=/...
 * Public endpoint used by Next.js frontend to render ONLY published SEO metadata, content, FAQs, and JSON-LD.
 */
export const resolvePublicSeo = async (req, res) => {
    try {
        const rawUrl = String(req.query.url || "/").trim() || "/";
        const rows = await query(
            `SELECT p.*, m.published_data, c.published_sections
             FROM seo_pages p
             LEFT JOIN seo_metadata m ON m.page_id = p.id
             LEFT JOIN seo_content c ON c.page_id = p.id
             WHERE p.url_path = ? AND p.publishing_status = 'published'
             LIMIT 1`,
            [rawUrl]
        );

        if (!rows || rows.length === 0) {
            return renderSuccess(res, null, "No published SEO override for this URL");
        }

        const page = rows[0];
        const metadata = safeParseJson(page.published_data, {});
        const sections = safeParseJson(page.published_sections, {});
        const [faqs, links, keywords] = await Promise.all([
            query("SELECT question, answer FROM seo_faqs WHERE page_id = ? AND is_published = 1 ORDER BY display_order ASC", [page.id]),
            query("SELECT target_url, anchor_text, link_type FROM seo_internal_links WHERE source_page_id = ? AND status = 'approved'", [page.id]),
            query("SELECT keyword_text, role FROM seo_keywords WHERE target_page_id = ? ORDER BY id ASC", [page.id]),
        ]);

        let resource = null;
        if (page.resource_type === "property" && page.resource_id) {
            resource = await PropertyModel.findBySlugOrId(page.resource_id);
            if (!resource?.isVisible || resource.publicationStatus !== "Published") {
                return renderSuccess(res, null, "Property unavailable");
            }
        } else if (page.resource_type === "blog" && page.resource_id) {
            const aRows = await query("SELECT * FROM articles WHERE id = ? AND status = 'Published' LIMIT 1", [page.resource_id]);
            resource = aRows?.[0];
            if (!resource) return renderSuccess(res, null, "Article unavailable");
        }

        const jsonLd = generateJsonLd({ page, metadata, resource, faqs: faqs || [] });

        return renderSuccess(res, {
            urlPath: page.url_path,
            indexability: page.indexability,
            followDirective: page.follow_directive,
            metadata,
            sections,
            faqs: faqs || [],
            internalLinks: links || [],
            keywords: (keywords || []).map((k) => k.keyword_text).filter(Boolean),
            jsonLd,
        }, "Published SEO resolved");
    } catch (err) {
        return renderError(res, err.message, 500);
    }
};
