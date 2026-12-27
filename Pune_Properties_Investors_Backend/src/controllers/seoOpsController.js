import { query } from "../config/db.js";
import { TrashService } from "../services/trashService.js";
import { renderSuccess, renderError } from "../views/responseView.js";
import { computeHealthScore, resolveTemplateString } from "../services/seoCoreService.js";
import { buildSitemapXml, runTechnicalAudit, validateRedirectRule } from "../services/seoAuditService.js";
import {
    getAggregatedLeadMetrics,
    getIntegrationsStatus,
    runPageSpeedCheck,
    saveIntegrationConfig,
    syncSearchConsole,
} from "../services/seoIntegrationsService.js";

function safeJson(v, fb = {}) {
    if (!v) return fb;
    if (typeof v === "object") return v;
    try { return JSON.parse(v); } catch { return fb; }
}

/* ==================== KEYWORDS & CANNIBALIZATION ==================== */

export const listKeywords = async (req, res) => {
    try {
        const rows = await query(`
            SELECT k.*, COUNT(pk.id) AS assigned_pages_count,
                   COALESCE(SUM(pk.clicks), 0) AS total_clicks,
                   COALESCE(SUM(pk.impressions), 0) AS total_impressions,
                   ROUND(AVG(pk.current_position), 2) AS avg_position
            FROM seo_keywords k
            LEFT JOIN seo_page_keywords pk ON pk.keyword_id = k.id
            GROUP BY k.id
            ORDER BY k.created_at DESC
        `);
        return renderSuccess(res, rows || [], "Keywords retrieved");
    } catch (err) {
        return renderError(res, err.message, 500);
    }
};

export const createKeyword = async (req, res) => {
    try {
        const { keyword, intent = "commercial", targetLocation = "Pune", notes = "", pageId = null, role = "primary" } = req.body;
        if (!keyword || !String(keyword).trim()) {
            return renderError(res, "Keyword text is required", 400);
        }
        const clean = String(keyword).trim();
        const norm = clean.toLowerCase().replace(/\s+/g, " ");

        let kwRows = await query("SELECT id FROM seo_keywords WHERE normalized_keyword = ? LIMIT 1", [norm]);
        let keywordId = kwRows?.[0]?.id;

        if (!keywordId) {
            const ins = await query(
                "INSERT INTO seo_keywords (keyword, normalized_keyword, intent, target_location, notes, created_by) VALUES (?, ?, ?, ?, ?, ?)",
                [clean, norm, intent, targetLocation, notes, req.user.id]
            );
            keywordId = ins.insertId;
        }

        if (pageId) {
            await query(
                `INSERT INTO seo_page_keywords (page_id, keyword_id, keyword_role)
                 VALUES (?, ?, ?)
                 ON DUPLICATE KEY UPDATE keyword_role = VALUES(keyword_role)`,
                [Number(pageId), keywordId, role]
            );
        }

        return renderSuccess(res, { id: keywordId, keyword: clean, intent, targetLocation }, "Keyword saved", 201);
    } catch (err) {
        return renderError(res, err.message, 500);
    }
};

export const detectKeywordCannibalization = async (req, res) => {
    try {
        const rows = await query(`
            SELECT k.id AS keyword_id, k.keyword, k.intent, k.target_location,
                   GROUP_CONCAT(CONCAT(p.id, '::', p.url_path, '::', COALESCE(p.title, '')) SEPARATOR '||') AS pages_concat,
                   COUNT(pk.page_id) AS page_count
            FROM seo_keywords k
            JOIN seo_page_keywords pk ON pk.keyword_id = k.id AND pk.keyword_role = 'primary'
            JOIN seo_pages p ON p.id = pk.page_id
            GROUP BY k.id
            HAVING page_count > 1
        `);
        const conflicts = (rows || []).map((r) => ({
            keywordId: r.keyword_id,
            keyword: r.keyword,
            intent: r.intent,
            targetLocation: r.target_location,
            pages: String(r.pages_concat || "").split("||").map((seg) => {
                const [id, url, title] = seg.split("::");
                return { pageId: Number(id), url, title };
            }),
        }));
        return renderSuccess(res, conflicts, "Cannibalization check complete");
    } catch (err) {
        return renderError(res, err.message, 500);
    }
};

