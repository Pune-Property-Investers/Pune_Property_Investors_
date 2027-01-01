import crypto from "node:crypto";
import { query } from "../config/db.js";

function maskSecrets(config = {}) {
    if (!config || typeof config !== "object") return {};
    const copy = { ...config };
    if (copy.privateKey) copy.privateKey = "•••••••• (configured)";
    if (copy.clientSecret) copy.clientSecret = "•••••••• (configured)";
    if (copy.apiKey) copy.apiKey = "•••••••• (configured)";
    return copy;
}

export async function getIntegrationsStatus() {
    const rows = await query("SELECT provider, is_connected, config_json, last_sync_at, last_error, updated_at FROM seo_integrations");
    const byProvider = new Map((rows || []).map((r) => [r.provider, r]));

    return ["gsc", "ga4", "pagespeed"].map((provider) => {
        const row = byProvider.get(provider);
        const cfg = row?.config_json
            ? (typeof row.config_json === "string" ? JSON.parse(row.config_json) : row.config_json)
            : {};
        return {
            provider,
            isConnected: Boolean(row?.is_connected),
            config: maskSecrets(cfg),
            lastSyncAt: row?.last_sync_at || null,
            lastError: row?.last_error || null,
            updatedAt: row?.updated_at || null,
        };
    });
}

