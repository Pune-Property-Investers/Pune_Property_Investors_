"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
    Save,
    RefreshCw,
    CheckCircle2,
    AlertCircle,
    ExternalLink,
    FileSpreadsheet,
    Play,
    RotateCcw,
    ListChecks,
    History,
    Send,
    Clock,
    ShieldAlert,
    Database,
    ChevronRight,
} from "lucide-react";
import { propertyLeadsSheetsService } from "../../../services/propertyLeadsSheets.service";
import { useAdminAuth } from "../../../context/AdminAuthContext";
import { useToast } from "../../../context/ToastContext";

function extractSpreadsheetIdLocal(input) {
    const raw = String(input || "").trim();
    if (!raw) return "";
    const match = raw.match(/\/spreadsheets\/d\/([a-zA-Z0-9-_]+)/i);
    if (match && match[1]) return match[1];
    if (/^[a-zA-Z0-9-_]{20,}$/.test(raw)) return raw;
    return "";
}

function formatDateTime(value) {
    if (!value) return "Never";
    const d = new Date(value);
    if (Number.isNaN(d.getTime())) return String(value);
    return d.toLocaleString("en-IN", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit", hour12: true });
}

export default function PropertyLeadsSheetsManager() {
    const { user } = useAdminAuth();
    const { showToast } = useToast();
    const isSuperAdmin = String(user?.role || "").trim().toUpperCase().replace(/[\s-]+/g, "_") === "SUPER_ADMIN";

    const [activeTab, setActiveTab] = useState("settings");
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [busyAction, setBusyAction] = useState("");
    const [form, setForm] = useState({
        isEnabled: false,
        autoSync: true,
        retryFailed: true,
        spreadsheetUrl: "",
        spreadsheetId: "",
        worksheetName: "Property Leads",
        timezone: "Asia/Kolkata",
        columnMapping: {},
    });
    const [meta, setMeta] = useState({ connectionStatus: "not_configured", lastConnectionCheckAt: null, lastConnectionError: null, lastSuccessfulSyncAt: null });
    const [serviceAccount, setServiceAccount] = useState({ configured: false, email: "", source: "none" });
    const [defaultColumns, setDefaultColumns] = useState([]);
    const [stats, setStats] = useState({ totalLeads: 0, synced: 0, pending: 0, failed: 0, notSynced: 0, todaysLeads: 0, lastSuccessfulSyncAt: null });
    const [mappingResult, setMappingResult] = useState(null);
    const [logs, setLogs] = useState([]);
    const [logsLoading, setLogsLoading] = useState(false);

    const extractedId = useMemo(() => extractSpreadsheetIdLocal(form.spreadsheetUrl) || form.spreadsheetId || "", [form.spreadsheetUrl, form.spreadsheetId]);

    const applyPayload = (data) => {
        const cfg = data?.config || {};
        setForm({
            isEnabled: Boolean(cfg.isEnabled),
            autoSync: cfg.autoSync !== false,
            retryFailed: cfg.retryFailed !== false,
            spreadsheetUrl: cfg.spreadsheetUrl || "",
            spreadsheetId: cfg.spreadsheetId || "",
            worksheetName: cfg.worksheetName || "Property Leads",
            timezone: cfg.timezone || "Asia/Kolkata",
            columnMapping: cfg.columnMapping || {},
        });
        setMeta({
            connectionStatus: cfg.connectionStatus || "not_configured",
            lastConnectionCheckAt: cfg.lastConnectionCheckAt || null,
            lastConnectionError: cfg.lastConnectionError || null,
            lastSuccessfulSyncAt: cfg.lastSuccessfulSyncAt || null,
        });
        setServiceAccount(data?.serviceAccount || { configured: false, email: "", source: "none" });
        setDefaultColumns(Array.isArray(data?.defaultColumns) ? data.defaultColumns : []);
        if (data?.stats) setStats(data.stats);
    };

    const loadSettings = async () => {
        setLoading(true);
        try {
            applyPayload(await propertyLeadsSheetsService.getSettings());
        } catch (err) {
            showToast(err.message || "Failed to load Sales Leads Google Sheets settings", "error");
        } finally {
            setLoading(false);
        }
    };

    const loadLogs = async () => {
        setLogsLoading(true);
        try {
            const list = await propertyLeadsSheetsService.getLogs({ limit: 100 });
            setLogs(Array.isArray(list) ? list : []);
        } catch (err) {
            showToast(err.message || "Failed to load sync logs", "error");
        } finally {
            setLogsLoading(false);
        }
    };

    useEffect(() => {
        if (isSuperAdmin) loadSettings();
        else setLoading(false);
    }, [isSuperAdmin]);

    useEffect(() => {
        if (isSuperAdmin && activeTab === "logs") loadLogs();
    }, [isSuperAdmin, activeTab]);

    if (!isSuperAdmin) {
        return (
            <div className="admin-card">
                <div className="admin-card__body" style={{ padding: 40, textAlign: "center" }}>
                    <ShieldAlert size={40} color="#dc2626" style={{ marginBottom: 12 }} />
                    <h2 style={{ margin: "0 0 8px", color: "#0f172a" }}>Super Admin Access Required</h2>
                    <p style={{ color: "#64748b", margin: 0 }}>Sales Google Sheets configuration is restricted to Super Admins.</p>
                </div>
            </div>
        );
    }

    const handleSave = async (e) => {
        e?.preventDefault();
        setSaving(true);
        try {
            applyPayload(await propertyLeadsSheetsService.saveSettings({ ...form, spreadsheetId: extractedId }));
            showToast("Sales Property Leads Google Sheet settings saved", "success");
        } catch (err) {
            showToast(err.message || "Failed to save settings", "error");
        } finally {
            setSaving(false);
        }
    };

    const runAction = async (key, fn, msg) => {
        setBusyAction(key);
        try {
            const res = await fn();
            showToast(typeof msg === "function" ? msg(res) : msg, "success");
            await loadSettings();
            if (activeTab === "logs") await loadLogs();
            return res;
        } catch (err) {
            showToast(err.message || "Operation failed", "error");
            await loadSettings().catch(() => {});
            return null;
        } finally {
            setBusyAction("");
        }
    };

    const openUrl = form.spreadsheetUrl || (extractedId ? `https://docs.google.com/spreadsheets/d/${extractedId}/edit` : "");

    return (
        <div>
            <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12.5, color: "#64748b", marginBottom: 10, flexWrap: "wrap" }}>
                <span>Super Admin</span><ChevronRight size={13} />
                <Link href="/admin/settings" style={{ color: "#475569", textDecoration: "none" }}>Settings</Link><ChevronRight size={13} />
                <span>Integrations</span><ChevronRight size={13} />
                <span>Google Sheets</span><ChevronRight size={13} />
                <strong style={{ color: "#0f172a" }}>Property Leads (Sales)</strong>
            </div>

            <div className="admin-page-header">
                <div>
                    <h1 className="admin-page-title" style={{ display: "flex", alignItems: "center", gap: 10 }}>
                        <FileSpreadsheet size={24} color="#1d4ed8" />
                        Google Sheets — Property Leads (Sales)
                    </h1>
                    <p className="admin-page-subtitle">
                        Separate sheet for Sales team (Property Details, Floor Plan, Contact Us, Home Contact, Upcoming EOI, Featured Spotlight &amp; Shorts). Completely isolated from HR&apos;s Job Applications sheet.
                    </p>
                </div>
                <div className="admin-page-actions">
                    <button type="button" className="admin-btn admin-btn--outline" onClick={loadSettings} disabled={loading || Boolean(busyAction)}>
                        <RefreshCw size={14} /> Refresh
                    </button>
                    {openUrl && (
                        <a href={openUrl} target="_blank" rel="noopener noreferrer" className="admin-btn admin-btn--outline">
                            <ExternalLink size={14} /> Open Sales Sheet
                        </a>
                    )}
                    <button type="button" className="admin-btn admin-btn--gold" onClick={handleSave} disabled={saving || loading}>
                        <Save size={15} /> {saving ? "Saving..." : "Save Settings"}
                    </button>
                </div>
            </div>

            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(160px, 1fr))", gap: 12, marginBottom: 20 }}>
                {[
                    ["Total Property Leads", stats.totalLeads, "#0f172a"],
                    ["Successfully Synced", stats.synced, "#15803d"],
                    ["Pending Sync", stats.pending, "#b45309"],
                    ["Failed Sync", stats.failed, "#dc2626"],
                    ["Today's Leads", stats.todaysLeads, "#1d4ed8"],
                    ["Not Synced Yet", stats.notSynced, "#475569"],
                ].map(([label, val, color]) => (
                    <div key={label} className="admin-card" style={{ marginBottom: 0 }}>
                        <div className="admin-card__body" style={{ padding: "14px 16px" }}>
                            <div style={{ fontSize: 11.5, color: "#64748b", fontWeight: 600, marginBottom: 6 }}>{label}</div>
                            <div style={{ fontSize: 26, fontWeight: 800, color, lineHeight: 1.1 }}>{val}</div>
                        </div>
                    </div>
                ))}
            </div>

            <div className="admin-card" style={{ marginBottom: 20 }}>
                <div className="admin-card__body" style={{ padding: "14px 18px", display: "flex", flexWrap: "wrap", gap: 10, alignItems: "center", justifyContent: "space-between" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                        <span className={`admin-badge admin-badge--${meta.connectionStatus === "connected" ? "green" : meta.connectionStatus === "error" ? "red" : "slate"}`}>
                            {meta.connectionStatus === "connected" ? "Connected" : meta.connectionStatus === "error" ? "Connection Error" : "Not Configured"}
                        </span>
                        <span style={{ fontSize: 12.5, color: "#475569", display: "inline-flex", alignItems: "center", gap: 5 }}>
                            <Clock size={13} /> Last sync: <strong>{formatDateTime(stats.lastSuccessfulSyncAt || meta.lastSuccessfulSyncAt)}</strong>
                        </span>
                    </div>
                    <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                        <button type="button" className="admin-btn admin-btn--outline admin-btn--sm" disabled={Boolean(busyAction)}
                            onClick={() => runAction("test", () => propertyLeadsSheetsService.testConnection(), (r) => `Connected to "${r?.spreadsheetTitle}" → ${r?.worksheetName}`)}>
                            <CheckCircle2 size={13} /> {busyAction === "test" ? "Checking..." : "Test Connection"}
                        </button>
                        <button type="button" className="admin-btn admin-btn--outline admin-btn--sm" disabled={Boolean(busyAction)}
                            onClick={async () => {
                                const r = await runAction("validate", () => propertyLeadsSheetsService.validateMapping(), (x) => `Matched ${x?.matched?.length || 0} headers`);
                                if (r) setMappingResult(r);
                            }}>
                            <ListChecks size={13} /> Validate Mapping
                        </button>
                        <button type="button" className="admin-btn admin-btn--outline admin-btn--sm" disabled={Boolean(busyAction)}
                            onClick={() => runAction("send-test", () => propertyLeadsSheetsService.sendTestLead(), (r) => `Test lead sent (${r?.testLeadId})`)}>
                            <Send size={13} /> Send Test Lead
                        </button>
                        <button type="button" className="admin-btn admin-btn--outline admin-btn--sm" disabled={Boolean(busyAction)}
                            onClick={() => runAction("pending", () => propertyLeadsSheetsService.syncPending(), (r) => `Synced ${r?.synced || 0} pending`)}>
                            <Play size={13} /> Sync Pending
                        </button>
                        <button type="button" className="admin-btn admin-btn--outline admin-btn--sm" disabled={Boolean(busyAction)}
                            onClick={() => runAction("retry", () => propertyLeadsSheetsService.retryFailed(), (r) => `Retried ${r?.total || 0}: ${r?.synced || 0} synced`)}>
                            <RotateCcw size={13} /> Retry Failed
                        </button>
                        <button type="button" className="admin-btn admin-btn--primary admin-btn--sm" disabled={Boolean(busyAction)}
                            onClick={() => runAction("existing", () => propertyLeadsSheetsService.syncExisting({ mode: "unsynced", limit: 100 }), (r) => `Synced ${r?.synced || 0} existing lead(s), skipped ${r?.skipped || 0}`)}>
                            <Database size={13} /> {busyAction === "existing" ? "Syncing..." : "Sync Existing Leads"}
                        </button>
                        <button type="button" className="admin-btn admin-btn--outline admin-btn--sm" onClick={() => setActiveTab("logs")}>
                            <History size={13} /> View Sync Logs
                        </button>
                    </div>
                </div>
            </div>

            {meta.lastConnectionError && (
                <div style={{ background: "#fef2f2", border: "1px solid #fecaca", color: "#991b1b", padding: "12px 16px", borderRadius: 10, marginBottom: 18, fontSize: 13, display: "flex", gap: 8 }}>
                    <AlertCircle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
                    <div><strong>Last Connection Error:</strong> {meta.lastConnectionError}</div>
                </div>
            )}

            <div className="admin-tabs">
                <button type="button" className={`admin-tab ${activeTab === "settings" ? "admin-tab--active" : ""}`} onClick={() => setActiveTab("settings")}>Configuration</button>
                <button type="button" className={`admin-tab ${activeTab === "mapping" ? "admin-tab--active" : ""}`} onClick={() => setActiveTab("mapping")}>Column Mapping ({defaultColumns.length})</button>
                <button type="button" className={`admin-tab ${activeTab === "logs" ? "admin-tab--active" : ""}`} onClick={() => setActiveTab("logs")}>Sync Logs</button>
            </div>

            {activeTab === "settings" && (
                <div className="admin-card">
                    <div className="admin-card__body">
                        <form onSubmit={handleSave}>
                            <div className="admin-form-grid">
                                <div className="admin-field admin-field--full">
                                    <label style={{ display: "inline-flex", alignItems: "center", gap: 10, cursor: "pointer", fontWeight: 600 }}>
                                        <input type="checkbox" checked={form.isEnabled} onChange={(e) => setForm((p) => ({ ...p, isEnabled: e.target.checked }))} style={{ width: 17, height: 17 }} />
                                        Enable Google Sheets Integration for Property / Sales Leads
                                    </label>
                                </div>
                                <div className="admin-field admin-field--full">
                                    <label className="admin-label">Sales Google Spreadsheet URL (or ID)</label>
                                    <input className="admin-input" value={form.spreadsheetUrl}
                                        onChange={(e) => setForm((p) => ({ ...p, spreadsheetUrl: e.target.value, spreadsheetId: extractSpreadsheetIdLocal(e.target.value) }))}
                                        placeholder="https://docs.google.com/spreadsheets/d/YOUR_SALES_SHEET_ID/edit" />
                                    {extractedId && <div style={{ fontSize: 12, color: "#15803d", marginTop: 5 }}>Extracted Spreadsheet ID: <code>{extractedId}</code></div>}
                                </div>
                                <div className="admin-field">
                                    <label className="admin-label">Worksheet / Tab Name</label>
                                    <input className="admin-input" value={form.worksheetName} onChange={(e) => setForm((p) => ({ ...p, worksheetName: e.target.value }))} />
                                </div>
                                <div className="admin-field">
                                    <label className="admin-label">Timezone</label>
                                    <input className="admin-input" value={form.timezone} onChange={(e) => setForm((p) => ({ ...p, timezone: e.target.value }))} />
                                </div>
                                <div className="admin-field admin-field--full">
                                    <label className="admin-label">Shared Service Account (Reused automatically from Job Applications sheet)</label>
                                    <input className="admin-input" readOnly disabled
                                        value={serviceAccount.configured ? `${serviceAccount.email} (Ready — no second JSON upload needed)` : "Not configured — upload the JSON once inside Settings → Google Sheets (Jobs)"} />
                                </div>
                                <div className="admin-field">
                                    <label style={{ display: "inline-flex", alignItems: "center", gap: 8, cursor: "pointer", fontSize: 13.5 }}>
                                        <input type="checkbox" checked={form.autoSync} onChange={(e) => setForm((p) => ({ ...p, autoSync: e.target.checked }))} />
                                        Auto-sync new property &amp; contact leads
                                    </label>
                                </div>
                                <div className="admin-field">
                                    <label style={{ display: "inline-flex", alignItems: "center", gap: 8, cursor: "pointer", fontSize: 13.5 }}>
                                        <input type="checkbox" checked={form.retryFailed} onChange={(e) => setForm((p) => ({ ...p, retryFailed: e.target.checked }))} />
                                        Auto-retry temporary failures
                                    </label>
                                </div>
                            </div>
                            <button type="submit" className="admin-btn admin-btn--gold" disabled={saving}><Save size={15} /> {saving ? "Saving..." : "Save Settings"}</button>
                        </form>
                    </div>
                </div>
            )}

            {activeTab === "mapping" && (
                <div className="admin-card">
                    <div className="admin-card__body">
                        {mappingResult && (
                            <div style={{ padding: "10px 14px", borderRadius: 8, marginBottom: 14, fontSize: 13, background: mappingResult.valid ? "#f0fdf4" : "#fffbeb", border: `1px solid ${mappingResult.valid ? "#bbf7d0" : "#fde68a"}`, color: mappingResult.valid ? "#166534" : "#92400e" }}>
                                <strong>{mappingResult.worksheetName}:</strong> Matched {mappingResult.matched?.length || 0} of {defaultColumns.length} headers.
                            </div>
                        )}
                        <div style={{ overflowX: "auto" }}>
                            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
                                <thead>
                                    <tr style={{ background: "#f8fafc", borderBottom: "1px solid #e2e8f0", textAlign: "left" }}>
                                        <th style={{ padding: "10px 12px" }}>Col</th>
                                        <th style={{ padding: "10px 12px" }}>Website Field</th>
                                        <th style={{ padding: "10px 12px" }}>Google Sheet Header</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {defaultColumns.map((col, idx) => (
                                        <tr key={col.key} style={{ borderBottom: "1px solid #f1f5f9" }}>
                                            <td style={{ padding: "8px 12px", fontWeight: 700, color: "#475569", width: 52 }}>{String.fromCharCode(65 + idx)}</td>
                                            <td style={{ padding: "8px 12px" }}>{col.label}</td>
                                            <td style={{ padding: "8px 12px" }}>
                                                <input className="admin-input" style={{ padding: "6px 10px", fontSize: 12.5 }}
                                                    value={form.columnMapping?.[col.key] ?? col.header}
                                                    onChange={(e) => setForm((p) => ({ ...p, columnMapping: { ...p.columnMapping, [col.key]: e.target.value } }))} />
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </div>
                </div>
            )}

            {activeTab === "logs" && (
                <div className="admin-card">
                    <div className="admin-card__body">
                        {logsLoading ? <p style={{ color: "#64748b", margin: 0 }}>Loading sync logs...</p> : logs.length === 0 ? <p style={{ color: "#64748b", margin: 0 }}>No logs recorded yet.</p> : (
                            <div style={{ overflowX: "auto" }}>
                                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12.5 }}>
                                    <thead>
                                        <tr style={{ background: "#f8fafc", borderBottom: "1px solid #e2e8f0", textAlign: "left" }}>
                                            <th style={{ padding: "8px 10px" }}>Time</th>
                                            <th style={{ padding: "8px 10px" }}>Event</th>
                                            <th style={{ padding: "8px 10px" }}>Lead ID</th>
                                            <th style={{ padding: "8px 10px" }}>Status</th>
                                            <th style={{ padding: "8px 10px" }}>Row</th>
                                            <th style={{ padding: "8px 10px" }}>Message</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {logs.map((l) => (
                                            <tr key={l.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                                                <td style={{ padding: "8px 10px", whiteSpace: "nowrap", color: "#64748b" }}>{formatDateTime(l.createdAt)}</td>
                                                <td style={{ padding: "8px 10px", fontWeight: 600 }}>{l.eventType}</td>
                                                <td style={{ padding: "8px 10px" }}>{l.leadId || "—"}</td>
                                                <td style={{ padding: "8px 10px" }}><span className={`admin-badge admin-badge--${l.status === "success" ? "green" : l.status === "pending" ? "amber" : "red"}`}>{l.status}</span></td>
                                                <td style={{ padding: "8px 10px" }}>{l.sheetRowNumber || "—"}</td>
                                                <td style={{ padding: "8px 10px" }}>{l.message || "—"}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}
