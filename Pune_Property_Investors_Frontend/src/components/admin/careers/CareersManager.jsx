"use client";

import { useEffect, useMemo, useState } from "react";
import { Plus, Pencil, Trash2, Briefcase, FileText, ExternalLink, Eye, EyeOff, ArrowUp, ArrowDown, MapPin, Clock, Sparkles, DollarSign, ArrowRight, Download, FileSpreadsheet, RefreshCw, Info } from "lucide-react";
import { FaWhatsapp } from "react-icons/fa6";
import { careerService } from "../../../services/career.service";
import { googleSheetsService } from "../../../services/googleSheets.service";
import { useAdminAuth } from "../../../context/AdminAuthContext";
import { useToast } from "../../../context/ToastContext";
import DataTable from "../common/DataTable";
import StatusBadge from "../common/StatusBadge";
import AdminModal from "../common/AdminModal";
import ConfirmModal from "../common/ConfirmModal";
import SectionSyncBar from "../common/SectionSyncBar";
import ImageUploader, { resolveAssetUrl } from "../content/ImageUploader";

const EMPTY_JOB = {
    title: "",
    department: "Admin & Operations",
    location: "Kharadi, Pune",
    genderCriteria: "Open to All",
    type: "Full-time",
    experience: "1–3 Years",
    salary: "",
    image: "",
    imageAdjustment: { zoom: 100, posX: 50, posY: 50 },
    description: "",
    requirements: "",
    status: "Open",
    isVisible: true,
    displayOrder: 0,
};

const APP_STATUSES = ["New", "Shortlisted", "Interview", "Hired", "Rejected"];

