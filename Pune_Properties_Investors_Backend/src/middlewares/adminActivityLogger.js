import { isDBConnected, query } from "../config/db.js";

const WRITE_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);

const RESOURCE_LABELS = {
    properties: "property",
    projects: "project",
    "featured-projects": "featured project",
    "featured-properties": "featured property",
    "new-launches": "new launch",
    "upcoming-projects": "upcoming project",
    "property-shorts": "property short",
    locations: "location",
    developers: "developer",
    articles: "insight",
    testimonials: "testimonial",
    advertisements: "advertisement",
    "advertisement-popups": "popup ad",
    "hero-settings": "hero settings",
    "hero-trust-badges": "hero trust badge",
    "contact-settings": "contact settings",
    "trust-stats": "trust stat",
    "trust-highlights": "trust highlight",
    workflow: "workflow",
    careers: "career",
    jobs: "job",
    leads: "lead",
    enquiries: "enquiry",
    "floor-plans": "floor plan",
    settings: "settings",
    content: "website content",
    trash: "trash bin",
    "google-sheets": "Google Sheets integration",
    seo: "SEO",
};

const SEO_FIELD_LABELS = {
    metaTitle: "Meta Title",
    metaDescription: "Meta Description",
    focusKeyword: "Focus Keyword",
    secondaryKeywords: "Secondary Keywords",
    keywords: "Keywords",
    h1: "H1 Heading",
    canonicalUrl: "Canonical URL",
    ogTitle: "OG Title",
    ogDescription: "OG Description",
    ogImage: "OG Image",
    twitterCard: "Twitter Card",
    twitterTitle: "Twitter Title",
    twitterDescription: "Twitter Description",
    schemaType: "Schema",
    customSchema: "Custom Schema",
    searchIntent: "Search Intent",
};

const IGNORED_BODY_KEYS = new Set([
    "id",
    "createdAt",
    "updatedAt",
    "created_at",
    "updated_at",
    "password",
    "confirmPassword",
    "token",
    "refreshToken",
    "seoMode",
]);

const TABLE_LOOKUP_MAP = {
    properties: { table: "properties", cols: "title" },
    projects: { table: "projects", cols: "title" },
    "new-launches": { table: "new_launches", cols: "title" },
    "upcoming-projects": { table: "upcoming_projects", cols: "title" },
    locations: { table: "localities", cols: "name" },
    developers: { table: "developers", cols: "name" },
    articles: { table: "articles", cols: "title" },
    leads: { table: "enquiries", cols: "name" },
    enquiries: { table: "enquiries", cols: "name" },
    jobs: { table: "jobs", cols: "title" },
    careers: { table: "jobs", cols: "title" },
};

function formatFieldKey(key) {
    if (SEO_FIELD_LABELS[key]) return SEO_FIELD_LABELS[key];
    return String(key)
        .replace(/_/g, " ")
        .replace(/([a-z])([A-Z])/g, "$1 $2")
        .replace(/\b\w/g, (c) => c.toUpperCase());
}

function summarizeChangedFields(req) {
    const body = req.body && typeof req.body === "object" && !Array.isArray(req.body) ? req.body : null;
    if (!body) return "";

    const changed = [];

    if (body.draftData && typeof body.draftData === "object") {
        for (const [k, v] of Object.entries(body.draftData)) {
            if (v !== undefined) changed.push(formatFieldKey(k));
        }
    }
    if (body.draftSections && typeof body.draftSections === "object" && Object.keys(body.draftSections).length > 0) {
        changed.push("Page Content");
    }
    if (Array.isArray(body.faqs)) changed.push("FAQs");
    if (body.indexability !== undefined) changed.push(`Indexability: ${body.indexability}`);
    if (body.followDirective !== undefined) changed.push(`Follow: ${body.followDirective}`);
    if (body.sitemapIncluded !== undefined) changed.push(body.sitemapIncluded ? "Included in Sitemap" : "Excluded from Sitemap");

    if (changed.length === 0 && (req.method === "PUT" || req.method === "PATCH")) {
        for (const [k, v] of Object.entries(body)) {
            if (IGNORED_BODY_KEYS.has(k) || v === undefined) continue;
            if (k === "status" && typeof v === "string") {
                changed.push(`Status: ${v}`);
            } else if (k === "is_visible" || k === "isVisible") {
                changed.push(v ? "Visible" : "Hidden");
            } else {
                changed.push(formatFieldKey(k));
            }
        }
    }

    const unique = Array.from(new Set(changed)).filter(Boolean);
    if (unique.length === 0) return "";
    if (unique.length <= 4) return unique.join(", ");
    return `${unique.slice(0, 4).join(", ")} +${unique.length - 4} more`;
}