/* ==================== TEMPLATES & BULK JOBS ==================== */

export const listTemplates = async (req, res) => {
    try {
        const rows = await query("SELECT * FROM seo_templates ORDER BY is_default DESC, created_at DESC");
        return renderSuccess(res, rows || [], "SEO templates retrieved");
    } catch (err) {
        return renderError(res, err.message, 500);
    }
};

export const saveTemplate = async (req, res) => {
    try {
        const { id, name, resourceType = "property", titleTemplate, descriptionTemplate, h1Template = "", schemaType = "RealEstateListing", isDefault = false } = req.body;
        if (!name || !titleTemplate || !descriptionTemplate) {
            return renderError(res, "Template name, titleTemplate, and descriptionTemplate are required", 400);
        }

        if (id) {
            await query(
                `UPDATE seo_templates SET name = ?, resource_type = ?, title_template = ?, description_template = ?, h1_template = ?, schema_type = ?, is_default = ? WHERE id = ?`,
                [name, resourceType, titleTemplate, descriptionTemplate, h1Template, schemaType, isDefault ? 1 : 0, Number(id)]
            );
            return renderSuccess(res, { id: Number(id), name }, "Template updated");
        }

        const ins = await query(
            `INSERT INTO seo_templates (name, resource_type, title_template, description_template, h1_template, schema_type, is_default, created_by)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
            [name, resourceType, titleTemplate, descriptionTemplate, h1Template, schemaType, isDefault ? 1 : 0, req.user.id]
        );
        return renderSuccess(res, { id: ins.insertId, name }, "Template created", 201);
    } catch (err) {
        return renderError(res, err.message, 500);
    }
};

export const runBulkSeoJob = async (req, res) => {
    try {
        const { jobType = "apply_template", pageIds = [], templateId = null, dryRun = true, skipManualOverrides = true, assignedTo = null } = req.body;
        if (!Array.isArray(pageIds) || pageIds.length === 0) {
            return renderError(res, "Select at least one page for bulk operation", 400);
        }

        let template = null;
        if (templateId) {
            const tRows = await query("SELECT * FROM seo_templates WHERE id = ? LIMIT 1", [Number(templateId)]);
            template = tRows?.[0] || null;
        }

        const diffs = [];
        const errors = [];
        let processed = 0;

        for (const pid of pageIds) {
            try {
                const pRows = await query("SELECT * FROM seo_pages WHERE id = ? LIMIT 1", [Number(pid)]);
                const page = pRows?.[0];
                if (!page) {
                    errors.push({ pageId: pid, error: "Page not found" });
                    continue;
                }

                if (jobType === "assign_user") {
                    if (!dryRun) {
                        await query("UPDATE seo_pages SET assigned_to = ? WHERE id = ?", [assignedTo ? Number(assignedTo) : null, page.id]);
                    }
                    diffs.push({ pageId: page.id, url: page.url_path, before: { assignedTo: page.assigned_to }, after: { assignedTo } });
                    processed++;
                    continue;
                }

                const metaRows = await query("SELECT * FROM seo_metadata WHERE page_id = ? LIMIT 1", [page.id]);
                const metaRow = metaRows?.[0] || {};
                const draft = safeJson(metaRow.draft_data, {});
                const overrides = safeJson(metaRow.manual_overrides, {});

                let vars = {
                    property_name: page.title || "",
                    location: "Pune",
                    locality: "Pune",
                    city: "Pune",
                    developer: "",
                    bhk_types: "",
                    starting_price: "",
                    carpet_area: "",
                    possession_date: "",
                    brand_name: "Pune Property Investors",
                    category_name: page.resource_type,
                };

                if (page.resource_type === "property" && page.resource_id) {
                    const prRows = await query("SELECT * FROM properties WHERE id = ? LIMIT 1", [page.resource_id]);
                    const pr = prRows?.[0];
                    if (pr) {
                        const bhkRaw = safeJson(pr.bhk, pr.bhk);
                        vars = {
                            ...vars,
                            property_name: pr.title || "",
                            location: pr.location || pr.locality || "Pune",
                            locality: pr.locality || pr.location || "Pune",
                            city: pr.city || "Pune",
                            developer: pr.developer || "",
                            bhk_types: Array.isArray(bhkRaw) ? `${bhkRaw.join(", ")} BHK` : String(bhkRaw || ""),
                            starting_price: pr.price || "",
                            carpet_area: pr.area || "",
                            possession_date: pr.possession || "",
                        };
                    }
                }

                const nextDraft = { ...draft };
                const canChangeTitle = !(skipManualOverrides && overrides.metaTitle && draft.metaTitle);
                const canChangeDesc = !(skipManualOverrides && overrides.metaDescription && draft.metaDescription);

                if (template) {
                    if (canChangeTitle) nextDraft.metaTitle = resolveTemplateString(template.title_template, vars);
                    if (canChangeDesc) nextDraft.metaDescription = resolveTemplateString(template.description_template, vars);
                    if (template.h1_template && !(skipManualOverrides && overrides.h1 && draft.h1)) {
                        nextDraft.h1 = resolveTemplateString(template.h1_template, vars);
                    }
                } else {
                    if (canChangeTitle && !nextDraft.metaTitle) {
                        nextDraft.metaTitle = `${vars.property_name} ${vars.locality ? `in ${vars.locality}` : ""} | ${vars.brand_name}`.trim();
                    }
                    if (canChangeDesc && !nextDraft.metaDescription) {
                        nextDraft.metaDescription = `Explore ${vars.property_name} in ${vars.location}. Verified pricing, floor plans, amenities and expert advisory from ${vars.brand_name}.`;
                    }
                }

                diffs.push({
                    pageId: page.id,
                    url: page.url_path,
                    before: { metaTitle: draft.metaTitle || "", metaDescription: draft.metaDescription || "" },
                    after: { metaTitle: nextDraft.metaTitle || "", metaDescription: nextDraft.metaDescription || "" },
                });

                if (!dryRun) {
                    if (metaRows && metaRows.length > 0) {
                        await query("UPDATE seo_metadata SET draft_data = ?, updated_by = ? WHERE page_id = ?", [JSON.stringify(nextDraft), req.user.id, page.id]);
                    } else {
                        await query("INSERT INTO seo_metadata (page_id, seo_mode, draft_data, updated_by) VALUES (?, 'hybrid', ?, ?)", [page.id, JSON.stringify(nextDraft), req.user.id]);
                    }
                    const health = computeHealthScore({
                        metaTitle: nextDraft.metaTitle || "",
                        metaDescription: nextDraft.metaDescription || "",
                        h1: nextDraft.h1 || "",
                        canonicalUrl: nextDraft.canonicalUrl || page.url_path,
                        urlPath: page.url_path,
                    });
                    await query("UPDATE seo_pages SET health_score = ?, last_modified_by = ?, last_modified_at = CURRENT_TIMESTAMP WHERE id = ?", [health.score, req.user.id, page.id]);
                }
                processed++;
            } catch (err) {
                errors.push({ pageId: pid, error: err.message });
            }
        }

        const jobStatus = errors.length === 0 ? "completed" : processed > 0 ? "partial" : "failed";
        const ins = await query(
            `INSERT INTO seo_bulk_jobs (job_type, status, total_items, processed_items, failed_items, dry_run, diff_preview, error_log, created_by, completed_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, CURRENT_TIMESTAMP)`,
            [jobType, jobStatus, pageIds.length, processed, errors.length, dryRun ? 1 : 0, JSON.stringify(diffs.slice(0, 100)), JSON.stringify(errors), req.user.id]
        );

        return renderSuccess(res, {
            jobId: ins.insertId,
            dryRun: Boolean(dryRun),
            totalItems: pageIds.length,
            processedItems: processed,
            failedItems: errors.length,
            diffs,
            errors,
        }, dryRun ? "Bulk dry-run preview generated" : "Bulk SEO job completed");
    } catch (err) {
        return renderError(res, err.message, 500);
    }
};

export const listBulkJobs = async (req, res) => {
    try {
        const rows = await query("SELECT * FROM seo_bulk_jobs ORDER BY created_at DESC LIMIT 30");
        return renderSuccess(res, rows || [], "Bulk jobs retrieved");
    } catch (err) {
        return renderError(res, err.message, 500);
    }
};

/* ==================== INTERNAL LINKS & MEDIA SEO ==================== */

export const listInternalLinks = async (req, res) => {
    try {
        const rows = await query(`
            SELECT l.*, p.url_path AS source_url, p.title AS source_title
            FROM seo_internal_links l
            JOIN seo_pages p ON p.id = l.source_page_id
            ORDER BY l.created_at DESC
            LIMIT 200
        `);
        return renderSuccess(res, rows || [], "Internal links retrieved");
    } catch (err) {
        return renderError(res, err.message, 500);
    }
};

export const createInternalLink = async (req, res) => {
    try {
        const { sourcePageId, targetPageId = null, targetUrl, anchorText, linkType = "related", status = "approved" } = req.body;
        if (!sourcePageId || !targetUrl || !anchorText) {
            return renderError(res, "sourcePageId, targetUrl, and anchorText are required", 400);
        }
        const ins = await query(
            "INSERT INTO seo_internal_links (source_page_id, target_page_id, target_url, anchor_text, link_type, status, created_by) VALUES (?, ?, ?, ?, ?, ?, ?)",
            [Number(sourcePageId), targetPageId ? Number(targetPageId) : null, targetUrl.trim(), anchorText.trim(), linkType, status, req.user.id]
        );
        return renderSuccess(res, { id: ins.insertId }, "Internal link added", 201);
    } catch (err) {
        return renderError(res, err.message, 500);
    }
};

export const updateInternalLinkStatus = async (req, res) => {
    try {
        const { status } = req.body;
        await query("UPDATE seo_internal_links SET status = ? WHERE id = ?", [status, Number(req.params.id)]);
        return renderSuccess(res, { id: Number(req.params.id), status }, "Internal link status updated");
    } catch (err) {
        return renderError(res, err.message, 500);
    }
};

export const listSeoMedia = async (req, res) => {
    try {
        const rows = await query("SELECT * FROM seo_media ORDER BY updated_at DESC LIMIT 200");
        return renderSuccess(res, rows || [], "SEO media records retrieved");
    } catch (err) {
        return renderError(res, err.message, 500);
    }
};

export const upsertSeoMedia = async (req, res) => {
    try {
        const { id, pageId = null, resourceType = null, resourceId = null, mediaUrl, mediaType = "image", altText = "", caption = "", filename = "", category = "", videoTitle = "", videoDescription = "", videoThumbnail = "", videoDuration = "", videoTranscript = "" } = req.body;
        if (!mediaUrl) return renderError(res, "mediaUrl is required", 400);

        if (id) {
            await query(
                `UPDATE seo_media SET alt_text = ?, caption = ?, filename = ?, category = ?, video_title = ?, video_description = ?, video_thumbnail = ?, video_duration = ?, video_transcript = ?, updated_by = ? WHERE id = ?`,
                [altText, caption, filename, category, videoTitle, videoDescription, videoThumbnail, videoDuration, videoTranscript, req.user.id, Number(id)]
            );
            return renderSuccess(res, { id: Number(id) }, "Media SEO updated");
        }

        const ins = await query(
            `INSERT INTO seo_media (page_id, resource_type, resource_id, media_url, media_type, alt_text, caption, filename, category, video_title, video_description, video_thumbnail, video_duration, video_transcript, updated_by)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [pageId, resourceType, resourceId, mediaUrl, mediaType, altText, caption, filename, category, videoTitle, videoDescription, videoThumbnail, videoDuration, videoTranscript, req.user.id]
        );
        return renderSuccess(res, { id: ins.insertId }, "Media SEO created", 201);
    } catch (err) {
        return renderError(res, err.message, 500);
    }
};