function normalizePemPrivateKey(raw) {
    let val = String(raw || "").trim();
    if (!val) return "";

    // If user pasted the entire Google Service Account JSON file, extract private_key
    if (val.startsWith("{")) {
        try {
            const parsed = JSON.parse(val);
            if (parsed?.private_key) val = String(parsed.private_key).trim();
        } catch {
            // Fall through to string cleanup
        }
    }

    // Strip surrounding quotes or trailing comma from JSON copy-paste
    val = val.replace(/^["']+/, "").replace(/["',]+$/, "").trim();
    val = val.replace(/\\r\\n/g, "\n").replace(/\\n/g, "\n").replace(/\r\n/g, "\n").trim();

    // Re-wrap PEM body into clean 64-char lines if header/footer are present or missing
    const match = val.match(/-----BEGIN ([A-Z ]+)-----([\s\S]*?)-----END \1-----/);
    if (match) {
        const type = match[1].trim();
        const b64 = match[2].replace(/\s+/g, "");
        const lines = b64.match(/.{1,64}/g) || [];
        return `-----BEGIN ${type}-----\n${lines.join("\n")}\n-----END ${type}-----\n`;
    }

    const stripped = val.replace(/\s+/g, "");
    if (/^[A-Za-z0-9+/=]{64,}$/.test(stripped)) {
        const lines = stripped.match(/.{1,64}/g) || [];
        return `-----BEGIN PRIVATE KEY-----\n${lines.join("\n")}\n-----END PRIVATE KEY-----\n`;
    }

    return val;
}

export async function saveIntegrationConfig(provider, config, userId) {
    const existingRows = await query("SELECT config_json FROM seo_integrations WHERE provider = ? LIMIT 1", [provider]);
    const existing = existingRows?.[0]?.config_json
        ? (typeof existingRows[0].config_json === "string" ? JSON.parse(existingRows[0].config_json) : existingRows[0].config_json)
        : {};

    const merged = { ...existing };
    for (const [k, v] of Object.entries(config || {})) {
        if (typeof v === "string" && v.startsWith("••••••••")) continue;
        if (["privateKey", "apiKey", "clientSecret"].includes(k) && !String(v || "").trim()) continue;
        if (k === "privateKey") {
            const normalized = normalizePemPrivateKey(v);
            try {
                crypto.createPrivateKey({ key: normalized, format: "pem" });
            } catch {
                throw Object.assign(
                    new Error(
                        "Invalid Service Account Private Key. Please upload the Service Account .json file or paste the full private_key starting with -----BEGIN PRIVATE KEY-----."
                    ),
                    { statusCode: 400 }
                );
            }
            merged[k] = normalized;
        } else {
            merged[k] = v;
        }
    }

    const isConnected = Boolean(
        (provider === "pagespeed" && (merged.apiKey || process.env.PAGESPEED_API_KEY)) ||
        (provider === "gsc" && merged.siteUrl && merged.clientEmail && merged.privateKey) ||
        (provider === "ga4" && merged.propertyId && merged.clientEmail && merged.privateKey)
    );

    await query(
        `INSERT INTO seo_integrations (provider, is_connected, config_json, updated_by)
         VALUES (?, ?, ?, ?)
         ON DUPLICATE KEY UPDATE is_connected = VALUES(is_connected), config_json = VALUES(config_json), updated_by = VALUES(updated_by), last_error = NULL`,
        [provider, isConnected ? 1 : 0, JSON.stringify(merged), userId || null]
    );

    return { provider, isConnected, config: maskSecrets(merged) };
}

/**
 * Generates a Google OAuth2 access token using a stored Service Account JWT (zero extra npm dependencies).
 */
async function getGoogleAccessToken(clientEmail, privateKey, scope) {
    const now = Math.floor(Date.now() / 1000);
    const header = Buffer.from(JSON.stringify({ alg: "RS256", typ: "JWT" })).toString("base64url");
    const claim = Buffer.from(
        JSON.stringify({
            iss: clientEmail,
            scope,
            aud: "https://oauth2.googleapis.com/token",
            exp: now + 3600,
            iat: now,
        })
    ).toString("base64url");

    const signer = crypto.createSign("RSA-SHA256");
    signer.update(`${header}.${claim}`);
    const normalizedKey = normalizePemPrivateKey(privateKey);
    let keyObj;
    try {
        keyObj = crypto.createPrivateKey({ key: normalizedKey, format: "pem" });
    } catch {
        throw new Error(
            "Invalid Service Account Private Key format. Paste the full private_key from your Google Service Account JSON (including -----BEGIN PRIVATE KEY----- and -----END PRIVATE KEY-----) in SEO Settings."
        );
    }
    const signature = signer.sign(keyObj, "base64url");
    const assertion = `${header}.${claim}.${signature}`;

    const resp = await fetch("https://oauth2.googleapis.com/token", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({
            grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
            assertion,
        }),
        signal: AbortSignal.timeout(20000),
    });

    const data = await resp.json();
    if (!resp.ok || !data.access_token) {
        throw new Error(data.error_description || data.error || "Google OAuth token exchange failed");
    }
    return data.access_token;
}

/**
 * Synchronizes real Google Search Console search analytics into seo_search_performance.
 * Never fabricates metrics if GSC is not configured.
 */
export async function syncSearchConsole({ startDate, endDate }) {
    const rows = await query("SELECT is_connected, config_json FROM seo_integrations WHERE provider = 'gsc' LIMIT 1");
    const integration = rows?.[0];
    if (!integration || !integration.is_connected) {
        return {
            connected: false,
            message: "Google Search Console is not connected. Configure a verified property and Service Account credentials in SEO Settings.",
        };
    }

    const cfg = typeof integration.config_json === "string" ? JSON.parse(integration.config_json) : integration.config_json;
    try {
        const token = await getGoogleAccessToken(
            cfg.clientEmail,
            cfg.privateKey,
            "https://www.googleapis.com/auth/webmasters.readonly"
        );

        const apiUrl = `https://www.googleapis.com/webmasters/v3/sites/${encodeURIComponent(cfg.siteUrl)}/searchAnalytics/query`;
        const resp = await fetch(apiUrl, {
            method: "POST",
            headers: {
                Authorization: `Bearer ${token}`,
                "Content-Type": "application/json",
            },
            body: JSON.stringify({
                startDate,
                endDate,
                dimensions: ["page", "query", "date", "device"],
                rowLimit: 500,
            }),
            signal: AbortSignal.timeout(20000),
        });

        const payload = await resp.json();
        if (!resp.ok) {
            throw new Error(payload?.error?.message || `GSC API returned ${resp.status}`);
        }

        const gscRows = payload.rows || [];
        if (gscRows.length > 0) {
            await query(
                `DELETE FROM seo_search_performance WHERE source = 'gsc' AND metric_date BETWEEN ? AND ?`,
                [startDate, endDate]
            ).catch(() => { });
        }
        for (const r of gscRows) {
            const [fullUrl, queryText, metricDate, device] = r.keys || [];
            let pathOnly = fullUrl || "/";
            try {
                pathOnly = new URL(fullUrl).pathname;
            } catch { /* keep */ }

            await query(
                `INSERT INTO seo_search_performance (url, query_text, metric_date, device, clicks, impressions, ctr, position, source)
                 VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'gsc')`,
                [pathOnly, queryText || null, metricDate, device || "all", r.clicks || 0, r.impressions || 0, r.ctr || 0, r.position || 0]
            );
        }

        await query("UPDATE seo_integrations SET last_sync_at = CURRENT_TIMESTAMP, last_error = NULL WHERE provider = 'gsc'");
        return { connected: true, syncedRows: gscRows.length };
    } catch (err) {
        await query("UPDATE seo_integrations SET last_error = ? WHERE provider = 'gsc'", [err.message]).catch(() => { });
        return { connected: true, error: err.message };
    }
}

/**
 * Runs a real PageSpeed Insights audit for a target URL & strategy (mobile/desktop).
 */
export async function runPageSpeedCheck({ url, strategy = "mobile" }) {
    const rows = await query("SELECT config_json FROM seo_integrations WHERE provider = 'pagespeed' LIMIT 1");
    const cfg = rows?.[0]?.config_json
        ? (typeof rows[0].config_json === "string" ? JSON.parse(rows[0].config_json) : rows[0].config_json)
        : {};
    const apiKey = cfg.apiKey || process.env.PAGESPEED_API_KEY || "";

    if (!apiKey) {
        return {
            connected: false,
            message: "PageSpeed Insights API key is not configured. Add your Google PageSpeed API key in SEO Settings to run live Core Web Vitals checks.",
        };
    }

    const endpoint = new URL("https://www.googleapis.com/pagespeedonline/v5/runPagespeed");
    endpoint.searchParams.set("url", url);
    endpoint.searchParams.set("strategy", strategy);
    endpoint.searchParams.set("category", "performance");
    endpoint.searchParams.append("category", "seo");
    endpoint.searchParams.append("category", "accessibility");
    endpoint.searchParams.append("category", "best-practices");
    endpoint.searchParams.set("key", apiKey);

    const resp = await fetch(endpoint.toString(), {
        signal: AbortSignal.timeout(85000),
    });
    const rawText = await resp.text();
    let data = {};
    try {
        data = rawText ? JSON.parse(rawText) : {};
    } catch {
        data = {};
    }
    if (!resp.ok) {
        throw new Error(data?.error?.message || `PageSpeed API error (${resp.status})`);
    }

    const lighthouse = data.lighthouseResult || {};
    const audits = lighthouse.audits || {};
    const fieldMetrics = data.loadingExperience?.metrics || null;

    const cleanMd = (txt) => String(txt || "").replace(/\[([^\]]+)\]\([^)]+\)/g, "$1").trim();

    const seoAuditRefs = lighthouse.categories?.seo?.auditRefs || [];
    const failedSeoAudits = seoAuditRefs
        .map((ref) => audits[ref.id])
        .filter((a) => a && a.score !== null && a.score !== undefined && a.score < 1)
        .map((a) => ({
            id: a.id,
            title: a.title,
            description: cleanMd(a.description),
            displayValue: a.displayValue || null,
            score: a.score,
        }));

    const performanceOpportunities = Object.values(audits)
        .filter(
            (a) =>
                a &&
                a.score !== null &&
                a.score < 0.9 &&
                (a.details?.type === "opportunity" ||
                    (a.details?.overallSavingsMs || 0) > 50 ||
                    (a.details?.overallSavingsBytes || 0) > 10240)
        )
        .sort((a, b) => (b.details?.overallSavingsMs || 0) - (a.details?.overallSavingsMs || 0))
        .slice(0, 8)
        .map((a) => ({
            id: a.id,
            title: a.title,
            description: cleanMd(a.description),
            displayValue: a.displayValue || null,
            savingsMs: Math.round(a.details?.overallSavingsMs || 0),
            savingsKb: a.details?.overallSavingsBytes ? Math.round(a.details.overallSavingsBytes / 1024) : 0,
        }));

    await query("UPDATE seo_integrations SET last_sync_at = CURRENT_TIMESTAMP, last_error = NULL WHERE provider = 'pagespeed'").catch(() => { });

    return {
        connected: true,
        url,
        strategy,
        labData: {
            performanceScore: Math.round((lighthouse.categories?.performance?.score || 0) * 100),
            seoScore: Math.round((lighthouse.categories?.seo?.score || 0) * 100),
            accessibilityScore: Math.round((lighthouse.categories?.accessibility?.score || 0) * 100),
            bestPracticesScore: Math.round((lighthouse.categories?.["best-practices"]?.score || 0) * 100),
            lcp: audits["largest-contentful-paint"]?.displayValue || null,
            cls: audits["cumulative-layout-shift"]?.displayValue || null,
            tbt: audits["total-blocking-time"]?.displayValue || null,
            fcp: audits["first-contentful-paint"]?.displayValue || null,
            ttfb: audits["server-response-time"]?.displayValue || null,
        },
        fieldData: fieldMetrics
            ? {
                lcpCategory: fieldMetrics.LARGEST_CONTENTFUL_PAINT_MS?.category || null,
                inpCategory: fieldMetrics.INTERACTION_TO_NEXT_PAINT?.category || null,
                clsCategory: fieldMetrics.CUMULATIVE_LAYOUT_SHIFT_SCORE?.category || null,
            }
            : null,
        failedSeoAudits,
        performanceOpportunities,
    };
}

