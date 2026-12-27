"use client";

import { useEffect, useState, useCallback, useMemo } from "react";
import {
    Trash2,
    RotateCcw,
    Eye,
    AlertTriangle,
    ShieldAlert,
    Search,
    History,
    Clock,
    Layers,
    ChevronLeft,
    ChevronRight,
} from "lucide-react";
import { trashService } from "../../../services/trash.service";
import { useAdminAuth } from "../../../context/AdminAuthContext";
import { useToast } from "../../../context/ToastContext";
import AdminModal from "../common/AdminModal";
import ConfirmModal from "../common/ConfirmModal";

const DEFAULT_PARTITIONS = [
    { key: "properties", label: "Properties" },
    { key: "developers", label: "Developers" },
    { key: "locations", label: "Locations" },
    { key: "amenities", label: "Amenities" },
    { key: "leads", label: "Leads & Enquiries" },
    { key: "blogs", label: "Blogs" },
    { key: "jobs", label: "Jobs & Careers" },
    { key: "career_applications", label: "Career Leads" },
    { key: "seo_redirects", label: "SEO Data" },
    { key: "media", label: "Media & Documents" },
    { key: "featured_projects", label: "Featured Projects" },
    { key: "featured_properties", label: "Featured Properties" },
    { key: "new_launches", label: "New Launches" },
    { key: "upcoming_projects", label: "Upcoming Pre-Launches" },
    { key: "property_shorts", label: "PPI Reels & Shorts" },
    { key: "testimonials", label: "Testimonials" },
    { key: "advertisements", label: "Advertisements" },
    { key: "projects", label: "Projects" },
];

function formatDateTime(val) {
    if (!val) return "—";
    try {
        return new Date(val).toLocaleString("en-IN", {
            dateStyle: "medium",
            timeStyle: "short",
        });
    } catch {
        return String(val);
    }
}

function getUrgencyBadgeStyle(urgency) {
    if (urgency === "red") {
        return { background: "#fef2f2", color: "#b91c1c", border: "1px solid #fecaca" };
    }
    if (urgency === "orange") {
        return { background: "#fffbeb", color: "#b45309", border: "1px solid #fde68a" };
    }
    return { background: "#f0fdf4", color: "#15803d", border: "1px solid #bbf7d0" };
}