/* ==================== TECHNICAL AUDITS, REDIRECTS, SITEMAPS ==================== */

export const triggerAudit = async (req, res) => {
    try {
        const { scope = "full", targetUrl = null, probeLiveHttp = true } = req.body;
        const result = await runTechnicalAudit({ scope, targetUrl, startedBy: req.user.id, probeLiveHttp });
        return renderSuccess(res, result, "Technical SEO audit completed");
    } catch (err) {
        return renderError(res, err.message, 500);
    }
};

export const listAudits = async (req, res) => {
    try {
        const audits = await query("SELECT * FROM seo_audits ORDER BY started_at DESC LIMIT 20");
        const issues = await query("SELECT * FROM seo_audit_issues WHERE resolution_status != 'resolved' ORDER BY FIELD(severity, 'critical', 'warning', 'info'), created_at DESC LIMIT 150");
        return renderSuccess(res, { audits: audits || [], issues: issues || [] }, "Audits retrieved");
    } catch (err) {
        return renderError(res, err.message, 500);
    }
};

export const updateAuditIssue = async (req, res) => {
    try {
        const { resolutionStatus, assignedTo } = req.body;
        await query(
            "UPDATE seo_audit_issues SET resolution_status = COALESCE(?, resolution_status), assigned_to = COALESCE(?, assigned_to) WHERE id = ?",
            [resolutionStatus || null, assignedTo || null, Number(req.params.id)]
        );
        return renderSuccess(res, { id: Number(req.params.id) }, "Audit issue updated");
    } catch (err) {
        return renderError(res, err.message, 500);
    }
};

