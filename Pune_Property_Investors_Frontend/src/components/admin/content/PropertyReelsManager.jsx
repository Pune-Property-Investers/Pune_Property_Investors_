"use client";

import { useEffect, useState } from "react";
import { Plus, Pencil, Trash2, ArrowUp, ArrowDown, Eye, EyeOff, Film, ArrowLeft } from "lucide-react";
import { propertyShortService } from "../../../services/propertyShort.service";
import { useToast } from "../../../context/ToastContext";
import DataTable from "../common/DataTable";
import ConfirmModal from "../common/ConfirmModal";
import VideoUploader from "./VideoUploader";
import ImageUploader, { resolveAssetUrl } from "./ImageUploader";
import LivePagePreview from "../preview/LivePagePreview";

const EMPTY_REEL = {
    title: "",
    developer: "",
    location: "Pune",
    duration: "1:30",
    youtubeUrl: "",
    thumbnail: "",
    description: "",
    visible: true,
};

function normalizeReelRow(item) {
    return {
        ...item,
        youtubeUrl: item.youtubeUrl || item.videoUrl || "",
        videoUrl: item.youtubeUrl || item.videoUrl || "",
        thumbnail: item.thumbnail || item.thumbnailUrl || "",
        duration: item.duration || "1:30",
        visible: item.isVisible !== undefined ? Boolean(item.isVisible) : item.visible !== false,
    };
}

