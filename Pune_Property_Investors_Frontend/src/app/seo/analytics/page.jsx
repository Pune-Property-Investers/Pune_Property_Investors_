"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
    Download,
    RefreshCw,
    RotateCcw,
    ExternalLink,
    Eye,
    FileEdit,
    CheckSquare,
    ArrowUpDown,
    CheckCircle2,
    AlertTriangle,
} from "lucide-react";
import SeoWorkspaceShell from "../../../components/seo/SeoWorkspaceShell";
import { seoService } from "../../../services/seo.service";
import { useSeoAuth } from "../../../context/SeoAuthContext";
import { useToast } from "../../../context/ToastContext";
import "../../../components/seo/analytics/analytics.css";
import {
    METRIC_COLORS,
    PAGE_CATEGORIES,
    PUNE_KNOWN_LOCATIONS,
    aggregateDailySeries,
    buildPositionDistribution,
    buildSeoOpportunities,
    categorizePageUrl,
    computeCtrPercent,
    computeWeightedPosition,
    downloadCsv,
    extractLocationFromText,
    formatTitleFromUrl,
    isBrandedQuery,
} from "../../../components/seo/analytics/analyticsUtils";
import {
    DeviceDonutChart,
    KeywordDistributionChart,
    PerformanceChart,
    Sparkline,
} from "../../../components/seo/analytics/AnalyticsCharts";
import PageAnalyticsDrawer from "../../../components/seo/analytics/PageAnalyticsDrawer";

const TABS = [
    { id: "overview", label: "Overview" },
    { id: "performance", label: "Search Performance" },
    { id: "keywords", label: "Keywords" },
    { id: "pages", label: "Pages" },
    { id: "devices", label: "Devices" },
    { id: "locations", label: "Locations" },
    { id: "leads", label: "Organic Leads" },
    { id: "opportunities", label: "SEO Opportunities" },
];

const DATE_PRESETS = [
    { value: 7, label: "Last 7 Days" },
    { value: 28, label: "Last 28 Days" },
    { value: 30, label: "Last 30 Days" },
    { value: 90, label: "Last 90 Days" },
    { value: 180, label: "Last 6 Months" },
    { value: 365, label: "Last 12 Months" },
    { value: 480, label: "Last 16 Months" },
    { value: "custom", label: "Custom Date Range" },
];

function useDebouncedValue(value, delayMs = 250) {
    const [debounced, setDebounced] = useState(value);
    useEffect(() => {
        const t = setTimeout(() => setDebounced(value), delayMs);
        return () => clearTimeout(t);
    }, [value, delayMs]);
    return debounced;
}