export const listRedirects = async (req, res) => {
    try {
        const rows = await query("SELECT * FROM seo_redirects ORDER BY created_at DESC");
        return renderSuccess(res, rows || [], "Redirects retrieved");
    } catch (err) {
        return renderError(res, err.message, 500);
    }
};

export const createRedirect = async (req, res) => {
    try {
        const { oldUrl, destinationUrl, statusCode = 301 } = req.body;
        const check = await validateRedirectRule({ oldUrl, destinationUrl });
        if (!check.valid) return renderError(res, check.message, 400);

        const code = Number(statusCode) === 302 ? 302 : 301;
        const ins = await query(
            "INSERT INTO seo_redirects (old_url, destination_url, status_code, created_by) VALUES (?, ?, ?, ?)",
            [oldUrl.trim(), destinationUrl.trim(), code, req.user.id]
        );
        return renderSuccess(res, { id: ins.insertId, warning: check.warning }, "Redirect created", 201);
    } catch (err) {
        return renderError(res, err.message, 500);
    }
};

export const deleteRedirect = async (req, res) => {
    try {
        const result = await TrashService.softDelete({
            moduleKey: "seo_redirects",
            id: Number(req.params.id),
            actor: req.user,
            reason: req.body?.reason || req.query?.reason,
        });
        return renderSuccess(res, result || { deleted: true }, "Redirect moved to Trash Bin");
    } catch (err) {
        return renderError(res, err.message, 500);
    }
};

