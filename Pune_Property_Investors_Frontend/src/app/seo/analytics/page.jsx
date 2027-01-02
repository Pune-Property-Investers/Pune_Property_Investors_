"use client";

import { useEffect, useState } from "react";
import { Download, RefreshCw } from "lucide-react";
import SeoWorkspaceShell from "../../../components/seo/SeoWorkspaceShell";
import { seoService } from "../../../services/seo.service";
import { useSeoAuth } from "../../../context/SeoAuthContext";
import { useToast } from "../../../context/ToastContext";

export default function SeoAnalyticsPage() {
    const { hasPermission } = useSeoAuth();
    const { showToast } = useToast();
    const [days, setDays] = useState(30);
    const [perf, setPerf] = useState(null);
    const [leads, setLeads] = useState(null);
    const [syncing, setSyncing] = useState(false);
    const [syncStatus, setSyncStatus] = useState(null);

    async function load() {
        try {
            const [p, l] = await Promise.all([
                seoService.getPerformance(days),
                hasPermission("seo.leads_aggregate.view") ? seoService.getLeadsReport(days) : Promise.resolve(null),
            ]);
            setPerf(p);
            setLeads(l);
        } catch (err) {
            showToast(err.message || "Failed to load analytics", "error");
        }
    }

    useEffect(() => { load(); }, [days]);

    const handleSyncGsc = async () => {
        setSyncing(true);
        setSyncStatus(null);
        try {
            const res = await seoService.syncGsc();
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
                        ? `Synced ${count} GSC rows successfully.`
                        : "Connected to Google Search Console, but Google returned 0 search rows for the last 28 days (new properties take 24–48h after verification, or confirm the Site URL in SEO Settings matches GSC).";
                setSyncStatus({ type: count > 0 ? "success" : "info", message: msg });
                showToast(count > 0 ? `Synced ${count} GSC rows` : "GSC connected — 0 rows returned", count > 0 ? "success" : "info");
            }
            load();
        } catch (err) {
            const msg = err.message || "GSC sync failed";
            setSyncStatus({ type: "error", message: msg });
            showToast(msg, "error");
        } finally {
            setSyncing(false);
        }
    };

    const exportReport = () => {
        const rows = (perf?.pages || []).map((p) => [p.url, p.clicks, p.impressions, p.ctr, p.position]);
        const csv = [["URL", "Clicks", "Impressions", "CTR", "Avg Position"], ...rows]
            .map((r) => r.map((c) => `"${String(c)}"`).join(","))
            .join("\n");
        const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
        const a = document.createElement("a");
        a.href = URL.createObjectURL(blob);
        a.download = `ppi-seo-performance-${days}d.csv`;
        a.click();
    };

    const gscIntegration = (perf?.integrations || []).find((i) => i.provider === "gsc");
    const gscConnected = Boolean(gscIntegration?.isConnected);
    const activeError = syncStatus?.type === "error" ? syncStatus.message : gscIntegration?.lastError;

    return (
        <SeoWorkspaceShell>
            <div className="seo-page-header">
                <div>
                    <h1 className="seo-page-title">Analytics, Search Console &amp; Organic Lead Reports</h1>
                    <p className="seo-page-subtitle">Real Search Console performance and aggregated CRM enquiry counts (no PII exposed).</p>
                </div>
                <div style={{ display: "flex", gap: 8 }}>
                    <select className="seo-select" style={{ width: 140 }} value={days} onChange={(e) => setDays(Number(e.target.value))}>
                        <option value={7}>Last 7 days</option>
                        <option value={30}>Last 30 days</option>
                        <option value={90}>Last 90 days</option>
                    </select>
                    {hasPermission("seo.integrations.manage") && (
                        <button type="button" className="seo-btn seo-btn--outline" onClick={handleSyncGsc} disabled={syncing}>
                            <RefreshCw size={15} /> {syncing ? "Syncing..." : "Sync GSC"}
                        </button>
                    )}
                    <button type="button" className="seo-btn seo-btn--primary" onClick={exportReport}>
                        <Download size={15} /> Export CSV
                    </button>
                </div>
            </div>

            {!gscConnected && (
                <div className="seo-card" style={{ marginBottom: 18, borderColor: "#fde68a", background: "#fffbeb" }}>
                    <strong>Google Search Console Not Connected:</strong> Connect your GSC Service Account in SEO Settings to pull live clicks, impressions, CTR, and average search position.
                </div>
            )}

            {activeError && (
                <div className="seo-card" style={{ marginBottom: 18, borderColor: "#fecaca", background: "#fef2f2", color: "#b91c1c" }}>
                    <strong>GSC Sync Error:</strong> {activeError}
                </div>
            )}

            {syncStatus && syncStatus.type !== "error" && (
                <div
                    className="seo-card"
                    style={{
                        marginBottom: 18,
                        borderColor: syncStatus.type === "success" ? "#bbf7d0" : "#bae6fd",
                        background: syncStatus.type === "success" ? "#f0fdf4" : "#f0f9ff",
                        color: syncStatus.type === "success" ? "#166534" : "#075985",
                    }}
                >
                    {syncStatus.message}
                </div>
            )}

            {leads && (
                <div className="seo-card" style={{ marginBottom: 18 }}>
                    <h3 style={{ marginTop: 0 }}>Aggregated CRM Enquiries ({days} Days)</h3>
                    <div className="seo-kpi-grid" style={{ marginBottom: 12 }}>
                        <div className="seo-card"><div className="seo-kpi-label">Total Enquiries</div><div className="seo-kpi-value">{leads.summary?.totalEnquiries ?? 0}</div></div>
                        <div className="seo-card"><div className="seo-kpi-label">Qualified Leads</div><div className="seo-kpi-value">{leads.summary?.qualifiedLeads ?? 0}</div></div>
                        <div className="seo-card"><div className="seo-kpi-label">Site Visits</div><div className="seo-kpi-value">{leads.summary?.siteVisits ?? 0}</div></div>
                        <div className="seo-card"><div className="seo-kpi-label">Bookings</div><div className="seo-kpi-value">{leads.summary?.bookings ?? 0}</div></div>
                    </div>
                    <p style={{ fontSize: 12, color: "#64748b", margin: 0 }}>{leads.note}</p>
                </div>
            )}

            <div className="seo-table-wrap" style={{ marginBottom: 20 }}>
                <table className="seo-table">
                    <thead><tr><th>Page URL</th><th>Clicks</th><th>Impressions</th><th>CTR</th><th>Avg Position</th></tr></thead>
                    <tbody>
                        {(perf?.pages || []).length === 0 ? (
                            <tr><td colSpan={5} style={{ color: "#64748b" }}>No Search Console page rows synced yet.</td></tr>
                        ) : (
                            perf.pages.map((p, i) => (
                                <tr key={i}>
                                    <td><code>{p.url}</code></td>
                                    <td>{p.clicks}</td>
                                    <td>{p.impressions}</td>
                                    <td>{(Number(p.ctr || 0) * 100).toFixed(2)}%</td>
                                    <td>{Number(p.position || 0).toFixed(1)}</td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>

            <div className="seo-table-wrap">
                <table className="seo-table">
                    <thead><tr><th>Search Keyword (Query)</th><th>Clicks</th><th>Impressions</th><th>CTR</th><th>Avg Position</th></tr></thead>
                    <tbody>
                        {(perf?.queries || []).length === 0 ? (
                            <tr><td colSpan={5} style={{ color: "#64748b" }}>No Search Console keyword rows synced yet.</td></tr>
                        ) : (
                            perf.queries.map((q, i) => (
                                <tr key={i}>
                                    <td>{q.query_text}</td>
                                    <td>{q.clicks}</td>
                                    <td>{q.impressions}</td>
                                    <td>{(Number(q.ctr || 0) * 100).toFixed(2)}%</td>
                                    <td>{Number(q.position || 0).toFixed(1)}</td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>
        </SeoWorkspaceShell>
    );
}