export default function SeoAnalyticsPage() {
    const { hasPermission } = useSeoAuth();
    const { showToast } = useToast();

    // Navigation & View state
    const [activeTab, setActiveTab] = useState("overview");
    const [daysPreset, setDaysPreset] = useState(30);
    const [customStart, setCustomStart] = useState("");
    const [customEnd, setCustomEnd] = useState("");
    const [comparePrev, setComparePrev] = useState(false);
    const [granularity, setGranularity] = useState("daily");
    const [visibleMetrics, setVisibleMetrics] = useState({
        clicks: true,
        impressions: true,
        ctr: false,
        position: false,
    });

    // Filters
    const [searchText, setSearchText] = useState("");
    const debouncedSearch = useDebouncedValue(searchText, 250);
    const [categoryFilter, setCategoryFilter] = useState("All");
    const [locationFilter, setLocationFilter] = useState("All");
    const [brandFilter, setBrandFilter] = useState("all");

    // Table sorting & pagination
    const [kwSort, setKwSort] = useState({ key: "clicks", dir: "desc" });
    const [kwPage, setKwPage] = useState(1);
    const [kwPageSize, setKwPageSize] = useState(25);

    const [pgSort, setPgSort] = useState({ key: "clicks", dir: "desc" });
    const [pgPage, setPgPage] = useState(1);
    const [pgPageSize, setPgPageSize] = useState(25);

    // Data & loading states
    const [perf, setPerf] = useState(null);
    const [prevPerf, setPrevPerf] = useState(null);
    const [leads, setLeads] = useState(null);
    const [seoPagesMeta, setSeoPagesMeta] = useState([]);
    const [indexingRows, setIndexingRows] = useState([]);
    const [cannibalRows, setCannibalRows] = useState([]);
    const [loadingPerf, setLoadingPerf] = useState(true);
    const [loadingLeads, setLoadingLeads] = useState(false);
    const [perfError, setPerfError] = useState("");
    const [syncing, setSyncing] = useState(false);
    const [syncStatus, setSyncStatus] = useState(null);
    const [selectedDrawerPage, setSelectedDrawerPage] = useState(null);

    const loadIdRef = useRef(0);

    const effectiveDays = useMemo(() => {
        if (daysPreset !== "custom") return Number(daysPreset) || 30;
        if (customStart && customEnd) {
            const s = new Date(customStart).getTime();
            const e = new Date(customEnd).getTime();
            if (Number.isFinite(s) && Number.isFinite(e) && e >= s) {
                return Math.max(1, Math.min(480, Math.round((e - s) / 86400_000) + 1));
            }
        }
        return 30;
    }, [daysPreset, customStart, customEnd]);

    const loadAll = useCallback(async () => {
        const reqId = ++loadIdRef.current;
        setLoadingPerf(true);
        setPerfError("");
        if (hasPermission("seo.leads_aggregate.view")) setLoadingLeads(true);

        try {
            const apiDays = Math.min(365, effectiveDays);
            const [p, doubleP, l] = await Promise.all([
                seoService.getPerformance(apiDays),
                comparePrev && apiDays * 2 <= 365 ? seoService.getPerformance(apiDays * 2).catch(() => null) : Promise.resolve(null),
                hasPermission("seo.leads_aggregate.view")
                    ? seoService.getLeadsReport(apiDays).catch(() => null)
                    : Promise.resolve(null),
            ]);
            if (reqId !== loadIdRef.current) return;
            setPerf(p);
            setPrevPerf(doubleP);
            setLeads(l);
        } catch (err) {
            if (reqId !== loadIdRef.current) return;
            const msg = err?.message || "Failed to load analytics";
            setPerfError(msg);
            showToast(msg, "error");
        } finally {
            if (reqId === loadIdRef.current) {
                setLoadingPerf(false);
                setLoadingLeads(false);
            }
        }

        // Progressive secondary metadata fetch (non-blocking)
        Promise.all([
            hasPermission("seo.pages.view") ? seoService.listPages().catch(() => []) : Promise.resolve([]),
            hasPermission("seo.audits.view") ? seoService.getIndexing().catch(() => []) : Promise.resolve([]),
            hasPermission("seo.keywords.view") ? seoService.getCannibalization().catch(() => []) : Promise.resolve([]),
        ]).then(([pagesList, idxList, canList]) => {
            if (reqId !== loadIdRef.current) return;
            setSeoPagesMeta(Array.isArray(pagesList) ? pagesList : []);
            setIndexingRows(Array.isArray(idxList) ? idxList : []);
            setCannibalRows(Array.isArray(canList) ? canList : []);
        });
    }, [effectiveDays, comparePrev, hasPermission, showToast]);

    useEffect(() => {
        loadAll();
    }, [loadAll]);

    // Reset pagination when filters change
    useEffect(() => {
        setKwPage(1);
        setPgPage(1);
    }, [debouncedSearch, categoryFilter, locationFilter, brandFilter, effectiveDays]);

    const handleSyncGsc = async () => {
        if (syncing) return;
        setSyncing(true);
        setSyncStatus(null);
        try {
            const endDate =
                daysPreset === "custom" && customEnd
                    ? customEnd
                    : new Date().toISOString().slice(0, 10);
            const startDate =
                daysPreset === "custom" && customStart
                    ? customStart
                    : new Date(Date.now() - Math.min(365, effectiveDays) * 86400_000).toISOString().slice(0, 10);

            const res = await seoService.syncGsc({ startDate, endDate });
            if (!res?.connected) {
                const msg = res?.message || "Google Search Console is not connected.";
                setSyncStatus({ type: "warning", message: msg });
                showToast(msg, "warning");
            } else if (res?.error) {
                setSyncStatus({ type: "error", message: res.error });
                showToast(res.error, "error");
            } else {
                const count = Number(res?.syncedRows || 0);
                const msg =
                    count > 0
                        ? `Synced ${count} GSC rows (${res.siteUrl || "verified property"}).`
                        : "Connected to Google Search Console, but Google returned 0 search rows for this date range.";
                setSyncStatus({ type: count > 0 ? "success" : "info", message: msg });
                showToast(count > 0 ? `Synced ${count} GSC rows` : "GSC connected — 0 rows returned", count > 0 ? "success" : "info");
            }
            loadAll();
        } catch (err) {
            const msg = err?.message || "GSC sync failed";
            setSyncStatus({ type: "error", message: msg });
            showToast(msg, "error");
        } finally {
            setSyncing(false);
        }
    };

    const resetFilters = () => {
        setSearchText("");
        setCategoryFilter("All");
        setLocationFilter("All");
        setBrandFilter("all");
    };

    // Enriched pages & queries
    const enrichedPages = useMemo(() => {
        const raw = Array.isArray(perf?.pages) ? perf.pages : [];
        return raw.map((p) => {
            const clicks = Number(p.clicks || 0);
            const impressions = Number(p.impressions || 0);
            const ctr = computeCtrPercent(clicks, impressions);
            const category = categorizePageUrl(p.url);
            const location = extractLocationFromText(p.url);
            return {
                ...p,
                clicks,
                impressions,
                ctr,
                position: Number(p.position || 0) || null,
                category,
                location,
                title: formatTitleFromUrl(p.url),
            };
        });
    }, [perf]);

    const filteredPages = useMemo(() => {
        const q = debouncedSearch.trim().toLowerCase();
        return enrichedPages.filter((p) => {
            if (categoryFilter !== "All" && p.category !== categoryFilter) return false;
            if (locationFilter !== "All" && p.location !== locationFilter) return false;
            if (q && !String(p.url || "").toLowerCase().includes(q) && !String(p.title || "").toLowerCase().includes(q)) {
                return false;
            }
            return true;
        });
    }, [enrichedPages, categoryFilter, locationFilter, debouncedSearch]);

    const enrichedQueries = useMemo(() => {
        const raw = Array.isArray(perf?.queries) ? perf.queries : [];
        return raw.map((q) => {
            const clicks = Number(q.clicks || 0);
            const impressions = Number(q.impressions || 0);
            return {
                ...q,
                clicks,
                impressions,
                ctr: computeCtrPercent(clicks, impressions),
                position: Number(q.position || 0) || null,
                branded: isBrandedQuery(q.query_text),
                location: extractLocationFromText(q.query_text),
            };
        });
    }, [perf]);

    const filteredQueries = useMemo(() => {
        const s = debouncedSearch.trim().toLowerCase();
        return enrichedQueries.filter((q) => {
            if (brandFilter === "branded" && !q.branded) return false;
            if (brandFilter === "non_branded" && q.branded) return false;
            if (locationFilter !== "All" && q.location !== locationFilter) return false;
            if (s && !String(q.query_text || "").toLowerCase().includes(s)) return false;
            return true;
        });
    }, [enrichedQueries, brandFilter, locationFilter, debouncedSearch]);

    // Daily series & previous-period slice (strictly from real daily rows, never fabricated)
    const dailyRows = useMemo(() => {
        const raw = Array.isArray(perf?.daily) ? perf.daily : [];
        if (daysPreset === "custom" && customStart && customEnd) {
            return raw.filter((d) => {
                const ds = String(d.metric_date).slice(0, 10);
                return ds >= customStart && ds <= customEnd;
            });
        }
        return raw;
    }, [perf, daysPreset, customStart, customEnd]);

    const previousDailyRows = useMemo(() => {
        if (!comparePrev || !Array.isArray(prevPerf?.daily) || dailyRows.length === 0) return [];
        const firstCurrentDate = String(dailyRows[0]?.metric_date || "").slice(0, 10);
        if (!firstCurrentDate) return [];
        return prevPerf.daily.filter((d) => String(d.metric_date).slice(0, 10) < firstCurrentDate);
    }, [comparePrev, prevPerf, dailyRows]);

    const chartSeries = useMemo(() => aggregateDailySeries(dailyRows, granularity), [dailyRows, granularity]);
    const prevChartSeries = useMemo(
        () => (comparePrev ? aggregateDailySeries(previousDailyRows, granularity) : []),
        [comparePrev, previousDailyRows, granularity]
    );

    // Primary KPIs (calculated from totals — CTR = totalClicks/totalImpressions*100, weighted position)
    const kpiSummary = useMemo(() => {
        const hasDaily = dailyRows.length > 0;
        const sourceRows = hasDaily ? dailyRows : filteredPages;
        const totalClicks = sourceRows.reduce((s, r) => s + Number(r.clicks || 0), 0);
        const totalImpressions = sourceRows.reduce((s, r) => s + Number(r.impressions || 0), 0);
        const avgCtr = computeCtrPercent(totalClicks, totalImpressions);
        const avgPosition = computeWeightedPosition(sourceRows, hasDaily ? "avg_position" : "position");

        let prevClicks = null;
        let prevImpressions = null;
        let prevCtr = null;
        let prevPosition = null;
        if (comparePrev && previousDailyRows.length > 0) {
            prevClicks = previousDailyRows.reduce((s, r) => s + Number(r.clicks || 0), 0);
            prevImpressions = previousDailyRows.reduce((s, r) => s + Number(r.impressions || 0), 0);
            prevCtr = computeCtrPercent(prevClicks, prevImpressions);
            prevPosition = computeWeightedPosition(previousDailyRows, "avg_position");
        }

        const pctChange = (cur, prev) => {
            if (prev === null || prev === undefined || prev === 0) return null;
            return ((cur - prev) / prev) * 100;
        };

        return {
            hasData: sourceRows.length > 0,
            totalClicks,
            totalImpressions,
            avgCtr,
            avgPosition,
            clicksDelta: prevClicks !== null ? pctChange(totalClicks, prevClicks) : null,
            impressionsDelta: prevImpressions !== null ? pctChange(totalImpressions, prevImpressions) : null,
            ctrDeltaPp: prevCtr !== null && avgCtr !== null ? avgCtr - prevCtr : null,
            posDelta: prevPosition !== null && avgPosition !== null ? prevPosition - avgPosition : null, // positive means improved rank
        };
    }, [dailyRows, filteredPages, comparePrev, previousDailyRows]);

    // Sorted & paginated Keywords
    const sortedKeywords = useMemo(() => {
        const arr = [...filteredQueries];
        arr.sort((a, b) => {
            const va = a[kwSort.key] ?? -Infinity;
            const vb = b[kwSort.key] ?? -Infinity;
            if (typeof va === "string") {
                return kwSort.dir === "asc" ? va.localeCompare(String(vb)) : String(vb).localeCompare(va);
            }
            return kwSort.dir === "asc" ? Number(va) - Number(vb) : Number(vb) - Number(va);
        });
        return arr;
    }, [filteredQueries, kwSort]);

    const pagedKeywords = useMemo(() => {
        const start = (kwPage - 1) * kwPageSize;
        return sortedKeywords.slice(start, start + kwPageSize);
    }, [sortedKeywords, kwPage, kwPageSize]);

    // Sorted & paginated Pages
    const sortedPages = useMemo(() => {
        const arr = [...filteredPages];
        arr.sort((a, b) => {
            const va = a[pgSort.key] ?? -Infinity;
            const vb = b[pgSort.key] ?? -Infinity;
            if (typeof va === "string") {
                return pgSort.dir === "asc" ? va.localeCompare(String(vb)) : String(vb).localeCompare(va);
            }
            return pgSort.dir === "asc" ? Number(va) - Number(vb) : Number(vb) - Number(va);
        });
        return arr;
    }, [filteredPages, pgSort]);

    const pagedPages = useMemo(() => {
        const start = (pgPage - 1) * pgPageSize;
        return sortedPages.slice(start, start + pgPageSize);
    }, [sortedPages, pgPage, pgPageSize]);

    // Location-wise Real Estate Analytics (combines GSC location pages + CRM byLocality counts)
    const locationRows = useMemo(() => {
        const locMap = new Map();
        const ensureLoc = (name) => {
            if (!locMap.has(name)) {
                locMap.set(name, {
                    name,
                    pagesCount: 0,
                    clicks: 0,
                    impressions: 0,
                    posWeighted: 0,
                    posImp: 0,
                    enquiries: null,
                });
            }
            return locMap.get(name);
        };

        for (const loc of PUNE_KNOWN_LOCATIONS) ensureLoc(loc);

        for (const p of enrichedPages) {
            if (!p.location) continue;
            const entry = ensureLoc(p.location);
            entry.pagesCount += 1;
            entry.clicks += p.clicks;
            entry.impressions += p.impressions;
            if (p.position && p.impressions > 0) {
                entry.posWeighted += p.position * p.impressions;
                entry.posImp += p.impressions;
            }
        }

        if (Array.isArray(leads?.byLocality)) {
            for (const row of leads.byLocality) {
                const matched = extractLocationFromText(row.locality) || row.locality;
                if (!matched) continue;
                const entry = ensureLoc(matched);
                entry.enquiries = (entry.enquiries || 0) + Number(row.enquiry_count || 0);
            }
        }

        return [...locMap.values()]
            .filter((l) => l.pagesCount > 0 || l.clicks > 0 || l.impressions > 0 || (l.enquiries !== null && l.enquiries > 0))
            .map((l) => ({
                ...l,
                ctr: computeCtrPercent(l.clicks, l.impressions),
                position: l.posImp > 0 ? l.posWeighted / l.posImp : null,
            }))
            .sort((a, b) => b.clicks - a.clicks || (b.enquiries || 0) - (a.enquiries || 0));
    }, [enrichedPages, leads]);

    // SEO Opportunities
    const opportunities = useMemo(
        () =>
            buildSeoOpportunities({
                pages: enrichedPages,
                queries: enrichedQueries,
                cannibalization: cannibalRows,
                indexing: indexingRows,
            }),
        [enrichedPages, enrichedQueries, cannibalRows, indexingRows]
    );

    const gscIntegration = (perf?.integrations || []).find((i) => i.provider === "gsc");
    const gscConnected = Boolean(gscIntegration?.isConnected);
    const activeError = syncStatus?.type === "error" ? syncStatus.message : gscIntegration?.lastError;
    const latestDataDate = dailyRows.length > 0 ? String(dailyRows[dailyRows.length - 1].metric_date).slice(0, 10) : "Data unavailable";

    const toggleMetric = (key) => {
        setVisibleMetrics((prev) => ({ ...prev, [key]: !prev[key] }));
    };

    const handleExportCurrentTab = () => {
        if (activeTab === "keywords") {
            downloadCsv(
                `ppi-seo-keywords-${effectiveDays}d.csv`,
                ["Search Query", "Clicks", "Impressions", "CTR (%)", "Avg Position", "Type"],
                sortedKeywords.map((q) => [
                    q.query_text,
                    q.clicks,
                    q.impressions,
                    q.ctr !== null ? q.ctr.toFixed(2) : "Data unavailable",
                    q.position !== null ? q.position.toFixed(1) : "Data unavailable",
                    q.branded ? "Branded" : "Non-Branded",
                ])
            );
            return;
        }
        downloadCsv(
            `ppi-seo-pages-${effectiveDays}d.csv`,
            ["Title", "URL", "Category", "Clicks", "Impressions", "CTR (%)", "Avg Position"],
            sortedPages.map((p) => [
                p.title,
                p.url,
                p.category,
                p.clicks,
                p.impressions,
                p.ctr !== null ? p.ctr.toFixed(2) : "Data unavailable",
                p.position !== null ? p.position.toFixed(1) : "Data unavailable",
            ])
        );
    };

    const handleCreateTask = async (payload) => {
        try {
            await seoService.createTask(payload);
            showToast("SEO Task created", "success");
        } catch (err) {
            showToast(err?.message || "Failed to create SEO task", "error");
        }
    };

    const toggleSort = (setter, key) => {
        setter((prev) => ({
            key,
            dir: prev.key === key && prev.dir === "desc" ? "asc" : "desc",
        }));
    };

    // Drawer matching metadata & indexing
    const drawerSeoMeta = useMemo(() => {
        if (!selectedDrawerPage) return null;
        return seoPagesMeta.find((m) => String(m.url_path || m.url || "").replace(/\/+$/, "") === String(selectedDrawerPage.url || "").replace(/\/+$/, "")) || null;
    }, [selectedDrawerPage, seoPagesMeta]);

    const drawerIndexing = useMemo(() => {
        if (!selectedDrawerPage) return null;
        return indexingRows.find((r) => String(r.url || "").replace(/\/+$/, "") === String(selectedDrawerPage.url || "").replace(/\/+$/, "")) || null;
    }, [selectedDrawerPage, indexingRows]);

    const leadSummary = leads?.summary || null;
    const totalEnq = Number(leadSummary?.totalEnquiries || 0);
    const qualLeads = Number(leadSummary?.qualifiedLeads || 0);
    const siteVisits = Number(leadSummary?.siteVisits || 0);
    const bookings = Number(leadSummary?.bookings || 0);

    return (
        <SeoWorkspaceShell>
            <div className="seo-an-page">
                {/* Page Header */}
                <div className="seo-an-header">
                    <div>
                        <h1 className="seo-an-title">SEO Analytics &amp; Performance</h1>
                        <p className="seo-an-subtitle">
                            Monitor organic search visibility, keyword rankings, website performance and lead conversions.
                        </p>
                        <div className="seo-an-meta-row">
                            <span className={`seo-an-status-pill ${gscConnected ? "seo-an-status-pill--ok" : "seo-an-status-pill--warn"}`}>
                                {gscConnected ? <CheckCircle2 size={13} /> : <AlertTriangle size={13} />}
                                {gscConnected
                                    ? gscIntegration?.authMode === "oauth2"
                                        ? "GSC Connected (OAuth 2.0)"
                                        : "GSC Connected"
                                    : "GSC Not Connected"}
                            </span>
                            <span className="seo-an-status-pill">
                                Last Sync:{" "}
                                {gscIntegration?.lastSyncAt
                                    ? new Date(gscIntegration.lastSyncAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })
                                    : "Not synced yet"}
                            </span>
                            <span className="seo-an-status-pill">
                                Latest GSC Data: {latestDataDate}
                            </span>
                        </div>
                    </div>

                    <div className="seo-an-header-actions">
                        <select
                            className="seo-an-select"
                            value={daysPreset}
                            onChange={(e) => setDaysPreset(e.target.value === "custom" ? "custom" : Number(e.target.value))}
                            aria-label="Date range"
                        >
                            {DATE_PRESETS.map((p) => (
                                <option key={p.value} value={p.value}>
                                    {p.label}
                                </option>
                            ))}
                        </select>

                        <label className="seo-an-btn" style={{ gap: 6, userSelect: "none" }}>
                            <input
                                type="checkbox"
                                checked={comparePrev}
                                onChange={(e) => setComparePrev(e.target.checked)}
                            />
                            <span>Compare Previous Period</span>
                        </label>

                        {hasPermission("seo.integrations.manage") && (
                            <button
                                type="button"
                                className="seo-an-btn"
                                onClick={handleSyncGsc}
                                disabled={syncing}
                            >
                                <RefreshCw size={14} className={syncing ? "animate-spin" : ""} />
                                {syncing ? "Syncing GSC..." : "Sync GSC"}
                            </button>
                        )}

                        <button type="button" className="seo-an-btn seo-an-btn--primary" onClick={handleExportCurrentTab}>
                            <Download size={14} /> Export Report
                        </button>
                    </div>
                </div>

                {/* Status / Error Banners */}
                {activeError && (
                    <div className="seo-an-card" style={{ marginBottom: 14, borderColor: "#fecaca", background: "#fef2f2", color: "#b91c1c", display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap" }}>
                        <div>
                            <strong>GSC Sync Error:</strong> {activeError}
                        </div>
                        {hasPermission("seo.integrations.manage") && (
                            <button type="button" className="seo-an-btn seo-an-btn--sm" onClick={handleSyncGsc} disabled={syncing}>
                                Retry Sync
                            </button>
                        )}
                    </div>
                )}

                {syncStatus && syncStatus.type !== "error" && (
                    <div
                        className="seo-an-card"
                        style={{
                            marginBottom: 14,
                            borderColor: syncStatus.type === "success" ? "#bbf7d0" : "#bae6fd",
                            background: syncStatus.type === "success" ? "#f0fdf4" : "#f0f9ff",
                            color: syncStatus.type === "success" ? "#166534" : "#075985",
                        }}
                    >
                        {syncStatus.message}
                    </div>
                )}

                {perfError && (
                    <div className="seo-an-card" style={{ marginBottom: 14, borderColor: "#fecaca", background: "#fef2f2", color: "#b91c1c", display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                        <span>{perfError}</span>
                        <button type="button" className="seo-an-btn seo-an-btn--sm" onClick={loadAll}>
                            Retry
                        </button>
                    </div>
                )}

                {/* Compact Filter Toolbar */}
                <div className="seo-an-filters">
                    {daysPreset === "custom" && (
                        <>
                            <input type="date" className="seo-an-input" value={customStart} onChange={(e) => setCustomStart(e.target.value)} aria-label="Start date" />
                            <input type="date" className="seo-an-input" value={customEnd} onChange={(e) => setCustomEnd(e.target.value)} aria-label="End date" />
                        </>
                    )}

                    <input
                        className="seo-an-input"
                        style={{ flex: "1 1 200px", minWidth: 180 }}
                        placeholder="Search query or page URL..."
                        value={searchText}
                        onChange={(e) => setSearchText(e.target.value)}
                    />

                    <select className="seo-an-select" value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)} aria-label="Page category">
                        {PAGE_CATEGORIES.map((c) => (
                            <option key={c} value={c}>{c === "All" ? "All Categories" : c}</option>
                        ))}
                    </select>

                    <select className="seo-an-select" value={locationFilter} onChange={(e) => setLocationFilter(e.target.value)} aria-label="Property location">
                        <option value="All">All Pune Locations</option>
                        {PUNE_KNOWN_LOCATIONS.map((loc) => (
                            <option key={loc} value={loc}>{loc}</option>
                        ))}
                    </select>

                    <select className="seo-an-select" value={brandFilter} onChange={(e) => setBrandFilter(e.target.value)} aria-label="Branded filter">
                        <option value="all">All Queries</option>
                        <option value="non_branded">Non-Branded Only</option>
                        <option value="branded">Branded Only</option>
                    </select>

                    <select className="seo-an-select" disabled title="Device breakdown is not yet returned by /seo/performance">
                        <option>Device: All (API pending)</option>
                    </select>

                    <select className="seo-an-select" disabled title="Country breakdown is not yet returned by /seo/performance">
                        <option>Country: All (API pending)</option>
                    </select>

                    <button type="button" className="seo-an-btn seo-an-btn--sm" onClick={resetFilters}>
                        <RotateCcw size={13} /> Reset
                    </button>
                </div>

                {/* Internal Tabs */}
                <div className="seo-an-tabs" role="tablist" aria-label="SEO Analytics Sections">
                    {TABS.map((t) => (
                        <button
                            key={t.id}
                            type="button"
                            role="tab"
                            aria-selected={activeTab === t.id}
                            className={`seo-an-tab ${activeTab === t.id ? "seo-an-tab--active" : ""}`}
                            onClick={() => setActiveTab(t.id)}
                        >
                            {t.label}
                        </button>
                    ))}
                </div>

                {/* TAB 1 & 2: OVERVIEW & SEARCH PERFORMANCE */}
                {(activeTab === "overview" || activeTab === "performance") && (
                    <>
                        {/* 4 Primary Interactive KPI Cards */}
                        <div className="seo-an-kpi-grid">
                            {[
                                {
                                    key: "clicks",
                                    label: "Total Clicks",
                                    color: METRIC_COLORS.clicks,
                                    value: kpiSummary.hasData ? kpiSummary.totalClicks.toLocaleString() : "Data unavailable",
                                    delta: kpiSummary.clicksDelta !== null ? `${kpiSummary.clicksDelta >= 0 ? "+" : ""}${kpiSummary.clicksDelta.toFixed(1)}% vs prev` : null,
                                    positive: (kpiSummary.clicksDelta ?? 0) >= 0,
                                    spark: chartSeries.map((d) => d.clicks),
                                },
                                {
                                    key: "impressions",
                                    label: "Total Impressions",
                                    color: METRIC_COLORS.impressions,
                                    value: kpiSummary.hasData ? kpiSummary.totalImpressions.toLocaleString() : "Data unavailable",
                                    delta: kpiSummary.impressionsDelta !== null ? `${kpiSummary.impressionsDelta >= 0 ? "+" : ""}${kpiSummary.impressionsDelta.toFixed(1)}% vs prev` : null,
                                    positive: (kpiSummary.impressionsDelta ?? 0) >= 0,
                                    spark: chartSeries.map((d) => d.impressions),
                                },
                                {
                                    key: "ctr",
                                    label: "Average CTR",
                                    color: METRIC_COLORS.ctr,
                                    value: kpiSummary.avgCtr !== null ? `${kpiSummary.avgCtr.toFixed(2)}%` : "Data unavailable",
                                    delta: kpiSummary.ctrDeltaPp !== null ? `${kpiSummary.ctrDeltaPp >= 0 ? "+" : ""}${kpiSummary.ctrDeltaPp.toFixed(2)} pp vs prev` : null,
                                    positive: (kpiSummary.ctrDeltaPp ?? 0) >= 0,
                                    spark: chartSeries.map((d) => d.ctr),
                                },
                                {
                                    key: "position",
                                    label: "Average Position",
                                    color: METRIC_COLORS.position,
                                    value: kpiSummary.avgPosition !== null ? kpiSummary.avgPosition.toFixed(1) : "Data unavailable",
                                    delta: kpiSummary.posDelta !== null ? `${kpiSummary.posDelta >= 0 ? "+" : ""}${kpiSummary.posDelta.toFixed(1)} pos vs prev` : null,
                                    positive: (kpiSummary.posDelta ?? 0) >= 0,
                                    spark: chartSeries.map((d) => d.position),
                                    invertSpark: true,
                                },
                            ].map((card) => {
                                const isOn = visibleMetrics[card.key];
                                return (
                                    <button
                                        key={card.key}
                                        type="button"
                                        className="seo-an-kpi-card"
                                        onClick={() => toggleMetric(card.key)}
                                        style={{
                                            borderColor: isOn ? card.color : "#e2e8f0",
                                            boxShadow: isOn ? `0 0 0 1px ${card.color}33` : undefined,
                                        }}
                                    >
                                        <div className="seo-an-kpi-top">
                                            <span className="seo-an-kpi-label">
                                                <span className="seo-an-kpi-dot" style={{ background: card.color }} />
                                                {card.label}
                                            </span>
                                            <span style={{ fontSize: 11, color: isOn ? card.color : "#94a3b8", fontWeight: 600 }}>
                                                {isOn ? "Shown" : "Hidden"}
                                            </span>
                                        </div>
                                        <div className="seo-an-kpi-value" style={{ fontSize: card.value === "Data unavailable" ? 16 : 26 }}>
                                            {loadingPerf && !perf ? <div className="seo-an-skeleton" style={{ width: 90, height: 26 }} /> : card.value}
                                        </div>
                                        <div className="seo-an-kpi-bottom">
                                            <span className={`seo-an-delta ${card.delta ? (card.positive ? "seo-an-delta--up" : "seo-an-delta--down") : "seo-an-delta--muted"}`}>
                                                {card.delta || (comparePrev ? "Prior period unavailable" : "Click to toggle chart")}
                                            </span>
                                            <Sparkline values={card.spark} color={card.color} invert={card.invertSpark} />
                                        </div>
                                    </button>
                                );
                            })}
                        </div>

                        <PerformanceChart
                            series={chartSeries}
                            previousSeries={prevChartSeries}
                            compareEnabled={comparePrev}
                            visibleMetrics={visibleMetrics}
                            onToggleMetric={toggleMetric}
                            granularity={granularity}
                            onGranularityChange={setGranularity}
                            loading={loadingPerf}
                        />
                    </>
                )}

                {/* OVERVIEW SNAPSHOT: LEADS + TOP PAGES + OPPORTUNITIES */}
                {activeTab === "overview" && (
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(320px, 1fr))", gap: 16 }}>
                        <div className="seo-an-card">
                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
                                <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700 }}>Top Performing Pages</h3>
                                <button type="button" className="seo-an-btn seo-an-btn--sm" onClick={() => setActiveTab("pages")}>
                                    View All
                                </button>
                            </div>
                            {sortedPages.slice(0, 5).length === 0 ? (
                                <p style={{ fontSize: 13, color: "#64748b", margin: 0 }}>No Search Console page data yet.</p>
                            ) : (
                                <div style={{ display: "grid", gap: 10 }}>
                                    {sortedPages.slice(0, 5).map((p) => (
                                        <div key={p.url} style={{ display: "flex", justifyContent: "space-between", gap: 10, paddingBottom: 8, borderBottom: "1px solid #f1f5f9", fontSize: 13 }}>
                                            <button
                                                type="button"
                                                onClick={() => setSelectedDrawerPage(p)}
                                                style={{ border: "none", background: "transparent", padding: 0, textAlign: "left", color: "#2563eb", fontWeight: 600, cursor: "pointer", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}
                                            >
                                                {p.url}
                                            </button>
                                            <span style={{ whiteSpace: "nowrap", color: "#475569", fontWeight: 600 }}>
                                                {p.clicks} clicks · {p.impressions} impr
                                            </span>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>

                        <div className="seo-an-card">
                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
                                <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700 }}>Top SEO Opportunities</h3>
                                <button type="button" className="seo-an-btn seo-an-btn--sm" onClick={() => setActiveTab("opportunities")}>
                                    View All ({opportunities.length})
                                </button>
                            </div>
                            {opportunities.slice(0, 4).length === 0 ? (
                                <p style={{ fontSize: 13, color: "#64748b", margin: 0 }}>No opportunities flagged yet — sync GSC to analyze.</p>
                            ) : (
                                <div style={{ display: "grid", gap: 10 }}>
                                    {opportunities.slice(0, 4).map((op) => (
                                        <div key={op.id} style={{ paddingBottom: 8, borderBottom: "1px solid #f1f5f9" }}>
                                            <div style={{ display: "flex", justifyContent: "space-between", gap: 8 }}>
                                                <strong style={{ fontSize: 13 }}>{op.title}</strong>
                                                <span className={`seo-an-badge ${op.priority === "Critical" ? "seo-an-badge--red" : op.priority === "High" ? "seo-an-badge--amber" : "seo-an-badge--blue"}`}>
                                                    {op.priority}
                                                </span>
                                            </div>
                                            <div style={{ fontSize: 12, color: "#64748b", marginTop: 2 }}>{op.target} · {op.metric}</div>
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                )}

                {/* TAB 3: KEYWORDS */}
                {activeTab === "keywords" && (
                    <div style={{ display: "grid", gap: 18 }}>
                        <div className="seo-an-kpi-grid">
                            <div className="seo-an-card"><div style={{ fontSize: 12, color: "#64748b" }}>Reported Queries</div><div style={{ fontSize: 24, fontWeight: 700 }}>{filteredQueries.length}</div></div>
                            <div className="seo-an-card"><div style={{ fontSize: 12, color: "#64748b" }}>Queries with Clicks</div><div style={{ fontSize: 24, fontWeight: 700, color: "#2563eb" }}>{filteredQueries.filter((q) => q.clicks > 0).length}</div></div>
                            <div className="seo-an-card"><div style={{ fontSize: 12, color: "#64748b" }}>Branded Queries</div><div style={{ fontSize: 24, fontWeight: 700, color: "#16a34a" }}>{filteredQueries.filter((q) => q.branded).length}</div></div>
                            <div className="seo-an-card"><div style={{ fontSize: 12, color: "#64748b" }}>Non-Branded Queries</div><div style={{ fontSize: 24, fontWeight: 700, color: "#9333ea" }}>{filteredQueries.filter((q) => !q.branded).length}</div></div>
                        </div>

                        <KeywordDistributionChart buckets={buildPositionDistribution(filteredQueries)} />

                        <div className="seo-an-card" style={{ padding: 0, overflow: "hidden" }}>
                            <div style={{ padding: "14px 18px", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
                                <strong style={{ fontSize: 15 }}>Keyword Performance ({sortedKeywords.length})</strong>
                                <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                                    <select className="seo-an-select" value={kwPageSize} onChange={(e) => { setKwPageSize(Number(e.target.value)); setKwPage(1); }}>
                                        <option value={25}>25 / page</option>
                                        <option value={50}>50 / page</option>
                                        <option value={100}>100 / page</option>
                                    </select>
                                    <button type="button" className="seo-an-btn seo-an-btn--sm" onClick={handleExportCurrentTab}>
                                        <Download size={13} /> Export CSV
                                    </button>
                                </div>
                            </div>

                            <div className="seo-an-table-wrap" style={{ border: "none", borderTop: "1px solid #e2e8f0", borderRadius: 0 }}>
                                <table className="seo-an-table">
                                    <thead>
                                        <tr>
                                            <th><button type="button" className="seo-an-sort-btn" onClick={() => toggleSort(setKwSort, "query_text")}>Search Query <ArrowUpDown size={12} /></button></th>
                                            <th>Type</th>
                                            <th><button type="button" className="seo-an-sort-btn" onClick={() => toggleSort(setKwSort, "clicks")}>Clicks <ArrowUpDown size={12} /></button></th>
                                            <th><button type="button" className="seo-an-sort-btn" onClick={() => toggleSort(setKwSort, "impressions")}>Impressions <ArrowUpDown size={12} /></button></th>
                                            <th><button type="button" className="seo-an-sort-btn" onClick={() => toggleSort(setKwSort, "ctr")}>CTR <ArrowUpDown size={12} /></button></th>
                                            <th><button type="button" className="seo-an-sort-btn" onClick={() => toggleSort(setKwSort, "position")}>Avg Position <ArrowUpDown size={12} /></button></th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {pagedKeywords.length === 0 ? (
                                            <tr><td colSpan={6} style={{ color: "#64748b", textAlign: "center", padding: 24 }}>No Search Console keyword rows match the current filters.</td></tr>
                                        ) : (
                                            pagedKeywords.map((q, i) => (
                                                <tr key={`${q.query_text}-${i}`}>
                                                    <td style={{ fontWeight: 500 }}>{q.query_text}</td>
                                                    <td>
                                                        <span className={`seo-an-badge ${q.branded ? "seo-an-badge--green" : "seo-an-badge--slate"}`}>
                                                            {q.branded ? "Branded" : "Non-Branded"}
                                                        </span>
                                                    </td>
                                                    <td>{q.clicks.toLocaleString()}</td>
                                                    <td>{q.impressions.toLocaleString()}</td>
                                                    <td>{q.ctr !== null ? `${q.ctr.toFixed(2)}%` : "Data unavailable"}</td>
                                                    <td>{q.position !== null ? q.position.toFixed(1) : "Data unavailable"}</td>
                                                </tr>
                                            ))
                                        )}
                                    </tbody>
                                </table>
                            </div>

                            {sortedKeywords.length > kwPageSize && (
                                <div style={{ padding: "12px 18px", display: "flex", justifyContent: "space-between", alignItems: "center", borderTop: "1px solid #e2e8f0", fontSize: 13 }}>
                                    <span>Page {kwPage} of {Math.ceil(sortedKeywords.length / kwPageSize)}</span>
                                    <div style={{ display: "flex", gap: 6 }}>
                                        <button type="button" className="seo-an-btn seo-an-btn--sm" disabled={kwPage <= 1} onClick={() => setKwPage((p) => p - 1)}>Previous</button>
                                        <button type="button" className="seo-an-btn seo-an-btn--sm" disabled={kwPage >= Math.ceil(sortedKeywords.length / kwPageSize)} onClick={() => setKwPage((p) => p + 1)}>Next</button>
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                )}

                {/* TAB 4: PAGES */}
                {activeTab === "pages" && (
                    <div className="seo-an-card" style={{ padding: 0, overflow: "hidden" }}>
                        <div style={{ padding: "14px 18px", display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
                            <strong style={{ fontSize: 15 }}>Page Performance ({sortedPages.length})</strong>
                            <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                                <select className="seo-an-select" value={pgPageSize} onChange={(e) => { setPgPageSize(Number(e.target.value)); setPgPage(1); }}>
                                    <option value={25}>25 / page</option>
                                    <option value={50}>50 / page</option>
                                    <option value={100}>100 / page</option>
                                </select>
                                <button type="button" className="seo-an-btn seo-an-btn--sm" onClick={handleExportCurrentTab}>
                                    <Download size={13} /> Export CSV
                                </button>
                            </div>
                        </div>

                        <div className="seo-an-table-wrap" style={{ border: "none", borderTop: "1px solid #e2e8f0", borderRadius: 0 }}>
                            <table className="seo-an-table">
                                <thead>
                                    <tr>
                                        <th><button type="button" className="seo-an-sort-btn" onClick={() => toggleSort(setPgSort, "title")}>Page <ArrowUpDown size={12} /></button></th>
                                        <th>Category</th>
                                        <th><button type="button" className="seo-an-sort-btn" onClick={() => toggleSort(setPgSort, "clicks")}>Clicks <ArrowUpDown size={12} /></button></th>
                                        <th><button type="button" className="seo-an-sort-btn" onClick={() => toggleSort(setPgSort, "impressions")}>Impressions <ArrowUpDown size={12} /></button></th>
                                        <th><button type="button" className="seo-an-sort-btn" onClick={() => toggleSort(setPgSort, "ctr")}>CTR <ArrowUpDown size={12} /></button></th>
                                        <th><button type="button" className="seo-an-sort-btn" onClick={() => toggleSort(setPgSort, "position")}>Avg Pos <ArrowUpDown size={12} /></button></th>
                                        <th>Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {pagedPages.length === 0 ? (
                                        <tr><td colSpan={7} style={{ color: "#64748b", textAlign: "center", padding: 24 }}>No Search Console page rows match the current filters.</td></tr>
                                    ) : (
                                        pagedPages.map((p, i) => (
                                            <tr key={`${p.url}-${i}`}>
                                                <td>
                                                    <div style={{ fontWeight: 600, color: "#0f172a" }}>{p.title}</div>
                                                    <div style={{ fontSize: 12, color: "#64748b" }}><code>{p.url}</code></div>
                                                </td>
                                                <td><span className="seo-an-badge seo-an-badge--blue">{p.category}</span></td>
                                                <td style={{ fontWeight: 600 }}>{p.clicks.toLocaleString()}</td>
                                                <td>{p.impressions.toLocaleString()}</td>
                                                <td>{p.ctr !== null ? `${p.ctr.toFixed(2)}%` : "Data unavailable"}</td>
                                                <td>{p.position !== null ? p.position.toFixed(1) : "Data unavailable"}</td>
                                                <td>
                                                    <div style={{ display: "flex", gap: 6 }}>
                                                        <button type="button" className="seo-an-btn seo-an-btn--sm" onClick={() => setSelectedDrawerPage(p)} title="View details">
                                                            <Eye size={13} /> Details
                                                        </button>
                                                        <a href={`https://punepropertyinvestor.com${p.url}`} target="_blank" rel="noopener noreferrer" className="seo-an-btn seo-an-btn--sm" title="Open live page">
                                                            <ExternalLink size={13} />
                                                        </a>
                                                        {hasPermission("seo.pages.edit") && (
                                                            <Link href="/seo/pages" className="seo-an-btn seo-an-btn--sm" title="Edit SEO">
                                                                <FileEdit size={13} />
                                                            </Link>
                                                        )}
                                                    </div>
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>

                        {sortedPages.length > pgPageSize && (
                            <div style={{ padding: "12px 18px", display: "flex", justifyContent: "space-between", alignItems: "center", borderTop: "1px solid #e2e8f0", fontSize: 13 }}>
                                <span>Page {pgPage} of {Math.ceil(sortedPages.length / pgPageSize)}</span>
                                <div style={{ display: "flex", gap: 6 }}>
                                    <button type="button" className="seo-an-btn seo-an-btn--sm" disabled={pgPage <= 1} onClick={() => setPgPage((p) => p - 1)}>Previous</button>
                                    <button type="button" className="seo-an-btn seo-an-btn--sm" disabled={pgPage >= Math.ceil(sortedPages.length / pgPageSize)} onClick={() => setPgPage((p) => p + 1)}>Next</button>
                                </div>
                            </div>
                        )}
                    </div>
                )}

                {/* TAB 5: DEVICES */}
                {activeTab === "devices" && (
                    <div style={{ display: "grid", gap: 18 }}>
                        <DeviceDonutChart devices={Array.isArray(perf?.devices) ? perf.devices : []} />
                    </div>
                )}

                {/* TAB 6: LOCATIONS */}
                {activeTab === "locations" && (
                    <div className="seo-an-card" style={{ padding: 0, overflow: "hidden" }}>
                        <div style={{ padding: "16px 18px", borderBottom: "1px solid #e2e8f0" }}>
                            <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700 }}>Pune Real Estate Locality Performance</h3>
                            <p style={{ margin: "4px 0 0", fontSize: 12.5, color: "#64748b" }}>
                                Property-market locality metrics derived from matching Pune locality pages and aggregated CRM locality enquiries (distinct from visitor IP geography).
                            </p>
                        </div>
                        <div className="seo-an-table-wrap" style={{ border: "none", borderRadius: 0 }}>
                            <table className="seo-an-table">
                                <thead>
                                    <tr>
                                        <th>Pune Locality</th>
                                        <th>Associated Pages</th>
                                        <th>Organic Clicks</th>
                                        <th>Impressions</th>
                                        <th>CTR</th>
                                        <th>Avg Position</th>
                                        <th>CRM Enquiries</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {locationRows.length === 0 ? (
                                        <tr><td colSpan={7} style={{ color: "#64748b", textAlign: "center", padding: 24 }}>No locality performance data available yet.</td></tr>
                                    ) : (
                                        locationRows.map((l) => (
                                            <tr key={l.name}>
                                                <td style={{ fontWeight: 600 }}>{l.name}</td>
                                                <td>{l.pagesCount}</td>
                                                <td>{l.clicks.toLocaleString()}</td>
                                                <td>{l.impressions.toLocaleString()}</td>
                                                <td>{l.ctr !== null ? `${l.ctr.toFixed(2)}%` : "Data unavailable"}</td>
                                                <td>{l.position !== null ? l.position.toFixed(1) : "Data unavailable"}</td>
                                                <td>{l.enquiries !== null ? l.enquiries : "Data unavailable"}</td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}

                {/* TAB 7: ORGANIC LEADS */}
                {activeTab === "leads" && (
                    <div style={{ display: "grid", gap: 18 }}>
                        {!hasPermission("seo.leads_aggregate.view") ? (
                            <div className="seo-an-card" style={{ color: "#64748b" }}>
                                You do not have permission (`seo.leads_aggregate.view`) to view aggregated CRM lead metrics.
                            </div>
                        ) : loadingLeads && !leads ? (
                            <div className="seo-an-card"><div className="seo-an-skeleton" style={{ height: 110 }} /></div>
                        ) : (
                            <>
                                <div className="seo-an-card">
                                    <div style={{ marginBottom: 14 }}>
                                        <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700 }}>Aggregated CRM Conversion Funnel ({effectiveDays} Days)</h3>
                                        <p style={{ margin: "4px 0 0", fontSize: 12.5, color: "#64748b" }}>
                                            {leads?.note || "Aggregated CRM counts only."} (Note: Current `/seo/leads-report` aggregates all CRM enquiries; strict organic-source attribution filter requires backend support.)
                                        </p>
                                    </div>

                                    <div className="seo-an-funnel">
                                        {[
                                            { label: "Total Enquiries", val: totalEnq, rate: "100% cohort base", color: "#2563eb" },
                                            { label: "Qualified Leads", val: qualLeads, rate: totalEnq > 0 ? `${((qualLeads / totalEnq) * 100).toFixed(1)}% of enquiries` : "Data unavailable", color: "#9333ea" },
                                            { label: "Site Visits", val: siteVisits, rate: totalEnq > 0 ? `${((siteVisits / totalEnq) * 100).toFixed(1)}% of enquiries` : "Data unavailable", color: "#ea580c" },
                                            { label: "Bookings", val: bookings, rate: totalEnq > 0 ? `${((bookings / totalEnq) * 100).toFixed(1)}% of enquiries` : "Data unavailable", color: "#16a34a" },
                                        ].map((step) => (
                                            <div key={step.label} className="seo-an-card" style={{ padding: 16, borderTop: `3px solid ${step.color}` }}>
                                                <div style={{ fontSize: 12.5, fontWeight: 600, color: "#64748b" }}>{step.label}</div>
                                                <div style={{ fontSize: 28, fontWeight: 700, color: "#0f172a", margin: "4px 0" }}>{step.val.toLocaleString()}</div>
                                                <div style={{ fontSize: 12, color: "#475569" }}>{step.rate}</div>
                                            </div>
                                        ))}
                                    </div>
                                </div>

                                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))", gap: 16 }}>
                                    <div className="seo-an-card">
                                        <h4 style={{ margin: "0 0 12px", fontSize: 14.5 }}>Enquiries by Locality (Aggregated)</h4>
                                        {(leads?.byLocality || []).length === 0 ? (
                                            <p style={{ fontSize: 13, color: "#64748b", margin: 0 }}>No locality enquiries in this range.</p>
                                        ) : (
                                            <div style={{ display: "grid", gap: 8 }}>
                                                {leads.byLocality.map((item) => (
                                                    <div key={item.locality} style={{ display: "flex", justifyContent: "space-between", fontSize: 13, paddingBottom: 6, borderBottom: "1px solid #f1f5f9" }}>
                                                        <span>{item.locality}</span>
                                                        <strong>{item.enquiry_count}</strong>
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                    </div>

                                    <div className="seo-an-card">
                                        <h4 style={{ margin: "0 0 12px", fontSize: 14.5 }}>Enquiries by Property (Aggregated)</h4>
                                        {(leads?.byProperty || []).length === 0 ? (
                                            <p style={{ fontSize: 13, color: "#64748b", margin: 0 }}>No property enquiries in this range.</p>
                                        ) : (
                                            <div style={{ display: "grid", gap: 8 }}>
                                                {leads.byProperty.map((item) => (
                                                    <div key={item.property_title} style={{ display: "flex", justifyContent: "space-between", fontSize: 13, paddingBottom: 6, borderBottom: "1px solid #f1f5f9" }}>
                                                        <span>{item.property_title}</span>
                                                        <strong>{item.enquiry_count}</strong>
                                                    </div>
                                                ))}
                                            </div>
                                        )}
                                    </div>
                                </div>
                            </>
                        )}
                    </div>
                )}

                {/* TAB 8: SEO OPPORTUNITIES */}
                {activeTab === "opportunities" && (
                    <div className="seo-an-card" style={{ padding: 0, overflow: "hidden" }}>
                        <div style={{ padding: "16px 18px", borderBottom: "1px solid #e2e8f0" }}>
                            <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700 }}>Actionable SEO Opportunities ({opportunities.length})</h3>
                            <p style={{ margin: "4px 0 0", fontSize: 12.5, color: "#64748b" }}>
                                Potential ranking opportunities and confirmed technical issues identified from your Search Console, indexing, and cannibalization data.
                            </p>
                        </div>
                        <div className="seo-an-table-wrap" style={{ border: "none", borderRadius: 0 }}>
                            <table className="seo-an-table">
                                <thead>
                                    <tr>
                                        <th>Priority</th>
                                        <th>Issue / Opportunity</th>
                                        <th>Affected Page / Keyword</th>
                                        <th>Supporting Metric</th>
                                        <th>Recommended Action</th>
                                        <th>Actions</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {opportunities.length === 0 ? (
                                        <tr><td colSpan={6} style={{ color: "#64748b", textAlign: "center", padding: 24 }}>No opportunities identified yet. Sync GSC data first.</td></tr>
                                    ) : (
                                        opportunities.map((op) => (
                                            <tr key={op.id}>
                                                <td>
                                                    <span className={`seo-an-badge ${op.priority === "Critical" ? "seo-an-badge--red" : op.priority === "High" ? "seo-an-badge--amber" : "seo-an-badge--blue"}`}>
                                                        {op.priority}
                                                    </span>
                                                </td>
                                                <td>
                                                    <div style={{ fontWeight: 600 }}>{op.title}</div>
                                                    <div style={{ fontSize: 11.5, color: "#64748b" }}>{op.status}</div>
                                                </td>
                                                <td><code>{op.target}</code></td>
                                                <td style={{ whiteSpace: "nowrap" }}>{op.metric}</td>
                                                <td style={{ maxWidth: 320, fontSize: 12.5, color: "#475569" }}>{op.action}</td>
                                                <td>
                                                    <div style={{ display: "flex", gap: 6 }}>
                                                        {op.targetType === "page" && (
                                                            <button
                                                                type="button"
                                                                className="seo-an-btn seo-an-btn--sm"
                                                                onClick={() => {
                                                                    const match = enrichedPages.find((p) => p.url === op.target);
                                                                    if (match) setSelectedDrawerPage(match);
                                                                }}
                                                            >
                                                                <Eye size={13} /> Details
                                                            </button>
                                                        )}
                                                        {hasPermission("seo.tasks.manage") && (
                                                            <button
                                                                type="button"
                                                                className="seo-an-btn seo-an-btn--sm seo-an-btn--primary"
                                                                onClick={() =>
                                                                    handleCreateTask({
                                                                        title: `${op.title}: ${op.target}`,
                                                                        priority: op.priority.toLowerCase(),
                                                                        targetUrl: op.targetType === "page" ? op.target : undefined,
                                                                        description: `${op.metric}. ${op.action}`,
                                                                    })
                                                                }
                                                            >
                                                                <CheckSquare size={13} /> Task
                                                            </button>
                                                        )}
                                                    </div>
                                                </td>
                                            </tr>
                                        ))
                                    )}
                                </tbody>
                            </table>
                        </div>
                    </div>
                )}

                <PageAnalyticsDrawer
                    page={selectedDrawerPage}
                    seoRecord={drawerSeoMeta}
                    indexingRecord={drawerIndexing}
                    onClose={() => setSelectedDrawerPage(null)}
                    onCreateTask={handleCreateTask}
                    canEditSeo={hasPermission("seo.pages.edit")}
                    canCreateTask={hasPermission("seo.tasks.manage")}
                />
            </div>
        </SeoWorkspaceShell>
    );
}