function extractTargetLabel(req, cleanPath) {
    const body = req.body && typeof req.body === "object" ? req.body : {};
    const candidate =
        body.title ||
        body.name ||
        body.projectName ||
        body.heading ||
        body.label ||
        body.section ||
        body.slug ||
        body.email ||
        body.url ||
        body.keyword ||
        body.keywordText;
    if (candidate && typeof candidate === "string") {
        return candidate.trim().slice(0, 90);
    }
    const parts = cleanPath.replace(/^\/api\//, "").split("/").filter(Boolean);
    if (parts.length > 1) {
        const last = parts[parts.length - 1];
        if (last && !["restore", "empty", "bulk", "publish", "revert", "draft", "submit", "approve"].includes(last)) {
            return decodeURIComponent(last).slice(0, 90);
        }
    }
    return "";
}

async function resolveSeoAction(req, cleanPath, segments) {
    const sub = (segments[1] || "").toLowerCase();
    const idOrAction = segments[2] || "";
    const pageAction = (segments[3] || "").toLowerCase();
    const body = req.body && typeof req.body === "object" ? req.body : {};
    const changedSummary = summarizeChangedFields(req);

    if (sub === "pages" && /^\d+$/.test(idOrAction)) {
        let pageLabel = `Page #${idOrAction}`;
        try {
            const rows = await query("SELECT title, url_path FROM seo_pages WHERE id = ? LIMIT 1", [Number(idOrAction)]);
            if (rows?.[0]) {
                const { title, url_path: urlPath } = rows[0];
                pageLabel = title && urlPath ? `${title} (${urlPath})` : (urlPath || title || pageLabel);
            }
        } catch {
            // Keep fallback label
        }

        let verb = "Updated SEO for";
        if (pageAction === "publish") verb = "Published SEO for";
        else if (pageAction === "submit") verb = "Submitted SEO for";
        else if (pageAction === "approve") verb = "Approved SEO for";
        else if (pageAction === "restore") verb = "Restored SEO revision for";
        else if (pageAction === "draft") verb = "Saved SEO draft for";

        const suffix = changedSummary ? ` — ${changedSummary}` : "";
        return `${verb} ${pageLabel}${suffix}`.slice(0, 255);
    }

    if (sub === "pages" && idOrAction === "sync") {
        return "Synchronized SEO page registry";
    }
    if (sub === "pages" && req.method === "POST") {
        return `Added SEO page: ${body.urlPath || body.title || "new page"}`.slice(0, 255);
    }
    if (sub === "pagespeed") {
        const targetUrl = body.url || "site";
        const strategy = body.strategy ? ` (${body.strategy})` : "";
        return `Ran PageSpeed test for ${targetUrl}${strategy}`.slice(0, 255);
    }
    if (sub === "audits") {
        if (body.url) return `Ran Technical SEO audit for ${body.url}`.slice(0, 255);
        return "Ran Technical SEO audit";
    }
    if (sub === "audit-issues" && /^\d+$/.test(idOrAction)) {
        return `Updated SEO audit issue #${idOrAction}${changedSummary ? ` (${changedSummary})` : ""}`.slice(0, 255);
    }
    if (sub === "keywords") {
        return `Added SEO keyword: ${body.keyword || body.keywordText || "keyword"}`.slice(0, 255);
    }
    if (sub === "internal-links") {
        if (req.method === "POST") {
            return `Added internal link "${body.anchorText || ""}" → ${body.targetUrl || ""}`.slice(0, 255);
        }
        return `Updated internal link #${idOrAction}${body.status ? ` (${body.status})` : ""}`.slice(0, 255);
    }
    if (sub === "redirects") {
        if (req.method === "POST") {
            return `Added redirect ${body.sourcePath || ""} → ${body.targetPath || ""}`.slice(0, 255);
        }
        if (req.method === "DELETE") {
            return `Deleted redirect #${idOrAction}`;
        }
    }
    if (sub === "integrations") {
        if (idOrAction === "gsc" && pageAction === "sync") return "Synchronized Google Search Console data";
        return `Updated SEO integration: ${idOrAction || "settings"}`.slice(0, 255);
    }
    if (sub === "templates") {
        return `Saved SEO template: ${body.name || body.resourceType || "template"}`.slice(0, 255);
    }
    if (sub === "bulk-jobs") {
        return `Executed Bulk SEO job${body.actionType ? `: ${body.actionType}` : ""}`.slice(0, 255);
    }
    if (sub === "media") {
        return `Updated Media SEO${body.altText ? ` (ALT: ${body.altText})` : ""}`.slice(0, 255);
    }
    if (sub === "settings") {
        return `Updated SEO workspace setting${body.key ? `: ${body.key}` : ""}`.slice(0, 255);
    }

    return null;
}

async function resolveTargetById(resource, idNum) {
    const cfg = TABLE_LOOKUP_MAP[resource];
    if (!cfg || !idNum) return "";
    try {
        const rows = await query(`SELECT ${cfg.cols} AS label FROM ${cfg.table} WHERE id = ? LIMIT 1`, [idNum]);
        return rows?.[0]?.label ? String(rows[0].label).trim().slice(0, 90) : "";
    } catch {
        return "";
    }
}

async function buildActivitySummary(req) {
    const cleanPath = String(req.originalUrl || req.url || "").split("?")[0];
    if (!cleanPath || cleanPath.startsWith("/api/auth/") || cleanPath.startsWith("/api/upload")) {
        return null;
    }

    const segments = cleanPath.replace(/^\/api\//, "").split("/").filter(Boolean);
    const resource = (segments[0] || "admin").toLowerCase();

    if (resource === "seo") {
        const seoAction = await resolveSeoAction(req, cleanPath, segments);
        if (seoAction) {
            return { cleanPath: cleanPath.slice(0, 255), resource: "seo", action: seoAction };
        }
    }

    const label = RESOURCE_LABELS[resource] || resource.replace(/-/g, " ");
    let target = extractTargetLabel(req, cleanPath);

    if (/^\d+$/.test(target)) {
        const resolved = await resolveTargetById(resource, Number(target));
        if (resolved) target = resolved;
    }

    let verb = "Updated";
    if (cleanPath.includes("/restore")) verb = "Restored";
    else if (cleanPath.includes("/publish")) verb = "Published";
    else if (cleanPath.includes("/revert")) verb = "Reverted";
    else if (req.method === "POST") verb = "Added";
    else if (req.method === "DELETE") verb = "Deleted";

    const changedSummary = summarizeChangedFields(req);
    const base = target ? `${verb} ${label}: ${target}` : `${verb} ${label}`;
    const action = changedSummary ? `${base} (${changedSummary})` : base;

    return { cleanPath: cleanPath.slice(0, 255), resource: resource.slice(0, 80), action: action.slice(0, 255) };
}

/**
 * Enriches historical activity rows (e.g. legacy "Updated seo: 97") with readable page/title info.
 */
export async function enrichActivityRows(rows = []) {
    if (!Array.isArray(rows) || rows.length === 0 || !isDBConnected()) return rows;

    const seoIds = new Set();
    for (const row of rows) {
        const m = String(row.action || "").match(/^(?:Updated|Added|Published|Deleted)\s+seo:\s*(\d+)$/i);
        if (m) seoIds.add(Number(m[1]));
        const pm = String(row.path || "").match(/^\/api\/seo\/pages\/(\d+)/i);
        if (pm) seoIds.add(Number(pm[1]));
    }

    const seoMap = new Map();
    if (seoIds.size > 0) {
        try {
            const ids = Array.from(seoIds);
            const placeholders = ids.map(() => "?").join(",");
            const pageRows = await query(
                `SELECT id, title, url_path FROM seo_pages WHERE id IN (${placeholders})`,
                ids
            );
            for (const p of pageRows || []) {
                const label = p.title && p.url_path ? `${p.title} (${p.url_path})` : (p.url_path || p.title || `Page #${p.id}`);
                seoMap.set(Number(p.id), label);
            }
        } catch {
            // Non-fatal
        }
    }

    return rows.map((row) => {
        const actionStr = String(row.action || "");
        const m = actionStr.match(/^(Updated|Added|Published|Deleted)\s+seo:\s*(\d+)$/i);
        if (m) {
            const pageId = Number(m[2]);
            const resolved = seoMap.get(pageId);
            if (resolved) {
                const p = String(row.path || "");
                const verb = p.includes("/publish")
                    ? "Published SEO for"
                    : p.includes("/draft")
                        ? "Saved SEO draft for"
                        : `${m[1]} SEO for`;
                return { ...row, action: `${verb} ${resolved}` };
            }
        }
        return row;
    });
}

/**
 * Records authenticated admin/staff write operations so Recent Activities
 * reflects which logged-in admin made each change.
 */
export function adminActivityLogger(req, res, next) {
    if (!WRITE_METHODS.has(req.method)) return next();

    res.on("finish", async () => {
        if (res.statusCode < 200 || res.statusCode >= 300) return;
        if (!req.user || !isDBConnected()) return;

        try {
            const summary = await buildActivitySummary(req);
            if (!summary) return;

            const actorId = req.user.id ? Number(req.user.id) : null;
            const actorName = String(req.user.name || req.user.email || "Admin").trim().slice(0, 160);
            const actorEmail = req.user.email ? String(req.user.email).trim().slice(0, 190) : null;
            const actorRole = req.user.role ? String(req.user.role).trim().slice(0, 60) : null;

            await query(
                `INSERT INTO admin_activity_logs (actor_id, actor_name, actor_email, actor_role, method, path, resource, action)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
                [actorId, actorName, actorEmail, actorRole, req.method, summary.cleanPath, summary.resource, summary.action]
            );
        } catch {
            // Non-blocking activity log
        }
    });

    return next();
}
