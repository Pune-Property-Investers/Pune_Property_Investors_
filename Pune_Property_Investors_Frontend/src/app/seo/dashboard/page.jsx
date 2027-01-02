"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
    RefreshCw,
    AlertTriangle,
    CheckCircle2,
    Globe,
    Layers,
    Gauge,
    FileCheck2,
    ShieldAlert,
    ListChecks,
    ArrowUpRight,
    Clock,
    Users,
    MapPin,
    Wrench,
} from "lucide-react";
import SeoWorkspaceShell from "../../../components/seo/SeoWorkspaceShell";
import { seoService } from "../../../services/seo.service";
import { useSeoAuth } from "../../../context/SeoAuthContext";
import { useToast } from "../../../context/ToastContext";
import "../../../components/seo/dashboard/dashboard.css";
import {
    PUNE_DASHBOARD_LOCATIONS,
    buildPriorityActions,
    computeExactCtrPercent,
    computeLocationReadiness,
    computeModuleReadiness,
    computeWorkflowBreakdown,
    getHealthClassification,
} from "../../../components/seo/dashboard/dashboardUtils";
import {
    GscMiniTrendChart,
    HealthGauge,
    OptimizationDonut,
} from "../../../components/seo/dashboard/DashboardCharts";

function getDaysForPreset(preset, customStart, customEnd) {
    const now = new Date();
    if (preset === "today") return 1;
    if (preset === "this_month") return Math.max(1, now.getDate());
    if (preset === "last_month") {
        const lastMonthEnd = new Date(now.getFullYear(), now.getMonth(), 0);
        return lastMonthEnd.getDate();
    }
    if (preset === "custom" && customStart && customEnd) {
        const s = new Date(customStart).getTime();
        const e = new Date(customEnd).getTime();
        if (Number.isFinite(s) && Number.isFinite(e) && e >= s) {
            return Math.max(1, Math.min(365, Math.round((e - s) / 86400_000) + 1));
        }
    }
    return Number(preset) || 30;
}

