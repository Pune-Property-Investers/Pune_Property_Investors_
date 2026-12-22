"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { RefreshCw, AlertTriangle, CheckCircle2, Globe, Key, Users } from "lucide-react";
import SeoWorkspaceShell from "../../../components/seo/SeoWorkspaceShell";
import { seoService } from "../../../services/seo.service";
import { useToast } from "../../../context/ToastContext";

export default function SeoDashboardPage() {
    const { showToast } = useToast();
    const [data, setData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [days, setDays] = useState(30);
    const [region, setRegion] = useState("all");

    async function load() {
        setLoading(true);
        try {
            const res = await seoService.getDashboard({ days, region });
            setData(res);
        } catch (err) {
            showToast(err.message || "Failed to load SEO dashboard", "error");
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        load();
    }, [days, region]);

    const handleSync = async () => {
        try {
            const res = await seoService.syncPages();
            showToast(`Registry synced (${res?.synced || 0} new pages discovered)`, "success");
            load();
        } catch (err) {
            showToast(err.message || "Sync failed", "error");
        }
    };

    const ov = data?.overview || {};
    const gsc = data?.searchConsole || {};

    return (
        <SeoWorkspaceShell>
            <div className="seo-page-header">
                <div>
                    <h1 className="seo-page-title">SEO Workspace Dashboard</h1>
                    <p className="seo-page-subtitle">
                        Live inventory SEO readiness, indexing status, and Search Console metrics.
                    </p>
                </div>

                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                    <select className="seo-select" style={{ width: 145 }} value={days} onChange={(e) => setDays(Number(e.target.value))}>
                        <option value={7}>Last 7 days</option>
                        <option value={30}>Last 30 days</option>
                        <option value={90}>Last 90 days</option>
                    </select>
                    <select className="seo-select" style={{ width: 155 }} value={region} onChange={(e) => setRegion(e.target.value)}>
                        <option value="all">All Pune</option>
                        <option value="east">East Pune</option>
                        <option value="west">West Pune</option>
                    </select>
                    <button type="button" className="seo-btn seo-btn--primary" onClick={handleSync}>
                        <RefreshCw size={15} /> Sync Registry
                    </button>
                </div>
            </div>

            {loading ? (
                <div className="seo-card">Loading live SEO telemetry...</div>
            ) : (
                <>
                    <div className="seo-kpi-grid">
                        <div className="seo-card">
                            <div className="seo-kpi-label">Registered Public Pages</div>
                            <div className="seo-kpi-value">{ov.totalPages ?? 0}</div>
                            <div style={{ fontSize: 12, color: "#64748b", marginTop: 4 }}>
                                {ov.totalProperties ?? 0} properties • {ov.optimizedPages ?? 0} optimized
                            </div>
                        </div>

                        <div className="seo-card">
                            <div className="seo-kpi-label">Internal SEO Health Avg</div>
                            <div className="seo-kpi-value">{ov.avgHealthScore ?? 0}/100</div>
                            <div style={{ fontSize: 12, color: "#64748b", marginTop: 4 }}>
                                {ov.pendingPages ?? 0} pending • {ov.inProgressPages ?? 0} in progress
                            </div>
                        </div>

                        <div className="seo-card">
                            <div className="seo-kpi-label">Indexability Directives</div>
                            <div className="seo-kpi-value">{ov.indexedPages ?? 0}</div>
                            <div style={{ fontSize: 12, color: "#64748b", marginTop: 4 }}>
                                {ov.nonIndexedPages ?? 0} marked noindex
                            </div>
                        </div>

                        <div className="seo-card">
                            <div className="seo-kpi-label">Critical Technical Issues</div>
                            <div className="seo-kpi-value" style={{ color: ov.criticalIssues > 0 ? "#dc2626" : "#16a34a" }}>
                                {ov.criticalIssues ?? 0}
                            </div>
                            <div style={{ fontSize: 12, color: "#64748b", marginTop: 4 }}>
                                {ov.pendingApprovals ?? 0} awaiting approval
                            </div>
                        </div>

                        <div className="seo-card">
                            <div className="seo-kpi-label">Task Completion</div>
                            <div className="seo-kpi-value">
                                {ov.completedTasks ?? 0}/{ov.totalTasks ?? 0}
                            </div>
                            <div style={{ fontSize: 12, color: ov.overdueTasks > 0 ? "#dc2626" : "#64748b", marginTop: 4 }}>
                                {ov.overdueTasks ?? 0} overdue tasks
                            </div>
                        </div>
                    </div>

                    {region !== "all" && (
                        <div className="seo-card" style={{ marginBottom: 16 }}>
                            <strong>{region === "east" ? "East Pune" : "West Pune"} Filter:</strong>{" "}
                            {ov.regionMatchingPages ?? 0} registered SEO pages match this region.
                        </div>
                    )}

                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(340px, 1fr))", gap: 18 }}>
                        <div className="seo-card">
                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
                                <h3 style={{ margin: 0, fontSize: 16 }}>Google Search Console</h3>
                                <span className={`seo-badge ${gsc.connected ? "seo-badge--success" : "seo-badge--warning"}`}>
                                    {gsc.connected ? "Connected" : "Connection Required"}
                                </span>
                            </div>
                            {!gsc.connected ? (
                                <div style={{ fontSize: 13.5, color: "#64748b" }}>
                                    <p style={{ marginTop: 0 }}>
                                        Google Search Console is not connected yet. Connect your verified property in{" "}
                                        <Link href="/seo/settings" style={{ color: "#2563eb", fontWeight: 600 }}>SEO Settings</Link>{" "}
                                        to display real organic clicks, impressions, CTR, and average search position.
                                    </p>
                                </div>
                            ) : (
                                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                                    <div><div className="seo-kpi-label">Organic Clicks</div><div style={{ fontSize: 20, fontWeight: 700 }}>{gsc.totalClicks}</div></div>
                                    <div><div className="seo-kpi-label">Impressions</div><div style={{ fontSize: 20, fontWeight: 700 }}>{gsc.totalImpressions}</div></div>
                                    <div><div className="seo-kpi-label">Avg Position</div><div style={{ fontSize: 20, fontWeight: 700 }}>{gsc.avgPosition}</div></div>
                                    <div><div className="seo-kpi-label">Avg CTR</div><div style={{ fontSize: 20, fontWeight: 700 }}>{(Number(gsc.avgCtr || 0) * 100).toFixed(2)}%</div></div>
                                </div>
                            )}
                        </div>

                        <div className="seo-card">
                            <h3 style={{ margin: "0 0 12px", fontSize: 16 }}>SEO Team Activity</h3>
                            {(data?.teamSummary || []).length === 0 ? (
                                <p style={{ fontSize: 13.5, color: "#64748b", margin: 0 }}>
                                    No SEO Managers or Executives created yet. Add team members in Admin → SEO Team Management.
                                </p>
                            ) : (
                                <div className="seo-table-wrap">
                                    <table className="seo-table">
                                        <thead><tr><th>Member</th><th>Role</th><th>Tasks</th><th>Target/Day</th></tr></thead>
                                        <tbody>
                                            {data.teamSummary.map((m) => (
                                                <tr key={m.id}>
                                                    <td><strong>{m.name}</strong></td>
                                                    <td><span className="seo-badge seo-badge--info">{m.role.replace("_", " ")}</span></td>
                                                    <td>{m.completed_tasks}/{m.total_tasks}</td>
                                                    <td>{m.daily_target}</td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                        </div>
                    </div>
                </>
            )}
        </SeoWorkspaceShell>
    );
}
