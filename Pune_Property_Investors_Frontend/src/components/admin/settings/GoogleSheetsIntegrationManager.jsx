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
import { googleSheetsService } from "../../../services/googleSheets.service";
import { useAdminAuth } from "../../../context/AdminAuthContext";
import { useToast } from "../../../context/ToastContext";
import AdminModal from "../common/AdminModal";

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
    return d.toLocaleString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
        hour12: true,
    });
}

function ConnectionBadge({ status }) {
    if (status === "connected") {
        return <span className="admin-badge admin-badge--green">Connected</span>;
    }
    if (status === "error") {
        return <span className="admin-badge admin-badge--red">Connection Error</span>;
    }
    return <span className="admin-badge admin-badge--slate">Not Configured</span>;
}

function LogStatusBadge({ status }) {
    const s = String(status || "").toLowerCase();
    if (s === "success" || s === "synced") return <span className="admin-badge admin-badge--green">{status}</span>;
    if (s === "pending" || s === "warning" || s === "partial") return <span className="admin-badge admin-badge--amber">{status}</span>;
    if (s === "failed" || s === "error") return <span className="admin-badge admin-badge--red">{status}</span>;
    return <span className="admin-badge admin-badge--slate">{status}</span>;
}

export default function GoogleSheetsIntegrationManager() {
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
        worksheetName: "Job Applications",
        timezone: "Asia/Kolkata",
        columnMapping: {},
    });
    const [meta, setMeta] = useState({
        connectionStatus: "not_configured",
        lastConnectionCheckAt: null,
        lastConnectionError: null,
        lastSuccessfulSyncAt: null,
    });
    const [serviceAccount, setServiceAccount] = useState({ configured: false, email: "", source: "none", error: null });
    const [credJsonInput, setCredJsonInput] = useState("");
    const [savingCreds, setSavingCreds] = useState(false);
    const [defaultColumns, setDefaultColumns] = useState([]);
    const [stats, setStats] = useState({
        totalApplications: 0,
        synced: 0,
        pending: 0,
        failed: 0,
        processing: 0,
        notSynced: 0,
        todaysApplications: 0,
        lastSuccessfulSyncAt: null,
    });

    const [mappingResult, setMappingResult] = useState(null);
    const [logs, setLogs] = useState([]);
    const [logsLoading, setLogsLoading] = useState(false);
    const [logStatusFilter, setLogStatusFilter] = useState("");

    // Historical sync state
    const [histModalOpen, setHistModalOpen] = useState(false);
    const [histFilters, setHistFilters] = useState({
        mode: "unsynced",
        fromDate: "",
        toDate: "",
        jobTitle: "",
    });
    const [histPreview, setHistPreview] = useState(null);
    const [histResult, setHistResult] = useState(null);

    const extractedId = useMemo(
        () => extractSpreadsheetIdLocal(form.spreadsheetUrl) || form.spreadsheetId || "",
        [form.spreadsheetUrl, form.spreadsheetId]
    );

    const applyPayload = (data) => {
        const cfg = data?.config || {};
        setForm({
            isEnabled: Boolean(cfg.isEnabled),
            autoSync: cfg.autoSync !== false,
            retryFailed: cfg.retryFailed !== false,
            spreadsheetUrl: cfg.spreadsheetUrl || "",
            spreadsheetId: cfg.spreadsheetId || "",
            worksheetName: cfg.worksheetName || "Job Applications",
            timezone: cfg.timezone || "Asia/Kolkata",
            columnMapping: cfg.columnMapping || {},
        });
        setMeta({
            connectionStatus: cfg.connectionStatus || "not_configured",
            lastConnectionCheckAt: cfg.lastConnectionCheckAt || null,
            lastConnectionError: cfg.lastConnectionError || null,
            lastSuccessfulSyncAt: cfg.lastSuccessfulSyncAt || null,
        });
        setServiceAccount(data?.serviceAccount || { configured: false, email: "", error: null });
        setDefaultColumns(Array.isArray(data?.defaultColumns) ? data.defaultColumns : []);
        if (data?.stats) setStats(data.stats);
    };

    const loadSettings = async () => {
        setLoading(true);
        try {
            const data = await googleSheetsService.getSettings();
            applyPayload(data);
        } catch (err) {
            showToast(err.message || "Failed to load Google Sheets settings", "error");
        } finally {
            setLoading(false);
        }
    };

    const loadLogs = async (statusOverride = logStatusFilter) => {
        setLogsLoading(true);
        try {
            const data = await googleSheetsService.getLogs({ limit: 100, status: statusOverride });
            setLogs(Array.isArray(data) ? data : []);
        } catch (err) {
            showToast(err.message || "Failed to load sync logs", "error");
        } finally {
            setLogsLoading(false);
        }
    };

    useEffect(() => {
        if (isSuperAdmin) {
            loadSettings();
        } else {
            setLoading(false);
        }
    }, [isSuperAdmin]);

    useEffect(() => {
        if (isSuperAdmin && activeTab === "logs") {
            loadLogs();
        }
    }, [isSuperAdmin, activeTab]);

    if (!isSuperAdmin) {
        return (
            <div className="admin-card">
                <div className="admin-card__body" style={{ padding: 40, textAlign: "center" }}>
                    <ShieldAlert size={40} color="#dc2626" style={{ marginBottom: 12 }} />
                    <h2 style={{ margin: "0 0 8px", color: "#0f172a" }}>Super Admin Access Required</h2>
                    <p style={{ color: "#64748b", margin: 0 }}>
                        Google Sheets integration configuration, credentials, and historical synchronization are restricted to Super Admins only.
                    </p>
                </div>
            </div>
        );
    }

    const handleSaveCredentials = async () => {
        if (!credJsonInput.trim()) {
            showToast("Paste your Service Account JSON file content or upload the .json file first.", "warning");
            return;
        }
        setSavingCreds(true);
        try {
            const data = await googleSheetsService.saveCredentials({ serviceAccountJson: credJsonInput.trim() });
            applyPayload(data);
            setCredJsonInput("");
            showToast("Service account credentials encrypted & saved securely on server", "success");
        } catch (err) {
            showToast(err.message || "Failed to save service account credentials", "error");
        } finally {
            setSavingCreds(false);
        }
    };

    const handleUploadJsonFile = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        try {
            const text = await file.text();
            setCredJsonInput(text);
            showToast(`Loaded ${file.name}. Click "Save Credentials Securely" to store it encrypted.`, "success");
        } catch {
            showToast("Could not read JSON file", "error");
        }
        e.target.value = "";
    };

    const handleSaveSettings = async (e) => {
        e?.preventDefault();
        setSaving(true);
        try {
            const data = await googleSheetsService.saveSettings({
                ...form,
                spreadsheetId: extractedId,
            });
            applyPayload(data);
            showToast("Google Sheets integration settings saved", "success");
        } catch (err) {
            showToast(err.message || "Failed to save settings", "error");
        } finally {
            setSaving(false);
        }
    };

    const runAction = async (key, fn, successMessage) => {
        setBusyAction(key);
        try {
            const res = await fn();
            if (typeof successMessage === "function") showToast(successMessage(res), "success");
            else if (successMessage) showToast(successMessage, "success");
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

    const handleValidateMapping = async () => {
        const res = await runAction("validate", () => googleSheetsService.validateMapping(), (r) =>
            r?.valid
                ? `Column mapping validated (${r.matched?.length || 0} matched)`
                : "Warning: Application ID column not found on this worksheet"
        );
        if (res) setMappingResult(res);
    };

    const handleOpenHistoricalModal = async () => {
        setHistModalOpen(true);
        setHistResult(null);
        setBusyAction("hist-preview");
        try {
            const preview = await googleSheetsService.getHistoricalPreview(histFilters);
            setHistPreview(preview);
        } catch (err) {
            showToast(err.message || "Failed to preview historical applications", "error");
        } finally {
            setBusyAction("");
        }
    };

    const handleRefreshHistoricalPreview = async (nextFilters = histFilters) => {
        setHistFilters(nextFilters);
        setHistResult(null);
        setBusyAction("hist-preview");
        try {
            const preview = await googleSheetsService.getHistoricalPreview(nextFilters);
            setHistPreview(preview);
        } catch (err) {
            showToast(err.message || "Failed to calculate preview", "error");
        } finally {
            setBusyAction("");
        }
    };

    const handleStartHistoricalSync = async () => {
        setBusyAction("hist-sync");
        try {
            const res = await googleSheetsService.startHistoricalSync(histFilters);
            setHistResult(res);
            showToast(
                `Historical sync finished: ${res.synced} added, ${res.skipped} skipped, ${res.failed} failed`,
                res.failed > 0 ? "warning" : "success"
            );
            await loadSettings();
            const refreshedPreview = await googleSheetsService.getHistoricalPreview(histFilters);
            setHistPreview(refreshedPreview);
        } catch (err) {
            showToast(err.message || "Historical sync failed", "error");
        } finally {
            setBusyAction("");
        }
    };

    const openSheetUrl = form.spreadsheetUrl || (extractedId ? `https://docs.google.com/spreadsheets/d/${extractedId}/edit` : "");

    const statCards = [
        { label: "Total Job Applications", value: stats.totalApplications, color: "#0f172a" },
        { label: "Successfully Synced", value: stats.synced, color: "#15803d" },
        { label: "Pending Sync", value: stats.pending, color: "#b45309" },
        { label: "Failed Sync", value: stats.failed, color: "#dc2626" },
        { label: "Today's Applications", value: stats.todaysApplications, color: "#1d4ed8" },
        { label: "Not Synced Yet", value: stats.notSynced, color: "#475569" },
    ];

    return (
        <div>
            {/* Breadcrumb */}
            <div style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12.5, color: "#64748b", marginBottom: 10, flexWrap: "wrap" }}>
                <span>Super Admin</span>
                <ChevronRight size={13} />
                <Link href="/admin/settings" style={{ color: "#475569", textDecoration: "none" }}>Settings</Link>
                <ChevronRight size={13} />
                <span>Integrations</span>
                <ChevronRight size={13} />
                <span>Google Sheets</span>
                <ChevronRight size={13} />
                <strong style={{ color: "#0f172a" }}>Job Applications</strong>
            </div>

            <div className="admin-page-header">
                <div>
                    <h1 className="admin-page-title" style={{ display: "flex", alignItems: "center", gap: 10 }}>
                        <FileSpreadsheet size={24} color="#15803d" />
                        Google Sheets — Job Applications
                    </h1>
                    <p className="admin-page-subtitle">
                        One-way automatic sync (Website → Google Sheets) for Career applications with duplicate prevention and safe retry.
                    </p>
                </div>
                <div className="admin-page-actions">
                    <button
                        type="button"
                        className="admin-btn admin-btn--outline"
                        onClick={loadSettings}
                        disabled={loading || Boolean(busyAction)}
                    >
                        <RefreshCw size={14} /> Refresh
                    </button>
                    {openSheetUrl && (
                        <a
                            href={openSheetUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="admin-btn admin-btn--outline"
                        >
                            <ExternalLink size={14} /> Open Google Sheet
                        </a>
                    )}
                    <button
                        type="button"
                        className="admin-btn admin-btn--gold"
                        onClick={handleSaveSettings}
                        disabled={saving || loading}
                    >
                        <Save size={15} /> {saving ? "Saving..." : "Save Settings"}
                    </button>
                </div>
            </div>

            {/* Stats Overview */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(165px, 1fr))", gap: 12, marginBottom: 20 }}>
                {statCards.map((card) => (
                    <div key={card.label} className="admin-card" style={{ marginBottom: 0 }}>
                        <div className="admin-card__body" style={{ padding: "14px 16px" }}>
                            <div style={{ fontSize: 11.5, color: "#64748b", fontWeight: 600, marginBottom: 6 }}>
                                {card.label}
                            </div>
                            <div style={{ fontSize: 26, fontWeight: 800, color: card.color, lineHeight: 1.1 }}>
                                {card.value}
                            </div>
                        </div>
                    </div>
                ))}
            </div>

            {/* Action Toolbar */}
            <div className="admin-card" style={{ marginBottom: 20 }}>
                <div className="admin-card__body" style={{ padding: "14px 18px", display: "flex", flexWrap: "wrap", gap: 10, alignItems: "center", justifyContent: "space-between" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                        <ConnectionBadge status={meta.connectionStatus} />
                        <span style={{ fontSize: 12.5, color: "#475569", display: "inline-flex", alignItems: "center", gap: 5 }}>
                            <Clock size={13} /> Last sync: <strong>{formatDateTime(stats.lastSuccessfulSyncAt || meta.lastSuccessfulSyncAt)}</strong>
                        </span>
                        <span style={{ fontSize: 12.5, color: "#64748b" }}>
                            • Checked: {formatDateTime(meta.lastConnectionCheckAt)}
                        </span>
                    </div>
                    <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                        <button
                            type="button"
                            className="admin-btn admin-btn--outline admin-btn--sm"
                            onClick={() => runAction("test", () => googleSheetsService.testConnection(), (r) => `Connected to "${r?.spreadsheetTitle}" → ${r?.worksheetName}`)}
                            disabled={Boolean(busyAction)}
                        >
                            <CheckCircle2 size={13} /> {busyAction === "test" ? "Checking..." : "Test Connection"}
                        </button>
                        <button
                            type="button"
                            className="admin-btn admin-btn--outline admin-btn--sm"
                            onClick={handleValidateMapping}
                            disabled={Boolean(busyAction)}
                        >
                            <ListChecks size={13} /> {busyAction === "validate" ? "Validating..." : "Validate Column Mapping"}
                        </button>
                        <button
                            type="button"
                            className="admin-btn admin-btn--outline admin-btn--sm"
                            onClick={() => runAction("send-test", () => googleSheetsService.sendTestApplication(), (r) => `Test row sent (${r?.testApplicationId})`)}
                            disabled={Boolean(busyAction)}
                        >
                            <Send size={13} /> {busyAction === "send-test" ? "Sending..." : "Send Test Application"}
                        </button>
                        <button
                            type="button"
                            className="admin-btn admin-btn--outline admin-btn--sm"
                            onClick={() => runAction("pending", () => googleSheetsService.syncPending(), (r) => `Pending sync done: ${r?.synced || 0} synced`)}
                            disabled={Boolean(busyAction)}
                        >
                            <Play size={13} /> {busyAction === "pending" ? "Syncing..." : "Sync Pending"}
                        </button>
                        <button
                            type="button"
                            className="admin-btn admin-btn--outline admin-btn--sm"
                            onClick={() => runAction("retry", () => googleSheetsService.retryFailed(), (r) => `Retried ${r?.total || 0}: ${r?.synced || 0} synced`)}
                            disabled={Boolean(busyAction)}
                        >
                            <RotateCcw size={13} /> {busyAction === "retry" ? "Retrying..." : "Retry Failed"}
                        </button>
                        <button
                            type="button"
                            className="admin-btn admin-btn--primary admin-btn--sm"
                            onClick={handleOpenHistoricalModal}
                            disabled={Boolean(busyAction)}
                        >
                            <Database size={13} /> Sync Existing Applications
                        </button>
                        <button
                            type="button"
                            className="admin-btn admin-btn--outline admin-btn--sm"
                            onClick={() => setActiveTab("logs")}
                        >
                            <History size={13} /> View Sync Logs
                        </button>
                    </div>
                </div>
            </div>

            {meta.lastConnectionError && (
                <div
                    style={{
                        background: "#fef2f2",
                        border: "1px solid #fecaca",
                        color: "#991b1b",
                        padding: "12px 16px",
                        borderRadius: 10,
                        marginBottom: 18,
                        fontSize: 13,
                        display: "flex",
                        alignItems: "flex-start",
                        gap: 8,
                    }}
                >
                    <AlertCircle size={16} style={{ flexShrink: 0, marginTop: 2 }} />
                    <div>
                        <strong>Last Connection Error:</strong> {meta.lastConnectionError}
                    </div>
                </div>
            )}

            <div className="admin-tabs">
                <button
                    type="button"
                    className={`admin-tab ${activeTab === "settings" ? "admin-tab--active" : ""}`}
                    onClick={() => setActiveTab("settings")}
                >
                    Configuration
                </button>
                <button
                    type="button"
                    className={`admin-tab ${activeTab === "mapping" ? "admin-tab--active" : ""}`}
                    onClick={() => setActiveTab("mapping")}
                >
                    Column Mapping ({defaultColumns.length})
                </button>
                <button
                    type="button"
                    className={`admin-tab ${activeTab === "logs" ? "admin-tab--active" : ""}`}
                    onClick={() => setActiveTab("logs")}
                >
                    Sync Logs
                </button>
            </div>

            {activeTab === "settings" && (
                <div className="admin-card">
                    <div className="admin-card__body">
                        {loading ? (
                            <p style={{ color: "#64748b", margin: 0 }}>Loading Google Sheets settings...</p>
                        ) : (
                            <form onSubmit={handleSaveSettings}>
                                <div className="admin-form-grid">
                                    <div className="admin-field admin-field--full">
                                        <label style={{ display: "inline-flex", alignItems: "center", gap: 10, cursor: "pointer", fontWeight: 600, color: "#0f172a" }}>
                                            <input
                                                type="checkbox"
                                                checked={form.isEnabled}
                                                onChange={(e) => setForm((p) => ({ ...p, isEnabled: e.target.checked }))}
                                                style={{ width: 17, height: 17 }}
                                            />
                                            Enable Google Sheets Integration for Job Applications
                                        </label>
                                    </div>

                                    <div className="admin-field admin-field--full">
                                        <label className="admin-label">Google Spreadsheet URL (or Spreadsheet ID)</label>
                                        <input
                                            className="admin-input"
                                            value={form.spreadsheetUrl}
                                            onChange={(e) => {
                                                const url = e.target.value;
                                                setForm((p) => ({
                                                    ...p,
                                                    spreadsheetUrl: url,
                                                    spreadsheetId: extractSpreadsheetIdLocal(url),
                                                }));
                                            }}
                                            placeholder="https://docs.google.com/spreadsheets/d/YOUR_SHEET_ID/edit"
                                        />
                                        <div style={{ fontSize: 12, color: extractedId ? "#15803d" : "#64748b", marginTop: 5 }}>
                                            {extractedId
                                                ? <>Extracted Spreadsheet ID: <code>{extractedId}</code></>
                                                : "Paste the full Google Sheet URL and the Spreadsheet ID will be extracted automatically."}
                                        </div>
                                    </div>

                                    <div className="admin-field">
                                        <label className="admin-label">Worksheet / Tab Name</label>
                                        <input
                                            className="admin-input"
                                            value={form.worksheetName}
                                            onChange={(e) => setForm((p) => ({ ...p, worksheetName: e.target.value }))}
                                            placeholder="Job Applications"
                                        />
                                    </div>

                                    <div className="admin-field">
                                        <label className="admin-label">Timezone</label>
                                        <input
                                            className="admin-input"
                                            value={form.timezone}
                                            onChange={(e) => setForm((p) => ({ ...p, timezone: e.target.value }))}
                                            placeholder="Asia/Kolkata"
                                        />
                                    </div>

                                    <div className="admin-field admin-field--full">
                                        <label className="admin-label">
                                            Service Account Email (Read Only — Share your Google Sheet as Editor with this email)
                                        </label>
                                        <input
                                            className="admin-input"
                                            value={
                                                serviceAccount.configured
                                                    ? `${serviceAccount.email}  (source: ${serviceAccount.source === "admin_panel" ? "Encrypted Admin Storage" : serviceAccount.source === "key_file" ? "Server Key File" : "Server Env"})`
                                                    : serviceAccount.error || "Not configured — upload/paste your Service Account JSON below"
                                            }
                                            readOnly
                                            disabled
                                        />
                                    </div>

                                    <div
                                        className="admin-field admin-field--full"
                                        style={{
                                            background: "#f8fafc",
                                            border: "1px solid #e2e8f0",
                                            borderRadius: 10,
                                            padding: 14,
                                        }}
                                    >
                                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap", marginBottom: 8 }}>
                                            <div>
                                                <strong style={{ fontSize: 13.5, color: "#0f172a" }}>
                                                    Google Service Account JSON (Super Admin Only — Stored Encrypted)
                                                </strong>
                                                <div style={{ fontSize: 12, color: "#64748b", marginTop: 2 }}>
                                                    Works immediately on Hostinger without editing server <code>.env</code>. Private keys are AES-256-GCM encrypted and never displayed back.
                                                </div>
                                            </div>
                                            <label className="admin-btn admin-btn--outline admin-btn--sm" style={{ cursor: "pointer", margin: 0 }}>
                                                Upload .json File
                                                <input
                                                    type="file"
                                                    accept=".json,application/json"
                                                    onChange={handleUploadJsonFile}
                                                    style={{ display: "none" }}
                                                />
                                            </label>
                                        </div>
                                        <textarea
                                            className="admin-textarea"
                                            rows={4}
                                            value={credJsonInput}
                                            onChange={(e) => setCredJsonInput(e.target.value)}
                                            placeholder='Paste your downloaded Google Service Account JSON here ({"type": "service_account", "client_email": "...", "private_key": "..."})'
                                            style={{ fontFamily: "monospace", fontSize: 12, background: "#ffffff" }}
                                        />
                                        <div style={{ display: "flex", gap: 8, marginTop: 10, flexWrap: "wrap" }}>
                                            <button
                                                type="button"
                                                className="admin-btn admin-btn--primary admin-btn--sm"
                                                onClick={handleSaveCredentials}
                                                disabled={savingCreds || !credJsonInput.trim()}
                                            >
                                                <Save size={13} /> {savingCreds ? "Encrypting & Saving..." : "Save Credentials Securely"}
                                            </button>
                                            {serviceAccount.configured && serviceAccount.source === "admin_panel" && (
                                                <button
                                                    type="button"
                                                    className="admin-btn admin-btn--outline admin-btn--sm"
                                                    onClick={() => runAction("clear-creds", () => googleSheetsService.clearCredentials(), "Stored credentials removed")}
                                                    disabled={Boolean(busyAction)}
                                                >
                                                    Remove Stored Key
                                                </button>
                                            )}
                                        </div>
                                    </div>

                                    <div className="admin-field">
                                        <label style={{ display: "inline-flex", alignItems: "center", gap: 8, cursor: "pointer", fontSize: 13.5 }}>
                                            <input
                                                type="checkbox"
                                                checked={form.autoSync}
                                                onChange={(e) => setForm((p) => ({ ...p, autoSync: e.target.checked }))}
                                            />
                                            Automatic Sync on new job application
                                        </label>
                                    </div>

                                    <div className="admin-field">
                                        <label style={{ display: "inline-flex", alignItems: "center", gap: 8, cursor: "pointer", fontSize: 13.5 }}>
                                            <input
                                                type="checkbox"
                                                checked={form.retryFailed}
                                                onChange={(e) => setForm((p) => ({ ...p, retryFailed: e.target.checked }))}
                                            />
                                            Automatically retry temporary failed syncs (1m → 5m → 15m → 30m → 60m)
                                        </label>
                                    </div>
                                </div>

                                <div style={{ marginTop: 12 }}>
                                    <button type="submit" className="admin-btn admin-btn--gold" disabled={saving}>
                                        <Save size={15} /> {saving ? "Saving..." : "Save Settings"}
                                    </button>
                                </div>
                            </form>
                        )}
                    </div>
                </div>
            )}

            {activeTab === "mapping" && (
                <div className="admin-card">
                    <div className="admin-card__body">
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14, flexWrap: "wrap", gap: 10 }}>
                            <div>
                                <h3 style={{ margin: 0, fontSize: 16, color: "#0f172a" }}>Worksheet Header Mapping (A–V)</h3>
                                <p style={{ margin: "4px 0 0", fontSize: 13, color: "#64748b" }}>
                                    Empty worksheets automatically receive these headers with formatting, frozen row 1, filters, and status dropdown. Existing columns &amp; HR Remarks are preserved.
                                </p>
                            </div>
                            <button
                                type="button"
                                className="admin-btn admin-btn--outline admin-btn--sm"
                                onClick={handleValidateMapping}
                                disabled={Boolean(busyAction)}
                            >
                                <ListChecks size={13} /> Validate Against Sheet
                            </button>
                        </div>

                        {mappingResult && (
                            <div
                                style={{
                                    padding: "10px 14px",
                                    borderRadius: 8,
                                    marginBottom: 14,
                                    fontSize: 13,
                                    background: mappingResult.valid ? "#f0fdf4" : "#fffbeb",
                                    border: `1px solid ${mappingResult.valid ? "#bbf7d0" : "#fde68a"}`,
                                    color: mappingResult.valid ? "#166534" : "#92400e",
                                }}
                            >
                                <strong>{mappingResult.worksheetName}:</strong> Matched {mappingResult.matched?.length || 0} of {defaultColumns.length} headers.
                                {mappingResult.initializedNew ? " Initialized headers on empty sheet." : ""}
                                {!mappingResult.hasApplicationIdColumn ? " Missing 'Application ID' column — add it for duplicate prevention." : ""}
                            </div>
                        )}

                        <div style={{ overflowX: "auto" }}>
                            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
                                <thead>
                                    <tr style={{ background: "#f8fafc", borderBottom: "1px solid #e2e8f0", textAlign: "left" }}>
                                        <th style={{ padding: "10px 12px" }}>Col</th>
                                        <th style={{ padding: "10px 12px" }}>Website Field</th>
                                        <th style={{ padding: "10px 12px" }}>Google Sheet Header Name</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {defaultColumns.map((col, idx) => (
                                        <tr key={col.key} style={{ borderBottom: "1px solid #f1f5f9" }}>
                                            <td style={{ padding: "8px 12px", fontWeight: 700, color: "#475569", width: 52 }}>
                                                {String.fromCharCode(65 + idx)}
                                            </td>
                                            <td style={{ padding: "8px 12px", color: "#0f172a" }}>{col.label}</td>
                                            <td style={{ padding: "8px 12px" }}>
                                                <input
                                                    className="admin-input"
                                                    style={{ padding: "6px 10px", fontSize: 12.5 }}
                                                    value={form.columnMapping?.[col.key] ?? col.header}
                                                    onChange={(e) =>
                                                        setForm((p) => ({
                                                            ...p,
                                                            columnMapping: { ...p.columnMapping, [col.key]: e.target.value },
                                                        }))
                                                    }
                                                />
                                            </td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                        <div style={{ marginTop: 14 }}>
                            <button type="button" className="admin-btn admin-btn--gold" onClick={handleSaveSettings} disabled={saving}>
                                <Save size={15} /> {saving ? "Saving..." : "Save Column Mapping"}
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {activeTab === "logs" && (
                <div className="admin-card">
                    <div className="admin-card__body">
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14, flexWrap: "wrap", gap: 10 }}>
                            <h3 style={{ margin: 0, fontSize: 16, color: "#0f172a" }}>Synchronization Logs (Sanitized)</h3>
                            <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                                <select
                                    className="admin-select"
                                    style={{ width: "auto", padding: "6px 10px", fontSize: 12.5 }}
                                    value={logStatusFilter}
                                    onChange={(e) => {
                                        setLogStatusFilter(e.target.value);
                                        loadLogs(e.target.value);
                                    }}
                                >
                                    <option value="">All Statuses</option>
                                    <option value="success">Success</option>
                                    <option value="pending">Pending</option>
                                    <option value="failed">Failed</option>
                                    <option value="warning">Warning</option>
                                </select>
                                <button
                                    type="button"
                                    className="admin-btn admin-btn--outline admin-btn--sm"
                                    onClick={() => loadLogs()}
                                    disabled={logsLoading}
                                >
                                    <RefreshCw size={13} /> Refresh
                                </button>
                            </div>
                        </div>

                        {logsLoading ? (
                            <p style={{ color: "#64748b", margin: 0 }}>Loading sync logs...</p>
                        ) : logs.length === 0 ? (
                            <p style={{ color: "#64748b", margin: 0 }}>No synchronization logs recorded yet.</p>
                        ) : (
                            <div style={{ overflowX: "auto" }}>
                                <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 12.5 }}>
                                    <thead>
                                        <tr style={{ background: "#f8fafc", borderBottom: "1px solid #e2e8f0", textAlign: "left" }}>
                                            <th style={{ padding: "9px 10px" }}>Time</th>
                                            <th style={{ padding: "9px 10px" }}>Event</th>
                                            <th style={{ padding: "9px 10px" }}>App ID</th>
                                            <th style={{ padding: "9px 10px" }}>Status</th>
                                            <th style={{ padding: "9px 10px" }}>Row</th>
                                            <th style={{ padding: "9px 10px" }}>Message</th>
                                            <th style={{ padding: "9px 10px" }}>Actor</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {logs.map((log) => (
                                            <tr key={log.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                                                <td style={{ padding: "8px 10px", whiteSpace: "nowrap", color: "#64748b" }}>{formatDateTime(log.createdAt)}</td>
                                                <td style={{ padding: "8px 10px", fontWeight: 600 }}>{log.eventType}</td>
                                                <td style={{ padding: "8px 10px" }}>{log.applicationId || "—"}</td>
                                                <td style={{ padding: "8px 10px" }}><LogStatusBadge status={log.status} /></td>
                                                <td style={{ padding: "8px 10px" }}>{log.sheetRowNumber || "—"}</td>
                                                <td style={{ padding: "8px 10px", color: "#334155" }}>{log.message || "—"}</td>
                                                <td style={{ padding: "8px 10px", color: "#64748b" }}>{log.actor || "system"}</td>
                                            </tr>
                                        ))}
                                    </tbody>
                                </table>
                            </div>
                        )}
                    </div>
                </div>
            )}

            {/* Historical Sync Modal */}
            <AdminModal
                open={histModalOpen}
                onClose={() => setHistModalOpen(false)}
                title="Sync Existing Job Applications"
                size="lg"
                footer={
                    <>
                        <button type="button" className="admin-btn admin-btn--outline" onClick={() => setHistModalOpen(false)}>
                            Close
                        </button>
                        <button
                            type="button"
                            className="admin-btn admin-btn--gold"
                            onClick={handleStartHistoricalSync}
                            disabled={busyAction === "hist-sync" || !histPreview || histPreview.estimatedNewRows === 0}
                        >
                            <Database size={14} /> {busyAction === "hist-sync" ? "Syncing Batch..." : `Start Sync (${Math.min(100, histPreview?.estimatedNewRows || 0)} max/batch)`}
                        </button>
                    </>
                }
            >
                <div className="admin-form-grid" style={{ marginBottom: 16 }}>
                    <div className="admin-field">
                        <label className="admin-label">Sync Mode</label>
                        <select
                            className="admin-select"
                            value={histFilters.mode}
                            onChange={(e) => handleRefreshHistoricalPreview({ ...histFilters, mode: e.target.value })}
                        >
                            <option value="unsynced">Only Unsynced Applications</option>
                            <option value="failed">Retry Failed Applications Only</option>
                            <option value="all">All Existing Applications (Duplicates Skipped)</option>
                        </select>
                    </div>
                    <div className="admin-field">
                        <label className="admin-label">Job Position</label>
                        <select
                            className="admin-select"
                            value={histFilters.jobTitle}
                            onChange={(e) => handleRefreshHistoricalPreview({ ...histFilters, jobTitle: e.target.value })}
                        >
                            <option value="">All Job Positions</option>
                            {(histPreview?.availableJobTitles || []).map((t) => (
                                <option key={t} value={t}>{t}</option>
                            ))}
                        </select>
                    </div>
                    <div className="admin-field">
                        <label className="admin-label">From Date</label>
                        <input
                            type="date"
                            className="admin-input"
                            value={histFilters.fromDate}
                            onChange={(e) => handleRefreshHistoricalPreview({ ...histFilters, fromDate: e.target.value })}
                        />
                    </div>
                    <div className="admin-field">
                        <label className="admin-label">To Date</label>
                        <input
                            type="date"
                            className="admin-input"
                            value={histFilters.toDate}
                            onChange={(e) => handleRefreshHistoricalPreview({ ...histFilters, toDate: e.target.value })}
                        />
                    </div>
                </div>

                {histPreview && (
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 10, marginBottom: 14 }}>
                        <div style={{ background: "#f8fafc", border: "1px solid #e2e8f0", borderRadius: 8, padding: 12 }}>
                            <div style={{ fontSize: 11, color: "#64748b", fontWeight: 600 }}>Eligible</div>
                            <div style={{ fontSize: 22, fontWeight: 800, color: "#0f172a" }}>{histPreview.totalEligible}</div>
                        </div>
                        <div style={{ background: "#f0fdf4", border: "1px solid #bbf7d0", borderRadius: 8, padding: 12 }}>
                            <div style={{ fontSize: 11, color: "#166534", fontWeight: 600 }}>Already Synced</div>
                            <div style={{ fontSize: 22, fontWeight: 800, color: "#15803d" }}>{histPreview.alreadySynced}</div>
                        </div>
                        <div style={{ background: "#fffbeb", border: "1px solid #fde68a", borderRadius: 8, padding: 12 }}>
                            <div style={{ fontSize: 11, color: "#92400e", fontWeight: 600 }}>Pending</div>
                            <div style={{ fontSize: 22, fontWeight: 800, color: "#b45309" }}>{histPreview.pending}</div>
                        </div>
                        <div style={{ background: "#eff6ff", border: "1px solid #bfdbfe", borderRadius: 8, padding: 12 }}>
                            <div style={{ fontSize: 11, color: "#1e40af", fontWeight: 600 }}>Est. New Rows</div>
                            <div style={{ fontSize: 22, fontWeight: 800, color: "#1d4ed8" }}>{histPreview.estimatedNewRows}</div>
                        </div>
                    </div>
                )}

                {histResult && (
                    <div style={{ background: "#f0fdf4", border: "1px solid #bbf7d0", borderRadius: 8, padding: 12, fontSize: 13, color: "#166534" }}>
                        Processed <strong>{histResult.processed}</strong>: Added <strong>{histResult.synced}</strong>, Skipped duplicates <strong>{histResult.skipped}</strong>, Failed <strong>{histResult.failed}</strong>.
                    </div>
                )}
            </AdminModal>
        </div>
    );
}
