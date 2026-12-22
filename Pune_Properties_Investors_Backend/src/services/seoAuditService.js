import { query } from "../config/db.js";

const DEFAULT_ALLOWED_ORIGINS = [
    "https://puneproperty.ppiinfra.com",
    "https://www.puneproperty.ppiinfra.com",
    "https://punepropertyinvestor.com",
    "https://www.punepropertyinvestor.com",
    "https://punepropertyinvestors.com",
    "https://www.punepropertyinvestors.com",
    "http://localhost:3000",
    "http://127.0.0.1:3000",
];

function getSiteOrigin() {
    return (process.env.NEXT_PUBLIC_SITE_URL || "https://puneproperty.ppiinfra.com").replace(/\/+$/, "");
}

export function isApprovedAuditUrl(rawUrl) {
    try {
        const parsed = new URL(rawUrl, getSiteOrigin());
        if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return false;
        const allowed = new Set([
            ...DEFAULT_ALLOWED_ORIGINS,
            getSiteOrigin(),
            ...(process.env.FRONTEND_URL ? process.env.FRONTEND_URL.split(",").map((s) => s.trim().replace(/\/+$/, "")) : []),
        ]);
        return allowed.has(parsed.origin);
    } catch {
        return false;
    }
}

/**
 * Validates redirect rules to prevent open redirects, self-redirects, loops, and chains.
 */
export async function validateRedirectRule({ oldUrl, destinationUrl, ignoreId = null }) {
    const cleanOld = String(oldUrl || "").trim();
    const cleanDest = String(destinationUrl || "").trim();

    if (!cleanOld.startsWith("/")) {
        return { valid: false, message: "Old URL must be a relative path starting with '/'." };
    }
    if (!cleanDest.startsWith("/") && !isApprovedAuditUrl(cleanDest)) {
        return { valid: false, message: "Destination URL must be a relative path or an approved site origin (open redirects are blocked)." };
    }
    if (cleanOld === cleanDest) {
        return { valid: false, message: "Redirect cannot point to itself." };
    }

    const existing = await query("SELECT id, old_url, destination_url FROM seo_redirects WHERE is_active = 1");
    const activeRows = (existing || []).filter((r) => String(r.id) !== String(ignoreId));

    if (activeRows.some((r) => r.old_url === cleanOld)) {
        return { valid: false, message: `A redirect rule already exists for ${cleanOld}.` };
    }

    // Loop detection (e.g., A -> B and B -> A or A -> B -> C -> A)
    const map = new Map(activeRows.map((r) => [r.old_url, r.destination_url]));
    map.set(cleanOld, cleanDest);

    let cursor = cleanDest;
    const visited = new Set([cleanOld]);
    let hops = 0;
    while (map.has(cursor) && hops < 10) {
        if (visited.has(cursor)) {
            return { valid: false, message: `Redirect loop detected involving ${cursor}.` };
        }
        visited.add(cursor);
        cursor = map.get(cursor);
        hops++;
    }

    const hasChain = map.has(cleanDest) || activeRows.some((r) => r.destination_url === cleanOld);
    return {
        valid: true,
        warning: hasChain ? "Warning: This rule creates a multi-hop redirect chain." : null,
    };
}

/**
 * Runs a technical SEO audit over registered seo_pages (and optionally probes live HTTP responses on approved origin).
 */