export default function PropertyReelsManager() {
    const { showToast } = useToast();
    const [reels, setReels] = useState([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState("");
    const [editing, setEditing] = useState(null);
    const [saving, setSaving] = useState(false);
    const [deleteTarget, setDeleteTarget] = useState(null);

    async function load() {
        setLoading(true);
        try {
            const list = await propertyShortService.list({ isVisible: "all" });
            setReels(Array.isArray(list) ? list.map(normalizeReelRow) : []);
        } catch (err) {
            showToast(err.message || "Failed to load PPI Reels", "error");
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        load();
    }, []);

    const handleMove = async (id, dir) => {
        const idx = reels.findIndex((r) => String(r.id) === String(id));
        if (idx === -1) return;
        const targetIdx = dir === "up" ? idx - 1 : idx + 1;
        if (targetIdx < 0 || targetIdx >= reels.length) return;
        const copy = [...reels];
        const tmp = copy[idx];
        copy[idx] = copy[targetIdx];
        copy[targetIdx] = tmp;
        const reordered = copy.map((item, i) => ({ ...item, displayOrder: i + 1 }));
        setReels(reordered);
        try {
            await Promise.all([
                propertyShortService.update(reordered[idx].id, { displayOrder: reordered[idx].displayOrder }),
                propertyShortService.update(reordered[targetIdx].id, { displayOrder: reordered[targetIdx].displayOrder }),
            ]);
            showToast("Reordered PPI Reels", "success");
        } catch (err) {
            showToast(err.message || "Failed to reorder reels", "error");
            load();
        }
    };

    const handleToggleVisibility = async (id) => {
        const target = reels.find((r) => String(r.id) === String(id));
        if (!target) return;
        const nextVisible = target.visible === false;
        setReels((prev) =>
            prev.map((r) => (String(r.id) === String(id) ? { ...r, visible: nextVisible, isVisible: nextVisible } : r))
        );
        try {
            await propertyShortService.update(id, { isVisible: nextVisible });
            showToast("Visibility updated", "success");
        } catch (err) {
            showToast(err.message || "Failed to update visibility", "error");
            load();
        }
    };

    const handleSaveEditor = async (e) => {
        e?.preventDefault();
        if (!editing?.title?.trim()) {
            showToast("Reel title is required", "warning");
            return;
        }
        setSaving(true);
        try {
            const payload = {
                title: editing.title.trim(),
                displayTitle: editing.title.trim(),
                developer: (editing.developer || "").trim(),
                location: (editing.location || "Pune").trim(),
                duration: (editing.duration || "1:30").trim(),
                youtubeUrl: (editing.youtubeUrl || editing.videoUrl || "").trim(),
                thumbnailUrl: (editing.thumbnail || "").trim(),
                description: (editing.description || "").trim(),
                isVisible: editing.visible !== false,
                displayOrder: editing.displayOrder ?? reels.length + 1,
            };

            if (editing.id) {
                const updated = await propertyShortService.update(editing.id, payload);
                const normalized = normalizeReelRow(updated);
                setReels((prev) => prev.map((r) => (String(r.id) === String(editing.id) ? normalized : r)));
                showToast("PPI Reel updated", "success");
            } else {
                const created = await propertyShortService.create(payload);
                const normalized = normalizeReelRow(created);
                setReels((prev) => [normalized, ...prev]);
                showToast("PPI Reel added", "success");
            }
            setEditing(null);
        } catch (err) {
            showToast(err.message || "Failed to save PPI Reel", "error");
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async () => {
        if (!deleteTarget) return;
        try {
            await propertyShortService.remove(deleteTarget.id);
            setReels((prev) => prev.filter((r) => String(r.id) !== String(deleteTarget.id)));
            showToast("PPI Reel removed", "success");
            setDeleteTarget(null);
        } catch (err) {
            showToast(err.message || "Failed to delete reel", "error");
        }
    };

    if (editing) {
        return (
            <div>
                <div style={{ marginBottom: 12 }}>
                    <button
                        type="button"
                        className="admin-btn admin-btn--outline admin-btn--sm"
                        onClick={() => setEditing(null)}
                    >
                        <ArrowLeft size={14} /> Back to PPI Reels
                    </button>
                </div>

                <div className="admin-split-editor">
                    <div className="admin-editor-pane">
                        <div className="admin-card__header">
                            <h2 className="admin-card__title">
                                {editing.id ? `Edit PPI Reel: ${editing.title}` : "Add PPI Reel"}
                            </h2>
                        </div>
                        <form className="admin-editor-pane__scroll" onSubmit={handleSaveEditor}>
                            <div className="admin-field">
                                <label className="admin-label">Title *</label>
                                <input
                                    className="admin-input"
                                    value={editing.title}
                                    onChange={(e) => setEditing((p) => ({ ...p, title: e.target.value }))}
                                    placeholder="e.g. Ganga Avanta"
                                />
                            </div>
                            <div className="admin-form-grid">
                                <div className="admin-field">
                                    <label className="admin-label">Developer</label>
                                    <input
                                        className="admin-input"
                                        value={editing.developer || ""}
                                        onChange={(e) => setEditing((p) => ({ ...p, developer: e.target.value }))}
                                    />
                                </div>
                                <div className="admin-field">
                                    <label className="admin-label">Location</label>
                                    <input
                                        className="admin-input"
                                        value={editing.location || ""}
                                        onChange={(e) => setEditing((p) => ({ ...p, location: e.target.value }))}
                                    />
                                </div>
                                <div className="admin-field">
                                    <label className="admin-label">Duration</label>
                                    <input
                                        className="admin-input"
                                        value={editing.duration || ""}
                                        onChange={(e) => setEditing((p) => ({ ...p, duration: e.target.value }))}
                                        placeholder="e.g. 1:15"
                                    />
                                </div>
                            </div>

                            <VideoUploader
                                label="YouTube Shorts / Gumlet / MP4 URL"
                                value={editing.youtubeUrl || editing.videoUrl || ""}
                                onChange={(val) => setEditing((p) => ({ ...p, youtubeUrl: val, videoUrl: val }))}
                            />

                            <ImageUploader
                                label="Optional Fallback Thumbnail"
                                value={editing.thumbnail || ""}
                                onChange={(val) => setEditing((p) => ({ ...p, thumbnail: val }))}
                            />

                            <div className="admin-field">
                                <label className="admin-label">Caption / Description</label>
                                <textarea
                                    className="admin-textarea"
                                    value={editing.description || ""}
                                    onChange={(e) => setEditing((p) => ({ ...p, description: e.target.value }))}
                                />
                            </div>

                            <div style={{ marginBottom: 16 }}>
                                <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13, fontWeight: 600 }}>
                                    <input
                                        type="checkbox"
                                        checked={editing.visible !== false}
                                        onChange={(e) => setEditing((p) => ({ ...p, visible: e.target.checked }))}
                                    />
                                    Visible in Homepage Property Reels
                                </label>
                            </div>

                            <div style={{ display: "flex", justifyContent: "flex-end", gap: 8 }}>
                                <button type="button" className="admin-btn admin-btn--outline" onClick={() => setEditing(null)}>
                                    Cancel
                                </button>
                                <button type="submit" className="admin-btn admin-btn--gold" disabled={saving}>
                                    {saving ? "Saving..." : "Save Reel"}
                                </button>
                            </div>
                        </form>
                    </div>

                    <LivePagePreview mode="short" payload={editing} title="9:16 Vertical Reel Preview" />
                </div>
            </div>
        );
    }

    const filtered = reels.filter((r) => {
        if (!search.trim()) return true;
        const q = search.toLowerCase();
        return [r.title, r.developer, r.location].filter(Boolean).join(" ").toLowerCase().includes(q);
    });

    const columns = [
        {
            key: "title",
            label: "Property Reel",
            render: (row) => (
                <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                    {row.thumbnail ? (
                        <img src={resolveAssetUrl(row.thumbnail)} alt={row.title} className="admin-thumb" />
                    ) : (
                        <div className="admin-thumb" style={{ display: "grid", placeItems: "center", color: "#94a3b8" }}>
                            <Film size={16} />
                        </div>
                    )}
                    <div>
                        <div style={{ fontWeight: 600, color: "#0f172a" }}>{row.title}</div>
                        <div style={{ fontSize: 12, color: "#64748b" }}>
                            {row.developer} • {row.location} • {row.duration || "1:30"}
                        </div>
                    </div>
                </div>
            ),
        },
        {
            key: "order",
            label: "Order",
            render: (row, idx) => (
                <div style={{ display: "flex", gap: 4 }}>
                    <button
                        type="button"
                        className="admin-btn admin-btn--outline admin-btn--sm"
                        onClick={() => handleMove(row.id, "up")}
                        disabled={idx === 0}
                        title="Move Up"
                    >
                        <ArrowUp size={13} />
                    </button>
                    <button
                        type="button"
                        className="admin-btn admin-btn--outline admin-btn--sm"
                        onClick={() => handleMove(row.id, "down")}
                        disabled={idx === filtered.length - 1}
                        title="Move Down"
                    >
                        <ArrowDown size={13} />
                    </button>
                </div>
            ),
        },
        {
            key: "visible",
            label: "Visibility",
            render: (row) => (
                <button
                    type="button"
                    className={`admin-badge ${row.visible !== false ? "admin-badge--green" : "admin-badge--slate"}`}
                    style={{ border: "none", cursor: "pointer" }}
                    onClick={() => handleToggleVisibility(row.id)}
                >
                    {row.visible !== false ? <Eye size={12} /> : <EyeOff size={12} />}
                    {row.visible !== false ? "Visible" : "Hidden"}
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
                        onClick={() => setEditing({ ...EMPTY_REEL, ...row })}
                    >
                        <Pencil size={13} /> Edit &amp; Preview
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
                    <h1 className="admin-page-title">PPI Reels (Property Reels)</h1>
                    <p className="admin-page-subtitle">
                        Manage the &ldquo;Explore Pune Projects Through Reels&rdquo; carousel on the homepage (stored in property_shorts).
                    </p>
                </div>
                <div className="admin-page-actions">
                    <button type="button" className="admin-btn admin-btn--gold" onClick={() => setEditing({ ...EMPTY_REEL })}>
                        <Plus size={16} /> Add PPI Reel
                    </button>
                </div>
            </div>

            <DataTable
                columns={columns}
                rows={filtered}
                loading={loading}
                searchValue={search}
                onSearchChange={setSearch}
                searchPlaceholder="Search PPI reels by title, developer, location..."
                emptyTitle="No PPI reels yet"
                emptyDescription="Add a vertical property reel for the homepage Property Reels carousel."
                emptyAction={
                    <button type="button" className="admin-btn admin-btn--primary" onClick={() => setEditing({ ...EMPTY_REEL })}>
                        <Plus size={15} /> Add PPI Reel
                    </button>
                }
            />

            <ConfirmModal
                open={Boolean(deleteTarget)}
                onClose={() => setDeleteTarget(null)}
                onConfirm={handleDelete}
                title="Delete PPI Reel"
                message={`Remove "${deleteTarget?.title}" from Property Reels?`}
                confirmText="Delete"
                confirmTone="danger"
            />
        </div>
    );
}
