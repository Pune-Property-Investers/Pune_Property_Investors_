export const PUNE_DASHBOARD_LOCATIONS = [
    "Kharadi",
    "Wakad",
    "Wagholi",
    "Dhanori",
    "Charholi",
    "Baner",
    "Hinjewadi",
    "Punawale",
    "Tathawade",
    "Hadapsar",
    "Mundhwa",
    "Keshav Nagar",
    "Viman Nagar",
    "Kalyani Nagar",
    "Magarpatta",
    "Wadgaon Sheri",
    "Kothrud",
    "Bavdhan",
    "Balewadi",
    "NIBM Road",
];

export const SEO_MODULES_META = [
    { key: "property", label: "Property SEO", unit: "properties", href: "/seo/properties", perm: "seo.pages.view" },
    { key: "location", label: "Location SEO", unit: "pages", href: "/seo/locations", perm: "seo.pages.view" },
    { key: "category", label: "Category SEO", unit: "pages", href: "/seo/categories", perm: "seo.pages.view" },
    { key: "developer", label: "Developer SEO", unit: "pages", href: "/seo/developers", perm: "seo.pages.view" },
    { key: "website", label: "Website Pages SEO", unit: "pages", href: "/seo/pages", perm: "seo.pages.view" },
    { key: "blog", label: "Blog Management", unit: "articles", href: "/seo/blogs", perm: "seo.pages.view" },
    { key: "media", label: "Image & Video SEO", unit: "assets", href: "/seo/media", perm: "seo.media.edit" },
];

export function getHealthClassification(score) {
    const val = Number(score);
    if (!Number.isFinite(val)) return { label: "Unavailable", tone: "slate", color: "#64748b" };
    if (val >= 80) return { label: "Good", tone: "green", color: "#16A34A" };
    if (val >= 50) return { label: "Needs Improvement", tone: "amber", color: "#D97706" };
    return { label: "Poor", tone: "red", color: "#DC2626" };
}

/**
 * Exact aggregate CTR: (Total Clicks / Total Impressions) * 100.
 */
export function computeExactCtrPercent(clicks, impressions) {
    const c = Number(clicks || 0);
    const imp = Number(impressions || 0);
    if (!Number.isFinite(imp) || imp <= 0) return null;
    return (c / imp) * 100;
}

export function classifyPageModule(page = {}) {
    const t = String(page.page_type || "").toLowerCase();
    const u = String(page.url_path || page.url || "").toLowerCase();
    if (t === "property" || u.startsWith("/properties/") || u.startsWith("/property/")) return "property";
    if (t === "location" || u.includes("-in-") || u.includes("flats-")) return "location";
    if (t === "category") return "category";
    if (t === "developer" || u.startsWith("/developers")) return "developer";
    if (t === "blog" || u.startsWith("/insights")) return "blog";
    return "website";
}

export function matchPageLocation(page = {}) {
    const text = `${page.title || ""} ${page.url_path || ""} ${page.url || ""}`
        .toLowerCase()
        .replace(/charoli/g, "charholi")
        .replace(/hinjawadi/g, "hinjewadi")
        .replace(/[-_/]/g, " ");
    for (const loc of PUNE_DASHBOARD_LOCATIONS) {
        if (text.includes(loc.toLowerCase())) return loc;
    }
    return null;
}