export const resolveRedirectPublic = async (req, res) => {
    try {
        const url = String(req.query.url || "").trim();
        if (!url) return renderSuccess(res, null);
        const rows = await query("SELECT destination_url, status_code FROM seo_redirects WHERE old_url = ? AND is_active = 1 LIMIT 1", [url]);
        if (!rows || rows.length === 0) return renderSuccess(res, null);
        await query("UPDATE seo_redirects SET hits = hits + 1 WHERE old_url = ?", [url]).catch(() => {});
        return renderSuccess(res, rows[0]);
    } catch (err) {
        return renderError(res, err.message, 500);
    }
};

export const getSitemap = async (req, res) => {
    try {
        const type = req.params.type ? req.params.type.replace(/\.xml$/i, "") : null;
        const xml = await buildSitemapXml(type);
        res.setHeader("Content-Type", "application/xml; charset=utf-8");
        return res.status(200).send(xml);
    } catch (err) {
        return res.status(500).send(`<!-- Sitemap generation error: ${err.message} -->`);
    }
};

export const getIndexingOverview = async (req, res) => {
    try {
        const rows = await query(`
            SELECT p.id, p.url_path, p.title, p.resource_type, p.indexability, p.sitemap_included, p.publishing_status,
                   i.gsc_verdict, i.google_canonical, i.last_inspected_at, i.inspection_error
            FROM seo_pages p
            LEFT JOIN seo_indexing_status i ON i.page_id = p.id
            ORDER BY p.updated_at DESC
            LIMIT 250
        `);
        return renderSuccess(res, rows || [], "Indexing status retrieved");
    } catch (err) {
        return renderError(res, err.message, 500);
    }
};

