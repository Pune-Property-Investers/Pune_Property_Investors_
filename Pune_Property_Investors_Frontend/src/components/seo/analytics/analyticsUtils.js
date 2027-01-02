export const METRIC_COLORS = {
    clicks: "#2563EB",
    impressions: "#9333EA",
    ctr: "#16A34A",
    position: "#EA580C",
};

export const PUNE_KNOWN_LOCATIONS = [
    "Kharadi",
    "Wagholi",
    "Dhanori",
    "Charholi",
    "Wakad",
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
    "Mahalunge",
    "Manjari",
    "Gahunje",
    "Pirangut",
];

export const PAGE_CATEGORIES = [
    "All",
    "Homepage",
    "Property pages",
    "Location pages",
    "Category pages",
    "Developer pages",
    "Blog pages",
    "Other website pages",
];

/**
 * Computes exact CTR percentage from totals: (clicks / impressions) * 100.
 */
export function computeCtrPercent(clicks, impressions) {
    const c = Number(clicks || 0);
    const imp = Number(impressions || 0);
    if (!Number.isFinite(imp) || imp <= 0) return null;
    return (c / imp) * 100;
}

/**
 * Computes impression-weighted average position when impressions > 0.
 */
export function computeWeightedPosition(rows = [], positionKey = "position") {
    let weightedSum = 0;
    let totalImpressions = 0;
    let countFallback = 0;
    let simpleSum = 0;

    for (const r of rows) {
        const pos = Number(r?.[positionKey]);
        if (!Number.isFinite(pos) || pos <= 0) continue;
        const imp = Number(r?.impressions || 0);
        if (imp > 0) {
            weightedSum += pos * imp;
            totalImpressions += imp;
        }
        simpleSum += pos;
        countFallback += 1;
    }

    if (totalImpressions > 0) return weightedSum / totalImpressions;
    if (countFallback > 0) return simpleSum / countFallback;
    return null;
}

export function categorizePageUrl(url = "/") {
    const clean = String(url || "/").toLowerCase().split("?")[0];
    if (clean === "/" || clean === "") return "Homepage";
    if (clean.startsWith("/properties/") || clean.startsWith("/property/")) return "Property pages";
    if (clean.startsWith("/insights")) return "Blog pages";
    if (clean.startsWith("/developers")) return "Developer pages";
    if (
        clean.includes("-in-") ||
        clean.includes("flats-") ||
        clean.includes("-flats") ||
        clean.includes("apartments-") ||
        clean.includes("projects-in-") ||
        clean.includes("properties-in-")
    ) {
        return "Location pages";
    }
    if (["/buy", "/properties", "/projects", "/commercial", "/plots", "/new-launches", "/flats", "/flat", "/flat-for-sale", "/flat-sale", "/pune-properties", "/properties-pune"].includes(clean.replace(/\/+$/, ""))) {
        return "Category pages";
    }
    return "Other website pages";
}

export function extractLocationFromText(text = "") {
    const norm = String(text || "")
        .toLowerCase()
        .replace(/charoli/g, "charholi")
        .replace(/hinjawadi/g, "hinjewadi")
        .replace(/[-_/]/g, " ");
    for (const loc of PUNE_KNOWN_LOCATIONS) {
        if (norm.includes(loc.toLowerCase())) return loc;
    }
    return null;
}

export function isBrandedQuery(queryText = "") {
    const q = String(queryText || "").toLowerCase();
    return (
        q.includes("pune property investor") ||
        q.includes("punepropertyinvestor") ||
        q.includes("ppi infra") ||
        q.includes("ppiinfra")
    );
}

export function formatTitleFromUrl(url = "/") {
    const clean = String(url || "/").split("?")[0].replace(/\/+$/, "");
    if (!clean || clean === "") return "Homepage";
    const seg = clean.split("/").filter(Boolean).pop() || clean;
    return seg
        .replace(/[-_]+/g, " ")
        .replace(/\b\w/g, (c) => c.toUpperCase());
}

export function aggregateDailySeries(daily = [], granularity = "daily") {
    const sorted = [...daily].sort((a, b) => String(a.metric_date).localeCompare(String(b.metric_date)));
    if (granularity === "daily") {
        return sorted.map((d) => ({
            label: String(d.metric_date).slice(0, 10),
            clicks: Number(d.clicks || 0),
            impressions: Number(d.impressions || 0),
            ctr: computeCtrPercent(d.clicks, d.impressions),
            position: Number(d.avg_position || d.position || 0) || null,
        }));
    }

    const buckets = new Map();
    for (const row of sorted) {
        const dt = new Date(row.metric_date);
        if (Number.isNaN(dt.getTime())) continue;
        let key;
        if (granularity === "monthly") {
            key = `${dt.getUTCFullYear()}-${String(dt.getUTCMonth() + 1).padStart(2, "0")}`;
        } else {
            // Weekly bucket (Monday start)
            const day = dt.getUTCDay();
            const diff = (day === 0 ? -6 : 1) - day;
            const mon = new Date(dt);
            mon.setUTCDate(dt.getUTCDate() + diff);
            key = mon.toISOString().slice(0, 10);
        }
        const cur = buckets.get(key) || { label: key, clicks: 0, impressions: 0, posWeighted: 0, posImp: 0, posSum: 0, posCount: 0 };
        const c = Number(row.clicks || 0);
        const imp = Number(row.impressions || 0);
        const pos = Number(row.avg_position || row.position || 0);
        cur.clicks += c;
        cur.impressions += imp;
        if (pos > 0) {
            if (imp > 0) {
                cur.posWeighted += pos * imp;
                cur.posImp += imp;
            }
            cur.posSum += pos;
            cur.posCount += 1;
        }
        buckets.set(key, cur);
    }

    return [...buckets.values()].map((b) => ({
        label: b.label,
        clicks: b.clicks,
        impressions: b.impressions,
        ctr: computeCtrPercent(b.clicks, b.impressions),
        position: b.posImp > 0 ? b.posWeighted / b.posImp : b.posCount > 0 ? b.posSum / b.posCount : null,
    }));
}