/**
 * Aggregated organic enquiry statistics (strictly no customer PII like name/phone/email).
 */
export async function getAggregatedLeadMetrics({ days = 30 }) {
    const safeDays = Math.min(365, Math.max(1, Number(days) || 30));
    const [totals, byLocality, byProperty] = await Promise.all([
        query(
            `SELECT COUNT(*) AS total_enquiries,
                    SUM(CASE WHEN LOWER(COALESCE(status, '')) IN ('qualified', 'site visit', 'booked', 'converted') THEN 1 ELSE 0 END) AS qualified_leads,
                    SUM(CASE WHEN LOWER(COALESCE(status, '')) IN ('site visit', 'visited') THEN 1 ELSE 0 END) AS site_visits,
                    SUM(CASE WHEN LOWER(COALESCE(status, '')) IN ('booked', 'closed won') THEN 1 ELSE 0 END) AS bookings
             FROM enquiries
             WHERE created_at >= DATE_SUB(NOW(), INTERVAL ? DAY)`,
            [safeDays]
        ),
        query(
            `SELECT COALESCE(NULLIF(TRIM(locality), ''), 'Pune') AS locality, COUNT(*) AS enquiry_count
             FROM enquiries
             WHERE created_at >= DATE_SUB(NOW(), INTERVAL ? DAY)
             GROUP BY COALESCE(NULLIF(TRIM(locality), ''), 'Pune')
             ORDER BY enquiry_count DESC
             LIMIT 12`,
            [safeDays]
        ),
        query(
            `SELECT COALESCE(NULLIF(TRIM(property_title), ''), 'General Enquiry') AS property_title, COUNT(*) AS enquiry_count
             FROM enquiries
             WHERE created_at >= DATE_SUB(NOW(), INTERVAL ? DAY)
             GROUP BY COALESCE(NULLIF(TRIM(property_title), ''), 'General Enquiry')
             ORDER BY enquiry_count DESC
             LIMIT 12`,
            [safeDays]
        ),
    ]);

    return {
        days: safeDays,
        summary: {
            totalEnquiries: Number(totals?.[0]?.total_enquiries || 0),
            qualifiedLeads: Number(totals?.[0]?.qualified_leads || 0),
            siteVisits: Number(totals?.[0]?.site_visits || 0),
            bookings: Number(totals?.[0]?.bookings || 0),
        },
        byLocality: byLocality || [],
        byProperty: byProperty || [],
        note: "Aggregated CRM counts only. Individual customer records and exact search-query attribution are restricted.",
    };
}
