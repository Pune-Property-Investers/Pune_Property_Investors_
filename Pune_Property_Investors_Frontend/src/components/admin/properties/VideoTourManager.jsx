"use client";

import { useEffect, useMemo, useState } from "react";
import {
    Plus,
    Pencil,
    Trash2,
    Film,
    Images,
    ArrowUp,
    ArrowDown,
    ChevronLeft,
    ChevronRight,
} from "lucide-react";
import { featuredPropertyService } from "../../../services/featuredProperty.service";
import { useToast } from "../../../context/ToastContext";
import DataTable from "../common/DataTable";
import AdminModal from "../common/AdminModal";
import ConfirmModal from "../common/ConfirmModal";
import SectionSyncBar from "../common/SectionSyncBar";
import ImageUploader, { resolveAssetUrl } from "../content/ImageUploader";
import VideoUploader from "../content/VideoUploader";
import { FeaturedPropertyCard } from "../../home/FeaturedProperties";

function extractYtId(url = "", fallback = "") {
    if (url) {
        const m = String(url).match(/(?:v=|\/embed\/|youtu\.be\/|\/shorts\/)([a-zA-Z0-9_-]{11})/);
        if (m) return m[1];
    }
    return fallback || "";
}

const EMPTY_TOUR = {
    name: "",
    slug: "",
    brandName: "",
    location: "Pune",
    youtubeUrl: "",
    youtubeId: "",
    startSeconds: 0,
    title: "",
    tagline: "",
    completion: "Under Construction",
    completionSub: "MahaRERA Registered",
    configurations: "2 & 3 BHK",
    configSub: "Premium Apartments",
    carpet: "750 - 1200 Sq.ft.",
    carpetSub: "Carpet Area",
    price: "₹ 1.25 Cr*",
    priceSub: "Starting Price",
    badge: "SAMPLE FLAT TOUR",
    whatsappNumber: "917019707070",
    thumbnail: "",
    displayOrder: 0,
    siteImages: [{ url: "", label: "Site Elevation & Towers" }],
};

function VideoTourLivePreview({ project, totalCount = 1 }) {
    const [isMuted, setIsMuted] = useState(true);
    const previewProject = useMemo(
        () => ({
            ...project,
            name: project.name || "Project Showcase",
            title: project.title || `Experience Premium Living at ${project.name || "Project"}`,
            location: project.location || "Pune",
            completion: project.completion || "Under Construction",
            completionSub: project.completionSub || "MahaRERA Registered",
            configurations: project.configurations || "2 & 3 BHK",
            configSub: project.configSub || "Premium Apartments",
            carpet: project.carpet || "750 - 1200 Sq.ft.",
            carpetSub: project.carpetSub || "Carpet Area",
            price: project.price || "₹ 1.25 Cr*",
            priceSub: project.priceSub || "Starting Price",
        }),
        [project]
    );

    return (
        <div
            style={{
                width: 440,
                height: 365,
                margin: "0 auto",
                overflow: "hidden",
                borderRadius: 14,
                border: "1px solid #e2e8f0",
                background: "#ffffff",
            }}
        >
            <div style={{ width: 880, transform: "scale(0.5)", transformOrigin: "top left" }}>
                <div className="pune-projects-slider-wrapper">
                    <span
                        className="pune-slider-floating-arrow pune-slider-floating-arrow--prev"
                        style={{ pointerEvents: "none" }}
                    >
                        <ChevronLeft size={24} strokeWidth={2.4} />
                    </span>
                    <span
                        className="pune-slider-floating-arrow pune-slider-floating-arrow--next"
                        style={{ pointerEvents: "none" }}
                    >
                        <ChevronRight size={24} strokeWidth={2.4} />
                    </span>
                    <div className="pune-projects-slider-track">
                        <FeaturedPropertyCard
                            project={previewProject}
                            pIdx={0}
                            totalSlides={Math.max(1, totalCount)}
                            isCurrent={true}
                            isMuted={isMuted}
                            isFullSize={true}
                            onToggleSound={() => setIsMuted((m) => !m)}
                            disableLink={true}
                        />
                    </div>
                </div>
            </div>
        </div>
    );
}