/* ==================== INTEGRATIONS, PERFORMANCE, TASKS, LOGS ==================== */

export const listIntegrations = async (req, res) => {
    try {
        const data = await getIntegrationsStatus();
        return renderSuccess(res, data, "Integrations retrieved");
    } catch (err) {
        return renderError(res, err.message, 500);
    }
};

export const updateIntegration = async (req, res) => {
    try {
        const { provider } = req.params;
        if (!["gsc", "ga4", "pagespeed"].includes(provider)) {
            return renderError(res, "Unsupported provider", 400);
        }
        const result = await saveIntegrationConfig(provider, req.body, req.user.id);
        return renderSuccess(res, result, `${provider.toUpperCase()} configuration saved`);
    } catch (err) {
        return renderError(res, err.message, 500);
    }
};

export const syncGsc = async (req, res) => {
    try {
        const endDate = req.body.endDate || new Date().toISOString().slice(0, 10);
        const startDate = req.body.startDate || new Date(Date.now() - 28 * 86400_000).toISOString().slice(0, 10);
        const result = await syncSearchConsole({ startDate, endDate });
        return renderSuccess(res, result, result.connected ? "Search Console sync complete" : result.message);
    } catch (err) {
        return renderError(res, err.message, 500);
    }
};

export const runPageSpeed = async (req, res) => {
    try {
        const { url, strategy = "mobile" } = req.body;
        if (!url) return renderError(res, "Target URL is required", 400);
        const result = await runPageSpeedCheck({ url, strategy });
        return renderSuccess(res, result, result.connected ? "PageSpeed check complete" : result.message);
    } catch (err) {
        return renderError(res, err.message, 500);
    }
};

export const getPerformanceReport = async (req, res) => {
    try {
        const days = Math.min(365, Math.max(1, Number(req.query.days) || 30));
        const [daily, pages, queries, integrations] = await Promise.all([
            query(
                `SELECT metric_date, SUM(clicks) AS clicks, SUM(impressions) AS impressions, AVG(position) AS avg_position
                 FROM seo_search_performance
                 WHERE metric_date >= DATE_SUB(CURDATE(), INTERVAL ? DAY)
                 GROUP BY metric_date
                 ORDER BY metric_date ASC`,
                [days]
            ),
            query(
                `SELECT url, SUM(clicks) AS clicks, SUM(impressions) AS impressions, AVG(ctr) AS ctr, AVG(position) AS position
                 FROM seo_search_performance
                 WHERE metric_date >= DATE_SUB(CURDATE(), INTERVAL ? DAY)
                 GROUP BY url
                 ORDER BY clicks DESC
                 LIMIT 50`,
                [days]
            ),
            query(
                `SELECT query_text, SUM(clicks) AS clicks, SUM(impressions) AS impressions, AVG(ctr) AS ctr, AVG(position) AS position
                 FROM seo_search_performance
                 WHERE query_text IS NOT NULL AND metric_date >= DATE_SUB(CURDATE(), INTERVAL ? DAY)
                 GROUP BY query_text
                 ORDER BY clicks DESC
                 LIMIT 50`,
                [days]
            ),
            getIntegrationsStatus(),
        ]);
        return renderSuccess(res, { days, daily: daily || [], pages: pages || [], queries: queries || [], integrations }, "Performance metrics retrieved");
    } catch (err) {
        return renderError(res, err.message, 500);
    }
};