export default function CareersManager() {
    const { user } = useAdminAuth();
    const isSuperAdmin = String(user?.role || "").trim().toUpperCase().replace(/[\s-]+/g, "_") === "SUPER_ADMIN";
    const { showToast } = useToast();
    const [activeTab, setActiveTab] = useState("jobs");
    const [jobs, setJobs] = useState([]);
    const [applications, setApplications] = useState([]);
    const [syncStatusMap, setSyncStatusMap] = useState({});
    const [syncSheetUrl, setSyncSheetUrl] = useState("");
    const [selectedAppIds, setSelectedAppIds] = useState([]);
    const [syncingAppId, setSyncingAppId] = useState(null);
    const [bulkSyncing, setBulkSyncing] = useState(false);
    const [syncDetailsTarget, setSyncDetailsTarget] = useState(null);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState("");

    const [jobModalOpen, setJobModalOpen] = useState(false);
    const [editingJobId, setEditingJobId] = useState(null);
    const [jobForm, setJobForm] = useState(EMPTY_JOB);
    const [savingJob, setSavingJob] = useState(false);

    const [resumePreview, setResumePreview] = useState(null);
    const [deleteTarget, setDeleteTarget] = useState(null);
    const [deleteAppTarget, setDeleteAppTarget] = useState(null);
    const [deleting, setDeleting] = useState(false);

    async function load() {
        setLoading(true);
        try {
            const [jobList, appList, syncRes] = await Promise.all([
                careerService.listJobs({ includeHidden: "true" }),
                careerService.listApplications(),
                googleSheetsService.getStatusMap().catch(() => null),
            ]);
            setJobs(Array.isArray(jobList) ? jobList : []);
            setApplications(Array.isArray(appList) ? appList : []);
            setSyncStatusMap(syncRes?.statusMap || {});
            setSyncSheetUrl(syncRes?.spreadsheetUrl || "");
        } catch (err) {
            showToast(err.message || "Failed to load careers data", "error");
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        load();
    }, []);

    const sortedJobs = useMemo(() => {
        return [...jobs].sort((a, b) => {
            const oa = Number(a.displayOrder) > 0 ? Number(a.displayOrder) : Number.MAX_SAFE_INTEGER;
            const ob = Number(b.displayOrder) > 0 ? Number(b.displayOrder) : Number.MAX_SAFE_INTEGER;
            if (oa !== ob) return oa - ob;
            return Number(b.id) - Number(a.id);
        });
    }, [jobs]);

    const filteredJobs = useMemo(() => {
        if (!search.trim()) return sortedJobs;
        const q = search.toLowerCase();
        return sortedJobs.filter((j) =>
            [j.title, j.department, j.location, j.type].filter(Boolean).join(" ").toLowerCase().includes(q)
        );
    }, [sortedJobs, search]);

    const handleToggleVisibility = async (row) => {
        const nextVisible = row.isVisible === false;
        setJobs((prev) => prev.map((j) => (String(j.id) === String(row.id) ? { ...j, isVisible: nextVisible } : j)));
        try {
            await careerService.updateJob(row.id, { isVisible: nextVisible });
            showToast(nextVisible ? `"${row.title}" is now visible on Career page` : `"${row.title}" is hidden from Career page`, "success");
        } catch (err) {
            setJobs((prev) => prev.map((j) => (String(j.id) === String(row.id) ? { ...j, isVisible: !nextVisible } : j)));
            showToast(err.message || "Failed to update visibility", "error");
        }
    };

    const handleMoveSequence = async (id, direction) => {
        const list = [...sortedJobs];
        const idx = list.findIndex((j) => String(j.id) === String(id));
        const targetIdx = direction === "up" ? idx - 1 : idx + 1;
        if (idx < 0 || targetIdx < 0 || targetIdx >= list.length) return;
        const swapped = [...list];
        [swapped[idx], swapped[targetIdx]] = [swapped[targetIdx], swapped[idx]];
        const reordered = swapped.map((j, i) => ({ ...j, displayOrder: i + 1 }));
        setJobs(reordered);
        try {
            await Promise.all([
                careerService.updateJob(reordered[idx].id, { displayOrder: reordered[idx].displayOrder }),
                careerService.updateJob(reordered[targetIdx].id, { displayOrder: reordered[targetIdx].displayOrder }),
            ]);
            showToast("Career role sequence updated", "success");
        } catch (err) {
            setJobs(list);
            showToast(err.message || "Failed to update sequence", "error");
        }
    };

    const handleSetSequenceOrder = async (row, rawVal) => {
        const nextOrder = Math.max(0, Math.round(Number(rawVal) || 0));
        if (Number(row.displayOrder || 0) === nextOrder) return;
        const prevOrder = Number(row.displayOrder || 0);
        setJobs((prev) => prev.map((j) => (String(j.id) === String(row.id) ? { ...j, displayOrder: nextOrder } : j)));
        try {
            await careerService.updateJob(row.id, { displayOrder: nextOrder });
            showToast(`Sequence for "${row.title}" set to ${nextOrder || "Default"}`, "success");
        } catch (err) {
            setJobs((prev) => prev.map((j) => (String(j.id) === String(row.id) ? { ...j, displayOrder: prevOrder } : j)));
            showToast(err.message || "Failed to update sequence", "error");
        }
    };

    const formatAppliedDateTime = (raw) => {
        if (!raw) return "—";
        const d = new Date(raw);
        if (Number.isNaN(d.getTime())) return String(raw);
        return d.toLocaleString("en-IN", {
            timeZone: "Asia/Kolkata",
            day: "2-digit",
            month: "short",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit",
            hour12: true,
        });
    };

    const filteredApps = useMemo(() => {
        const sorted = [...applications].sort((a, b) => {
            const ta = new Date(a.appliedAt || a.createdAt || a.created_at || 0).getTime() || 0;
            const tb = new Date(b.appliedAt || b.createdAt || b.created_at || 0).getTime() || 0;
            if (tb !== ta) return tb - ta;
            return (Number(b.id) || 0) - (Number(a.id) || 0);
        });
        if (!search.trim()) return sorted;
        const q = search.toLowerCase();
        return sorted.filter((a) =>
            [a.name, a.email, a.jobTitle, a.status].filter(Boolean).join(" ").toLowerCase().includes(q)
        );
    }, [applications, search]);

    const openNewJob = () => {
        setEditingJobId(null);
        setJobForm({ ...EMPTY_JOB });
        setJobModalOpen(true);
    };

    const openEditJob = (job) => {
        setEditingJobId(job.id);
        setJobForm({ ...EMPTY_JOB, ...job });
        setJobModalOpen(true);
    };

    const handleSaveJob = async (e) => {
        e?.preventDefault();
        if (!jobForm.title.trim()) {
            showToast("Job title is required", "warning");
            return;
        }
        setSavingJob(true);
        try {
            if (editingJobId) {
                const updated = await careerService.updateJob(editingJobId, jobForm);
                setJobs((prev) => prev.map((j) => (String(j.id) === String(editingJobId) ? updated : j)));
                showToast("Job opening updated", "success");
            } else {
                const created = await careerService.createJob(jobForm);
                setJobs((prev) => [created, ...prev]);
                showToast("Job opening posted", "success");
            }
            setJobModalOpen(false);
        } catch (err) {
            showToast(err.message || "Failed to save job opening", "error");
        } finally {
            setSavingJob(false);
        }
    };

    const handleDeleteJob = async () => {
        if (!deleteTarget) return;
        setDeleting(true);
        try {
            await careerService.removeJob(deleteTarget.id);
            setJobs((prev) => prev.filter((j) => String(j.id) !== String(deleteTarget.id)));
            showToast("Job opening removed", "success");
            setDeleteTarget(null);
        } catch (err) {
            showToast(err.message || "Failed to delete job", "error");
        } finally {
            setDeleting(false);
        }
    };

    const handleAppStatusChange = async (appId, nextStatus) => {
        try {
            const updated = await careerService.updateApplication(appId, { status: nextStatus });
            setApplications((prev) => prev.map((a) => (String(a.id) === String(appId) ? updated : a)));
            showToast(`Candidate moved to ${nextStatus}`, "success");
        } catch (err) {
            showToast(err.message || "Failed to update candidate status", "error");
        }
    };

    const handleDeleteApplication = async () => {
        if (!deleteAppTarget) return;
        setDeleting(true);
        try {
            await careerService.removeApplication(deleteAppTarget.id);
            setApplications((prev) => prev.filter((a) => String(a.id) !== String(deleteAppTarget.id)));
            showToast("Candidate lead deleted", "success");
            setDeleteAppTarget(null);
        } catch (err) {
            showToast(err.message || "Failed to delete candidate lead", "error");
        } finally {
            setDeleting(false);
        }
    };

    const handleDownloadApplicationsCsv = () => {
        if (!filteredApps.length) {
            showToast("No candidate leads to export", "error");
            return;
        }
        const escapeCsv = (val) => {
            const str = String(val ?? "").replace(/\r?\n/g, " ");
            return `"${str.replace(/"/g, '""')}"`;
        };
        const headers = [
            "Name",
            "Email",
            "Phone",
            "Applied Role",
            "Experience",
            "Gender",
            "Preferred Branch",
            "Resume Link",
            "Hiring Stage",
            "Applied Date",
            "Note",
        ];
        const rows = filteredApps.map((row) => [
            row.name || "",
            row.email || "",
            row.phone || "",
            row.jobTitle || "",
            row.experience || "",
            row.gender || "",
            row.preferredBranch || "",
            row.resumeUrl || (typeof row.resume === "string" ? row.resume : "") || "",
            row.status || "New",
            row.appliedAt || row.createdAt || "",
            row.note || "",
        ]);
        const csvContent = [headers.map(escapeCsv).join(","), ...rows.map((r) => r.map(escapeCsv).join(","))].join("\r\n");
        const blob = new Blob(["\uFEFF" + csvContent], { type: "text/csv;charset=utf-8;" });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.download = `career-leads-${new Date().toISOString().slice(0, 10)}.csv`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
        showToast(`Exported ${filteredApps.length} lead(s) to CSV`, "success");
    };

    const jobColumns = [
        {
            key: "title",
            label: "Role Title",
            render: (row) => (
                <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                    {row.image ? (
                        <img
                            src={row.image}
                            alt={row.title}
                            style={{
                                width: 44,
                                height: 44,
                                borderRadius: 8,
                                objectFit: "cover",
                                flexShrink: 0,
                                border: "1px solid #e2e8f0",
                            }}
                        />
                    ) : (
                        <div
                            style={{
                                width: 44,
                                height: 44,
                                borderRadius: 8,
                                background: "#f1f5f9",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "center",
                                color: "#94a3b8",
                                flexShrink: 0,
                            }}
                        >
                            <Briefcase size={20} />
                        </div>
                    )}
                    <div>
                        <div style={{ fontWeight: 600, color: "#0f172a" }}>{row.title}</div>
                        <div style={{ fontSize: 12, color: "#64748b" }}>
                            {row.department} • {row.location}
                        </div>
                        {row.genderCriteria && row.genderCriteria !== "Open to All" && (
                            <span
                                style={{
                                    display: "inline-block",
                                    marginTop: 4,
                                    fontSize: 10.5,
                                    fontWeight: 600,
                                    padding: "2px 7px",
                                    borderRadius: 4,
                                    background: "#fef3c7",
                                    color: "#92400e",
                                }}
                            >
                                {row.genderCriteria}
                            </span>
                        )}
                    </div>
                </div>
            ),
        },
        {
            key: "experience",
            label: "Type & Experience",
            render: (row) => (
                <div>
                    <div style={{ fontWeight: 500 }}>{row.type || "Full-time"}</div>
                    <div style={{ fontSize: 12, color: "#64748b" }}>{row.experience}</div>
                </div>
            ),
        },
        {
            key: "status",
            label: "Status",
            render: (row) => <StatusBadge status={row.status || "Open"} />,
        },
        {
            key: "displayOrder",
            label: "Sequence",
            render: (row) => {
                const idx = sortedJobs.findIndex((j) => String(j.id) === String(row.id));
                return (
                    <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                        <input
                            type="number"
                            min={0}
                            defaultValue={Number(row.displayOrder) || 0}
                            key={`${row.id}-${row.displayOrder || 0}`}
                            onBlur={(e) => handleSetSequenceOrder(row, e.target.value)}
                            onKeyDown={(e) => {
                                if (e.key === "Enter") e.currentTarget.blur();
                            }}
                            style={{
                                width: 50,
                                padding: "4px 6px",
                                borderRadius: 6,
                                border: "1px solid #cbd5e1",
                                fontSize: 12,
                                fontWeight: 700,
                                textAlign: "center",
                            }}
                        />
                        <button
                            type="button"
                            className="admin-btn admin-btn--outline admin-btn--sm"
                            onClick={() => handleMoveSequence(row.id, "up")}
                            disabled={idx <= 0}
                            title="Move Up"
                            style={{ padding: "4px 6px" }}
                        >
                            <ArrowUp size={12} />
                        </button>
                        <button
                            type="button"
                            className="admin-btn admin-btn--outline admin-btn--sm"
                            onClick={() => handleMoveSequence(row.id, "down")}
                            disabled={idx < 0 || idx >= sortedJobs.length - 1}
                            title="Move Down"
                            style={{ padding: "4px 6px" }}
                        >
                            <ArrowDown size={12} />
                        </button>
                    </div>
                );
            },
        },
        {
            key: "isVisible",
            label: "Live Website",
            render: (row) => (
                <button
                    type="button"
                    className={`admin-badge ${row.isVisible !== false ? "admin-badge--green" : "admin-badge--slate"}`}
                    style={{ border: "none", cursor: "pointer" }}
                    onClick={() => handleToggleVisibility(row)}
                >
                    {row.isVisible !== false ? <Eye size={12} /> : <EyeOff size={12} />}
                    {row.isVisible !== false ? "Visible" : "Hidden"}
                </button>
            ),
        },
        {
            key: "actions",
            label: "Actions",
            render: (row) => (
                <div style={{ display: "flex", gap: 6 }}>
                    <button
                        type="button"
                        className="admin-btn admin-btn--outline admin-btn--sm"
                        onClick={() => openEditJob(row)}
                    >
                        <Pencil size={13} /> Edit
                    </button>
                    <button
                        type="button"
                        className="admin-btn admin-btn--danger admin-btn--sm"
                        onClick={() => setDeleteTarget(row)}
                    >
                        <Trash2 size={13} />
                    </button>
                </div>
            ),
        },
    ];

    const refreshSyncStatus = async () => {
        try {
            const syncRes = await googleSheetsService.getStatusMap();
            setSyncStatusMap(syncRes?.statusMap || {});
            setSyncSheetUrl(syncRes?.spreadsheetUrl || "");
        } catch {
            // Keep existing status map silently
        }
    };

    const handleSyncSingleApp = async (appId) => {
        setSyncingAppId(String(appId));
        try {
            const res = await googleSheetsService.syncSingle(appId);
            await refreshSyncStatus();
            if (res?.status === "synced") {
                showToast(
                    res.skippedDuplicate
                        ? `Already synced at Google Sheet row ${res.rowNumber}`
                        : `Synced to Google Sheet${res.rowNumber ? ` (row ${res.rowNumber})` : ""}`,
                    "success"
                );
            } else {
                showToast(res?.error || `Sync status: ${res?.status}`, "warning");
            }
        } catch (err) {
            showToast(err.message || "Failed to sync application", "error");
        } finally {
            setSyncingAppId(null);
        }
    };

    const handleBulkSyncSelected = async () => {
        if (!selectedAppIds.length) {
            showToast("Select at least one application first", "warning");
            return;
        }
        setBulkSyncing(true);
        try {
            const res = await googleSheetsService.syncBulk(selectedAppIds);
            await refreshSyncStatus();
            setSelectedAppIds([]);
            showToast(
                `Bulk sync done: ${res.synced} added, ${res.skipped} skipped, ${res.failed} failed`,
                res.failed > 0 ? "warning" : "success"
            );
        } catch (err) {
            showToast(err.message || "Bulk sync failed", "error");
        } finally {
            setBulkSyncing(false);
        }
    };

    const toggleSelectApp = (appId) => {
        const key = String(appId);
        setSelectedAppIds((prev) => (prev.includes(key) ? prev.filter((id) => id !== key) : [...prev, key]));
    };

    const toggleSelectAllApps = () => {
        if (selectedAppIds.length === filteredApps.length && filteredApps.length > 0) {
            setSelectedAppIds([]);
        } else {
            setSelectedAppIds(filteredApps.map((a) => String(a.id)));
        }
    };

    const renderSyncBadge = (status) => {
        const s = String(status || "not_synced").toLowerCase();
        if (s === "synced") return <span className="admin-badge admin-badge--green">Synced</span>;
        if (s === "pending") return <span className="admin-badge admin-badge--amber">Pending</span>;
        if (s === "failed") return <span className="admin-badge admin-badge--red">Failed</span>;
        if (s === "processing") return <span className="admin-badge admin-badge--blue">Processing</span>;
        return <span className="admin-badge admin-badge--slate">Not Synced</span>;
    };

    const applicationColumns = [
        ...(isSuperAdmin
            ? [
                  {
                      key: "select",
                      label: (
                          <input
                              type="checkbox"
                              checked={filteredApps.length > 0 && selectedAppIds.length === filteredApps.length}
                              onChange={toggleSelectAllApps}
                              aria-label="Select all applications"
                          />
                      ),
                      render: (row) => (
                          <input
                              type="checkbox"
                              checked={selectedAppIds.includes(String(row.id))}
                              onChange={() => toggleSelectApp(row.id)}
                              aria-label={`Select ${row.name || "application"}`}
                          />
                      ),
                  },
              ]
            : []),
        {
            key: "name",
            label: "Candidate",
            render: (row) => (
                <div>
                    <div style={{ fontWeight: 600, color: "#0f172a" }}>{row.name}</div>
                    <div style={{ fontSize: 12, color: "#64748b" }}>
                        {row.email} • {row.phone}
                    </div>
                </div>
            ),
        },
        {
            key: "jobTitle",
            label: "Applied Role",
            render: (row) => (
                <div>
                    <div style={{ fontWeight: 500 }}>{row.jobTitle}</div>
                    <div style={{ fontSize: 12, color: "#64748b" }}>
                        Exp: {row.experience || "—"} • Applied: {formatAppliedDateTime(row.appliedAt || row.createdAt || row.created_at)}
                    </div>
                </div>
            ),
        },
        {
            key: "resume",
            label: "Resume",
            render: (row) => (
                <button
                    type="button"
                    className="admin-btn admin-btn--outline admin-btn--sm"
                    onClick={() => setResumePreview(row)}
                >
                    <FileText size={13} /> {row.resumeName || "View Resume"}
                </button>
            ),
        },
        {
            key: "googleSheets",
            label: "Google Sheets",
            render: (row) => {
                const info = syncStatusMap[String(row.id)] || {};
                const st = info.syncStatus || "not_synced";
                const isBusy = syncingAppId === String(row.id);
                return (
                    <div style={{ display: "flex", flexDirection: "column", gap: 4 }}>
                        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                            {renderSyncBadge(st)}
                            {info.sheetRowNumber && (
                                <span style={{ fontSize: 11, color: "#64748b" }}>Row {info.sheetRowNumber}</span>
                            )}
                        </div>
                        <div style={{ display: "flex", alignItems: "center", gap: 4, flexWrap: "wrap" }}>
                            <button
                                type="button"
                                className="admin-btn admin-btn--outline admin-btn--sm"
                                style={{ padding: "2px 6px", fontSize: 11 }}
                                onClick={() => handleSyncSingleApp(row.id)}
                                disabled={isBusy}
                                title={st === "failed" ? "Retry Sync" : "Sync Now"}
                            >
                                <RefreshCw size={11} /> {isBusy ? "..." : st === "failed" ? "Retry" : "Sync"}
                            </button>
                            <button
                                type="button"
                                className="admin-btn admin-btn--outline admin-btn--sm"
                                style={{ padding: "2px 6px", fontSize: 11 }}
                                onClick={() => setSyncDetailsTarget({ app: row, info })}
                                title="View Sync Details"
                            >
                                <Info size={11} />
                            </button>
                            {(info.sheetUrl || syncSheetUrl) && (
                                <a
                                    href={info.sheetUrl || syncSheetUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="admin-btn admin-btn--outline admin-btn--sm"
                                    style={{ padding: "2px 6px", fontSize: 11 }}
                                    title="Open in Google Sheet"
                                >
                                    <ExternalLink size={11} />
                                </a>
                            )}
                        </div>
                    </div>
                );
            },
        },
        {
            key: "status",
            label: "Hiring Stage",
            render: (row) => (
                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                    <StatusBadge status={row.status || "New"} />
                    <select
                        className="admin-select"
                        style={{ padding: "4px 8px", fontSize: 12, width: "auto" }}
                        value={row.status || "New"}
                        onChange={(e) => handleAppStatusChange(row.id, e.target.value)}
                    >
                        {APP_STATUSES.map((st) => (
                            <option key={st} value={st}>
                                {st}
                            </option>
                        ))}
                    </select>
                </div>
            ),
        },
        {
            key: "actions",
            label: "Actions",
            render: (row) => (
                <button
                    type="button"
                    className="admin-btn admin-btn--danger admin-btn--sm"
                    onClick={() => setDeleteAppTarget(row)}
                    title="Delete lead"
                    aria-label={`Delete ${row.name || "lead"}`}
                >
                    <Trash2 size={13} />
                </button>
            ),
        },
    ];

    return (
        <div>
            <div className="admin-page-header">
                <div>
                    <h1 className="admin-page-title">Careers &amp; Recruitment</h1>
                    <p className="admin-page-subtitle">
                        Post open real-estate advisory roles, manage candidate applications, and review resumes.
                    </p>
                </div>
                <div className="admin-page-actions">
                    <SectionSyncBar sectionKey="careers" label="Careers" onRetrieved={load} />
                    {activeTab === "applications" && (
                        <>
                            {isSuperAdmin && selectedAppIds.length > 0 && (
                                <button
                                    type="button"
                                    className="admin-btn admin-btn--primary"
                                    onClick={handleBulkSyncSelected}
                                    disabled={bulkSyncing}
                                >
                                    <FileSpreadsheet size={15} /> {bulkSyncing ? "Syncing..." : `Sync Selected (${selectedAppIds.length})`}
                                </button>
                            )}
                            <button
                                type="button"
                                className="admin-btn admin-btn--outline"
                                onClick={handleDownloadApplicationsCsv}
                                disabled={filteredApps.length === 0}
                            >
                                <Download size={15} /> Download CSV
                            </button>
                        </>
                    )}
                    <button type="button" className="admin-btn admin-btn--gold" onClick={openNewJob}>
                        <Plus size={16} /> Post Job Opening
                    </button>
                </div>
            </div>

            <div className="admin-tabs">
                <button
                    type="button"
                    className={`admin-tab ${activeTab === "jobs" ? "admin-tab--active" : ""}`}
                    onClick={() => setActiveTab("jobs")}
                >
                    Job Openings ({jobs.length})
                </button>
                <button
                    type="button"
                    className={`admin-tab ${activeTab === "applications" ? "admin-tab--active" : ""}`}
                    onClick={() => setActiveTab("applications")}
                >
                    Applications &amp; Resumes ({applications.length})
                </button>
            </div>

            {activeTab === "jobs" ? (
                <DataTable
                    columns={jobColumns}
                    rows={filteredJobs}
                    loading={loading}
                    searchValue={search}
                    onSearchChange={setSearch}
                    searchPlaceholder="Search job openings..."
                    emptyTitle="No job openings yet"
                    emptyDescription="Post a role to accept applications from the public Careers page."
                    emptyAction={
                        <button type="button" className="admin-btn admin-btn--primary" onClick={openNewJob}>
                            <Briefcase size={15} /> Post Job Opening
                        </button>
                    }
                />
            ) : (
                <DataTable
                    columns={applicationColumns}
                    rows={filteredApps}
                    loading={loading}
                    searchValue={search}
                    onSearchChange={setSearch}
                    searchPlaceholder="Search candidates by name, role, or stage..."
                    emptyTitle="No candidate applications yet"
                    emptyDescription="Incoming applications from the Careers page will appear here."
                />
            )}

            <AdminModal
                open={jobModalOpen}
                onClose={() => setJobModalOpen(false)}
                title={editingJobId ? `Edit Role: ${jobForm.title}` : "Post Job Opening"}
                size="xl"
                footer={
                    <>
                        <button type="button" className="admin-btn admin-btn--outline" onClick={() => setJobModalOpen(false)}>
                            Cancel
                        </button>
                        <button type="button" className="admin-btn admin-btn--gold" onClick={handleSaveJob} disabled={savingJob}>
                            {savingJob ? "Saving..." : editingJobId ? "Save Role" : "Publish Opening"}
                        </button>
                    </>
                }
            >
                <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr) 360px", gap: 24, alignItems: "start" }}>
                    <form onSubmit={handleSaveJob}>
                    <div className="admin-form-grid">
                        <div className="admin-field admin-field--full">
                            <label className="admin-label">Role Title *</label>
                            <input
                                className="admin-input"
                                value={jobForm.title}
                                onChange={(e) => setJobForm((p) => ({ ...p, title: e.target.value }))}
                                placeholder="e.g. Pre Sales Executive (Female)"
                                required
                            />
                        </div>

                        <div className="admin-field">
                            <label className="admin-label">Department / Category</label>
                            <select
                                className="admin-select"
                                value={jobForm.department}
                                onChange={(e) => setJobForm((p) => ({ ...p, department: e.target.value }))}
                            >
                                <option value="Admin & Operations">Admin & Operations</option>
                                <option value="Sales & Advisory">Sales & Advisory</option>
                                <option value="Marketing & Creative">Marketing & Creative</option>
                                <option value="Technology & IT">Technology & IT</option>
                            </select>
                        </div>

                        <div className="admin-field">
                            <label className="admin-label">Location(s)</label>
                            <input
                                className="admin-input"
                                value={jobForm.location}
                                onChange={(e) => setJobForm((p) => ({ ...p, location: e.target.value }))}
                                placeholder="e.g. Kharadi, Pune or Kharadi & Dighi"
                            />
                        </div>

                        <div className="admin-field">
                            <label className="admin-label">Gender Criteria / Eligibility</label>
                            <input
                                className="admin-input"
                                value={jobForm.genderCriteria || ""}
                                onChange={(e) => setJobForm((p) => ({ ...p, genderCriteria: e.target.value }))}
                                placeholder="e.g. Female Candidates Only / Females: Kharadi & Dighi | Males: Katraj"
                            />
                        </div>

                        <div className="admin-field">
                            <label className="admin-label">Salary / Compensation</label>
                            <input
                                className="admin-input"
                                value={jobForm.salary || ""}
                                onChange={(e) => setJobForm((p) => ({ ...p, salary: e.target.value }))}
                                placeholder="e.g. ₹25,000 – ₹40,000 / month + Incentives"
                            />
                        </div>

                        <div className="admin-field">
                            <label className="admin-label">Employment Type</label>
                            <select
                                className="admin-select"
                                value={jobForm.type}
                                onChange={(e) => setJobForm((p) => ({ ...p, type: e.target.value }))}
                            >
                                <option value="Full-time">Full-time</option>
                                <option value="Part-time">Part-time</option>
                                <option value="Contract">Contract / Project</option>
                            </select>
                        </div>

                        <div className="admin-field">
                            <label className="admin-label">Experience</label>
                            <input
                                className="admin-input"
                                value={jobForm.experience}
                                onChange={(e) => setJobForm((p) => ({ ...p, experience: e.target.value }))}
                                placeholder="e.g. 1–3 Years"
                            />
                        </div>

                        <div className="admin-field">
                            <label className="admin-label">Status</label>
                            <select
                                className="admin-select"
                                value={jobForm.status}
                                onChange={(e) => setJobForm((p) => ({ ...p, status: e.target.value }))}
                            >
                                <option value="Open">Open</option>
                                <option value="Closed">Closed</option>
                            </select>
                        </div>

                        <div className="admin-field">
                            <label className="admin-label">Live Website Visibility</label>
                            <select
                                className="admin-select"
                                value={jobForm.isVisible !== false ? "visible" : "hidden"}
                                onChange={(e) => setJobForm((p) => ({ ...p, isVisible: e.target.value === "visible" }))}
                            >
                                <option value="visible">Visible on Career Page</option>
                                <option value="hidden">Hidden from Career Page</option>
                            </select>
                        </div>

                        <div className="admin-field">
                            <label className="admin-label">Sequence Order (1 = First, 0 = Default)</label>
                            <input
                                type="number"
                                min={0}
                                className="admin-input"
                                value={jobForm.displayOrder ?? 0}
                                onChange={(e) =>
                                    setJobForm((p) => ({
                                        ...p,
                                        displayOrder: Math.max(0, Math.round(Number(e.target.value) || 0)),
                                    }))
                                }
                            />
                        </div>

                        <div className="admin-field admin-field--full">
                            <ImageUploader
                                label="Role Card Banner Image (Upload, Media Library, or URL)"
                                value={jobForm.image || ""}
                                developerSlug="careers"
                                projectSlug={jobForm.title || "roles"}
                                onChange={(val) => setJobForm((p) => ({ ...p, image: val }))}
                            />
                            {(() => {
                                const adj = {
                                    zoom: 100,
                                    posX: 50,
                                    posY: 50,
                                    ...(jobForm.imageAdjustment || {}),
                                };
                                const isModified = adj.zoom !== 100 || adj.posX !== 50 || adj.posY !== 50;
                                const updateAdj = (field, val) =>
                                    setJobForm((p) => ({
                                        ...p,
                                        imageAdjustment: {
                                            zoom: 100,
                                            posX: 50,
                                            posY: 50,
                                            ...(p.imageAdjustment || {}),
                                            [field]: val,
                                        },
                                    }));
                                return (
                                    <div
                                        style={{
                                            marginTop: 8,
                                            padding: "8px 10px",
                                            borderRadius: 8,
                                            background: "#ffffff",
                                            border: "1px solid #e2e8f0",
                                        }}
                                    >
                                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                                            <span style={{ fontSize: "0.72rem", fontWeight: 700, color: "#475569" }}>
                                                Image Adjuster
                                            </span>
                                            {isModified && (
                                                <button
                                                    type="button"
                                                    onClick={() =>
                                                        setJobForm((p) => ({
                                                            ...p,
                                                            imageAdjustment: { zoom: 100, posX: 50, posY: 50 },
                                                        }))
                                                    }
                                                    style={{
                                                        background: "transparent",
                                                        border: "none",
                                                        color: "#b45309",
                                                        fontSize: "0.7rem",
                                                        fontWeight: 700,
                                                        cursor: "pointer",
                                                        padding: 0,
                                                    }}
                                                >
                                                    Reset
                                                </button>
                                            )}
                                        </div>
                                        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8 }}>
                                            <label style={{ fontSize: "0.7rem", color: "#64748b", display: "flex", flexDirection: "column", gap: 2 }}>
                                                <span>Zoom: {Math.min(200, Math.max(50, Number(adj.zoom) || 100))}%</span>
                                                <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                                                    <span style={{ fontWeight: 700, fontSize: "0.85rem", lineHeight: 1, color: "#475569", userSelect: "none" }} title="Zoom Out (−)">−</span>
                                                    <input
                                                        type="range"
                                                        min={50}
                                                        max={200}
                                                        step={5}
                                                        value={Math.min(200, Math.max(50, Number(adj.zoom) || 100))}
                                                        onChange={(e) => updateAdj("zoom", Math.min(200, Math.max(50, Number(e.target.value) || 100)))}
                                                        style={{ flex: 1, width: "100%", cursor: "pointer" }}
                                                    />
                                                    <span style={{ fontWeight: 700, fontSize: "0.85rem", lineHeight: 1, color: "#475569", userSelect: "none" }} title="Zoom In (+)">+</span>
                                                </div>
                                            </label>
                                            <label style={{ fontSize: "0.7rem", color: "#64748b", display: "flex", flexDirection: "column", gap: 2 }}>
                                                <span>Left/Right: {adj.posX}%</span>
                                                <input
                                                    type="range"
                                                    min={0}
                                                    max={100}
                                                    step={5}
                                                    value={adj.posX}
                                                    onChange={(e) => updateAdj("posX", Number(e.target.value))}
                                                    style={{ width: "100%", cursor: "pointer" }}
                                                />
                                            </label>
                                            <label style={{ fontSize: "0.7rem", color: "#64748b", display: "flex", flexDirection: "column", gap: 2 }}>
                                                <span>Up/Down: {adj.posY}%</span>
                                                <input
                                                    type="range"
                                                    min={0}
                                                    max={100}
                                                    step={5}
                                                    value={adj.posY}
                                                    onChange={(e) => updateAdj("posY", Number(e.target.value))}
                                                    style={{ width: "100%", cursor: "pointer" }}
                                                />
                                            </label>
                                        </div>
                                    </div>
                                );
                            })()}
                        </div>
                    </div>

                    <div className="admin-field">
                        <label className="admin-label">Role Description</label>
                        <textarea
                            className="admin-textarea"
                            value={jobForm.description}
                            onChange={(e) => setJobForm((p) => ({ ...p, description: e.target.value }))}
                        />
                    </div>
                    <div className="admin-field">
                        <label className="admin-label">Requirements</label>
                        <textarea
                            className="admin-textarea"
                            value={jobForm.requirements}
                            onChange={(e) => setJobForm((p) => ({ ...p, requirements: e.target.value }))}
                        />
                    </div>
                </form>

                {/* Live Career Card Preview */}
                <div style={{ position: "sticky", top: 12 }}>
                    <div style={{ fontSize: "0.72rem", fontWeight: 800, letterSpacing: "0.08em", color: "#b45309", textTransform: "uppercase", marginBottom: 10 }}>
                        Actual Career Card Preview
                    </div>
                    <div
                        style={{
                            borderRadius: 16,
                            border: "1px solid #e2e8f0",
                            background: "#ffffff",
                            overflow: "hidden",
                            boxShadow: "0 10px 30px rgba(15, 23, 42, 0.08)",
                        }}
                    >
                        <div style={{ position: "relative", height: 210, background: "#0f172a", overflow: "hidden" }}>
                            {(() => {
                                const previewSrc =
                                    resolveAssetUrl(jobForm.image) ||
                                    "https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&w=800&q=80";
                                const zoom = Math.min(200, Math.max(50, Number(jobForm.imageAdjustment?.zoom) || 100)) / 100;
                                const posX = jobForm.imageAdjustment?.posX !== undefined ? Number(jobForm.imageAdjustment.posX) : 50;
                                const posY = jobForm.imageAdjustment?.posY !== undefined ? Number(jobForm.imageAdjustment.posY) : 50;
                                return (
                                    <>
                                        {zoom < 1 && (
                                            <img
                                                src={previewSrc}
                                                alt=""
                                                aria-hidden="true"
                                                style={{
                                                    position: "absolute",
                                                    inset: 0,
                                                    width: "100%",
                                                    height: "100%",
                                                    objectFit: "cover",
                                                    objectPosition: `${posX}% ${posY}%`,
                                                    filter: "blur(18px) brightness(0.75)",
                                                    transform: "scale(1.15)",
                                                    pointerEvents: "none",
                                                }}
                                            />
                                        )}
                                        <img
                                            src={previewSrc}
                                            alt={jobForm.title || "Career Role"}
                                            style={{
                                                position: "relative",
                                                width: "100%",
                                                height: "100%",
                                                objectFit: zoom < 1 ? "contain" : "cover",
                                                objectPosition: `${posX}% ${posY}%`,
                                                transform: zoom !== 1 ? `scale(${zoom})` : undefined,
                                                transformOrigin: `${posX}% ${posY}%`,
                                                display: "block",
                                            }}
                                        />
                                    </>
                                );
                            })()}
                            <div
                                style={{
                                    position: "absolute",
                                    top: 12,
                                    left: 12,
                                    right: 12,
                                    display: "flex",
                                    justifyContent: "space-between",
                                    alignItems: "center",
                                    gap: 8,
                                }}
                            >
                                <span
                                    style={{
                                        background: "rgba(255, 255, 255, 0.96)",
                                        color: "#0f172a",
                                        fontSize: 10.5,
                                        fontWeight: 800,
                                        textTransform: "uppercase",
                                        letterSpacing: "0.05em",
                                        padding: "5px 12px",
                                        borderRadius: 9999,
                                    }}
                                >
                                    {jobForm.department || "OPEN ROLE"}
                                </span>
                                <span
                                    style={{
                                        background: "rgba(15, 23, 42, 0.78)",
                                        color: "#ffffff",
                                        fontSize: 11,
                                        fontWeight: 600,
                                        padding: "5px 12px",
                                        borderRadius: 9999,
                                    }}
                                >
                                    {jobForm.type || "Full-time"}
                                </span>
                            </div>
                        </div>

                        <div style={{ padding: 18, display: "flex", flexDirection: "column", gap: 12 }}>
                            <h3 style={{ margin: 0, fontSize: "1.12rem", fontWeight: 700, color: "#0f172a", lineHeight: 1.35 }}>
                                {jobForm.title || "Senior Real Estate Investment Advisor"}
                            </h3>

                            <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                                <span style={{ display: "inline-flex", alignItems: "center", gap: 5, fontSize: 12, color: "#475569", border: "1px solid #e2e8f0", borderRadius: 8, padding: "4px 10px" }}>
                                    <MapPin size={12} color="#d97706" /> {jobForm.location || "Kharadi, Pune"}
                                </span>
                                {jobForm.experience && (
                                    <span style={{ display: "inline-flex", alignItems: "center", gap: 5, fontSize: 12, color: "#475569", border: "1px solid #e2e8f0", borderRadius: 8, padding: "4px 10px" }}>
                                        <Clock size={12} color="#d97706" /> {jobForm.experience}
                                    </span>
                                )}
                                {jobForm.genderCriteria && jobForm.genderCriteria !== "Open to All" && (
                                    <span style={{ display: "inline-flex", alignItems: "center", gap: 5, fontSize: 12, color: "#92400e", background: "#fef3c7", borderRadius: 8, padding: "4px 10px" }}>
                                        <Sparkles size={11} /> {jobForm.genderCriteria}
                                    </span>
                                )}
                            </div>

                            {jobForm.salary && (
                                <div style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 12.5, fontWeight: 700, color: "#15803d", background: "#f0fdf4", border: "1px solid #bbf7d0", borderRadius: 8, padding: "6px 10px" }}>
                                    <DollarSign size={14} /> {jobForm.salary}
                                </div>
                            )}

                            <p style={{ margin: 0, fontSize: "0.84rem", color: "#64748b", lineHeight: 1.5, display: "-webkit-box", WebkitLineClamp: 3, WebkitBoxOrient: "vertical", overflow: "hidden" }}>
                                {jobForm.description || "Guide high-net-worth clients and homebuyers in making informed property purchases across Pune."}
                            </p>

                            <div style={{ display: "flex", gap: 10, paddingTop: 4 }}>
                                <span
                                    style={{
                                        width: 42,
                                        height: 42,
                                        borderRadius: 10,
                                        background: "#f0fdf4",
                                        border: "1px solid #bbf7d0",
                                        display: "inline-flex",
                                        alignItems: "center",
                                        justifyContent: "center",
                                        color: "#16a34a",
                                        flexShrink: 0,
                                    }}
                                >
                                    <FaWhatsapp size={18} />
                                </span>
                                <span
                                    style={{
                                        flex: 1,
                                        height: 42,
                                        borderRadius: 10,
                                        background: "#0f172a",
                                        color: "#ffffff",
                                        fontSize: 13.5,
                                        fontWeight: 700,
                                        display: "inline-flex",
                                        alignItems: "center",
                                        justifyContent: "center",
                                        gap: 6,
                                    }}
                                >
                                    Apply Online <ArrowRight size={14} />
                                </span>
                            </div>
                        </div>
                    </div>
                </div>
                </div>
            </AdminModal>

            <AdminModal
                open={Boolean(resumePreview)}
                onClose={() => setResumePreview(null)}
                title={resumePreview ? `Candidate Resume: ${resumePreview.name}` : "Resume Preview"}
                footer={
                    <>
                        {resumePreview?.resumeUrl && (
                            <a
                                href={resumePreview.resumeUrl}
                                target="_blank"
                                rel="noreferrer"
                                className="admin-btn admin-btn--outline"
                            >
                                <ExternalLink size={14} /> Open Original File
                            </a>
                        )}
                        <button type="button" className="admin-btn admin-btn--primary" onClick={() => setResumePreview(null)}>
                            Close
                        </button>
                    </>
                }
            >
                {resumePreview && (
                    <div style={{ display: "grid", gap: 12 }}>
                        <div style={{ padding: 14, background: "#f8fafc", borderRadius: 10, border: "1px solid #e2e8f0" }}>
                            <div><strong>Candidate:</strong> {resumePreview.name}</div>
                            <div><strong>Role:</strong> {resumePreview.jobTitle}</div>
                            <div><strong>Email:</strong> {resumePreview.email}</div>
                            <div><strong>Phone:</strong> {resumePreview.phone}</div>
                            <div><strong>Experience:</strong> {resumePreview.experience}</div>
                            <div><strong>Resume File:</strong> {resumePreview.resumeName || resumePreview.resumeUrl}</div>
                        </div>
                    </div>
                )}
            </AdminModal>

            <ConfirmModal
                open={Boolean(deleteTarget)}
                onClose={() => setDeleteTarget(null)}
                onConfirm={handleDeleteJob}
                loading={deleting}
                title="Delete Job Opening"
                message={`Delete "${deleteTarget?.title}"?`}
                confirmText="Delete Job"
                confirmTone="danger"
            />

            <ConfirmModal
                open={Boolean(deleteAppTarget)}
                onClose={() => setDeleteAppTarget(null)}
                onConfirm={handleDeleteApplication}
                loading={deleting}
                title="Delete Candidate Lead"
                message={`Delete application from "${deleteAppTarget?.name || "this candidate"}"?`}
                confirmText="Delete Lead"
                confirmTone="danger"
            />

            <AdminModal
                open={Boolean(syncDetailsTarget)}
                onClose={() => setSyncDetailsTarget(null)}
                title={syncDetailsTarget ? `Google Sheets Sync Details — ${syncDetailsTarget.app?.name || ""}` : "Sync Details"}
                footer={
                    <>
                        {(syncDetailsTarget?.info?.sheetUrl || syncSheetUrl) && (
                            <a
                                href={syncDetailsTarget?.info?.sheetUrl || syncSheetUrl}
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
                            onClick={async () => {
                                const id = syncDetailsTarget?.app?.id;
                                if (id !== undefined) {
                                    await handleSyncSingleApp(id);
                                    setSyncDetailsTarget(null);
                                }
                            }}
                        >
                            <RefreshCw size={14} /> Sync / Retry Now
                        </button>
                        <button type="button" className="admin-btn admin-btn--primary" onClick={() => setSyncDetailsTarget(null)}>
                            Close
                        </button>
                    </>
                }
            >
                {syncDetailsTarget && (
                    <div style={{ display: "grid", gap: 10, fontSize: 13.5 }}>
                        <div style={{ padding: 14, background: "#f8fafc", borderRadius: 10, border: "1px solid #e2e8f0", display: "grid", gap: 6 }}>
                            <div><strong>Application ID:</strong> PPI-APP-{String(syncDetailsTarget.app.id).padStart(5, "0")}</div>
                            <div><strong>Status:</strong> {renderSyncBadge(syncDetailsTarget.info?.syncStatus)}</div>
                            <div><strong>Attempts:</strong> {syncDetailsTarget.info?.syncAttempts || 0} / 6</div>
                            <div><strong>Google Sheet Row:</strong> {syncDetailsTarget.info?.sheetRowNumber || "Not assigned yet"}</div>
                            <div><strong>Last Synced:</strong> {syncDetailsTarget.info?.lastSyncAt ? new Date(syncDetailsTarget.info.lastSyncAt).toLocaleString("en-IN") : "Never"}</div>
                            {syncDetailsTarget.info?.nextRetryAt && (
                                <div><strong>Next Auto Retry:</strong> {new Date(syncDetailsTarget.info.nextRetryAt).toLocaleString("en-IN")}</div>
                            )}
                            {syncDetailsTarget.info?.lastError && (
                                <div style={{ color: "#b91c1c", background: "#fef2f2", padding: "8px 10px", borderRadius: 6, marginTop: 4 }}>
                                    <strong>Last Error ({syncDetailsTarget.info.lastErrorCode || "ERROR"}):</strong> {syncDetailsTarget.info.lastError}
                                    {syncDetailsTarget.info.isPermanentError && (
                                        <div style={{ marginTop: 4, fontSize: 12 }}>Permanent configuration error — fix settings before retrying.</div>
                                    )}
                                </div>
                            )}
                        </div>
                    </div>
                )}
            </AdminModal>
        </div>
    );
}