export function buildPositionDistribution(queries = []) {
    const buckets = [
        { label: "Pos 1–3", count: 0, color: "#16A34A" },
        { label: "Pos 4–10", count: 0, color: "#2563EB" },
        { label: "Pos 11–20", count: 0, color: "#D97706" },
        { label: "Pos 21–50", count: 0, color: "#9333EA" },
        { label: "Pos 51+", count: 0, color: "#64748B" },
    ];

    for (const q of queries) {
        const pos = Number(q?.position);
        if (!Number.isFinite(pos) || pos <= 0) continue;
        if (pos <= 3.5) buckets[0].count += 1;
        else if (pos <= 10.5) buckets[1].count += 1;
        else if (pos <= 20.5) buckets[2].count += 1;
        else if (pos <= 50.5) buckets[3].count += 1;
        else buckets[4].count += 1;
    }
    return buckets;
}

export function buildSeoOpportunities({ pages = [], queries = [], cannibalization = [], indexing = [] }) {
    const list = [];

    // 1. High-impression pages with low CTR (< 2%)
    for (const p of pages) {
        const imp = Number(p.impressions || 0);
        const ctr = computeCtrPercent(p.clicks, imp);
        if (imp >= 100 && ctr !== null && ctr < 2) {
            list.push({
                id: `low-ctr-${p.url}`,
                priority: imp >= 500 ? "High" : "Medium",
                status: "Potential Opportunity",
                title: "High impressions with low CTR",
                target: p.url,
                targetType: "page",
                metric: `${imp.toLocaleString()} impr · ${ctr.toFixed(2)}% CTR`,
                action: "Rewrite meta title and description with stronger buyer intent (e.g. 0% Brokerage, price range, RERA verified).",
            });
        }
    }

    // 2. Striking-distance keywords (Avg position 11–20)
    for (const q of queries) {
        const pos = Number(q.position || 0);
        const imp = Number(q.impressions || 0);
        if (pos >= 10.5 && pos <= 20.5 && imp >= 20) {
            list.push({
                id: `strike-${q.query_text}`,
                priority: imp >= 150 ? "High" : "Medium",
                status: "Potential Opportunity",
                title: "Striking-distance keyword (Page 2)",
                target: q.query_text,
                targetType: "keyword",
                metric: `Avg pos ${pos.toFixed(1)} · ${imp.toLocaleString()} impr`,
                action: "Strengthen H1/H2 headings, add FAQ schema, and add internal links pointing to the matching Pune locality/property page.",
            });
        }
    }

    // 3. Potential keyword cannibalization
    for (const c of cannibalization.slice(0, 10)) {
        list.push({
            id: `cannibal-${c.keyword || c.id}`,
            priority: "Medium",
            status: "Potential Issue",
            title: "Potential keyword cannibalization",
            target: c.keyword || c.url || "Multiple pages",
            targetType: "keyword",
            metric: `${c.page_count || c.pages?.length || 2} competing pages`,
            action: "Consolidate target keyword focus or differentiate search intent and canonical tags.",
        });
    }

    // 4. Confirmed indexing issues (if available)
    for (const idx of indexing) {
        if (idx.index_status && ["blocked", "noindex", "error", "excluded"].includes(String(idx.index_status).toLowerCase())) {
            list.push({
                id: `index-${idx.url}`,
                priority: "Critical",
                status: "Confirmed Technical Issue",
                title: `Indexing issue: ${idx.index_status}`,
                target: idx.url,
                targetType: "page",
                metric: idx.coverage_state || idx.index_status,
                action: "Review robots/noindex directives and resubmit URL in Google Search Console.",
            });
        }
    }

    const order = { Critical: 0, High: 1, Medium: 2, Low: 3 };
    return list.sort((a, b) => (order[a.priority] ?? 4) - (order[b.priority] ?? 4)).slice(0, 40);
}

export function downloadCsv(filename, headers, rows) {
    const csv = [headers, ...rows]
        .map((r) => r.map((c) => `"${String(c ?? "").replace(/"/g, '""')}"`).join(","))
        .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = filename;
    a.click();
}