export async function runTechnicalAudit({ scope = "full", targetUrl = null, startedBy = null, probeLiveHttp = true }) {
    const auditRes = await query(
        "INSERT INTO seo_audits (scope, target_url, status, started_by) VALUES (?, ?, 'running', ?)",
        [scope, targetUrl, startedBy]
    );
    const auditId = auditRes.insertId;

    try {
        let pagesSql = `
            SELECT p.id, p.resource_type, p.url_path, p.title, p.indexability, p.sitemap_included, p.health_score,
                   m.published_data, m.draft_data,
                   c.word_count,
                   (SELECT COUNT(*) FROM seo_internal_links l WHERE l.source_page_id = p.id AND l.status = 'approved') AS links_count,
                   (SELECT COUNT(*) FROM seo_media sm WHERE sm.page_id = p.id AND (sm.alt_text IS NULL OR sm.alt_text = '')) AS missing_alt_count
            FROM seo_pages p
            LEFT JOIN seo_metadata m ON m.page_id = p.id
            LEFT JOIN seo_content c ON c.page_id = p.id
        `;
        const params = [];
        if (scope === "single" && targetUrl) {
            pagesSql += " WHERE p.url_path = ?";
            params.push(targetUrl);
        } else {
            pagesSql += " LIMIT 500";
        }

        const pages = await query(pagesSql, params);
        const issues = [];
        const titleOwners = new Map();
        const descOwners = new Map();

        for (const p of pages || []) {
            const meta = (() => {
                const raw = p.published_data || p.draft_data;
                if (!raw) return {};
                return typeof raw === "string" ? JSON.parse(raw) : raw;
            })();

            const metaTitle = String(meta.metaTitle || "").trim();
            const metaDesc = String(meta.metaDescription || "").trim();
            const h1 = String(meta.h1 || "").trim();
            const canonical = String(meta.canonicalUrl || "").trim();

            if (!metaTitle) {
                issues.push({
                    page_id: p.id,
                    url: p.url_path,
                    issue_type: "missing_meta_title",
                    severity: "critical",
                    evidence: "No meta title configured",
                    suggested_fix: "Add a unique 45-60 character meta title in Basic SEO.",
                });
            } else {
                const key = metaTitle.toLowerCase();
                if (titleOwners.has(key)) {
                    issues.push({
                        page_id: p.id,
                        url: p.url_path,
                        issue_type: "duplicate_meta_title",
                        severity: "warning",
                        evidence: `Duplicate meta title also used by ${titleOwners.get(key)}`,
                        suggested_fix: "Differentiate the meta title to reflect this page's unique intent.",
                    });
                } else {
                    titleOwners.set(key, p.url_path);
                }
            }

            if (!metaDesc) {
                issues.push({
                    page_id: p.id,
                    url: p.url_path,
                    issue_type: "missing_meta_description",
                    severity: "warning",
                    evidence: "No meta description configured",
                    suggested_fix: "Write a compelling 120-158 character meta description.",
                });
            } else {
                const key = metaDesc.toLowerCase();
                if (descOwners.has(key)) {
                    issues.push({
                        page_id: p.id,
                        url: p.url_path,
                        issue_type: "duplicate_meta_description",
                        severity: "warning",
                        evidence: `Duplicate meta description also used by ${descOwners.get(key)}`,
                        suggested_fix: "Write a unique meta description for this page.",
                    });
                } else {
                    descOwners.set(key, p.url_path);
                }
            }

            if (!h1) {
                issues.push({
                    page_id: p.id,
                    url: p.url_path,
                    issue_type: "missing_h1",
                    severity: "warning",
                    evidence: "No H1 heading defined",
                    suggested_fix: "Configure an H1 heading matching the primary topic.",
                });
            }

            if (!canonical) {
                issues.push({
                    page_id: p.id,
                    url: p.url_path,
                    issue_type: "missing_canonical",
                    severity: "warning",
                    evidence: "Canonical URL is not set",
                    suggested_fix: `Set canonical URL to ${p.url_path}.`,
                });
            }

            if (p.indexability === "noindex" && p.sitemap_included === 1) {
                issues.push({
                    page_id: p.id,
                    url: p.url_path,
                    issue_type: "sitemap_noindex_conflict",
                    severity: "critical",
                    evidence: "Page is marked noindex while still included in XML sitemap",
                    suggested_fix: "Exclude noindex pages from the XML sitemap or restore index directive.",
                });
            }

            if (Number(p.missing_alt_count || 0) > 0) {
                issues.push({
                    page_id: p.id,
                    url: p.url_path,
                    issue_type: "missing_image_alt",
                    severity: "warning",
                    evidence: `${p.missing_alt_count} media item(s) missing alt text`,
                    suggested_fix: "Add descriptive alt text in Image & Video SEO.",
                });
            }

            if (Number(p.word_count || 0) > 0 && Number(p.word_count) < 80) {
                issues.push({
                    page_id: p.id,
                    url: p.url_path,
                    issue_type: "thin_content",
                    severity: "info",
                    evidence: `SEO content has only ${p.word_count} words`,
                    suggested_fix: "Expand project overview, amenities, and locality context.",
                });
            }

            // Optional bounded live HTTP check on approved origin
            if (probeLiveHttp && (pages.length <= 25 || scope === "single")) {
                const fullUrl = `${getSiteOrigin()}${p.url_path}`;
                if (isApprovedAuditUrl(fullUrl)) {
                    try {
                        const controller = new AbortController();
                        const timer = setTimeout(() => controller.abort(), 5000);
                        const resp = await fetch(fullUrl, { method: "HEAD", redirect: "manual", signal: controller.signal });
                        clearTimeout(timer);
                        if (resp.status >= 400) {
                            issues.push({
                                page_id: p.id,
                                url: p.url_path,
                                issue_type: `http_${resp.status}`,
                                severity: "critical",
                                evidence: `Live URL returned HTTP ${resp.status}`,
                                suggested_fix: "Verify page route or configure an appropriate 301 redirect.",
                            });
                        }
                    } catch {
                        // Network unavailable or unreachable in offline environment; skip live probe
                    }
                }
            }
        }

        for (const issue of issues) {
            await query(
                `INSERT INTO seo_audit_issues (audit_id, page_id, url, issue_type, severity, evidence, suggested_fix)
                 VALUES (?, ?, ?, ?, ?, ?, ?)`,
                [auditId, issue.page_id, issue.url, issue.issue_type, issue.severity, issue.evidence, issue.suggested_fix]
            );
        }

        const criticalCount = issues.filter((i) => i.severity === "critical").length;
        const warningCount = issues.filter((i) => i.severity === "warning").length;

        await query(
            `UPDATE seo_audits
             SET status = 'completed', total_pages = ?, issues_count = ?, critical_count = ?, warning_count = ?, completed_at = CURRENT_TIMESTAMP
             WHERE id = ?`,
            [(pages || []).length, issues.length, criticalCount, warningCount, auditId]
        );

        return {
            auditId,
            totalPages: (pages || []).length,
            issuesCount: issues.length,
            criticalCount,
            warningCount,
            issues,
        };
    } catch (err) {
        await query("UPDATE seo_audits SET status = 'failed', completed_at = CURRENT_TIMESTAMP WHERE id = ?", [auditId]).catch(() => {});
        throw err;
    }
}