export default function SeoDashboardPage() {
    const { user, hasPermission } = useSeoAuth();
    const { showToast } = useToast();

    // Filters (datePreset applies to historical/GSC metrics; locationFilter applies to location readiness)
    const [datePreset, setDatePreset] = useState("30");
    const [customStart, setCustomStart] = useState("");
    const [customEnd, setCustomEnd] = useState("");
    const [locationFilter, setLocationFilter] = useState("all");
    const [locSearch, setLocSearch] = useState("");
    const [locSort, setLocSort] = useState("lowest_health");
    const [teamSort, setTeamSort] = useState("completed_desc");

    // Independent section states
    const [dashboardData, setDashboardData] = useState(null);
    const [loadingMain, setLoadingMain] = useState(true);
    const [mainError, setMainError] = useState("");

    const [pages, setPages] = useState([]);
    const [mediaAssets, setMediaAssets] = useState([]);
    const [tasks, setTasks] = useState([]);
    const [audits, setAudits] = useState([]);
    const [indexing, setIndexing] = useState([]);
    const [perfDaily, setPerfDaily] = useState([]);
    const [teamPerf, setTeamPerf] = useState([]);
    const [activity, setActivity] = useState([]);
    const [loadingSecondary, setLoadingSecondary] = useState(true);

    // Registry Sync state
    const [syncingRegistry, setSyncingRegistry] = useState(false);
    const [registrySyncInfo, setRegistrySyncInfo] = useState(null);

    const loadSeqRef = useRef(0);
    const effectiveDays = useMemo(
        () => getDaysForPreset(datePreset, customStart, customEnd),
        [datePreset, customStart, customEnd]
    );

    const apiRegionParam = useMemo(() => {
        if (locationFilter === "east" || locationFilter === "west") return locationFilter;
        return "all";
    }, [locationFilter]);

    const loadDashboard = useCallback(async () => {
        const seq = ++loadSeqRef.current;
        setLoadingMain(true);
        setMainError("");

        try {
            const res = await seoService.getDashboard({ days: effectiveDays, region: apiRegionParam });
            if (seq !== loadSeqRef.current) return;
            setDashboardData(res);
        } catch (err) {
            if (seq !== loadSeqRef.current) return;
            const msg = err?.message || "Failed to load SEO dashboard";
            setMainError(msg);
            showToast(msg, "error");
        } finally {
            if (seq === loadSeqRef.current) setLoadingMain(false);
        }

        // Progressive loading for secondary operational sections (permission-gated)
        setLoadingSecondary(true);
        const canPages = hasPermission("seo.pages.view");
        const canMedia = hasPermission("seo.media.edit");
        const canTasks = hasPermission("seo.tasks.view") || hasPermission("seo.tasks.manage");
        const canAllTasks = hasPermission("seo.tasks.manage") || hasPermission("seo.pages.approve");
        const canAudits = hasPermission("seo.audits.view");
        const canTeam = hasPermission("seo.team.view");
        const canActivity = hasPermission("seo.activity.view");

        Promise.all([
            canPages ? seoService.listPages({ limit: 500 }).catch(() => ({ items: [] })) : Promise.resolve({ items: [] }),
            canMedia ? seoService.listMedia().catch(() => []) : Promise.resolve([]),
            canTasks ? seoService.listTasks(!canAllTasks).catch(() => []) : Promise.resolve([]),
            canAudits ? seoService.listAudits().catch(() => ({ issues: [] })) : Promise.resolve({ issues: [] }),
            canAudits ? seoService.getIndexing().catch(() => []) : Promise.resolve([]),
            seoService.getPerformance(effectiveDays).catch(() => null),
            canTeam ? seoService.getTeamPerformance().catch(() => []) : Promise.resolve([]),
            canActivity ? seoService.listActivity().catch(() => []) : Promise.resolve([]),
        ]).then(([pgs, med, tsk, aud, idx, perf, tm, act]) => {
            if (seq !== loadSeqRef.current) return;
            const pageItems = Array.isArray(pgs) ? pgs : Array.isArray(pgs?.items) ? pgs.items : [];
            const auditIssues = Array.isArray(aud) ? aud : Array.isArray(aud?.issues) ? aud.issues : [];
            setPages(pageItems);
            setMediaAssets(Array.isArray(med) ? med : []);
            setTasks(Array.isArray(tsk) ? tsk : []);
            setAudits(auditIssues);
            setIndexing(Array.isArray(idx) ? idx : []);
            setPerfDaily(Array.isArray(perf?.daily) ? perf.daily : []);
            setTeamPerf(Array.isArray(tm) ? tm : []);
            setActivity(Array.isArray(act) ? act : []);
            setLoadingSecondary(false);
        });
    }, [effectiveDays, apiRegionParam, hasPermission, showToast]);

    useEffect(() => {
        loadDashboard();
    }, [loadDashboard]);

    const handleSyncRegistry = async () => {
        if (syncingRegistry) return;
        setSyncingRegistry(true);
        try {
            const res = await seoService.syncPages();
            const msg = `Registry synced (${res?.synced || 0} new pages discovered)`;
            setRegistrySyncInfo({ ok: true, message: msg, at: new Date().toISOString() });
            showToast(msg, "success");
            loadDashboard();
        } catch (err) {
            const msg = err?.message || "Registry sync failed";
            setRegistrySyncInfo({ ok: false, message: msg, at: new Date().toISOString() });
            showToast(msg, "error");
        } finally {
            setSyncingRegistry(false);
        }
    };

    const ov = dashboardData?.overview || {};
    const gsc = dashboardData?.searchConsole || {};
    const roleNorm = String(user?.role || "").trim().toUpperCase().replace(/[\s-]+/g, "_");
    const isSuperAdmin = roleNorm === "SUPER_ADMIN";
    const isExecutive = roleNorm === "SEO_EXECUTIVE";

    // Section 13: Accurate CTR = (Total Clicks / Total Impressions) * 100
    const gscClicks = Number(gsc.totalClicks || 0);
    const gscImpressions = Number(gsc.totalImpressions || 0);
    const accurateGscCtr = computeExactCtrPercent(gscClicks, gscImpressions);
    const latestGscDate = perfDaily.length > 0 ? String(perfDaily[perfDaily.length - 1].metric_date).slice(0, 10) : "Data unavailable";

    const totalPages = Number(ov.totalPages || 0);
    const optimizedPages = Number(ov.optimizedPages || 0);
    const optimizationPct = totalPages > 0 ? Math.round((optimizedPages / totalPages) * 100) : 0;
    const indexablePct = totalPages > 0 ? Math.round((Number(ov.indexedPages || 0) / totalPages) * 100) : 0;
    const totalTasks = Number(ov.totalTasks || 0);
    const completedTasks = Number(ov.completedTasks || 0);
    const taskCompletionPct = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;
    const healthCls = getHealthClassification(ov.avgHealthScore);

    // Derived operational models
    const workflowSegments = useMemo(() => computeWorkflowBreakdown(pages, ov), [pages, ov]);
    const moduleReadiness = useMemo(() => computeModuleReadiness(pages, mediaAssets), [pages, mediaAssets]);
    const priorityActions = useMemo(
        () => buildPriorityActions({ overview: ov, pages, tasks, audits, gsc }),
        [ov, pages, tasks, audits, gsc]
    );

    const locationReadiness = useMemo(() => {
        const list = computeLocationReadiness(pages, locationFilter);
        const q = locSearch.trim().toLowerCase();
        const filtered = q ? list.filter((l) => l.name.toLowerCase().includes(q)) : list;
        return [...filtered].sort((a, b) => {
            if (locSort === "most_pending") return b.remainingPages - a.remainingPages;
            if (locSort === "highest_completion") return b.completionPct - a.completionPct;
            return (a.avgHealth ?? 100) - (b.avgHealth ?? 100);
        });
    }, [pages, locationFilter, locSearch, locSort]);

    // Confirmed Google Indexing vs Internal Directives
    const confirmedGoogleIndexing = useMemo(() => {
        const confirmed = indexing.filter((r) => r.index_status && String(r.index_status).toLowerCase() !== "unknown");
        return {
            hasConfirmed: confirmed.length > 0,
            indexed: confirmed.filter((r) => ["indexed", "valid"].includes(String(r.index_status).toLowerCase())).length,
            notIndexed: confirmed.filter((r) => !["indexed", "valid"].includes(String(r.index_status).toLowerCase())).length,
            unknown: Math.max(0, totalPages - confirmed.length),
        };
    }, [indexing, totalPages]);

    // Health Breakdown (only real measurable metadata/indexability checks from registered pages)
    const healthBreakdown = useMemo(() => {
        if (pages.length === 0) return [];
        const total = pages.length;
        const withTitle = pages.filter((p) => String(p.meta_title || "").trim().length > 0).length;
        const withDesc = pages.filter((p) => String(p.meta_description || "").trim().length > 0).length;
        const indexable = pages.filter((p) => p.indexability === "index").length;
        const highHealth = pages.filter((p) => Number(p.health_score || 0) >= 80).length;
        const pct = (n) => Math.round((n / total) * 100);
        return [
            { label: "Meta Title Optimization", pct: pct(withTitle), affected: total - withTitle, href: "/seo/pages" },
            { label: "Meta Description Optimization", pct: pct(withDesc), affected: total - withDesc, href: "/seo/pages" },
            { label: "Indexability Directives", pct: pct(indexable), affected: total - indexable, href: "/seo/indexing" },
            { label: "Pages Meeting Good Health (80+)", pct: pct(highHealth), affected: total - highHealth, href: "/seo/pages" },
        ];
    }, [pages]);

    // Team productivity rows (role-aware)
    const teamRows = useMemo(() => {
        const base = teamPerf.length > 0 ? teamPerf : (dashboardData?.teamSummary || []);
        const list = isExecutive && user?.id
            ? base.filter((m) => String(m.id) === String(user.id))
            : base;
        return [...list].sort((a, b) => {
            if (teamSort === "assigned_desc") return Number(b.total_tasks || 0) - Number(a.total_tasks || 0);
            return Number(b.completed_tasks || 0) - Number(a.completed_tasks || 0);
        });
    }, [teamPerf, dashboardData, isExecutive, user, teamSort]);

    // Task breakdown
    const taskStats = useMemo(() => {
        const todayStr = new Date().toISOString().slice(0, 10);
        const byStatus = (st) => tasks.filter((t) => String(t.status || "").toLowerCase() === st).length;
        const overdueList = tasks.filter(
            (t) => t.due_date && String(t.due_date).slice(0, 10) < todayStr && !["completed", "published", "approved"].includes(String(t.status || "").toLowerCase())
        );
        const todayList = tasks.filter((t) => t.due_date && String(t.due_date).slice(0, 10) === todayStr);
        return {
            pending: byStatus("pending"),
            inProgress: byStatus("in_progress"),
            submitted: byStatus("submitted"),
            approved: byStatus("approved"),
            completed: byStatus("completed") + byStatus("published"),
            rejected: byStatus("rejected"),
            overdueList,
            todayList,
        };
    }, [tasks]);

    return (
        <SeoWorkspaceShell>
            <div className="seo-db-root">
                {/* ROW 1: Page Header & Controls */}
                <div className="seo-db-header">
                    <div>
                        <h1 className="seo-db-title">SEO Workspace Dashboard</h1>
                        <p className="seo-db-subtitle">
                            Monitor website SEO health, optimization progress, technical readiness and team performance in one place.
                        </p>
                        <div className="seo-db-status-strip">
                            <span className={`seo-db-pill ${gsc.connected ? "seo-db-pill--ok" : "seo-db-pill--warn"}`}>
                                {gsc.connected ? <CheckCircle2 size={13} /> : <AlertTriangle size={13} />}
                                {gsc.connected ? "GSC Connected" : "GSC Connection Required"}
                            </span>
                            <span className="seo-db-pill">
                                Registry Snapshot: {totalPages} pages
                            </span>
                            {gsc.lastSyncAt && (
                                <span className="seo-db-pill">
                                    Last GSC Sync: {new Date(gsc.lastSyncAt).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" })}
                                </span>
                            )}
                            {registrySyncInfo && (
                                <span className={`seo-db-pill ${registrySyncInfo.ok ? "seo-db-pill--ok" : "seo-db-pill--err"}`}>
                                    {registrySyncInfo.message}
                                </span>
                            )}
                        </div>
                    </div>

                    <div className="seo-db-controls">
                        <select
                            className="seo-db-select"
                            value={datePreset}
                            onChange={(e) => setDatePreset(e.target.value)}
                            aria-label="Historical metrics date range"
                            title="Applies to historical Search Console metrics"
                        >
                            <option value="today">Today</option>
                            <option value="7">Last 7 Days</option>
                            <option value="30">Last 30 Days</option>
                            <option value="90">Last 90 Days</option>
                            <option value="this_month">This Month</option>
                            <option value="last_month">Last Month</option>
                            <option value="custom">Custom Date Range</option>
                        </select>

                        {datePreset === "custom" && (
                            <>
                                <input type="date" className="seo-db-input" value={customStart} onChange={(e) => setCustomStart(e.target.value)} aria-label="Start date" />
                                <input type="date" className="seo-db-input" value={customEnd} onChange={(e) => setCustomEnd(e.target.value)} aria-label="End date" />
                            </>
                        )}

                        <select
                            className="seo-db-select"
                            value={locationFilter}
                            onChange={(e) => setLocationFilter(e.target.value)}
                            aria-label="Filter by Pune location"
                        >
                            <option value="all">All Pune</option>
                            <option value="east">East Pune</option>
                            <option value="west">West Pune</option>
                            {PUNE_DASHBOARD_LOCATIONS.map((loc) => (
                                <option key={loc} value={loc}>{loc}</option>
                            ))}
                        </select>

                        <button
                            type="button"
                            className="seo-db-btn seo-db-btn--primary"
                            onClick={handleSyncRegistry}
                            disabled={syncingRegistry}
                        >
                            <RefreshCw size={14} className={syncingRegistry ? "animate-spin" : ""} />
                            {syncingRegistry ? "Syncing..." : "Sync Registry"}
                        </button>
                    </div>
                </div>

                {mainError && (
                    <div className="seo-db-card" style={{ marginBottom: 16, borderColor: "#fecaca", background: "#fef2f2", color: "#b91c1c", flexDirection: "row", justifyContent: "space-between", alignItems: "center" }}>
                        <span><strong>Dashboard Error:</strong> {mainError}</span>
                        <button type="button" className="seo-db-btn seo-db-btn--sm" onClick={loadDashboard}>Retry</button>
                    </div>
                )}

                {/* ROW 2: 6 Primary KPI Cards */}
                <div className="seo-db-kpi-grid">
                    <Link href="/seo/pages" className="seo-db-kpi-card">
                        <div className="seo-db-kpi-head">
                            <span className="seo-db-kpi-label">Registered Public Pages</span>
                            <span className="seo-db-kpi-icon" style={{ background: "#eff6ff", color: "#2563eb" }}><Layers size={15} /></span>
                        </div>
                        <div className="seo-db-kpi-val">
                            {loadingMain && !dashboardData ? <div className="seo-db-skeleton" style={{ width: 64, height: 28 }} /> : totalPages}
                        </div>
                        <div className="seo-db-kpi-sub">{ov.totalProperties ?? 0} properties in inventory</div>
                    </Link>

                    <Link href="/seo/pages" className="seo-db-kpi-card">
                        <div className="seo-db-kpi-head">
                            <span className="seo-db-kpi-label">Overall SEO Health</span>
                            <span className="seo-db-kpi-icon" style={{ background: `${healthCls.color}18`, color: healthCls.color }}><Gauge size={15} /></span>
                        </div>
                        <div className="seo-db-kpi-val">
                            {loadingMain && !dashboardData ? <div className="seo-db-skeleton" style={{ width: 78, height: 28 }} /> : `${ov.avgHealthScore ?? 0}/100`}
                        </div>
                        <div className="seo-db-kpi-sub">Status: <strong>{healthCls.label}</strong></div>
                    </Link>

                    <Link href="/seo/indexing" className="seo-db-kpi-card">
                        <div className="seo-db-kpi-head">
                            <span className="seo-db-kpi-label">Indexable Pages</span>
                            <span className="seo-db-kpi-icon" style={{ background: "#f0fdf4", color: "#16a34a" }}><Globe size={15} /></span>
                        </div>
                        <div className="seo-db-kpi-val">
                            {loadingMain && !dashboardData ? <div className="seo-db-skeleton" style={{ width: 64, height: 28 }} /> : (ov.indexedPages ?? 0)}
                        </div>
                        <div className="seo-db-kpi-sub">{indexablePct}% indexable · {ov.nonIndexedPages ?? 0} noindex</div>
                    </Link>

                    <Link href="/seo/pages" className="seo-db-kpi-card">
                        <div className="seo-db-kpi-head">
                            <span className="seo-db-kpi-label">Optimized Pages</span>
                            <span className="seo-db-kpi-icon" style={{ background: "#faf5ff", color: "#9333ea" }}><FileCheck2 size={15} /></span>
                        </div>
                        <div className="seo-db-kpi-val">
                            {loadingMain && !dashboardData ? <div className="seo-db-skeleton" style={{ width: 64, height: 28 }} /> : optimizedPages}
                        </div>
                        <div className="seo-db-kpi-sub">{optimizationPct}% complete · {Math.max(0, totalPages - optimizedPages)} remaining</div>
                    </Link>

                    <Link href="/seo/audits" className="seo-db-kpi-card">
                        <div className="seo-db-kpi-head">
                            <span className="seo-db-kpi-label">Critical Technical Issues</span>
                            <span className="seo-db-kpi-icon" style={{ background: (ov.criticalIssues ?? 0) > 0 ? "#fef2f2" : "#f0fdf4", color: (ov.criticalIssues ?? 0) > 0 ? "#dc2626" : "#16a34a" }}>
                                <ShieldAlert size={15} />
                            </span>
                        </div>
                        <div className="seo-db-kpi-val" style={{ color: (ov.criticalIssues ?? 0) > 0 ? "#dc2626" : "#16a34a" }}>
                            {loadingMain && !dashboardData ? <div className="seo-db-skeleton" style={{ width: 54, height: 28 }} /> : (ov.criticalIssues ?? 0)}
                        </div>
                        <div className="seo-db-kpi-sub">
                            {(ov.criticalIssues ?? 0) > 0 ? "Immediate technical fix needed" : "Zero open critical issues"}
                        </div>
                    </Link>

                    <Link href="/seo/tasks" className="seo-db-kpi-card">
                        <div className="seo-db-kpi-head">
                            <span className="seo-db-kpi-label">Task Completion</span>
                            <span className="seo-db-kpi-icon" style={{ background: "#fffbeb", color: "#d97706" }}><ListChecks size={15} /></span>
                        </div>
                        <div className="seo-db-kpi-val">
                            {loadingMain && !dashboardData ? <div className="seo-db-skeleton" style={{ width: 70, height: 28 }} /> : `${completedTasks}/${totalTasks}`}
                        </div>
                        <div className="seo-db-kpi-sub" style={{ color: (ov.overdueTasks ?? 0) > 0 ? "#dc2626" : "#64748b" }}>
                            {taskCompletionPct}% done · {ov.overdueTasks ?? 0} overdue · {ov.pendingApprovals ?? 0} approvals
                        </div>
                    </Link>
                </div>

                {/* ROW 3: SEO Operations Overview */}
                <div className="seo-db-grid-12">
                    <div className="seo-db-card seo-db-col-4">
                        <div className="seo-db-card-header">
                            <div>
                                <h2 className="seo-db-card-title">Overall SEO Health</h2>
                                <p className="seo-db-card-sub">Existing scoring engine average</p>
                            </div>
                        </div>
                        <HealthGauge score={ov.avgHealthScore} evaluatedPages={totalPages} lastSyncAt={gsc.lastSyncAt} />
                    </div>

                    <div className="seo-db-card seo-db-col-4">
                        <div className="seo-db-card-header">
                            <div>
                                <h2 className="seo-db-card-title">Optimization Progress</h2>
                                <p className="seo-db-card-sub">Mutually exclusive workflow statuses</p>
                            </div>
                        </div>
                        <OptimizationDonut segments={workflowSegments} totalPages={totalPages} />
                    </div>

                    <div className="seo-db-card seo-db-col-4">
                        <div className="seo-db-card-header">
                            <div>
                                <h2 className="seo-db-card-title">Priority Action Centre</h2>
                                <p className="seo-db-card-sub">Highest-impact next actions</p>
                            </div>
                            <span className="seo-db-badge seo-db-badge--blue">{priorityActions.length} items</span>
                        </div>
                        {priorityActions.length === 0 ? (
                            <div style={{ fontSize: 13, color: "#16a34a", padding: "16px 0" }}>
                                No urgent actions detected right now.
                            </div>
                        ) : (
                            <div style={{ display: "grid", gap: 10 }}>
                                {priorityActions.slice(0, 4).map((act) => (
                                    <Link
                                        key={act.id}
                                        href={act.href}
                                        style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 10, paddingBottom: 8, borderBottom: "1px solid #f1f5f9", textDecoration: "none", color: "inherit" }}
                                    >
                                        <div style={{ minWidth: 0 }}>
                                            <div style={{ fontSize: 13, fontWeight: 600, color: "#0f172a" }}>{act.title}</div>
                                            <div style={{ fontSize: 11.5, color: "#64748b", marginTop: 2 }}>{act.description}</div>
                                        </div>
                                        <div style={{ display: "flex", flexDirection: "column", alignItems: "flex-end", gap: 3, flexShrink: 0 }}>
                                            <span className={`seo-db-badge ${act.priority === "Critical" ? "seo-db-badge--red" : act.priority === "High" ? "seo-db-badge--amber" : "seo-db-badge--blue"}`}>
                                                {act.priority}
                                            </span>
                                            <span style={{ fontSize: 11.5, fontWeight: 700, color: "#0f172a" }}>{act.count}</span>
                                        </div>
                                    </Link>
                                ))}
                            </div>
                        )}
                    </div>
                </div>

                {/* ROW 4: Google Search Console Overview (8) & Indexability Overview (4) */}
                <div className="seo-db-grid-12">
                    <div className="seo-db-card seo-db-col-8">
                        <div className="seo-db-card-header">
                            <div>
                                <h2 className="seo-db-card-title">Google Search Console Overview ({effectiveDays} Days)</h2>
                                <p className="seo-db-card-sub">
                                    Latest GSC data: {latestGscDate} · Aggregate CTR computed as (Clicks / Impressions) × 100
                                </p>
                            </div>
                            <Link href="/seo/analytics" className="seo-db-btn seo-db-btn--sm">
                                View Full Analytics <ArrowUpRight size={13} />
                            </Link>
                        </div>

                        {!gsc.connected ? (
                            <div style={{ padding: "18px 0", fontSize: 13.5, color: "#64748b" }}>
                                Google Search Console is not connected. Configure it in{" "}
                                <Link href="/seo/settings" style={{ color: "#2563eb", fontWeight: 600 }}>SEO Settings</Link>.
                            </div>
                        ) : (
                            <>
                                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(120px, 1fr))", gap: 12, marginBottom: 14 }}>
                                    <div>
                                        <div className="seo-db-kpi-label">Organic Clicks</div>
                                        <div style={{ fontSize: 22, fontWeight: 700, color: "#2563eb" }}>{gscClicks.toLocaleString()}</div>
                                    </div>
                                    <div>
                                        <div className="seo-db-kpi-label">Impressions</div>
                                        <div style={{ fontSize: 22, fontWeight: 700, color: "#9333ea" }}>{gscImpressions.toLocaleString()}</div>
                                    </div>
                                    <div>
                                        <div className="seo-db-kpi-label">Average CTR</div>
                                        <div style={{ fontSize: 22, fontWeight: 700, color: "#16a34a" }}>
                                            {accurateGscCtr !== null ? `${accurateGscCtr.toFixed(2)}%` : "Data unavailable"}
                                        </div>
                                    </div>
                                    <div>
                                        <div className="seo-db-kpi-label">Avg Position</div>
                                        <div style={{ fontSize: 22, fontWeight: 700, color: "#ea580c" }}>
                                            {Number(gsc.avgPosition) > 0 ? Number(gsc.avgPosition).toFixed(1) : "Data unavailable"}
                                        </div>
                                    </div>
                                </div>
                                <GscMiniTrendChart daily={perfDaily} />
                            </>
                        )}
                    </div>

                    <div className="seo-db-card seo-db-col-4">
                        <div className="seo-db-card-header">
                            <div>
                                <h2 className="seo-db-card-title">Indexability &amp; Indexing</h2>
                                <p className="seo-db-card-sub">Directives vs confirmed Google status</p>
                            </div>
                            <Link href="/seo/indexing" className="seo-db-btn seo-db-btn--sm">Inspect</Link>
                        </div>

                        <div style={{ marginBottom: 16 }}>
                            <div style={{ fontSize: 12.5, fontWeight: 700, color: "#0f172a", marginBottom: 6 }}>
                                Internal Indexability Directives
                            </div>
                            <div className="seo-db-progress-track" style={{ marginBottom: 6 }}>
                                <div className="seo-db-progress-fill" style={{ width: `${indexablePct}%`, background: "#16a34a" }} />
                            </div>
                            <div style={{ fontSize: 12, color: "#64748b" }}>
                                <strong>{ov.indexedPages ?? 0}</strong> indexable ({indexablePct}%) · <strong>{ov.nonIndexedPages ?? 0}</strong> noindex
                            </div>
                        </div>

                        <div style={{ paddingTop: 12, borderTop: "1px solid #f1f5f9" }}>
                            <div style={{ fontSize: 12.5, fontWeight: 700, color: "#0f172a", marginBottom: 6 }}>
                                Confirmed Google Indexing
                            </div>
                            {!confirmedGoogleIndexing.hasConfirmed ? (
                                <div style={{ fontSize: 12.5, color: "#64748b", background: "#f8fafc", padding: 10, borderRadius: 8, border: "1px solid #e2e8f0" }}>
                                    <strong>Google indexing data unavailable</strong> — internal indexability directives do not confirm Google index status.
                                </div>
                            ) : (
                                <div style={{ display: "grid", gap: 6, fontSize: 12.5 }}>
                                    <div>Confirmed Indexed: <strong style={{ color: "#16a34a" }}>{confirmedGoogleIndexing.indexed}</strong></div>
                                    <div>Not Indexed: <strong style={{ color: "#dc2626" }}>{confirmedGoogleIndexing.notIndexed}</strong></div>
                                    <div>Unknown / Uninspected: <strong>{confirmedGoogleIndexing.unknown}</strong></div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>

                {/* ROW 5: Module-Wise SEO Readiness (6) & SEO Health Breakdown (6) */}
                <div className="seo-db-grid-12">
                    <div className="seo-db-card seo-db-col-6">
                        <div className="seo-db-card-header">
                            <div>
                                <h2 className="seo-db-card-title">SEO Performance by Module</h2>
                                <p className="seo-db-card-sub">Ordered by lowest completion first</p>
                            </div>
                        </div>
                        {loadingSecondary && pages.length === 0 ? (
                            <div className="seo-db-skeleton" style={{ height: 180 }} />
                        ) : (
                            <div style={{ display: "grid", gap: 12 }}>
                                {moduleReadiness.map((m) => (
                                    <div key={m.key} style={{ display: "grid", gap: 5 }}>
                                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 13 }}>
                                            <span style={{ fontWeight: 600 }}>{m.label}</span>
                                            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                                                <span style={{ fontSize: 12, color: "#64748b" }}>
                                                    {m.optimized}/{m.total} {m.unit} ({m.completionPct}%)
                                                    {m.avgHealth !== null ? ` · Health ${m.avgHealth}` : ""}
                                                </span>
                                                {hasPermission(m.perm) && (
                                                    <Link href={m.href} className="seo-db-btn seo-db-btn--sm">View</Link>
                                                )}
                                            </div>
                                        </div>
                                        <div className="seo-db-progress-track">
                                            {(() => {
                                                const barVal = m.completionPct > 0 ? m.completionPct : (m.avgHealth ?? 0);
                                                const barColor =
                                                    barVal >= 80 ? "#16a34a" : barVal >= 50 ? "#2563eb" : barVal > 0 ? "#d97706" : "#e2e8f0";
                                                return (
                                                    <div
                                                        className="seo-db-progress-fill"
                                                        style={{
                                                            width: `${Math.max(0, Math.min(100, barVal))}%`,
                                                            background: barColor,
                                                        }}
                                                    />
                                                );
                                            })()}
                                        </div>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>

                    <div className="seo-db-card seo-db-col-6">
                        <div className="seo-db-card-header">
                            <div>
                                <h2 className="seo-db-card-title">SEO Health Breakdown</h2>
                                <p className="seo-db-card-sub">Measured compliance across registered pages</p>
                            </div>
                        </div>
                        {healthBreakdown.length === 0 ? (
                            <div style={{ fontSize: 13, color: "#64748b" }}>
                                Detailed category breakdown unavailable until pages are registered.
                            </div>
                        ) : (
                            <div style={{ display: "grid", gap: 12 }}>
                                {healthBreakdown.map((b) => (
                                    <div key={b.label} style={{ display: "grid", gap: 5 }}>
                                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", fontSize: 13 }}>
                                            <span style={{ fontWeight: 600 }}>{b.label}</span>
                                            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                                                <span style={{ fontSize: 12, color: "#64748b" }}>
                                                    {b.pct}% ({b.affected} affected)
                                                </span>
                                                <Link href={b.href} className="seo-db-btn seo-db-btn--sm">Fix</Link>
                                            </div>
                                        </div>
                                        <div className="seo-db-progress-track">
                                            <div
                                                className="seo-db-progress-fill"
                                                style={{
                                                    width: `${b.pct}%`,
                                                    background: b.pct >= 80 ? "#16a34a" : b.pct >= 50 ? "#d97706" : "#dc2626",
                                                }}
                                            />
                                        </div>
                                    </div>
                                ))}
                                <div style={{ fontSize: 11.5, color: "#64748b", paddingTop: 4 }}>
                                    Note: Sub-scores for H1, ALT, schema, and canonicals require per-category audit breakdown API support.
                                </div>
                            </div>
                        )}
                    </div>
                </div>

                {/* ROW 6: Task Management Overview (6) & Team Productivity (6) — Super Admin Only */}
                {isSuperAdmin && (
                <div className="seo-db-grid-12">
                    <div className="seo-db-card seo-db-col-6">
                        <div className="seo-db-card-header">
                            <div>
                                <h2 className="seo-db-card-title">SEO Task Management</h2>
                                <p className="seo-db-card-sub">{isExecutive ? "Your assigned SEO tasks" : "Team task pipeline & deadlines"}</p>
                            </div>
                            <div style={{ display: "flex", gap: 6 }}>
                                <Link href="/seo/tasks" className="seo-db-btn seo-db-btn--sm">View Tasks</Link>
                                {hasPermission("seo.pages.approve") && (
                                    <Link href="/seo/approvals" className="seo-db-btn seo-db-btn--sm">Approvals ({ov.pendingApprovals ?? 0})</Link>
                                )}
                            </div>
                        </div>

                        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 12 }}>
                            <span className="seo-db-badge seo-db-badge--slate">Pending: {taskStats.pending}</span>
                            <span className="seo-db-badge seo-db-badge--amber">In Progress: {taskStats.inProgress}</span>
                            <span className="seo-db-badge seo-db-badge--blue">Submitted: {taskStats.submitted}</span>
                            <span className="seo-db-badge seo-db-badge--green">Completed: {completedTasks}</span>
                            <span className="seo-db-badge seo-db-badge--red">Overdue: {ov.overdueTasks ?? taskStats.overdueList.length}</span>
                        </div>

                        <div className="seo-db-progress-track" style={{ marginBottom: 14 }}>
                            <div className="seo-db-progress-fill" style={{ width: `${taskCompletionPct}%`, background: "#2563eb" }} />
                        </div>

                        {tasks.length === 0 ? (
                            <div style={{ fontSize: 13, color: "#64748b" }}>No SEO tasks assigned yet.</div>
                        ) : (
                            <div className="seo-db-table-wrap">
                                <table className="seo-db-table">
                                    <thead>
                                        <tr><th>Task</th><th>Priority</th><th>Due Date</th><th>Status</th></tr>
                                    </thead>
                                    <tbody>
                                        {tasks.slice(0, 5).map((t) => (
                                            <tr key={t.id}>
                                                <td style={{ fontWeight: 500 }}>{t.title}</td>
                                                <td><span className="seo-db-badge seo-db-badge--slate">{t.priority || "medium"}</span></td>
                                                <td style={{ whiteSpace: "nowrap" }}>{t.due_date ? String(t.due_date).slice(0, 10) : "—"}</td>
                                                <td><span className="seo-db-badge seo-db-badge--blue">{t.status || "pending"}</span></td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>

                    <div className="seo-db-card seo-db-col-6">
                        <div className="seo-db-card-header">
                            <div>
                                <h2 className="seo-db-card-title">SEO Team Productivity</h2>
                                <p className="seo-db-card-sub">{isExecutive ? "Personal task completion" : "Active SEO Managers & Executives"}</p>
                            </div>
                            <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                                <select className="seo-db-select" style={{ height: 30, fontSize: 12 }} value={teamSort} onChange={(e) => setTeamSort(e.target.value)}>
                                    <option value="completed_desc">Most Completed</option>
                                    <option value="assigned_desc">Most Assigned</option>
                                </select>
                                {hasPermission("seo.team.manage") && (
                                    <Link href="/seo/team" className="seo-db-btn seo-db-btn--sm"><Users size={13} /> Team</Link>
                                )}
                            </div>
                        </div>

                        {teamRows.length === 0 ? (
                            <div style={{ padding: "18px 12px", textAlign: "center", color: "#64748b", fontSize: 13, background: "#f8fafc", borderRadius: 10 }}>
                                <strong>No SEO team members configured</strong>
                                <div style={{ marginTop: 4 }}>Team productivity will appear here once authorized SEO team members are added.</div>
                            </div>
                        ) : (
                            <div className="seo-db-table-wrap">
                                <table className="seo-db-table">
                                    <thead>
                                        <tr><th>Member</th><th>Role</th><th>Tasks</th><th>Completion</th><th>Target/Day</th></tr>
                                    </thead>
                                    <tbody>
                                        {teamRows.slice(0, 6).map((m) => {
                                            const tot = Number(m.total_tasks || 0);
                                            const comp = Number(m.completed_tasks || 0);
                                            const rate = tot > 0 ? Math.round((comp / tot) * 100) : 0;
                                            return (
                                                <tr key={m.id}>
                                                    <td style={{ fontWeight: 600 }}>{m.name}</td>
                                                    <td><span className="seo-db-badge seo-db-badge--blue">{String(m.role || "").replace("_", " ")}</span></td>
                                                    <td>{comp}/{tot}</td>
                                                    <td style={{ minWidth: 100 }}>
                                                        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                                                            <div className="seo-db-progress-track" style={{ height: 6 }}>
                                                                <div className="seo-db-progress-fill" style={{ width: `${rate}%`, background: "#16a34a" }} />
                                                            </div>
                                                            <span style={{ fontSize: 11.5 }}>{rate}%</span>
                                                        </div>
                                                    </td>
                                                    <td>{m.daily_target ?? "—"}</td>
                                                </tr>
                                            );
                                        })}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>
                </div>
                )}

                {/* ROW 7: Technical SEO Monitoring (6) & Location SEO Readiness (6) */}
                <div className="seo-db-grid-12">
                    <div className="seo-db-card seo-db-col-6">
                        <div className="seo-db-card-header">
                            <div>
                                <h2 className="seo-db-card-title">Technical SEO Monitoring</h2>
                                <p className="seo-db-card-sub">Open issues from completed SEO audits</p>
                            </div>
                            <Link href="/seo/audits" className="seo-db-btn seo-db-btn--sm"><Wrench size={13} /> Audits</Link>
                        </div>

                        {audits.length === 0 ? (
                            <div style={{ padding: "18px 12px", textAlign: "center", color: "#64748b", fontSize: 13, background: "#f8fafc", borderRadius: 10 }}>
                                Technical audit data not checked yet. Run an audit in <strong>Technical Audits</strong> to inspect issues.
                            </div>
                        ) : (
                            <div className="seo-db-table-wrap">
                                <table className="seo-db-table">
                                    <thead>
                                        <tr><th>Issue</th><th>Severity</th><th>Status</th><th>Page</th></tr>
                                    </thead>
                                    <tbody>
                                        {audits.slice(0, 6).map((a) => (
                                            <tr key={a.id}>
                                                <td style={{ fontWeight: 500 }}>{a.issue_type || a.title || "Technical Issue"}</td>
                                                <td>
                                                    <span className={`seo-db-badge ${a.severity === "critical" ? "seo-db-badge--red" : a.severity === "high" ? "seo-db-badge--amber" : "seo-db-badge--blue"}`}>
                                                        {a.severity || "medium"}
                                                    </span>
                                                </td>
                                                <td>{a.resolution_status || "open"}</td>
                                                <td><code>{a.url || "—"}</code></td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>

                    <div className="seo-db-card seo-db-col-6">
                        <div className="seo-db-card-header">
                            <div>
                                <h2 className="seo-db-card-title">Location SEO Readiness</h2>
                                <p className="seo-db-card-sub">Pune property-market SEO readiness (not visitor geo)</p>
                            </div>
                            <Link href="/seo/locations" className="seo-db-btn seo-db-btn--sm"><MapPin size={13} /> Locations</Link>
                        </div>

                        <div style={{ display: "flex", gap: 8, marginBottom: 12, flexWrap: "wrap" }}>
                            <input
                                className="seo-db-input"
                                style={{ flex: 1, minWidth: 150, height: 32 }}
                                placeholder="Search Pune locality..."
                                value={locSearch}
                                onChange={(e) => setLocSearch(e.target.value)}
                            />
                            <select className="seo-db-select" style={{ height: 32, fontSize: 12 }} value={locSort} onChange={(e) => setLocSort(e.target.value)}>
                                <option value="lowest_health">Lowest SEO Health</option>
                                <option value="most_pending">Most Pending Pages</option>
                                <option value="highest_completion">Highest Completion</option>
                            </select>
                        </div>

                        {locationReadiness.length === 0 ? (
                            <div style={{ fontSize: 13, color: "#64748b" }}>No matching Pune locality pages registered yet.</div>
                        ) : (
                            <div className="seo-db-table-wrap">
                                <table className="seo-db-table">
                                    <thead>
                                        <tr><th>Locality</th><th>Pages</th><th>Optimized</th><th>Health</th><th>Completion</th></tr>
                                    </thead>
                                    <tbody>
                                        {locationReadiness.slice(0, 6).map((l) => (
                                            <tr key={l.name}>
                                                <td style={{ fontWeight: 600 }}>{l.name}</td>
                                                <td>{l.totalPages}</td>
                                                <td>{l.optimizedPages}</td>
                                                <td>{l.avgHealth !== null ? `${l.avgHealth}/100` : "—"}</td>
                                                <td>{l.completionPct}%</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>
                </div>

                {/* ROW 8: Recent SEO Activity Timeline (12) — Super Admin Only */}
                {isSuperAdmin && (
                <div className="seo-db-grid-12">
                    <div className="seo-db-card seo-db-col-12">
                        <div className="seo-db-card-header">
                            <div>
                                <h2 className="seo-db-card-title">Recent SEO Activity Timeline</h2>
                                <p className="seo-db-card-sub">Latest recorded workspace actions</p>
                            </div>
                            {hasPermission("seo.activity.view") && (
                                <Link href="/seo/activity" className="seo-db-btn seo-db-btn--sm">View Full Log</Link>
                            )}
                        </div>

                        {activity.length === 0 ? (
                            <div style={{ fontSize: 13, color: "#64748b" }}>No recent SEO activity logs recorded yet.</div>
                        ) : (
                            <div style={{ display: "grid", gap: 10 }}>
                                {activity.slice(0, 6).map((item, idx) => (
                                    <div key={item.id || idx} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, paddingBottom: 8, borderBottom: "1px solid #f1f5f9", fontSize: 13 }}>
                                        <div style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0 }}>
                                            <Clock size={14} color="#64748b" style={{ flexShrink: 0 }} />
                                            <div style={{ minWidth: 0 }}>
                                                <strong>{item.action || "SEO Update"}</strong>
                                                {item.resource_type && <span style={{ color: "#64748b" }}> · {item.resource_type}</span>}
                                                {item.user_email && <span style={{ color: "#64748b" }}> by {item.user_email}</span>}
                                            </div>
                                        </div>
                                        <span style={{ fontSize: 12, color: "#64748b", whiteSpace: "nowrap" }}>
                                            {item.created_at ? new Date(item.created_at).toLocaleString("en-IN", { dateStyle: "medium", timeStyle: "short" }) : ""}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        )}
                    </div>
                </div>
                )}
            </div>
        </SeoWorkspaceShell>
    );
}