export function computeWorkflowBreakdown(pages = [], overview = {}) {
    if (pages.length > 0) {
        const counts = {
            optimized: 0,
            approved: 0,
            awaitingApproval: 0,
            submitted: 0,
            inProgress: 0,
            rejected: 0,
            pending: 0,
        };
        for (const p of pages) {
            const pub = String(p.publishing_status || "").toLowerCase();
            const seo = String(p.seo_status || "").toLowerCase();
            if (seo === "optimized") counts.optimized += 1;
            else if (pub === "rejected") counts.rejected += 1;
            else if (pub === "under_review") counts.awaitingApproval += 1;
            else if (pub === "submitted") counts.submitted += 1;
            else if (pub === "approved") counts.approved += 1;
            else if (seo === "in_progress") counts.inProgress += 1;
            else counts.pending += 1;
        }
        return [
            { key: "optimized", label: "Optimized", count: counts.optimized, color: "#16A34A" },
            { key: "approved", label: "Approved", count: counts.approved, color: "#0D9488" },
            { key: "awaitingApproval", label: "Awaiting Approval", count: counts.awaitingApproval, color: "#9333EA" },
            { key: "submitted", label: "Submitted", count: counts.submitted, color: "#2563EB" },
            { key: "inProgress", label: "In Progress", count: counts.inProgress, color: "#D97706" },
            { key: "rejected", label: "Rejected", count: counts.rejected, color: "#DC2626" },
            { key: "pending", label: "Pending", count: counts.pending, color: "#94A3B8" },
        ].filter((s) => s.count > 0);
    }

    // Fallback strictly from overview mutually exclusive statuses
    return [
        { key: "optimized", label: "Optimized", count: Number(overview.optimizedPages || 0), color: "#16A34A" },
        { key: "inProgress", label: "In Progress", count: Number(overview.inProgressPages || 0), color: "#D97706" },
        { key: "pending", label: "Pending", count: Number(overview.pendingPages || 0), color: "#94A3B8" },
    ].filter((s) => s.count > 0);
}

export function computeModuleReadiness(pages = [], mediaAssets = []) {
    const map = new Map();
    for (const m of SEO_MODULES_META) {
        map.set(m.key, {
            ...m,
            total: 0,
            optimized: 0,
            inProgress: 0,
            pending: 0,
            healthSum: 0,
            healthCount: 0,
        });
    }

    for (const p of pages) {
        const modKey = classifyPageModule(p);
        const entry = map.get(modKey);
        if (!entry) continue;
        entry.total += 1;
        const st = String(p.seo_status || "").toLowerCase();
        if (st === "optimized") entry.optimized += 1;
        else if (st === "in_progress") entry.inProgress += 1;
        else entry.pending += 1;
        const hs = Number(p.health_score);
        if (Number.isFinite(hs)) {
            entry.healthSum += hs;
            entry.healthCount += 1;
        }
    }

    if (Array.isArray(mediaAssets) && mediaAssets.length > 0) {
        const mediaEntry = map.get("media");
        mediaEntry.total = mediaAssets.length;
        mediaEntry.optimized = mediaAssets.filter((a) => Boolean(a.alt_text && String(a.alt_text).trim())).length;
        mediaEntry.pending = mediaEntry.total - mediaEntry.optimized;
    }

    return [...map.values()]
        .map((m) => ({
            ...m,
            avgHealth: m.healthCount > 0 ? Math.round((m.healthSum / m.healthCount) * 10) / 10 : null,
            completionPct: m.total > 0 ? Math.round((m.optimized / m.total) * 100) : 0,
        }))
        .sort((a, b) => a.completionPct - b.completionPct);
}

export function computeLocationReadiness(pages = [], selectedLocation = "all") {
    const locMap = new Map();
    for (const p of pages) {
        const loc = matchPageLocation(p);
        if (!loc) continue;
        if (selectedLocation !== "all" && loc.toLowerCase() !== selectedLocation.toLowerCase()) continue;
        if (!locMap.has(loc)) {
            locMap.set(loc, {
                name: loc,
                propertyPages: 0,
                locationPages: 0,
                totalPages: 0,
                optimizedPages: 0,
                healthSum: 0,
                healthCount: 0,
            });
        }
        const entry = locMap.get(loc);
        entry.totalPages += 1;
        const mod = classifyPageModule(p);
        if (mod === "property") entry.propertyPages += 1;
        else if (mod === "location") entry.locationPages += 1;
        if (String(p.seo_status || "").toLowerCase() === "optimized") entry.optimizedPages += 1;
        const hs = Number(p.health_score);
        if (Number.isFinite(hs)) {
            entry.healthSum += hs;
            entry.healthCount += 1;
        }
    }

    return [...locMap.values()].map((l) => ({
        ...l,
        remainingPages: Math.max(0, l.totalPages - l.optimizedPages),
        avgHealth: l.healthCount > 0 ? Math.round((l.healthSum / l.healthCount) * 10) / 10 : null,
        completionPct: l.totalPages > 0 ? Math.round((l.optimizedPages / l.totalPages) * 100) : 0,
    }));
}