function escapeXml(str = "") {
    return String(str)
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&apos;");
}

/**
 * Generates XML Sitemap Index or Type-Specific Sitemap from eligible canonical indexable URLs.
 */
export async function buildSitemapXml(type = null) {
    const siteOrigin = getSiteOrigin();

    if (!type) {
        const types = ["properties", "locations", "categories", "developers", "blogs", "static"];
        const items = types
            .map(
                (t) =>
                    `  <sitemap>\n    <loc>${escapeXml(`${siteOrigin}/api/seo/sitemaps/${t}.xml`)}</loc>\n  </sitemap>`
            )
            .join("\n");
        return `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${items}\n</sitemapindex>`;
    }

    const typeMap = {
        properties: "property",
        locations: "location",
        categories: "category",
        developers: "developer",
        blogs: "blog",
        static: "static",
    };
    const resourceType = typeMap[type] || type;

    const redirects = await query("SELECT old_url FROM seo_redirects WHERE is_active = 1").catch(() => []);
    const redirectedUrls = new Set((redirects || []).map((r) => r.old_url));

    const rows = await query(
        `SELECT url_path, updated_at, last_modified_at
         FROM seo_pages
         WHERE resource_type = ?
           AND indexability = 'index'
           AND sitemap_included = 1
           AND publishing_status = 'published'
         ORDER BY id ASC`,
        [resourceType]
    );

    const urls = (rows || [])
        .filter((r) => r.url_path && !redirectedUrls.has(r.url_path))
        .map((r) => {
            const loc = `${siteOrigin}${r.url_path}`;
            const modDate = r.last_modified_at || r.updated_at;
            const lastmod = modDate ? new Date(modDate).toISOString().split("T")[0] : null;
            return `  <url>\n    <loc>${escapeXml(loc)}</loc>${lastmod ? `\n    <lastmod>${lastmod}</lastmod>` : ""}\n  </url>`;
        })
        .join("\n");

    return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>`;
}