export default function TrashBinManager() {
    const { user, loading: authLoading } = useAdminAuth();
    const { showToast } = useToast();

    const normalizedRole = String(user?.role || "").trim().toUpperCase().replace(/[\s-]+/g, "_");
    const isSuperAdmin = normalizedRole === "SUPER_ADMIN";

    const [activeView, setActiveView] = useState("trash"); // "trash" | "audit"
    const [activePartition, setActivePartition] = useState("all");
    const [items, setItems] = useState([]);
    const [summary, setSummary] = useState({ totalTrashed: 0, expiringSoon: 0, byModule: [] });
    const [deletedByUsers, setDeletedByUsers] = useState([]);
    const [loading, setLoading] = useState(true);

    // Filters & pagination
    const [search, setSearch] = useState("");
    const [deletedBy, setDeletedBy] = useState("");
    const [dateFrom, setDateFrom] = useState("");
    const [dateTo, setDateTo] = useState("");
    const [sortBy, setSortBy] = useState("deleted_at");
    const [sortDir, setSortDir] = useState("DESC");
    const [page, setPage] = useState(1);
    const [totalPages, setTotalPages] = useState(1);
    const [total, setTotal] = useState(0);

    // Selection & Modals
    const [selectedIds, setSelectedIds] = useState([]);
    const [detailItem, setDetailItem] = useState(null);
    const [singleDeleteTarget, setSingleDeleteTarget] = useState(null);
    const [typedConfirmModal, setTypedConfirmModal] = useState(null); // { mode: "bulk" | "empty", title, message }
    const [confirmText, setConfirmText] = useState("");
    const [busy, setBusy] = useState(false);

    // Audit Logs
    const [auditLogs, setAuditLogs] = useState([]);
    const [auditPage, setAuditPage] = useState(1);
    const [auditTotalPages, setAuditTotalPages] = useState(1);
    const [auditLoading, setAuditLoading] = useState(false);

    const loadTrash = useCallback(async () => {
        if (!isSuperAdmin) return;
        setLoading(true);
        try {
            const res = await trashService.list({
                moduleKey: activePartition,
                search,
                deletedBy,
                dateFrom,
                dateTo,
                sortBy,
                sortDir,
                page,
                limit: 20,
            });
            setItems(res?.items || []);
            setTotal(Number(res?.total || 0));
            setTotalPages(Number(res?.totalPages || 1));
            if (res?.summary) setSummary(res.summary);
            if (res?.deletedByUsers) setDeletedByUsers(res.deletedByUsers);
            setSelectedIds([]);
        } catch (err) {
            showToast(err.message || "Failed to load Trash Bin", "error");
        } finally {
            setLoading(false);
        }
    }, [isSuperAdmin, activePartition, search, deletedBy, dateFrom, dateTo, sortBy, sortDir, page, showToast]);

    const loadAuditLogs = useCallback(async () => {
        if (!isSuperAdmin) return;
        setAuditLoading(true);
        try {
            const res = await trashService.listAuditLogs({
                page: auditPage,
                limit: 25,
                moduleKey: activePartition !== "all" ? activePartition : "",
            });
            setAuditLogs(res?.items || []);
            setAuditTotalPages(Number(res?.totalPages || 1));
        } catch (err) {
            showToast(err.message || "Failed to load audit logs", "error");
        } finally {
            setAuditLoading(false);
        }
    }, [isSuperAdmin, auditPage, activePartition, showToast]);

    useEffect(() => {
        if (!authLoading && isSuperAdmin) {
            if (activeView === "trash") loadTrash();
            else loadAuditLogs();
        }
    }, [authLoading, isSuperAdmin, activeView, loadTrash, loadAuditLogs]);

    const partitionsWithCounts = useMemo(() => {
        const countMap = new Map();
        const labelMap = new Map();
        DEFAULT_PARTITIONS.forEach((p) => {
            countMap.set(p.key, 0);
            labelMap.set(p.key, p.label);
        });
        (summary.byModule || []).forEach((m) => {
            countMap.set(m.moduleKey, m.count);
            if (m.moduleLabel) labelMap.set(m.moduleKey, m.moduleLabel);
        });
        return Array.from(countMap.entries()).map(([key, count]) => ({
            key,
            label: labelMap.get(key) || key,
            count,
        }));
    }, [summary.byModule]);

    if (!authLoading && !isSuperAdmin) {
        return (
            <div style={{ padding: 48, textAlign: "center", maxWidth: 520, margin: "40px auto", background: "#fff", borderRadius: 16, border: "1px solid #fee2e2" }}>
                <ShieldAlert size={44} style={{ color: "#dc2626", margin: "0 auto 12px" }} />
                <h2 style={{ margin: "0 0 8px", color: "#0f172a" }}>403 — Super Admin Access Only</h2>
                <p style={{ margin: 0, color: "#64748b", fontSize: 14 }}>
                    The Centralized Trash Bin &amp; Data Recovery System is strictly restricted to Super Admin accounts.
                </p>
            </div>
        );
    }

    const allVisibleSelected = items.length > 0 && items.every((item) => selectedIds.includes(item.id));
    const toggleSelectAll = () => {
        if (allVisibleSelected) setSelectedIds([]);
        else setSelectedIds(items.map((item) => item.id));
    };
    const toggleSelectOne = (id) => {
        setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
    };

    const handleRestoreSingle = async (item) => {
        setBusy(true);
        try {
            await trashService.restore(item.id);
            showToast(`Restored "${item.recordName}"`, "success");
            await loadTrash();
        } catch (err) {
            showToast(err.message || "Restore failed", "error");
        } finally {
            setBusy(false);
        }
    };

    const handleBulkRestore = async () => {
        if (selectedIds.length === 0) return;
        setBusy(true);
        try {
            const res = await trashService.bulkRestore(selectedIds);
            showToast(`Restored ${res.restored?.length || 0} record(s)` + (res.failed?.length ? ` (${res.failed.length} failed)` : ""), res.failed?.length ? "error" : "success");
            await loadTrash();
        } catch (err) {
            showToast(err.message || "Bulk restore failed", "error");
        } finally {
            setBusy(false);
        }
    };

    const handleRestoreSection = async () => {
        if (activePartition === "all") return;
        setBusy(true);
        try {
            const res = await trashService.restoreSection(activePartition);
            showToast(`Restored ${res.restored?.length || 0} record(s) in section`, "success");
            await loadTrash();
        } catch (err) {
            showToast(err.message || "Section restore failed", "error");
        } finally {
            setBusy(false);
        }
    };

    const handlePermanentDeleteSingle = async () => {
        if (!singleDeleteTarget) return;
        setBusy(true);
        try {
            await trashService.permanentDelete(singleDeleteTarget.id);
            showToast(`Permanently deleted "${singleDeleteTarget.recordName}"`, "success");
            setSingleDeleteTarget(null);
            await loadTrash();
        } catch (err) {
            showToast(err.message || "Permanent delete failed", "error");
        } finally {
            setBusy(false);
        }
    };

    const handleTypedConfirmAction = async () => {
        if (confirmText.trim() !== "DELETE") {
            showToast("Please type DELETE exactly to confirm", "error");
            return;
        }
        setBusy(true);
        try {
            if (typedConfirmModal.mode === "bulk") {
                const res = await trashService.bulkPermanentDelete(selectedIds, confirmText.trim());
                showToast(`Permanently deleted ${res.deletedCount || 0} record(s)`, "success");
            } else {
                const res = await trashService.emptyTrash(confirmText.trim(), activePartition !== "all" ? activePartition : null);
                showToast(`Emptied ${res.purgedCount || 0} record(s) permanently`, "success");
            }
            setTypedConfirmModal(null);
            setConfirmText("");
            await loadTrash();
        } catch (err) {
            showToast(err.message || "Operation failed", "error");
        } finally {
            setBusy(false);
        }
    };

    return (
        <div>
            <div className="admin-page-header">
                <div>
                    <h1 className="admin-page-title">Trash Bin &amp; Data Recovery</h1>
                    <p className="admin-page-subtitle">
                        Super Admin recovery center. Deleted records are retained independently for 15 days before automatic permanent purge.
                    </p>
                </div>
                <div className="admin-page-actions">
                    <button
                        type="button"
                        className={`admin-btn ${activeView === "audit" ? "admin-btn--primary" : "admin-btn--outline"}`}
                        onClick={() => setActiveView((v) => (v === "trash" ? "audit" : "trash"))}
                    >
                        <History size={15} /> {activeView === "trash" ? "Audit Logs" : "Back to Trash Bin"}
                    </button>
                    {activeView === "trash" && (
                        <button
                            type="button"
                            className="admin-btn admin-btn--danger"
                            disabled={summary.totalTrashed === 0 || busy}
                            onClick={() => {
                                setConfirmText("");
                                setTypedConfirmModal({
                                    mode: "empty",
                                    title: activePartition === "all" ? "Empty Entire Trash Bin" : `Empty ${activePartition} Partition`,
                                    message: "This will permanently destroy all trashed records in this scope. Permanently deleted data CANNOT be restored.",
                                });
                            }}
                        >
                            <Trash2 size={15} /> Empty Trash
                        </button>
                    )}
                </div>
            </div>

            {/* Summary KPI Cards */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 14, marginBottom: 18 }}>
                <div style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: 12, padding: "14px 18px" }}>
                    <div style={{ fontSize: 12, color: "#64748b", display: "flex", alignItems: "center", gap: 6 }}>
                        <Trash2 size={14} /> Total Deleted Records
                    </div>
                    <div style={{ fontSize: 26, fontWeight: 700, color: "#0f172a", marginTop: 4 }}>{summary.totalTrashed}</div>
                </div>
                <div style={{ background: "#fff", border: "1px solid #fecaca", borderRadius: 12, padding: "14px 18px" }}>
                    <div style={{ fontSize: 12, color: "#b91c1c", display: "flex", alignItems: "center", gap: 6 }}>
                        <Clock size={14} /> Expiring Within 3 Days
                    </div>
                    <div style={{ fontSize: 26, fontWeight: 700, color: "#dc2626", marginTop: 4 }}>{summary.expiringSoon}</div>
                </div>
                <div style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: 12, padding: "14px 18px" }}>
                    <div style={{ fontSize: 12, color: "#64748b", display: "flex", alignItems: "center", gap: 6 }}>
                        <Layers size={14} /> Active Partitions
                    </div>
                    <div style={{ fontSize: 26, fontWeight: 700, color: "#0f172a", marginTop: 4 }}>{(summary.byModule || []).length}</div>
                </div>
            </div>

            {/* Partition Tabs */}
            <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginBottom: 16 }}>
                <button
                    type="button"
                    className={`admin-btn admin-btn--sm ${activePartition === "all" ? "admin-btn--primary" : "admin-btn--outline"}`}
                    onClick={() => { setActivePartition("all"); setPage(1); }}
                >
                    All ({summary.totalTrashed})
                </button>
                {partitionsWithCounts.map((part) => (
                    <button
                        key={part.key}
                        type="button"
                        className={`admin-btn admin-btn--sm ${activePartition === part.key ? "admin-btn--primary" : "admin-btn--outline"}`}
                        onClick={() => { setActivePartition(part.key); setPage(1); }}
                    >
                        {part.label} ({part.count})
                    </button>
                ))}
            </div>

            {activeView === "trash" ? (
                <>
                    {/* Filter & Bulk Toolbar */}
                    <div style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: 12, padding: 14, marginBottom: 16, display: "grid", gap: 12 }}>
                        <div style={{ display: "flex", flexWrap: "wrap", gap: 10, alignItems: "center" }}>
                            <div style={{ position: "relative", flex: "1 1 240px" }}>
                                <Search size={15} style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", color: "#94a3b8" }} />
                                <input
                                    className="admin-input"
                                    style={{ paddingLeft: 32 }}
                                    placeholder="Search by record name, ID, or actor..."
                                    value={search}
                                    onChange={(e) => { setSearch(e.target.value); setPage(1); }}
                                />
                            </div>
                            <select
                                className="admin-select"
                                style={{ width: "auto", minWidth: 160 }}
                                value={deletedBy}
                                onChange={(e) => { setDeletedBy(e.target.value); setPage(1); }}
                            >
                                <option value="">Deleted By: All</option>
                                {deletedByUsers.map((u) => (
                                    <option key={u} value={u}>{u}</option>
                                ))}
                            </select>
                            <input
                                type="date"
                                className="admin-input"
                                style={{ width: "auto" }}
                                value={dateFrom}
                                onChange={(e) => { setDateFrom(e.target.value); setPage(1); }}
                                title="Deleted From"
                            />
                            <input
                                type="date"
                                className="admin-input"
                                style={{ width: "auto" }}
                                value={dateTo}
                                onChange={(e) => { setDateTo(e.target.value); setPage(1); }}
                                title="Deleted To"
                            />
                            <select
                                className="admin-select"
                                style={{ width: "auto" }}
                                value={`${sortBy}:${sortDir}`}
                                onChange={(e) => {
                                    const [col, dir] = e.target.value.split(":");
                                    setSortBy(col);
                                    setSortDir(dir);
                                }}
                            >
                                <option value="deleted_at:DESC">Newest Deleted</option>
                                <option value="deleted_at:ASC">Oldest Deleted</option>
                                <option value="purge_at:ASC">Expiring Soonest</option>
                                <option value="record_name:ASC">Name (A–Z)</option>
                            </select>
                        </div>

                        {(selectedIds.length > 0 || activePartition !== "all") && (
                            <div style={{ display: "flex", flexWrap: "wrap", gap: 8, alignItems: "center", paddingTop: 8, borderTop: "1px solid #f1f5f9" }}>
                                {selectedIds.length > 0 && (
                                    <>
                                        <span style={{ fontSize: 13, fontWeight: 600, color: "#0f172a" }}>{selectedIds.length} selected</span>
                                        <button type="button" className="admin-btn admin-btn--sm admin-btn--primary" disabled={busy} onClick={handleBulkRestore}>
                                            <RotateCcw size={13} /> Restore Selected
                                        </button>
                                        <button
                                            type="button"
                                            className="admin-btn admin-btn--sm admin-btn--danger"
                                            disabled={busy}
                                            onClick={() => {
                                                setConfirmText("");
                                                setTypedConfirmModal({
                                                    mode: "bulk",
                                                    title: `Permanently Delete ${selectedIds.length} Record(s)`,
                                                    message: "Selected records will be permanently destroyed and cannot be recovered.",
                                                });
                                            }}
                                        >
                                            <Trash2 size={13} /> Delete Permanently
                                        </button>
                                    </>
                                )}
                                {activePartition !== "all" && items.length > 0 && (
                                    <button type="button" className="admin-btn admin-btn--sm admin-btn--gold" disabled={busy} onClick={handleRestoreSection}>
                                        <RotateCcw size={13} /> Restore All in Section
                                    </button>
                                )}
                            </div>
                        )}
                    </div>

                    {/* Table */}
                    <div style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: 12, overflowX: "auto" }}>
                        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13.5 }}>
                            <thead>
                                <tr style={{ background: "#f8fafc", borderBottom: "1px solid #e2e8f0", textAlign: "left" }}>
                                    <th style={{ padding: "12px 14px", width: 36 }}>
                                        <input type="checkbox" checked={allVisibleSelected} onChange={toggleSelectAll} aria-label="Select all" />
                                    </th>
                                    <th style={{ padding: "12px 14px" }}>Record</th>
                                    <th style={{ padding: "12px 14px" }}>Partition</th>
                                    <th style={{ padding: "12px 14px" }}>Deleted By</th>
                                    <th style={{ padding: "12px 14px" }}>Deleted At</th>
                                    <th style={{ padding: "12px 14px" }}>Purge Date</th>
                                    <th style={{ padding: "12px 14px" }}>Remaining</th>
                                    <th style={{ padding: "12px 14px" }}>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {loading ? (
                                    <tr><td colSpan={8} style={{ padding: 32, textAlign: "center", color: "#64748b" }}>Loading Trash Bin...</td></tr>
                                ) : items.length === 0 ? (
                                    <tr><td colSpan={8} style={{ padding: 36, textAlign: "center", color: "#64748b" }}>No deleted records in this partition.</td></tr>
                                ) : items.map((item) => (
                                    <tr key={item.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                                        <td style={{ padding: "12px 14px" }}>
                                            <input
                                                type="checkbox"
                                                checked={selectedIds.includes(item.id)}
                                                onChange={() => toggleSelectOne(item.id)}
                                                aria-label={`Select ${item.recordName}`}
                                            />
                                        </td>
                                        <td style={{ padding: "12px 14px" }}>
                                            <div style={{ fontWeight: 600, color: "#0f172a" }}>{item.recordName}</div>
                                            <div style={{ fontSize: 12, color: "#64748b" }}>Original ID: {item.originalId}</div>
                                        </td>
                                        <td style={{ padding: "12px 14px" }}>
                                            <span className="admin-badge admin-badge--blue">{item.moduleLabel}</span>
                                        </td>
                                        <td style={{ padding: "12px 14px" }}>
                                            <div>{item.deletedByName}</div>
                                            <div style={{ fontSize: 11.5, color: "#64748b" }}>{item.deletedByRole}</div>
                                        </td>
                                        <td style={{ padding: "12px 14px", color: "#475569" }}>{formatDateTime(item.deletedAt)}</td>
                                        <td style={{ padding: "12px 14px", color: "#475569" }}>{formatDateTime(item.purgeAt)}</td>
                                        <td style={{ padding: "12px 14px" }}>
                                            <span style={{ ...getUrgencyBadgeStyle(item.urgency), padding: "3px 9px", borderRadius: 999, fontSize: 12, fontWeight: 600 }}>
                                                {item.remainingDays} day{item.remainingDays === 1 ? "" : "s"}
                                            </span>
                                        </td>
                                        <td style={{ padding: "12px 14px" }}>
                                            <div style={{ display: "flex", gap: 6 }}>
                                                <button type="button" className="admin-btn admin-btn--outline admin-btn--sm" onClick={() => setDetailItem(item)} title="View Details">
                                                    <Eye size={13} />
                                                </button>
                                                <button type="button" className="admin-btn admin-btn--primary admin-btn--sm" disabled={busy} onClick={() => handleRestoreSingle(item)} title="Restore">
                                                    <RotateCcw size={13} /> Restore
                                                </button>
                                                <button type="button" className="admin-btn admin-btn--danger admin-btn--sm" disabled={busy} onClick={() => setSingleDeleteTarget(item)} title="Delete Permanently">
                                                    <Trash2 size={13} />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>

                    {/* Pagination */}
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 14, fontSize: 13, color: "#64748b" }}>
                        <span>Showing {items.length} of {total} trashed record(s)</span>
                        <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
                            <button type="button" className="admin-btn admin-btn--outline admin-btn--sm" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
                                <ChevronLeft size={14} /> Prev
                            </button>
                            <span>Page {page} of {totalPages}</span>
                            <button type="button" className="admin-btn admin-btn--outline admin-btn--sm" disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>
                                Next <ChevronRight size={14} />
                            </button>
                        </div>
                    </div>
                </>
            ) : (
                /* Audit Logs View */
                <div style={{ background: "#fff", border: "1px solid #e2e8f0", borderRadius: 12, overflowX: "auto" }}>
                    <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13.5 }}>
                        <thead>
                            <tr style={{ background: "#f8fafc", borderBottom: "1px solid #e2e8f0", textAlign: "left" }}>
                                <th style={{ padding: "12px 14px" }}>Timestamp</th>
                                <th style={{ padding: "12px 14px" }}>Action</th>
                                <th style={{ padding: "12px 14px" }}>Module</th>
                                <th style={{ padding: "12px 14px" }}>Record</th>
                                <th style={{ padding: "12px 14px" }}>Actor</th>
                                <th style={{ padding: "12px 14px" }}>Result</th>
                                <th style={{ padding: "12px 14px" }}>Details</th>
                            </tr>
                        </thead>
                        <tbody>
                            {auditLoading ? (
                                <tr><td colSpan={7} style={{ padding: 32, textAlign: "center", color: "#64748b" }}>Loading audit logs...</td></tr>
                            ) : auditLogs.length === 0 ? (
                                <tr><td colSpan={7} style={{ padding: 32, textAlign: "center", color: "#64748b" }}>No audit logs recorded yet.</td></tr>
                            ) : auditLogs.map((log) => (
                                <tr key={log.id} style={{ borderBottom: "1px solid #f1f5f9" }}>
                                    <td style={{ padding: "10px 14px", color: "#475569" }}>{formatDateTime(log.createdAt)}</td>
                                    <td style={{ padding: "10px 14px", fontWeight: 600 }}>{log.action}</td>
                                    <td style={{ padding: "10px 14px" }}>{log.moduleKey}</td>
                                    <td style={{ padding: "10px 14px" }}>{log.recordName || (log.originalId ? `#${log.originalId}` : "—")}</td>
                                    <td style={{ padding: "10px 14px" }}>{log.actorName || "System"}</td>
                                    <td style={{ padding: "10px 14px" }}>
                                        <span className={`admin-badge ${log.result === "SUCCESS" ? "admin-badge--green" : "admin-badge--red"}`}>{log.result}</span>
                                    </td>
                                    <td style={{ padding: "10px 14px", color: "#64748b" }}>{log.details || "—"}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                    <div style={{ display: "flex", justifyContent: "flex-end", gap: 8, padding: 12 }}>
                        <button type="button" className="admin-btn admin-btn--outline admin-btn--sm" disabled={auditPage <= 1} onClick={() => setAuditPage((p) => p - 1)}>Prev</button>
                        <span style={{ fontSize: 13, alignSelf: "center" }}>Page {auditPage} / {auditTotalPages}</span>
                        <button type="button" className="admin-btn admin-btn--outline admin-btn--sm" disabled={auditPage >= auditTotalPages} onClick={() => setAuditPage((p) => p + 1)}>Next</button>
                    </div>
                </div>
            )}

            {/* View Details Modal */}
            <AdminModal
                open={Boolean(detailItem)}
                onClose={() => setDetailItem(null)}
                title={detailItem ? `Deleted Record: ${detailItem.recordName}` : "Record Details"}
                size="lg"
                footer={
                    <>
                        <button type="button" className="admin-btn admin-btn--outline" onClick={() => setDetailItem(null)}>Close</button>
                        {detailItem && (
                            <button type="button" className="admin-btn admin-btn--primary" disabled={busy} onClick={() => { const t = detailItem; setDetailItem(null); handleRestoreSingle(t); }}>
                                <RotateCcw size={14} /> Restore Record
                            </button>
                        )}
                    </>
                }
            >
                {detailItem && (
                    <div style={{ display: "grid", gap: 12 }}>
                        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8, padding: 12, background: "#f8fafc", borderRadius: 8, fontSize: 13 }}>
                            <div><strong>Partition:</strong> {detailItem.moduleLabel}</div>
                            <div><strong>Original ID:</strong> {detailItem.originalId}</div>
                            <div><strong>Deleted By:</strong> {detailItem.deletedByName} ({detailItem.deletedByRole})</div>
                            <div><strong>Deleted At:</strong> {formatDateTime(detailItem.deletedAt)}</div>
                            <div><strong>Purge Date:</strong> {formatDateTime(detailItem.purgeAt)}</div>
                            <div><strong>Remaining:</strong> {detailItem.remainingDays} day(s)</div>
                        </div>
                        {detailItem.relations && (
                            <div style={{ padding: 10, background: "#fffbeb", border: "1px solid #fde68a", borderRadius: 8, fontSize: 13, color: "#92400e" }}>
                                <strong>Relational Info:</strong> {JSON.stringify(detailItem.relations)}
                            </div>
                        )}
                        <pre style={{ maxHeight: 340, overflow: "auto", background: "#0f172a", color: "#e2e8f0", padding: 14, borderRadius: 8, fontSize: 12 }}>
                            {JSON.stringify(detailItem.payload, null, 2)}
                        </pre>
                    </div>
                )}
            </AdminModal>

            {/* Single Permanent Delete Confirmation */}
            <ConfirmModal
                open={Boolean(singleDeleteTarget)}
                onClose={() => setSingleDeleteTarget(null)}
                onConfirm={handlePermanentDeleteSingle}
                loading={busy}
                title="Permanently Delete Record"
                message={`Permanently delete "${singleDeleteTarget?.recordName}"? Permanently deleted data CANNOT be restored through the Trash Bin.`}
                confirmText="Delete Permanently"
                confirmTone="danger"
            />

            {/* Typed "DELETE" Confirmation Modal for Bulk Permanent Delete / Empty Trash */}
            <AdminModal
                open={Boolean(typedConfirmModal)}
                onClose={() => setTypedConfirmModal(null)}
                title={typedConfirmModal?.title || "Confirm Permanent Deletion"}
                footer={
                    <>
                        <button type="button" className="admin-btn admin-btn--outline" onClick={() => setTypedConfirmModal(null)}>Cancel</button>
                        <button
                            type="button"
                            className="admin-btn admin-btn--danger"
                            disabled={busy || confirmText.trim() !== "DELETE"}
                            onClick={handleTypedConfirmAction}
                        >
                            {busy ? "Deleting..." : "Confirm Permanent Delete"}
                        </button>
                    </>
                }
            >
                <div style={{ display: "grid", gap: 12 }}>
                    <div style={{ display: "flex", gap: 10, alignItems: "flex-start", padding: 12, background: "#fef2f2", border: "1px solid #fecaca", borderRadius: 8, color: "#991b1b", fontSize: 13.5 }}>
                        <AlertTriangle size={18} style={{ flexShrink: 0, marginTop: 2 }} />
                        <span>{typedConfirmModal?.message}</span>
                    </div>
                    <div>
                        <label className="admin-label">Type <strong>DELETE</strong> to confirm:</label>
                        <input
                            className="admin-input"
                            value={confirmText}
                            onChange={(e) => setConfirmText(e.target.value)}
                            placeholder="DELETE"
                        />
                    </div>
                </div>
            </AdminModal>
        </div>
    );
}