export function buildPriorityActions({ overview = {}, pages = [], tasks = [], audits = [], gsc = {} }) {
    const actions = [];
    const today = new Date().toISOString().slice(0, 10);

    const overdueCount =
        tasks.length > 0
            ? tasks.filter((t) => t.due_date && String(t.due_date).slice(0, 10) < today && !["completed", "published", "approved"].includes(String(t.status || "").toLowerCase())).length
            : Number(overview.overdueTasks || 0);
    if (overdueCount > 0) {
        actions.push({
            id: "overdue-tasks",
            priority: "Critical",
            title: "Overdue SEO tasks",
            description: "Tasks past their due date require immediate completion or reassignment.",
            count: overdueCount,
            href: "/seo/tasks",
        });
    }

    const criticalAudits =
        audits.length > 0
            ? audits.filter((a) => String(a.severity || "").toLowerCase() === "critical" && String(a.resolution_status || "open") === "open").length
            : Number(overview.criticalIssues || 0);
    if (criticalAudits > 0) {
        actions.push({
            id: "critical-audits",
            priority: "Critical",
            title: "Critical technical SEO issues",
            description: "Confirmed technical audit errors affecting crawlability or metadata.",
            count: criticalAudits,
            href: "/seo/audits",
        });
    }

    if (gsc?.lastError) {
        actions.push({
            id: "gsc-sync-error",
            priority: "High",
            title: "Search Console sync error",
            description: String(gsc.lastError).slice(0, 110),
            count: 1,
            href: "/seo/analytics",
        });
    }

    const pendingApprovals = Number(overview.pendingApprovals || 0);
    if (pendingApprovals > 0) {
        actions.push({
            id: "pending-approvals",
            priority: "High",
            title: "Submissions awaiting approval",
            description: "SEO drafts submitted by executives are waiting for manager review.",
            count: pendingApprovals,
            href: "/seo/approvals",
        });
    }

    const rejectedCount = pages.filter((p) => String(p.publishing_status || "").toLowerCase() === "rejected").length;
    if (rejectedCount > 0) {
        actions.push({
            id: "rejected-pages",
            priority: "High",
            title: "Rejected SEO submissions",
            description: "Pages returned from review need revisions and resubmission.",
            count: rejectedCount,
            href: "/seo/pages",
        });
    }

    const missingTitles = pages.filter((p) => !String(p.meta_title || "").trim()).length;
    if (missingTitles > 0) {
        actions.push({
            id: "missing-titles",
            priority: "High",
            title: "Pages missing meta titles",
            description: "Add keyword-targeted meta titles to improve search CTR and rankings.",
            count: missingTitles,
            href: "/seo/pages",
        });
    }

    const missingDesc = pages.filter((p) => !String(p.meta_description || "").trim()).length;
    if (missingDesc > 0) {
        actions.push({
            id: "missing-desc",
            priority: "Medium",
            title: "Pages missing meta descriptions",
            description: "Add compelling meta descriptions with 0% brokerage and location highlights.",
            count: missingDesc,
            href: "/seo/pages",
        });
    }

    const lowHealth = pages.filter((p) => Number.isFinite(Number(p.health_score)) && Number(p.health_score) < 50).length;
    if (lowHealth > 0) {
        actions.push({
            id: "low-health",
            priority: "Medium",
            title: "Low SEO health score pages (< 50)",
            description: "Review on-page metadata, headings, and schema on low-scoring pages.",
            count: lowHealth,
            href: "/seo/pages",
        });
    }

    const noindexCount = Number(overview.nonIndexedPages || 0);
    if (noindexCount > 0) {
        actions.push({
            id: "noindex-review",
            priority: "Low",
            title: "Pages marked noindex (verify intent)",
            description: "Confirm whether excluded pages are intentionally non-indexable.",
            count: noindexCount,
            href: "/seo/indexing",
        });
    }

    const order = { Critical: 0, High: 1, Medium: 2, Low: 3 };
    return actions.sort((a, b) => (order[a.priority] ?? 4) - (order[b.priority] ?? 4));
}
