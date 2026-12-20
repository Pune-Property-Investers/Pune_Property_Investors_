"use client";

import { useEffect, useState } from "react";
import { Plus, Pencil, Trash2, ArrowLeft, Eye, EyeOff, Star, Save } from "lucide-react";
import { FaYoutube } from "react-icons/fa";
import { upcomingProjectService } from "../../../services/upcomingProject.service";
import { extractYouTubeId } from "../../../lib/youtube";
import { useToast } from "../../../context/ToastContext";
import DataTable from "../common/DataTable";
import ConfirmModal from "../common/ConfirmModal";

const EMPTY_PROJECT = {
    title: "",
    developer: "",
    location: "Kharadi, Pune",
    locality: "Kharadi",
    badgeText: "COMING SOON",
    reraStatus: "MahaRERA Registered",
    youtubeUrl: "",
    configurations: "3 & 4 BHK",
    price: "",
    launchTimeline: "",
    whatsappNumber: "917019707070",
    displayOrder: 0,
    isActive: true,
    isFeatured: false,
};

export default function PreLaunchedProjectsManager() {
    const { showToast } = useToast();
    const [items, setItems] = useState([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState("");
    const [editing, setEditing] = useState(null);
    const [saving, setSaving] = useState(false);
    const [deleteTarget, setDeleteTarget] = useState(null);

    async function load() {
        setLoading(true);
        try {
            const res = await upcomingProjectService.list({ all: "true" });
            const list = Array.isArray(res) ? res : res?.data;
            setItems(Array.isArray(list) ? list : []);
        } catch (err) {
            showToast(err.message || "Failed to load pre-launched projects", "error");
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        load();
    }, []);

    const handleSave = async (e) => {
        e?.preventDefault();
        if (!editing?.title?.trim() || !editing?.youtubeUrl?.trim()) {
            showToast("Project title and YouTube video URL are required", "warning");
            return;
        }
        setSaving(true);
        try {
            const ytId = extractYouTubeId(editing.youtubeUrl) || editing.youtubeId || "";
            const payload = {
                ...editing,
                youtubeId: ytId,
                displayOrder: Number(editing.displayOrder || 0),
            };
            if (editing.id) {
                await upcomingProjectService.update(editing.id, payload);
                showToast("Pre-launched project updated", "success");
            } else {
                await upcomingProjectService.create(payload);
                showToast("Pre-launched project added", "success");
            }
            setEditing(null);
            await load();
        } catch (err) {
            showToast(err.message || "Failed to save pre-launched project", "error");
        } finally {
            setSaving(false);
        }
    };

    const toggleActive = async (row) => {
        try {
            await upcomingProjectService.update(row.id, { isActive: !row.isActive });
            showToast(row.isActive ? "Project hidden" : "Project activated", "success");
            await load();
        } catch (err) {
            showToast(err.message || "Failed to update status", "error");
        }
    };

    const handleDelete = async () => {
        if (!deleteTarget) return;
        try {
            await upcomingProjectService.delete(deleteTarget.id);
            showToast("Pre-launched project deleted", "success");
            setDeleteTarget(null);
            await load();
        } catch (err) {
            showToast(err.message || "Failed to delete project", "error");
        }
    };

    if (editing) {
        const previewYtId = extractYouTubeId(editing.youtubeUrl) || editing.youtubeId || "";
        return (
            <div>
                <div style={{ marginBottom: 12 }}>
                    <button
                        type="button"
                        className="admin-btn admin-btn--outline admin-btn--sm"
                        onClick={() => setEditing(null)}
                    >
                        <ArrowLeft size={14} /> Back to Pre Lunched Projects
                    </button>
                </div>

                <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1.4fr) minmax(260px, 340px)", gap: 20, alignItems: "start" }}>
                    <form className="admin-card" onSubmit={handleSave}>
                        <div className="admin-card__header">
                            <h3 className="admin-card__title">
                                {editing.id ? `Edit: ${editing.title}` : "Add Pre Lunched Project"}
                            </h3>
                        </div>

                        <div className="admin-form-grid">
                            <div className="admin-field admin-field--full">
                                <label className="admin-label">Project Name *</label>
                                <input
                                    className="admin-input"
                                    value={editing.title || ""}
                                    onChange={(e) => setEditing((s) => ({ ...s, title: e.target.value }))}
                                    placeholder="e.g., Lodha Giardino Phase 2"
                                    required
                                />
                            </div>

                            <div className="admin-field">
                                <label className="admin-label">Developer</label>
                                <input
                                    className="admin-input"
                                    value={editing.developer || ""}
                                    onChange={(e) => setEditing((s) => ({ ...s, developer: e.target.value }))}
                                    placeholder="e.g., Lodha Group"
                                />
                            </div>

                            <div className="admin-field">
                                <label className="admin-label">Locality</label>
                                <input
                                    className="admin-input"
                                    value={editing.locality || ""}
                                    onChange={(e) => setEditing((s) => ({ ...s, locality: e.target.value }))}
                                    placeholder="e.g., Kharadi"
                                />
                            </div>

                            <div className="admin-field">
                                <label className="admin-label">Display Location</label>
                                <input
                                    className="admin-input"
                                    value={editing.location || ""}
                                    onChange={(e) => setEditing((s) => ({ ...s, location: e.target.value }))}
                                    placeholder="e.g., Kharadi, Pune"
                                />
                            </div>

                            <div className="admin-field">
                                <label className="admin-label">Badge Text</label>
                                <input
                                    className="admin-input"
                                    value={editing.badgeText || ""}
                                    onChange={(e) => setEditing((s) => ({ ...s, badgeText: e.target.value }))}
                                    placeholder="e.g., COMING SOON"
                                />
                            </div>

                            <div className="admin-field">
                                <label className="admin-label">RERA Status</label>
                                <input
                                    className="admin-input"
                                    value={editing.reraStatus || ""}
                                    onChange={(e) => setEditing((s) => ({ ...s, reraStatus: e.target.value }))}
                                    placeholder="e.g., MahaRERA Registered"
                                />
                            </div>

                            <div className="admin-field">
                                <label className="admin-label">Configurations</label>
                                <input
                                    className="admin-input"
                                    value={editing.configurations || ""}
                                    onChange={(e) => setEditing((s) => ({ ...s, configurations: e.target.value }))}
                                    placeholder="e.g., 3.5 & 4.5 BHK"
                                />
                            </div>

                            <div className="admin-field">
                                <label className="admin-label">Starting Price</label>
                                <input
                                    className="admin-input"
                                    value={editing.price || ""}
                                    onChange={(e) => setEditing((s) => ({ ...s, price: e.target.value }))}
                                    placeholder="e.g., ₹3.01 Cr*"
                                />
                            </div>

                            <div className="admin-field">
                                <label className="admin-label">Launch Timeline</label>
                                <input
                                    className="admin-input"
                                    value={editing.launchTimeline || ""}
                                    onChange={(e) => setEditing((s) => ({ ...s, launchTimeline: e.target.value }))}
                                    placeholder="e.g., Q4 2026"
                                />
                            </div>

                            <div className="admin-field admin-field--full">
                                <label className="admin-label" style={{ display: "flex", alignItems: "center", gap: 6 }}>
                                    <FaYoutube color="#dc2626" /> YouTube Walkthrough / Shorts Link *
                                </label>
                                <input
                                    className="admin-input"
                                    value={editing.youtubeUrl || ""}
                                    onChange={(e) => setEditing((s) => ({ ...s, youtubeUrl: e.target.value }))}
                                    placeholder="https://www.youtube.com/watch?v=... or https://youtube.com/shorts/..."
                                    required
                                />
                            </div>

                            <div className="admin-field">
                                <label className="admin-label">WhatsApp Number</label>
                                <input
                                    className="admin-input"
                                    value={editing.whatsappNumber || "917019707070"}
                                    onChange={(e) => setEditing((s) => ({ ...s, whatsappNumber: e.target.value }))}
                                />
                            </div>

                            <div className="admin-field">
                                <label className="admin-label">Display Order</label>
                                <input
                                    type="number"
                                    className="admin-input"
                                    value={editing.displayOrder ?? 0}
                                    onChange={(e) => setEditing((s) => ({ ...s, displayOrder: Number(e.target.value) }))}
                                />
                            </div>

                            <div className="admin-field admin-field--full" style={{ display: "flex", gap: 20 }}>
                                <label className="admin-checkbox">
                                    <input
                                        type="checkbox"
                                        checked={editing.isActive !== false}
                                        onChange={(e) => setEditing((s) => ({ ...s, isActive: e.target.checked }))}
                                    />
                                    <span>Visible on Website</span>
                                </label>
                                <label className="admin-checkbox">
                                    <input
                                        type="checkbox"
                                        checked={Boolean(editing.isFeatured)}
                                        onChange={(e) => setEditing((s) => ({ ...s, isFeatured: e.target.checked }))}
                                    />
                                    <span>Featured Default</span>
                                </label>
                            </div>
                        </div>

                        <div className="admin-card__footer" style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
                            <button type="button" className="admin-btn admin-btn--outline" onClick={() => setEditing(null)}>
                                Cancel
                            </button>
                            <button type="submit" className="admin-btn admin-btn--primary" disabled={saving}>
                                <Save size={15} /> {saving ? "Saving..." : "Save Project"}
                            </button>
                        </div>
                    </form>

                    <div className="admin-card">
                        <div className="admin-card__header">
                            <h3 className="admin-card__title">Video Preview</h3>
                        </div>
                        {previewYtId ? (
                            <div style={{ aspectRatio: "16 / 9", borderRadius: 10, overflow: "hidden", background: "#0f172a" }}>
                                <iframe
                                    src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(previewYtId)}?rel=0`}
                                    title={editing.title || "Pre-launch Preview"}
                                    style={{ width: "100%", height: "100%", border: 0 }}
                                    allowFullScreen
                                />
                            </div>
                        ) : (
                            <div style={{ aspectRatio: "16 / 9", borderRadius: 10, background: "#f1f5f9", display: "grid", placeItems: "center", color: "#64748b", fontSize: 13, padding: 16, textAlign: "center" }}>
                                Enter a YouTube link to preview the walkthrough video.
                            </div>
                        )}
                    </div>
                </div>
            </div>
        );
    }

    const filtered = items.filter((it) => {
        if (!search.trim()) return true;
        const q = search.toLowerCase();
        return [it.title, it.developer, it.location, it.locality].filter(Boolean).join(" ").toLowerCase().includes(q);
    });

    const columns = [
        {
            key: "title",
            label: "Pre-Launched Project",
            render: (row) => (
                <div>
                    <div style={{ fontWeight: 600 }}>{row.title}</div>
                    <div style={{ fontSize: 12, color: "var(--admin-muted)" }}>
                        {row.developer || "—"} • {row.location || row.locality || "Pune"}
                    </div>
                </div>
            ),
        },
        {
            key: "price",
            label: "Config & Price",
            render: (row) => (
                <div>
                    <div>{row.configurations || "—"}</div>
                    <div style={{ fontSize: 12, color: "var(--admin-muted)" }}>{row.price || "On Request"}</div>
                </div>
            ),
        },
        {
            key: "isActive",
            label: "Visibility",
            render: (row) => (
                <button
                    type="button"
                    className={`admin-badge ${row.isActive ? "admin-badge--success" : "admin-badge--neutral"}`}
                    style={{ cursor: "pointer", border: "none" }}
                    onClick={() => toggleActive(row)}
                >
                    {row.isActive ? (
                        <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                            <Eye size={11} /> Visible
                        </span>
                    ) : (
                        <span style={{ display: "inline-flex", alignItems: "center", gap: 4 }}>
                            <EyeOff size={11} /> Hidden
                        </span>
                    )}
                </button>
            ),
        },
        {
            key: "actions",
            label: "Actions",
            align: "right",
            render: (row) => (
                <div className="admin-table-actions">
                    <button
                        type="button"
                        className="admin-btn admin-btn--outline admin-btn--sm"
                        onClick={() => setEditing({ ...EMPTY_PROJECT, ...row })}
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

    return (
        <div>
            <div className="admin-page-header">
                <div>
                    <h1 className="admin-page-title">Pre Lunched Project</h1>
                    <p className="admin-page-subtitle">
                        Manage the Pre-Launch Opportunity / Upcoming Luxury Residences video showcase on the homepage.
                    </p>
                </div>
                <button
                    type="button"
                    className="admin-btn admin-btn--primary"
                    onClick={() => setEditing({ ...EMPTY_PROJECT })}
                >
                    <Plus size={16} /> Add Pre Lunched Project
                </button>
            </div>

            <DataTable
                columns={columns}
                rows={filtered}
                loading={loading}
                searchValue={search}
                onSearchChange={setSearch}
                searchPlaceholder="Search pre-launched projects..."
                emptyTitle="No pre-launched projects yet"
                emptyDescription="Add your first pre-launch project with its YouTube walkthrough video."
            />

            <ConfirmModal
                open={Boolean(deleteTarget)}
                title="Delete Pre-Launched Project?"
                message={`Delete "${deleteTarget?.title}"?`}
                confirmLabel="Delete"
                onConfirm={handleDelete}
                onCancel={() => setDeleteTarget(null)}
            />
        </div>
    );
}
