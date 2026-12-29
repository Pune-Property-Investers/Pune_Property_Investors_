"use client";

import { useEffect, useMemo, useState } from "react";
import { Plus, Pencil, Trash2, Sparkles, Images, ArrowUp, ArrowDown } from "lucide-react";
import { newLaunchService } from "../../../services/newLaunch.service";
import { developerService } from "../../../services/developer.service";
import { useToast } from "../../../context/ToastContext";
import DataTable from "../common/DataTable";
import AdminModal from "../common/AdminModal";
import ConfirmModal from "../common/ConfirmModal";
import SectionSyncBar from "../common/SectionSyncBar";
import ImageUploader, { resolveAssetUrl } from "../content/ImageUploader";
import { NewLaunchProjectCard } from "../../home/NewLaunchProjects";

const EMPTY_NEW_LAUNCH = {
    name: "",
    slug: "",
    developer: "",
    developerLogoSize: 125,
    propertyType: "",
    typeBadge: "",
    price: "",
    area: "",
    location: "",
    configuration: "",
    isFeatured: true,
    displayOrder: 0,
    gallery: [""],
    imageAdjustments: [{ zoom: 100, posX: 50, posY: 50 }],
    mobileGallery: [],
    mobileImageAdjustments: [],
};

export default function NewLaunchManager() {
    const { showToast } = useToast();
    const [items, setItems] = useState([]);
    const [developers, setDevelopers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState("");

    const [modalOpen, setModalOpen] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [form, setForm] = useState(EMPTY_NEW_LAUNCH);
    const [previewImgIdx, setPreviewImgIdx] = useState(0);
    const [previewViewportMode, setPreviewViewportMode] = useState("desktop");
    const [saving, setSaving] = useState(false);

    const [deleteTarget, setDeleteTarget] = useState(null);
    const [deleting, setDeleting] = useState(false);

    const load = async () => {
        setLoading(true);
        try {
            const [list, devList] = await Promise.all([
                newLaunchService.list(),
                developerService.list().catch(() => []),
            ]);
            setItems(Array.isArray(list) ? list : []);
            setDevelopers(Array.isArray(devList) ? devList : []);
        } catch (err) {
            showToast(err.message || "Failed to load new launch projects", "error");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        load();
    }, []);

    const filteredItems = useMemo(() => {
        if (!search.trim()) return items;
        const q = search.toLowerCase();
        return items.filter((item) =>
            [item.name, item.title, item.developer, item.location, item.propertyType, item.typeBadge, item.price]
                .filter(Boolean)
                .join(" ")
                .toLowerCase()
                .includes(q)
        );
    }, [items, search]);

    const openCreate = () => {
        setEditingId(null);
        setForm({
            ...EMPTY_NEW_LAUNCH,
            displayOrder: items.length + 1,
            gallery: [""],
        });
        setPreviewImgIdx(0);
        setModalOpen(true);
    };

    const openEdit = (item) => {
        const imgs =
            Array.isArray(item.images) && item.images.length > 0
                ? [...item.images]
                : (Array.isArray(item.gallery) && item.gallery.length > 0
                    ? [...item.gallery]
                    : (item.image ? [item.image] : [""]));
        const savedAdjs = Array.isArray(item.imageAdjustments) ? item.imageAdjustments : [];
        const normalizedAdjs = imgs.map((_, i) => ({
            zoom: Number(savedAdjs[i]?.zoom) || 100,
            posX: savedAdjs[i]?.posX ?? 50,
            posY: savedAdjs[i]?.posY ?? 50,
        }));
        const mobileImgs = Array.isArray(item.mobileImages) && item.mobileImages.length > 0
            ? [...item.mobileImages]
            : (Array.isArray(item.mobileGallery) ? [...item.mobileGallery] : []);
        const savedMobileAdjs = Array.isArray(item.mobileImageAdjustments) ? item.mobileImageAdjustments : [];
        const normalizedMobileAdjs = mobileImgs.map((_, i) => ({
            zoom: Number(savedMobileAdjs[i]?.zoom) || 100,
            posX: savedMobileAdjs[i]?.posX ?? 50,
            posY: savedMobileAdjs[i]?.posY ?? 50,
        }));
        setEditingId(item.id);
        setForm({
            ...EMPTY_NEW_LAUNCH,
            ...item,
            name: item.name || item.title || "",
            propertyType: item.propertyType || item.type || "",
            typeBadge: item.typeBadge || item.badge || "",
            developerLogoSize: Number(item.developerLogoSize) || 125,
            isFeatured: item.isFeatured !== undefined ? Boolean(item.isFeatured) : true,
            gallery: imgs,
            imageAdjustments: normalizedAdjs,
            mobileGallery: mobileImgs,
            mobileImageAdjustments: normalizedMobileAdjs,
        });
        setPreviewImgIdx(0);
        setModalOpen(true);
    };

    const updateGalleryUrl = (idx, url) => {
        setForm((p) => {
            const next = [...p.gallery];
            next[idx] = url;
            return { ...p, gallery: next };
        });
    };

    const addGallerySlot = () => {
        setForm((p) => ({
            ...p,
            gallery: [...p.gallery, ""],
            imageAdjustments: [...(p.imageAdjustments || []), { zoom: 100, posX: 50, posY: 50 }],
        }));
    };

    const removeGallerySlot = (idx) => {
        setForm((p) => {
            if (p.gallery.length <= 1) return p;
            return {
                ...p,
                gallery: p.gallery.filter((_, i) => i !== idx),
                imageAdjustments: (p.imageAdjustments || []).filter((_, i) => i !== idx),
            };
        });
    };

    const moveGallerySlot = (idx, dir) => {
        setForm((p) => {
            const target = idx + dir;
            if (target < 0 || target >= p.gallery.length) return p;
            const next = [...p.gallery];
            [next[idx], next[target]] = [next[target], next[idx]];
            const nextAdj = [...(p.imageAdjustments || p.gallery.map(() => ({ zoom: 100, posX: 50, posY: 50 })))];
            [nextAdj[idx], nextAdj[target]] = [nextAdj[target], nextAdj[idx]];
            return { ...p, gallery: next, imageAdjustments: nextAdj };
        });
    };

    const updateImageAdjustment = (idx, field, value) => {
        setForm((p) => {
            const base = [...(p.imageAdjustments || p.gallery.map(() => ({ zoom: 100, posX: 50, posY: 50 })))];
            const current = base[idx] || { zoom: 100, posX: 50, posY: 50 };
            base[idx] = { ...current, [field]: Number(value) };
            return { ...p, imageAdjustments: base };
        });
    };

    const resetImageAdjustment = (idx) => {
        setForm((p) => {
            const base = [...(p.imageAdjustments || p.gallery.map(() => ({ zoom: 100, posX: 50, posY: 50 })))];
            base[idx] = { zoom: 100, posX: 50, posY: 50 };
            return { ...p, imageAdjustments: base };
        });
    };

    const updateMobileGalleryUrl = (idx, url) => {
        setForm((p) => {
            const next = [...(p.mobileGallery || [])];
            next[idx] = url;
            return { ...p, mobileGallery: next };
        });
    };

    const addMobileGallerySlot = () => {
        setForm((p) => ({
            ...p,
            mobileGallery: [...(p.mobileGallery || []), ""],
            mobileImageAdjustments: [...(p.mobileImageAdjustments || []), { zoom: 100, posX: 50, posY: 50 }],
        }));
    };

    const removeMobileGallerySlot = (idx) => {
        setForm((p) => ({
            ...p,
            mobileGallery: (p.mobileGallery || []).filter((_, i) => i !== idx),
            mobileImageAdjustments: (p.mobileImageAdjustments || []).filter((_, i) => i !== idx),
        }));
    };

    const moveMobileGallerySlot = (idx, dir) => {
        setForm((p) => {
            const list = p.mobileGallery || [];
            const target = idx + dir;
            if (target < 0 || target >= list.length) return p;
            const next = [...list];
            [next[idx], next[target]] = [next[target], next[idx]];
            const nextAdj = [...(p.mobileImageAdjustments || list.map(() => ({ zoom: 100, posX: 50, posY: 50 })))];
            [nextAdj[idx], nextAdj[target]] = [nextAdj[target], nextAdj[idx]];
            return { ...p, mobileGallery: next, mobileImageAdjustments: nextAdj };
        });
    };

    const updateMobileImageAdjustment = (idx, field, value) => {
        setForm((p) => {
            const list = p.mobileGallery || [];
            const base = [...(p.mobileImageAdjustments || list.map(() => ({ zoom: 100, posX: 50, posY: 50 })))];
            const current = base[idx] || { zoom: 100, posX: 50, posY: 50 };
            base[idx] = { ...current, [field]: Number(value) };
            return { ...p, mobileImageAdjustments: base };
        });
    };

    const resetMobileImageAdjustment = (idx) => {
        setForm((p) => {
            const list = p.mobileGallery || [];
            const base = [...(p.mobileImageAdjustments || list.map(() => ({ zoom: 100, posX: 50, posY: 50 })))];
            base[idx] = { zoom: 100, posX: 50, posY: 50 };
            return { ...p, mobileImageAdjustments: base };
        });
    };

    const validMobileImages = useMemo(
        () => (form.mobileGallery || []).map((u) => (u || "").trim()).filter(Boolean),
        [form.mobileGallery]
    );

    const validImages = useMemo(
        () => (form.gallery || []).map((u) => (u || "").trim()).filter(Boolean),
        [form.gallery]
    );

    const selectedDeveloperLogo = useMemo(() => {
        const key = (form.developer || "").trim().toLowerCase();
        if (!key) return "";
        const match = developers.find((d) => (d?.name || "").trim().toLowerCase() === key);
        return match?.logo || match?.logoUrl || match?.image || "";
    }, [developers, form.developer]);

    const previewProject = useMemo(
        () => ({
            id: editingId || "preview",
            slug: form.slug || "preview-launch",
            name: form.name || "",
            title: form.name || "",
            developer: form.developer || "",
            developerLogo: selectedDeveloperLogo,
            developerLogoSize: Number(form.developerLogoSize) || 125,
            propertyType: form.propertyType || "",
            type: form.propertyType || "",
            typeBadge: form.typeBadge || "",
            badge: form.typeBadge || "",
            price: form.price || "",
            area: form.area || "",
            location: form.location || "",
            isFeatured: Boolean(form.isFeatured),
            images: validImages,
            gallery: validImages,
            imageAdjustments: (form.gallery || [])
                .map((u, idx) => ((u || "").trim() ? (form.imageAdjustments?.[idx] || { zoom: 100, posX: 50, posY: 50 }) : null))
                .filter(Boolean),
            mobileImages: validMobileImages,
            mobileGallery: validMobileImages,
            mobileImageAdjustments: (form.mobileGallery || [])
                .map((u, idx) => ((u || "").trim() ? (form.mobileImageAdjustments?.[idx] || { zoom: 100, posX: 50, posY: 50 }) : null))
                .filter(Boolean),
            image: validImages[0] || "",
        }),
        [editingId, form, validImages, selectedDeveloperLogo]
    );

    const handleSave = async (e) => {
        e?.preventDefault();
        if (!form.name.trim()) {
            showToast("Project title is required", "warning");
            return;
        }
        if (validImages.length < 1) {
            showToast("Please add at least 1 project image", "warning");
            return;
        }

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
                developer: (form.developer || "").trim() || "",
                developerLogo: selectedDeveloperLogo || "",
                developerLogoSize: Number(form.developerLogoSize) || 125,
                location: form.location || "",
                type: form.propertyType || "",
                propertyType: form.propertyType || "",
                badge: form.typeBadge || "",
                typeBadge: form.typeBadge || "",
                configuration: form.configuration || "",
                area: form.area || "",
                price: form.price || "",
                image: validImages[0],
                imageUrl: validImages[0],
                gallery: validImages,
                imageAdjustments: (form.gallery || [])
                    .map((u, idx) => ((u || "").trim() ? (form.imageAdjustments?.[idx] || { zoom: 100, posX: 50, posY: 50 }) : null))
                    .filter(Boolean),
                mobileGallery: validMobileImages,
                mobileImageAdjustments: (form.mobileGallery || [])
                    .map((u, idx) => ((u || "").trim() ? (form.mobileImageAdjustments?.[idx] || { zoom: 100, posX: 50, posY: 50 }) : null))
                    .filter(Boolean),
                displayOrder: Number(form.displayOrder) || 0,
                isActive: form.isActive ?? true,
            };

            if (editingId) {
                const updated = await newLaunchService.update(editingId, payload);
                setItems((prev) => prev.map((it) => (String(it.id) === String(editingId) ? updated : it)));
                showToast("New launch card updated", "success");
            } else {
                const created = await newLaunchService.create(payload);
                setItems((prev) => [created, ...prev]);
                showToast("New launch card created", "success");
            }
            setModalOpen(false);
        } catch (err) {
            showToast(err.message || "Failed to save new launch card", "error");
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async () => {
        if (!deleteTarget) return;
        setDeleting(true);
        try {
            await newLaunchService.remove(deleteTarget.id);
            setItems((prev) => prev.filter((it) => String(it.id) !== String(deleteTarget.id)));
            showToast("New launch card deleted", "success");
            setDeleteTarget(null);
        } catch (err) {
            showToast(err.message || "Failed to delete new launch card", "error");
        } finally {
            setDeleting(false);
        }
    };

    const columns = [
        {
            key: "name",
            label: "New Launch Card",
            render: (row) => {
                const thumb =
                    (Array.isArray(row.images) && row.images[0]) ||
                    (Array.isArray(row.gallery) && row.gallery[0]) ||
                    row.image ||
                    "";
                const slideCount = Array.isArray(row.images) ? row.images.length : (thumb ? 1 : 0);
                return (
                    <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                        <img
                            src={resolveAssetUrl(thumb)}
                            alt={row.name || row.title}
                            className="admin-thumb"
                            style={{ objectFit: "cover" }}
                        />
                        <div>
                            <div style={{ fontWeight: 600, color: "#0f172a" }}>{row.name || row.title}</div>
                            <div style={{ fontSize: 12, color: "#64748b" }}>
                                {row.propertyType || row.type} • {slideCount} photo{slideCount === 1 ? "" : "s"}
                            </div>
                        </div>
                    </div>
                );
            },
        },
        {
            key: "price",
            label: "Price & Area",
            render: (row) => (
                <div>
                    <div style={{ fontWeight: 600, color: "#0f172a" }}>{row.price || ""}</div>
                    <div style={{ fontSize: 12, color: "#64748b" }}>{row.area || "—"}</div>
                </div>
            ),
        },
        {
            key: "location",
            label: "Location & Badge",
            render: (row) => (
                <div>
                    <div style={{ fontWeight: 500, color: "#0f172a" }}>{row.location || ""}</div>
                    <div style={{ fontSize: 11.5, color: "#64748b", marginTop: 2 }}>{row.typeBadge || row.badge || ""}</div>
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
                            <Sparkles size={22} /> New Launch Projects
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
                            Total Cards: {items.length}
                        </span>
                    </div>
                    <p className="admin-page-subtitle">
                        Create, edit, and delete New Launch Carousel cards with full-bleed photos, badges, pricing, area, and actual live card preview.
                    </p>
                </div>
                <div className="admin-page-actions">
                    <SectionSyncBar sectionKey="new-launches" label="New Launches" onRetrieved={load} />
                    <button type="button" className="admin-btn admin-btn--gold" onClick={openCreate}>
                        <Plus size={16} /> Create New Launch Card
                    </button>
                </div>
            </div>

            <DataTable
                columns={columns}
                rows={filteredItems}
                loading={loading}
                searchValue={search}
                onSearchChange={setSearch}
                searchPlaceholder="Search by project name, type, badge, location, or price..."
                emptyTitle="No new launch cards yet"
                emptyDescription="Create a new launch showcase card with photos, price, area, and location."
                emptyAction={
                    <button type="button" className="admin-btn admin-btn--primary" onClick={openCreate}>
                        <Plus size={15} /> Create New Launch Card
                    </button>
                }
            />

            <AdminModal
                open={modalOpen}
                onClose={() => setModalOpen(false)}
                title={editingId ? `Edit New Launch: ${form.name}` : "Create New Launch Card"}
                size="xl"
                maxWidth="1060px"
                closeOnBackdrop={false}
                footer={
                    <>
                        <button type="button" className="admin-btn admin-btn--outline" onClick={() => setModalOpen(false)}>
                            Cancel
                        </button>
                        <button type="button" className="admin-btn admin-btn--gold" onClick={handleSave} disabled={saving}>
                            {saving ? "Saving..." : editingId ? "Save Changes" : "Create New Launch Card"}
                        </button>
                    </>
                }
            >
                <div
                    style={{
                        display: "grid",
                        gridTemplateColumns: "minmax(340px, 1.3fr) minmax(300px, 360px)",
                        gap: 24,
                        alignItems: "start",
                    }}
                >
                    {/* Left: Form */}
                    <form onSubmit={handleSave}>
                        <div className="admin-form-grid">
                            <div className="admin-field">
                                <label className="admin-label">Project Title *</label>
                                <input
                                    className="admin-input"
                                    value={form.name}
                                    onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                                    placeholder="e.g. The Ark Voyage"
                                    required
                                />
                            </div>
                            <div className="admin-field">
                                <label className="admin-label">Developer</label>
                                <select
                                    className="admin-select"
                                    value={form.developer}
                                    onChange={(e) => setForm((p) => ({ ...p, developer: e.target.value }))}
                                >
                                    <option value="">-- Select Developer --</option>
                                    {developers.map((d) => (
                                        <option key={d.id} value={d.name}>
                                            {d.name}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div className="admin-field">
                                <label className="admin-label">
                                    Developer Logo Size ({Number(form.developerLogoSize) || 125}%)
                                </label>
                                <div style={{ display: "flex", alignItems: "center", gap: 10, height: 38 }}>
                                    <input
                                        type="range"
                                        min={50}
                                        max={250}
                                        step={5}
                                        value={Number(form.developerLogoSize) || 125}
                                        onChange={(e) =>
                                            setForm((p) => ({
                                                ...p,
                                                developerLogoSize: Number(e.target.value) || 125,
                                            }))
                                        }
                                        style={{ flex: 1, cursor: "pointer" }}
                                    />
                                    <span style={{ fontSize: "0.78rem", fontWeight: 700, color: "#475569", minWidth: 42, textAlign: "right" }}>
                                        {Number(form.developerLogoSize) || 125}%
                                    </span>
                                </div>
                            </div>

                            <div className="admin-field">
                                <label className="admin-label">Category / Subtitle</label>
                                <input
                                    className="admin-input"
                                    value={form.propertyType}
                                    onChange={(e) => setForm((p) => ({ ...p, propertyType: e.target.value }))}
                                    placeholder="e.g. Contemporary Suites"
                                />
                            </div>
                            <div className="admin-field">
                                <label className="admin-label">Top Badge</label>
                                <input
                                    className="admin-input"
                                    value={form.typeBadge}
                                    onChange={(e) => setForm((p) => ({ ...p, typeBadge: e.target.value }))}
                                    placeholder="e.g. Best Investment Value"
                                />
                            </div>

                            <div className="admin-field">
                                <label className="admin-label">Price *</label>
                                <input
                                    className="admin-input"
                                    value={form.price}
                                    onChange={(e) => setForm((p) => ({ ...p, price: e.target.value }))}
                                    placeholder="e.g. ₹85 Lacs*"
                                />
                            </div>
                            <div className="admin-field">
                                <label className="admin-label">Area</label>
                                <input
                                    className="admin-input"
                                    value={form.area}
                                    onChange={(e) => setForm((p) => ({ ...p, area: e.target.value }))}
                                    placeholder="e.g. 1,150 Sq. Ft."
                                />
                            </div>

                            <div className="admin-field">
                                <label className="admin-label">Location *</label>
                                <input
                                    className="admin-input"
                                    value={form.location}
                                    onChange={(e) => setForm((p) => ({ ...p, location: e.target.value }))}
                                    placeholder="e.g. Wakad, Pune"
                                />
                            </div>
                            <div className="admin-field">
                                <label className="admin-label">URL Slug</label>
                                <input
                                    className="admin-input"
                                    value={form.slug}
                                    onChange={(e) => setForm((p) => ({ ...p, slug: e.target.value }))}
                                    placeholder="auto-generated-from-title"
                                />
                            </div>
                        </div>

                        {/* Gallery Photos */}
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
                                        Card Slideshow Photos ({validImages.length})
                                    </span>
                                </div>
                                <button
                                    type="button"
                                    className="admin-btn admin-btn--outline admin-btn--sm"
                                    onClick={addGallerySlot}
                                >
                                    <Plus size={12} /> Add Photo
                                </button>
                            </div>

                            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                                {form.gallery.map((url, idx) => (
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
                                                Photo #{idx + 1} {idx === 0 ? "(Cover)" : ""}
                                            </span>
                                            <div style={{ display: "flex", gap: 4 }}>
                                                <button
                                                    type="button"
                                                    className="admin-btn admin-btn--outline admin-btn--sm"
                                                    onClick={() => moveGallerySlot(idx, -1)}
                                                    disabled={idx === 0}
                                                >
                                                    <ArrowUp size={12} />
                                                </button>
                                                <button
                                                    type="button"
                                                    className="admin-btn admin-btn--outline admin-btn--sm"
                                                    onClick={() => moveGallerySlot(idx, 1)}
                                                    disabled={idx === form.gallery.length - 1}
                                                >
                                                    <ArrowDown size={12} />
                                                </button>
                                                {form.gallery.length > 1 && (
                                                    <button
                                                        type="button"
                                                        className="admin-btn admin-btn--danger admin-btn--sm"
                                                        onClick={() => removeGallerySlot(idx)}
                                                    >
                                                        <Trash2 size={12} />
                                                    </button>
                                                )}
                                            </div>
                                        </div>
                                        <ImageUploader
                                            label=""
                                            value={url}
                                            developerSlug={form.developer}
                                            projectSlug={form.slug || form.name}
                                            onChange={(val) => updateGalleryUrl(idx, val)}
                                        />
                                        {Boolean((url || "").trim()) && (
                                            <div
                                                style={{
                                                    marginTop: 8,
                                                    padding: "8px 10px",
                                                    borderRadius: 6,
                                                    background: "#f8fafc",
                                                    border: "1px solid #e2e8f0",
                                                    display: "grid",
                                                    gap: 6,
                                                }}
                                            >
                                                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                                                    <span style={{ fontSize: "0.72rem", fontWeight: 700, color: "#475569" }}>
                                                        Image Adjuster (Live Preview)
                                                    </span>
                                                    <button
                                                        type="button"
                                                        className="admin-btn admin-btn--outline admin-btn--sm"
                                                        style={{ padding: "2px 8px", fontSize: "0.7rem" }}
                                                        onClick={() => resetImageAdjustment(idx)}
                                                    >
                                                        Reset
                                                    </button>
                                                </div>
                                                <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: "0.72rem", color: "#475569" }}>
                                                    <span style={{ minWidth: 72 }}>Zoom ({form.imageAdjustments?.[idx]?.zoom ?? 100}%)</span>
                                                    <input
                                                        type="range"
                                                        min={50}
                                                        max={200}
                                                        step={5}
                                                        value={form.imageAdjustments?.[idx]?.zoom ?? 100}
                                                        onChange={(e) => updateImageAdjustment(idx, "zoom", e.target.value)}
                                                        style={{ flex: 1, cursor: "pointer" }}
                                                    />
                                                </label>
                                                <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: "0.72rem", color: "#475569" }}>
                                                    <span style={{ minWidth: 72 }}>Pos X ({form.imageAdjustments?.[idx]?.posX ?? 50}%)</span>
                                                    <input
                                                        type="range"
                                                        min={0}
                                                        max={100}
                                                        step={1}
                                                        value={form.imageAdjustments?.[idx]?.posX ?? 50}
                                                        onChange={(e) => updateImageAdjustment(idx, "posX", e.target.value)}
                                                        style={{ flex: 1, cursor: "pointer" }}
                                                    />
                                                </label>
                                                <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: "0.72rem", color: "#475569" }}>
                                                    <span style={{ minWidth: 72 }}>Pos Y ({form.imageAdjustments?.[idx]?.posY ?? 50}%)</span>
                                                    <input
                                                        type="range"
                                                        min={0}
                                                        max={100}
                                                        step={1}
                                                        value={form.imageAdjustments?.[idx]?.posY ?? 50}
                                                        onChange={(e) => updateImageAdjustment(idx, "posY", e.target.value)}
                                                        style={{ flex: 1, cursor: "pointer" }}
                                                    />
                                                </label>
                                            </div>
                                        )}
                                    </div>
                                ))}
                            </div>
                        </div>

                        {/* Mobile Portrait Slideshow Photos */}
                        <div
                            style={{
                                marginTop: 14,
                                padding: 14,
                                borderRadius: 10,
                                background: "#f8fafc",
                                border: "1px solid #e2e8f0",
                            }}
                        >
                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
                                <span className="admin-label" style={{ margin: 0, display: "flex", alignItems: "center", gap: 6 }}>
                                    <Images size={14} /> Mobile Slideshow Photos — Portrait ({validMobileImages.length})
                                </span>
                                <button
                                    type="button"
                                    className="admin-btn admin-btn--outline admin-btn--sm"
                                    onClick={addMobileGallerySlot}
                                >
                                    <Plus size={12} /> Add Mobile Photo
                                </button>
                            </div>
                            <p style={{ margin: "0 0 10px", fontSize: "0.74rem", color: "#64748b" }}>
                                Optional portrait images shown on mobile screens. If left empty, desktop images are used automatically.
                            </p>

                            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                                {(form.mobileGallery || []).map((url, idx) => (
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
                                                Mobile Photo #{idx + 1}
                                            </span>
                                            <div style={{ display: "flex", gap: 4 }}>
                                                <button
                                                    type="button"
                                                    className="admin-btn admin-btn--outline admin-btn--sm"
                                                    onClick={() => moveMobileGallerySlot(idx, -1)}
                                                    disabled={idx === 0}
                                                >
                                                    <ArrowUp size={12} />
                                                </button>
                                                <button
                                                    type="button"
                                                    className="admin-btn admin-btn--outline admin-btn--sm"
                                                    onClick={() => moveMobileGallerySlot(idx, 1)}
                                                    disabled={idx === (form.mobileGallery || []).length - 1}
                                                >
                                                    <ArrowDown size={12} />
                                                </button>
                                                <button
                                                    type="button"
                                                    className="admin-btn admin-btn--danger admin-btn--sm"
                                                    onClick={() => removeMobileGallerySlot(idx)}
                                                >
                                                    <Trash2 size={12} />
                                                </button>
                                            </div>
                                        </div>
                                        <ImageUploader
                                            label=""
                                            value={url}
                                            developerSlug={form.developer}
                                            projectSlug={form.slug || form.name}
                                            onChange={(val) => updateMobileGalleryUrl(idx, val)}
                                        />
                                        {Boolean((url || "").trim()) && (
                                            <div
                                                style={{
                                                    marginTop: 8,
                                                    padding: "8px 10px",
                                                    borderRadius: 6,
                                                    background: "#f8fafc",
                                                    border: "1px solid #e2e8f0",
                                                    display: "grid",
                                                    gap: 6,
                                                }}
                                            >
                                                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                                                    <span style={{ fontSize: "0.72rem", fontWeight: 700, color: "#475569" }}>
                                                        Mobile Image Adjuster
                                                    </span>
                                                    <button
                                                        type="button"
                                                        className="admin-btn admin-btn--outline admin-btn--sm"
                                                        style={{ padding: "2px 8px", fontSize: "0.7rem" }}
                                                        onClick={() => resetMobileImageAdjustment(idx)}
                                                    >
                                                        Reset
                                                    </button>
                                                </div>
                                                <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: "0.72rem", color: "#475569" }}>
                                                    <span style={{ minWidth: 72 }}>Zoom ({form.mobileImageAdjustments?.[idx]?.zoom ?? 100}%)</span>
                                                    <input
                                                        type="range"
                                                        min={50}
                                                        max={200}
                                                        step={5}
                                                        value={form.mobileImageAdjustments?.[idx]?.zoom ?? 100}
                                                        onChange={(e) => updateMobileImageAdjustment(idx, "zoom", e.target.value)}
                                                        style={{ flex: 1, cursor: "pointer" }}
                                                    />
                                                </label>
                                                <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: "0.72rem", color: "#475569" }}>
                                                    <span style={{ minWidth: 72 }}>Pos X ({form.mobileImageAdjustments?.[idx]?.posX ?? 50}%)</span>
                                                    <input
                                                        type="range"
                                                        min={0}
                                                        max={100}
                                                        step={1}
                                                        value={form.mobileImageAdjustments?.[idx]?.posX ?? 50}
                                                        onChange={(e) => updateMobileImageAdjustment(idx, "posX", e.target.value)}
                                                        style={{ flex: 1, cursor: "pointer" }}
                                                    />
                                                </label>
                                                <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: "0.72rem", color: "#475569" }}>
                                                    <span style={{ minWidth: 72 }}>Pos Y ({form.mobileImageAdjustments?.[idx]?.posY ?? 50}%)</span>
                                                    <input
                                                        type="range"
                                                        min={0}
                                                        max={100}
                                                        step={1}
                                                        value={form.mobileImageAdjustments?.[idx]?.posY ?? 50}
                                                        onChange={(e) => updateMobileImageAdjustment(idx, "posY", e.target.value)}
                                                        style={{ flex: 1, cursor: "pointer" }}
                                                    />
                                                </label>
                                            </div>
                                        )}
                                    </div>
                                ))}
                            </div>
                        </div>
                    </form>

                    {/* Right: Actual NewLaunchProjectCard Live Preview */}
                    <div style={{ position: "sticky", top: 12 }}>
                        <div
                            style={{
                                fontSize: "0.76rem",
                                fontWeight: 700,
                                textTransform: "uppercase",
                                letterSpacing: 1.2,
                                color: "#b45309",
                                marginBottom: 8,
                                textAlign: "center",
                            }}
                        >
                            Actual Card Live Preview
                        </div>
                        <div style={{ display: "flex", justifyContent: "center", gap: 6, marginBottom: 10 }}>
                            <button
                                type="button"
                                className={`admin-btn admin-btn--sm ${previewViewportMode === "desktop" ? "admin-btn--primary" : "admin-btn--outline"}`}
                                onClick={() => { setPreviewViewportMode("desktop"); setPreviewImgIdx(0); }}
                            >
                                Desktop (Landscape)
                            </button>
                            <button
                                type="button"
                                className={`admin-btn admin-btn--sm ${previewViewportMode === "mobile" ? "admin-btn--primary" : "admin-btn--outline"}`}
                                onClick={() => { setPreviewViewportMode("mobile"); setPreviewImgIdx(0); }}
                            >
                                Mobile (Portrait)
                            </button>
                        </div>
                        <div style={{ maxWidth: previewViewportMode === "mobile" ? 280 : 380, margin: "0 auto" }}>
                            <NewLaunchProjectCard
                                project={previewProject}
                                imgIdx={previewImgIdx}
                                isFav={true}
                                forceViewportMode={previewViewportMode}
                                onPrev={() => {
                                    const count = Math.max(1, previewViewportMode === "mobile" && validMobileImages.length > 0 ? validMobileImages.length : validImages.length);
                                    setPreviewImgIdx((p) => (p - 1 + count) % count);
                                }}
                                onNext={() => {
                                    const count = Math.max(1, previewViewportMode === "mobile" && validMobileImages.length > 0 ? validMobileImages.length : validImages.length);
                                    setPreviewImgIdx((p) => (p + 1) % count);
                                }}
                                disableLink={true}
                            />
                        </div>
                    </div>
                </div>
            </AdminModal>

            <ConfirmModal
                open={Boolean(deleteTarget)}
                onClose={() => setDeleteTarget(null)}
                onConfirm={handleDelete}
                loading={deleting}
                title="Delete New Launch Card"
                message={`Delete "${deleteTarget?.name || deleteTarget?.title}" from New Launch Projects?`}
                confirmText="Delete Card"
                confirmTone="danger"
            />
        </div>
    );
}