export default function VideoTourManager() {
    const { showToast } = useToast();
    const [tours, setTours] = useState([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState("");

    const [modalOpen, setModalOpen] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [form, setForm] = useState(EMPTY_TOUR);
    const [saving, setSaving] = useState(false);

    const [deleteTarget, setDeleteTarget] = useState(null);
    const [deleting, setDeleting] = useState(false);

    const load = async () => {
        setLoading(true);
        try {
            const list = await featuredPropertyService.list();
            setTours(Array.isArray(list) ? list : []);
        } catch (err) {
            showToast(err.message || "Failed to load video tour cards", "error");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        load();
    }, []);

    const filteredTours = useMemo(() => {
        if (!search.trim()) return tours;
        const q = search.toLowerCase();
        return tours.filter((t) =>
            [t.name, t.title, t.location, t.configurations, t.price]
                .filter(Boolean)
                .join(" ")
                .toLowerCase()
                .includes(q)
        );
    }, [tours, search]);

    const openCreate = () => {
        setEditingId(null);
        setForm({
            ...EMPTY_TOUR,
            displayOrder: tours.length + 1,
            siteImages: [{ url: "", label: "Site Elevation & Towers" }],
        });
        setModalOpen(true);
    };

    const openEdit = (tour) => {
        const imgs = Array.isArray(tour.siteImages) && tour.siteImages.length > 0
            ? tour.siteImages.map((img) =>
                  typeof img === "string"
                      ? { url: img, label: "Site Elevation & Towers" }
                      : { url: img.url || "", label: img.label || "" }
              )
            : [{ url: tour.thumbnail || tour.thumbnailUrl || "", label: "Site Elevation & Towers" }];

        setEditingId(tour.id);
        setForm({
            ...EMPTY_TOUR,
            ...tour,
            slug: tour.slug || tour.propertySlug || "",
            thumbnail: tour.thumbnail || tour.thumbnailUrl || "",
            siteImages: imgs,
        });
        setModalOpen(true);
    };

    const updateGalleryItem = (idx, patch) => {
        setForm((p) => ({
            ...p,
            siteImages: p.siteImages.map((item, i) => (i === idx ? { ...item, ...patch } : item)),
        }));
    };

    const addGalleryItem = () => {
        setForm((p) => ({
            ...p,
            siteImages: [...p.siteImages, { url: "", label: `Gallery Photo ${p.siteImages.length + 1}` }],
        }));
    };

    const removeGalleryItem = (idx) => {
        setForm((p) => ({
            ...p,
            siteImages: p.siteImages.filter((_, i) => i !== idx),
        }));
    };

    const moveGalleryItem = (idx, dir) => {
        setForm((p) => {
            const target = idx + dir;
            if (target < 0 || target >= p.siteImages.length) return p;
            const next = [...p.siteImages];
            [next[idx], next[target]] = [next[target], next[idx]];
            return { ...p, siteImages: next };
        });
    };

    const handleSave = async (e) => {
        e?.preventDefault();
        if (!form.name.trim()) {
            showToast("Project name is required", "warning");
            return;
        }
        const cleanedImages = (form.siteImages || []).filter((img) => (img?.url || "").trim());
        const resolvedYtId = extractYtId(form.youtubeUrl, form.youtubeId);

        setSaving(true);
        try {
            const payload = {
                name: form.name.trim(),
                slug:
                    (form.slug || "").trim() ||
                    form.name
                        .toLowerCase()
                        .trim()
                        .replace(/[^a-z0-9]+/g, "-")
                        .replace(/^-+|-+$/g, ""),
                brandName: form.brandName || form.name.trim(),
                location: form.location || "Pune",
                youtubeUrl: form.youtubeUrl || "",
                youtubeId: resolvedYtId,
                startSeconds: Number(form.startSeconds) || 0,
                title: form.title || `Experience Premium Living at ${form.name.trim()}`,
                tagline: form.tagline || "",
                completion: form.completion || "Under Construction",
                completionSub: form.completionSub || "MahaRERA Registered",
                configurations: form.configurations || "",
                configSub: form.configSub || "",
                carpet: form.carpet || "",
                carpetSub: form.carpetSub || "",
                price: form.price || "",
                priceSub: form.priceSub || "Starting Price",
                badge: form.badge || "SAMPLE FLAT TOUR",
                whatsappNumber: (form.whatsappNumber || "").trim(),
                thumbnailUrl: form.thumbnail || cleanedImages[0]?.url || "",
                siteImages: cleanedImages,
                displayOrder: Number(form.displayOrder) || 0,
                isActive: true,
            };

            if (editingId) {
                const updated = await featuredPropertyService.update(editingId, payload);
                setTours((prev) => prev.map((t) => (String(t.id) === String(editingId) ? updated : t)));
                showToast("Video tour card updated", "success");
            } else {
                const created = await featuredPropertyService.create(payload);
                setTours((prev) => [created, ...prev]);
                showToast("Video tour card created", "success");
            }
            setModalOpen(false);
        } catch (err) {
            showToast(err.message || "Failed to save video tour card", "error");
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async () => {
        if (!deleteTarget) return;
        setDeleting(true);
        try {
            await featuredPropertyService.remove(deleteTarget.id);
            setTours((prev) => prev.filter((t) => String(t.id) !== String(deleteTarget.id)));
            showToast("Video tour card deleted", "success");
            setDeleteTarget(null);
        } catch (err) {
            showToast(err.message || "Failed to delete video tour card", "error");
        } finally {
            setDeleting(false);
        }
    };

    const columns = [
        {
            key: "name",
            label: "Video Tour Project",
            render: (row) => {
                const firstImg =
                    row.thumbnail ||
                    row.thumbnailUrl ||
                    (Array.isArray(row.siteImages) && row.siteImages[0]?.url) ||
                    "";
                const slideCount = Array.isArray(row.siteImages) ? row.siteImages.length : 0;
                return (
                    <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                        {firstImg ? (
                            <img
                                src={resolveAssetUrl(firstImg)}
                                alt={row.name}
                                className="admin-thumb"
                                style={{ objectFit: "cover" }}
                            />
                        ) : (
                            <div
                                className="admin-thumb"
                                style={{ display: "grid", placeItems: "center", background: "#f1f5f9", color: "#64748b" }}
                            >
                                <Film size={16} />
                            </div>
                        )}
                        <div>
                            <div style={{ fontWeight: 600, color: "#0f172a" }}>{row.name}</div>
                            <div style={{ fontSize: 12, color: "#64748b" }}>
                                {row.location || "Pune"} • {slideCount} gallery photo{slideCount === 1 ? "" : "s"}
                                {row.youtubeId ? ` • YT: ${row.youtubeId}` : ""}
                            </div>
                        </div>
                    </div>
                );
            },
        },
        {
            key: "specs",
            label: "Config & Carpet",
            render: (row) => (
                <div>
                    <div style={{ fontWeight: 600, color: "#0f172a" }}>{row.configurations || "—"}</div>
                    <div style={{ fontSize: 12, color: "#64748b" }}>{row.carpet || "—"}</div>
                </div>
            ),
        },
        {
            key: "price",
            label: "Price & Completion",
            render: (row) => (
                <div>
                    <div style={{ fontWeight: 600, color: "#0f172a" }}>{row.price || "—"}</div>
                    <div style={{ fontSize: 12, color: "#64748b" }}>{row.completion || "Under Construction"}</div>
                </div>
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
                        onClick={() => openEdit(row)}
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
                    <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                        <h1 className="admin-page-title" style={{ display: "flex", alignItems: "center", gap: 8, margin: 0 }}>
                            <Film size={22} /> Projects Video Tours
                        </h1>
                        <span
                            style={{
                                padding: "4px 12px",
                                borderRadius: 999,
                                fontSize: "0.78rem",
                                fontWeight: 700,
                                background: "rgba(212, 175, 55, 0.16)",
                                color: "#92400e",
                                border: "1px solid rgba(212, 175, 55, 0.35)",
                            }}
                        >
                            Total Tours: {tours.length}
                        </span>
                    </div>
                    <p className="admin-page-subtitle">
                        Manage the Projects Video Tours showcase panel (YouTube video, gallery slideshow, completion, config, carpet, and price) with live preview.
                    </p>
                </div>
                <div className="admin-page-actions">
                    <SectionSyncBar sectionKey="featured-properties" label="Video Tours" onRetrieved={load} />
                    <button type="button" className="admin-btn admin-btn--gold" onClick={openCreate}>
                        <Plus size={16} /> Create Video Tour
                    </button>
                </div>
            </div>

            <DataTable
                columns={columns}
                rows={filteredTours}
                loading={loading}
                searchValue={search}
                onSearchChange={setSearch}
                searchPlaceholder="Search by project name, headline, configuration, or price..."
                emptyTitle="No video tour cards yet"
                emptyDescription="Create a project video tour card with YouTube link, gallery photos, and project specs."
                emptyAction={
                    <button type="button" className="admin-btn admin-btn--primary" onClick={openCreate}>
                        <Plus size={15} /> Create Video Tour
                    </button>
                }
            />

            <AdminModal
                open={modalOpen}
                onClose={() => setModalOpen(false)}
                title={editingId ? `Edit Video Tour: ${form.name}` : "Create Project Video Tour"}
                size="xl"
                maxWidth="1120px"
                closeOnBackdrop={false}
                footer={
                    <>
                        <button type="button" className="admin-btn admin-btn--outline" onClick={() => setModalOpen(false)}>
                            Cancel
                        </button>
                        <button type="button" className="admin-btn admin-btn--gold" onClick={handleSave} disabled={saving}>
                            {saving ? "Saving..." : editingId ? "Save Changes" : "Create Video Tour"}
                        </button>
                    </>
                }
            >
                <div
                    style={{
                        display: "grid",
                        gridTemplateColumns: "minmax(340px, 1.1fr) minmax(360px, 1fr)",
                        gap: 24,
                        alignItems: "start",
                    }}
                >
                    {/* Left: Form */}
                    <form onSubmit={handleSave}>
                        <div className="admin-form-grid">
                            <div className="admin-field">
                                <label className="admin-label">Project Name *</label>
                                <input
                                    className="admin-input"
                                    value={form.name}
                                    onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                                    placeholder="e.g. Godrej Rivergreens"
                                    required
                                />
                            </div>
                            <div className="admin-field">
                                <label className="admin-label">Location</label>
                                <input
                                    className="admin-input"
                                    value={form.location}
                                    onChange={(e) => setForm((p) => ({ ...p, location: e.target.value }))}
                                    placeholder="e.g. Manjari, Pune"
                                />
                            </div>

                            <div className="admin-field admin-field--full">
                                <VideoUploader
                                    label="YouTube Video Link"
                                    value={form.youtubeUrl}
                                    onChange={(val) =>
                                        setForm((p) => ({
                                            ...p,
                                            youtubeUrl: val,
                                            youtubeId: extractYtId(val, p.youtubeId),
                                        }))
                                    }
                                />
                            </div>

                            <div className="admin-field admin-field--full">
                                <label className="admin-label">Video Headline</label>
                                <input
                                    className="admin-input"
                                    value={form.title}
                                    onChange={(e) => setForm((p) => ({ ...p, title: e.target.value }))}
                                    placeholder="e.g. Experience Premium Living at Godrej Rivergreens"
                                />
                            </div>

                            <div className="admin-field admin-field--full">
                                <label className="admin-label">Tagline / Subtitle</label>
                                <input
                                    className="admin-input"
                                    value={form.tagline}
                                    onChange={(e) => setForm((p) => ({ ...p, tagline: e.target.value }))}
                                    placeholder="Short highlight shown below headline"
                                />
                            </div>

                            <div className="admin-field">
                                <label className="admin-label">Completion</label>
                                <input
                                    className="admin-input"
                                    value={form.completion}
                                    onChange={(e) => setForm((p) => ({ ...p, completion: e.target.value }))}
                                />
                            </div>
                            <div className="admin-field">
                                <label className="admin-label">Completion Sub</label>
                                <input
                                    className="admin-input"
                                    value={form.completionSub}
                                    onChange={(e) => setForm((p) => ({ ...p, completionSub: e.target.value }))}
                                />
                            </div>

                            <div className="admin-field">
                                <label className="admin-label">Config</label>
                                <input
                                    className="admin-input"
                                    value={form.configurations}
                                    onChange={(e) => setForm((p) => ({ ...p, configurations: e.target.value }))}
                                />
                            </div>
                            <div className="admin-field">
                                <label className="admin-label">Config Sub</label>
                                <input
                                    className="admin-input"
                                    value={form.configSub}
                                    onChange={(e) => setForm((p) => ({ ...p, configSub: e.target.value }))}
                                />
                            </div>

                            <div className="admin-field">
                                <label className="admin-label">Carpet</label>
                                <input
                                    className="admin-input"
                                    value={form.carpet}
                                    onChange={(e) => setForm((p) => ({ ...p, carpet: e.target.value }))}
                                />
                            </div>
                            <div className="admin-field">
                                <label className="admin-label">Carpet Sub</label>
                                <input
                                    className="admin-input"
                                    value={form.carpetSub}
                                    onChange={(e) => setForm((p) => ({ ...p, carpetSub: e.target.value }))}
                                />
                            </div>

                            <div className="admin-field">
                                <label className="admin-label">Price</label>
                                <input
                                    className="admin-input"
                                    value={form.price}
                                    onChange={(e) => setForm((p) => ({ ...p, price: e.target.value }))}
                                />
                            </div>
                            <div className="admin-field">
                                <label className="admin-label">Price Sub</label>
                                <input
                                    className="admin-input"
                                    value={form.priceSub}
                                    onChange={(e) => setForm((p) => ({ ...p, priceSub: e.target.value }))}
                                />
                            </div>

                            <div className="admin-field">
                                <label className="admin-label">View Details Slug</label>
                                <input
                                    className="admin-input"
                                    value={form.slug}
                                    onChange={(e) => setForm((p) => ({ ...p, slug: e.target.value }))}
                                    placeholder="auto-generated-from-name"
                                />
                            </div>
                            <div className="admin-field">
                                <label className="admin-label">Display Order</label>
                                <input
                                    type="number"
                                    className="admin-input"
                                    value={form.displayOrder}
                                    onChange={(e) => setForm((p) => ({ ...p, displayOrder: Number(e.target.value) || 0 }))}
                                />
                            </div>
                            <div className="admin-field admin-field--full">
                                <label className="admin-label">WhatsApp Number (with country code)</label>
                                <input
                                    className="admin-input"
                                    value={form.whatsappNumber || ""}
                                    onChange={(e) => setForm((p) => ({ ...p, whatsappNumber: e.target.value }))}
                                    placeholder="e.g. 917019707070"
                                />
                            </div>
                        </div>

                        {/* Gallery Slides */}
                        <div
                            style={{
                                marginTop: 14,
                                padding: 14,
                                borderRadius: 12,
                                background: "#f8fafc",
                                border: "1px solid #e2e8f0",
                            }}
                        >
                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
                                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                                    <Images size={16} color="#0f172a" />
                                    <span style={{ fontWeight: 700, fontSize: "0.88rem", color: "#0f172a" }}>
                                        Gallery Photos ({form.siteImages.length})
                                    </span>
                                </div>
                                <button
                                    type="button"
                                    className="admin-btn admin-btn--outline admin-btn--sm"
                                    onClick={addGalleryItem}
                                >
                                    <Plus size={12} /> Add Photo
                                </button>
                            </div>

                            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                                {form.siteImages.map((img, idx) => (
                                    <div
                                        key={idx}
                                        style={{
                                            padding: 10,
                                            borderRadius: 8,
                                            background: "#ffffff",
                                            border: "1px solid #e2e8f0",
                                        }}
                                    >
                                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                                            <span style={{ fontSize: "0.76rem", fontWeight: 700, color: "#334155" }}>
                                                Gallery #{idx + 1}
                                            </span>
                                            <div style={{ display: "flex", gap: 4 }}>
                                                <button
                                                    type="button"
                                                    className="admin-btn admin-btn--outline admin-btn--sm"
                                                    onClick={() => moveGalleryItem(idx, -1)}
                                                    disabled={idx === 0}
                                                >
                                                    <ArrowUp size={12} />
                                                </button>
                                                <button
                                                    type="button"
                                                    className="admin-btn admin-btn--outline admin-btn--sm"
                                                    onClick={() => moveGalleryItem(idx, 1)}
                                                    disabled={idx === form.siteImages.length - 1}
                                                >
                                                    <ArrowDown size={12} />
                                                </button>
                                                {form.siteImages.length > 1 && (
                                                    <button
                                                        type="button"
                                                        className="admin-btn admin-btn--danger admin-btn--sm"
                                                        onClick={() => removeGalleryItem(idx)}
                                                    >
                                                        <Trash2 size={12} />
                                                    </button>
                                                )}
                                            </div>
                                        </div>
                                        <div className="admin-field" style={{ marginBottom: 8 }}>
                                            <input
                                                className="admin-input"
                                                placeholder="Caption (e.g. Site Elevation & Towers)"
                                                value={img.label || ""}
                                                onChange={(e) => updateGalleryItem(idx, { label: e.target.value })}
                                            />
                                        </div>
                                        <ImageUploader
                                            label=""
                                            value={img.url || ""}
                                            projectSlug={form.slug || form.name}
                                            onChange={(val) => updateGalleryItem(idx, { url: val })}
                                        />
                                    </div>
                                ))}
                            </div>
                        </div>
                    </form>

                    {/* Right: Actual Live Panel Preview */}
                    <div style={{ position: "sticky", top: 12 }}>
                        <div
                            style={{
                                fontSize: "0.76rem",
                                fontWeight: 700,
                                textTransform: "uppercase",
                                letterSpacing: 1.2,
                                color: "#b45309",
                                marginBottom: 10,
                                textAlign: "center",
                            }}
                        >
                            Actual Panel Live Preview
                        </div>
                        <VideoTourLivePreview project={form} totalCount={tours.length || 1} />
                        <p style={{ fontSize: "0.75rem", color: "#64748b", textAlign: "center", marginTop: 8 }}>
                            WhatsApp button opens:{" "}
                            <code>wa.me/{String(form.whatsappNumber || "917019707070").replace(/[^0-9]/g, "") || "917019707070"}</code>
                        </p>
                    </div>
                </div>
            </AdminModal>

            <ConfirmModal
                open={Boolean(deleteTarget)}
                onClose={() => setDeleteTarget(null)}
                onConfirm={handleDelete}
                loading={deleting}
                title="Delete Video Tour Card"
                message={`Delete "${deleteTarget?.name}" from Projects Video Tours?`}
                confirmText="Delete Tour"
                confirmTone="danger"
            />
        </div>
    );
}