export const getOrganicLeadsReport = async (req, res) => {
    try {
        const data = await getAggregatedLeadMetrics({ days: req.query.days });
        return renderSuccess(res, data, "Aggregated lead report retrieved");
    } catch (err) {
        return renderError(res, err.message, 500);
    }
};

export const listTasks = async (req, res) => {
    try {
        const { mine } = req.query;
        let sql = `
            SELECT t.*, a.name AS assigned_name, b.name AS assigned_by_name, p.url_path
            FROM seo_tasks t
            LEFT JOIN admins a ON a.id = t.assigned_to
            LEFT JOIN admins b ON b.id = t.assigned_by
            LEFT JOIN seo_pages p ON p.id = t.page_id
        `;
        const params = [];
        if (mine === "true" || req.user.role === "SEO_EXECUTIVE") {
            sql += " WHERE t.assigned_to = ?";
            params.push(req.user.id);
        }
        sql += " ORDER BY FIELD(t.priority, 'urgent', 'high', 'medium', 'low'), t.due_date ASC, t.created_at DESC";
        const rows = await query(sql, params);
        return renderSuccess(res, rows || [], "SEO tasks retrieved");
    } catch (err) {
        return renderError(res, err.message, 500);
    }
};

export const createTask = async (req, res) => {
    try {
        const { title, description = "", pageId = null, resourceType = null, resourceId = null, assignedTo = null, priority = "medium", dueDate = null } = req.body;
        if (!title) return renderError(res, "Task title is required", 400);

        const ins = await query(
            `INSERT INTO seo_tasks (title, description, page_id, resource_type, resource_id, assigned_to, assigned_by, priority, status, due_date)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [title, description, pageId, resourceType, resourceId, assignedTo, req.user.id, priority, assignedTo ? "assigned" : "unassigned", dueDate]
        );

        if (assignedTo) {
            await query(
                "INSERT INTO seo_notifications (user_id, type, title, message, link) VALUES (?, 'task_assigned', ?, ?, '/seo/tasks')",
                [Number(assignedTo), `New SEO Task: ${title}`, `Assigned by ${req.user.name}`]
            ).catch(() => {});
        }
        return renderSuccess(res, { id: ins.insertId }, "Task created", 201);
    } catch (err) {
        return renderError(res, err.message, 500);
    }
};

export const updateTask = async (req, res) => {
    try {
        const taskId = Number(req.params.id);
        const { status, priority, assignedTo, dueDate, employeeNotes, managerComments } = req.body;
        const fields = [];
        const params = [];
        if (status !== undefined) {
            fields.push("status = ?");
            params.push(status);
            if (status === "completed" || status === "published") {
                fields.push("completed_at = CURRENT_TIMESTAMP");
            }
        }
        if (priority !== undefined) { fields.push("priority = ?"); params.push(priority); }
        if (assignedTo !== undefined) { fields.push("assigned_to = ?"); params.push(assignedTo); }
        if (dueDate !== undefined) { fields.push("due_date = ?"); params.push(dueDate); }
        if (employeeNotes !== undefined) { fields.push("employee_notes = ?"); params.push(employeeNotes); }
        if (managerComments !== undefined) { fields.push("manager_comments = ?"); params.push(managerComments); }

        if (fields.length > 0) {
            params.push(taskId);
            await query(`UPDATE seo_tasks SET ${fields.join(", ")} WHERE id = ?`, params);
        }
        return renderSuccess(res, { id: taskId }, "Task updated");
    } catch (err) {
        return renderError(res, err.message, 500);
    }
};

export const getTeamPerformance = async (req, res) => {
    try {
        const rows = await query(`
            SELECT a.id, a.name, a.email, a.role, a.daily_target, a.last_login_at,
                   COUNT(DISTINCT t.id) AS total_tasks,
                   SUM(CASE WHEN t.status IN ('completed', 'published', 'approved') THEN 1 ELSE 0 END) AS completed_tasks,
                   COUNT(DISTINCT p.id) AS assigned_pages,
                   ROUND(AVG(p.health_score), 1) AS avg_page_health
            FROM admins a
            LEFT JOIN seo_tasks t ON t.assigned_to = a.id
            LEFT JOIN seo_pages p ON p.assigned_to = a.id
            WHERE a.role IN ('SEO_MANAGER', 'SEO_EXECUTIVE')
            GROUP BY a.id
            ORDER BY completed_tasks DESC
        `);
        return renderSuccess(res, rows || [], "Team performance retrieved");
    } catch (err) {
        return renderError(res, err.message, 500);
    }
};

export const listNotifications = async (req, res) => {
    try {
        const rows = await query(
            "SELECT * FROM seo_notifications WHERE user_id = ? OR user_id IS NULL ORDER BY created_at DESC LIMIT 50",
            [req.user.id]
        );
        return renderSuccess(res, rows || [], "Notifications retrieved");
    } catch (err) {
        return renderError(res, err.message, 500);
    }
};

export const markNotificationRead = async (req, res) => {
    try {
        await query("UPDATE seo_notifications SET is_read = 1 WHERE id = ? AND (user_id = ? OR user_id IS NULL)", [Number(req.params.id), req.user.id]);
        return renderSuccess(res, { read: true }, "Notification marked as read");
    } catch (err) {
        return renderError(res, err.message, 500);
    }
};

export const listActivityLogs = async (req, res) => {
    try {
        const rows = await query("SELECT * FROM seo_activity_logs ORDER BY created_at DESC LIMIT 150");
        return renderSuccess(res, rows || [], "Activity logs retrieved");
    } catch (err) {
        return renderError(res, err.message, 500);
    }
};

export const getSeoSettings = async (req, res) => {
    try {
        const rows = await query("SELECT setting_key, setting_value FROM seo_settings");
        const out = {};
        for (const r of rows || []) {
            out[r.setting_key] = safeJson(r.setting_value, r.setting_value);
        }
        if (!out.robots_txt) {
            out.robots_txt = {
                content: "User-agent: *\nAllow: /\nDisallow: /admin/\nDisallow: /seo/\nSitemap: https://puneproperty.ppiinfra.com/api/seo/sitemap.xml",
            };
        }
        return renderSuccess(res, out, "SEO settings retrieved");
    } catch (err) {
        return renderError(res, err.message, 500);
    }
};

export const saveSeoSettings = async (req, res) => {
    try {
        const { key, value } = req.body;
        if (!key) return renderError(res, "Setting key is required", 400);
        await query(
            `INSERT INTO seo_settings (setting_key, setting_value, updated_by)
             VALUES (?, ?, ?)
             ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value), updated_by = VALUES(updated_by)`,
            [key, JSON.stringify(value ?? {}), req.user.id]
        );
        return renderSuccess(res, { key, value }, "SEO setting saved");
    } catch (err) {
        return renderError(res, err.message, 500);
    }
};

export const getRobotsTxt = async (req, res) => {
    try {
        const rows = await query("SELECT setting_value FROM seo_settings WHERE setting_key = 'robots_txt' LIMIT 1");
        const val = rows?.[0]?.setting_value ? safeJson(rows[0].setting_value, {}) : {};
        const content = val.content || "User-agent: *\nAllow: /\nDisallow: /admin/\nDisallow: /seo/\nSitemap: https://puneproperty.ppiinfra.com/api/seo/sitemap.xml";
        res.setHeader("Content-Type", "text/plain; charset=utf-8");
        return res.status(200).send(content);
    } catch (err) {
        return res.status(200).type("text/plain").send("User-agent: *\nAllow: /\nDisallow: /admin/\nDisallow: /seo/");
    }
};
