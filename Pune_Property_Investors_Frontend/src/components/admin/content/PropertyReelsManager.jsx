"use client";

import { useEffect, useState } from "react";
import { Plus, Pencil, Trash2, ArrowUp, ArrowDown, Eye, EyeOff, Film, ArrowLeft, Save, Image as ImageIcon } from "lucide-react";
import { propertyShortService } from "../../../services/propertyShort.service";
import { contentService } from "../../../services/content.service";
import { useToast } from "../../../context/ToastContext";
import DataTable from "../common/DataTable";
import ConfirmModal from "../common/ConfirmModal";
import VideoUploader from "./VideoUploader";
import { resolveAssetUrl } from "./ImageUploader";
import ThumbnailAdjusterCard from "./ThumbnailAdjusterCard";
import LivePagePreview from "../preview/LivePagePreview";

const EMPTY_REEL = {
    title: "",
    developer: "",
    location: "Pune",
    duration: "1:30",
    youtubeUrl: "",
    thumbnail: "",
    imageAdjustment: { zoom: 100, posX: 50, posY: 50 },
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
    const [universalThumb, setUniversalThumb] = useState({
        thumbnail: "",
        imageAdjustment: { zoom: 100, posX: 50, posY: 50 },
        reelAdjustments: {},
    });
    const [savingUniversal, setSavingUniversal] = useState(false);

    async function load() {
        setLoading(true);
        try {
            const [listRes, univRes] = await Promise.allSettled([
                propertyShortService.list({ isVisible: "all" }),
                contentService.getUniversalReelThumbnail(),
            ]);
            const list = listRes.status === "fulfilled" ? listRes.value : [];
            const univ = univRes.status === "fulfilled" ? (univRes.value?.data || univRes.value) : null;
            if (univ && typeof univ === "object") {
                setUniversalThumb({
                    thumbnail: univ.thumbnail || "",
                    imageAdjustment: { zoom: 100, posX: 50, posY: 50, ...(univ.imageAdjustment || {}) },
                    reelAdjustments: univ.reelAdjustments || {},
                });
            }
            const adjs = univ?.reelAdjustments || {};
            setReels(
                Array.isArray(list)
                    ? list.map((item) => ({
                          ...normalizeReelRow(item),
                          imageAdjustment: adjs[String(item.id)] || { zoom: 100, posX: 50, posY: 50 },
                      }))
                    : []
            );
        } catch (err) {
            showToast(err.message || "Failed to load PPI Reels", "error");
        } finally {
            setLoading(false);
        }
    }

    const handleSaveUniversal = async () => {
        setSavingUniversal(true);
        try {
            const saved = await contentService.saveUniversalReelThumbnail({
                thumbnail: universalThumb.thumbnail,
                imageAdjustment: universalThumb.imageAdjustment,
            });
            const data = saved?.data || saved;
            if (data && typeof data === "object") {
                setUniversalThumb((prev) => ({
                    ...prev,
                    thumbnail: data.thumbnail ?? prev.thumbnail,
                    imageAdjustment: data.imageAdjustment || prev.imageAdjustment,
                }));
            }
            showToast("Universal thumbnail saved for all Shorts & Reels", "success");
        } catch (err) {
            showToast(err.message || "Failed to save universal thumbnail", "error");
        } finally {
            setSavingUniversal(false);
        }
    };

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

            let savedId = editing.id;
            if (editing.id) {
                const updated = await propertyShortService.update(editing.id, payload);
                const normalized = {
                    ...normalizeReelRow(updated),
                    imageAdjustment: editing.imageAdjustment || { zoom: 100, posX: 50, posY: 50 },
                };
                setReels((prev) => prev.map((r) => (String(r.id) === String(editing.id) ? normalized : r)));
                showToast("PPI Reel updated", "success");
            } else {
                const created = await propertyShortService.create(payload);
                savedId = created?.id;
                const normalized = {
                    ...normalizeReelRow(created),
                    imageAdjustment: editing.imageAdjustment || { zoom: 100, posX: 50, posY: 50 },
                };
                setReels((prev) => [normalized, ...prev]);
                showToast("PPI Reel added", "success");
            }
            if (savedId && editing.imageAdjustment) {
                await contentService.saveUniversalReelThumbnail({
                    reelId: savedId,
                    reelAdjustment: editing.imageAdjustment,
                }).catch(() => {});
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

                            <ThumbnailAdjusterCard
                                label="Reel Thumbnail (Leave blank to use Universal Thumbnail)"
                                value={editing.thumbnail || ""}
                                adjustment={editing.imageAdjustment}
                                onChangeUrl={(val) => setEditing((p) => ({ ...p, thumbnail: val }))}
                                onChangeAdjustment={(adj) => setEditing((p) => ({ ...p, imageAdjustment: adj }))}
                                fallbackThumbnail={universalThumb.thumbnail}
                                fallbackAdjustment={universalThumb.imageAdjustment}
                                previewTitle="9:16 Thumbnail Preview"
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

            <div className="admin-card" style={{ marginBottom: 18 }}>
                <div
                    className="admin-card__header"
                    style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}
                >
                    <div>
                        <h3 className="admin-card__title" style={{ display: "flex", alignItems: "center", gap: 8, margin: 0 }}>
                            <ImageIcon size={17} /> Universal Thumbnail (For All Shorts &amp; Reels)
                        </h3>
                        <p style={{ fontSize: 12, color: "var(--admin-muted)", margin: "4px 0 0" }}>
                            Used automatically on any Reel or Short that does not have its own custom thumbnail.
                        </p>
                    </div>
                    <button
                        type="button"
                        className="admin-btn admin-btn--primary admin-btn--sm"
                        onClick={handleSaveUniversal}
                        disabled={savingUniversal}
                    >
                        <Save size={14} /> {savingUniversal ? "Saving..." : "Save Universal Thumbnail"}
                    </button>
                </div>
                <ThumbnailAdjusterCard
                    label="Universal Thumbnail Image"
                    value={universalThumb.thumbnail}
                    adjustment={universalThumb.imageAdjustment}
                    onChangeUrl={(val) => setUniversalThumb((p) => ({ ...p, thumbnail: val }))}
                    onChangeAdjustment={(adj) => setUniversalThumb((p) => ({ ...p, imageAdjustment: adj }))}
                    previewTitle="Universal 9:16 Preview"
                />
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
