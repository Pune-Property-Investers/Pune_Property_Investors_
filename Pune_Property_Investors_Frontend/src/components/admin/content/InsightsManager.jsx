"use client";

import { useEffect, useState } from "react";
import { Plus, Pencil, Trash2, Eye, EyeOff, ArrowLeft, Images, FileText } from "lucide-react";
import { contentService } from "../../../services/content.service";
import { useToast } from "../../../context/ToastContext";
import DataTable from "../common/DataTable";
import ConfirmModal from "../common/ConfirmModal";
import ArticlesManager from "./ArticlesManager";
import ImageUploader, { resolveAssetUrl } from "./ImageUploader";

const EMPTY_SLIDE = {
    title: "",
    estateName: "",
    estateLocation: "Pune",
    heroImage: "",
    inlineImage: "",
    visible: true,
};

const DEFAULT_HEADER_SLIDES = [
    {
        id: "luxury-rebound-high-end-homes",
        title: "Luxury Rebound: High-End Homes Back in Vogue?",
        estateName: "The Grand Reserve",
        estateLocation: "2715 Ash Dr. San Jose, South Dakota 83475",
        heroImage: "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=2000&q=85",
        inlineImage: "",
        visible: true,
    },
    {
        id: "pune-expensive-penthouses",
        title: "Inside Pune's Most Exclusive Penthouses: Architecture & Value",
        estateName: "Trump Towers & Presidential Suites",
        estateLocation: "Kalyani Nagar, Pune 411006",
        heroImage: "https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=2000&q=85",
        inlineImage: "",
        visible: true,
    },
    {
        id: "rental-boom-infrastructure",
        title: "Rental Boom & Infrastructure Corridors: Kharadi to Baner",
        estateName: "The Riverside Promenade",
        estateLocation: "Riverside Kharadi, Pune 411014",
        heroImage: "https://images.unsplash.com/photo-1580587771525-78b9dba3b914?auto=format&fit=crop&w=2000&q=85",
        inlineImage: "",
        visible: true,
    },
    {
        id: "biophilic-sanctuary-living",
        title: "Biophilic Sanctuary Living: The Rise of Modern Garden Estates",
        estateName: "Panchshil One North",
        estateLocation: "Hadapsar South, Pune 411028",
        heroImage: "https://images.unsplash.com/photo-1613977257363-707ba9348227?auto=format&fit=crop&w=2000&q=85",
        inlineImage: "",
        visible: true,
    },
];

function HeaderSlideshowManager() {
    const { showToast } = useToast();
    const [slides, setSlides] = useState([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState("");
    const [editing, setEditing] = useState(null);
    const [saving, setSaving] = useState(false);
    const [deleteTarget, setDeleteTarget] = useState(null);

    async function load() {
        setLoading(true);
        try {
            const list = await contentService.listInsightsSlides();
            const hasSaved = Array.isArray(list) && list.length > 0;
            setSlides(hasSaved ? list : DEFAULT_HEADER_SLIDES);
        } catch (err) {
            showToast(err.message || "Failed to load slideshow items", "error");
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        load();
    }, []);

    const persistList = async (nextList, message = "Header slideshow updated") => {
        setSlides(nextList);
        try {
            await contentService.saveInsightsSlides(nextList);
            showToast(message, "success");
        } catch (err) {
            showToast(err.message || "Failed to save header slideshow", "error");
        }
    };

    const handleToggleVisibility = (id) => {
        const next = slides.map((s) =>
            String(s.id) === String(id) ? { ...s, visible: s.visible === false ? true : false } : s
        );
        persistList(next, "Slide visibility updated");
    };

    const handleSave = async (e) => {
        e?.preventDefault();
        if (!editing?.title?.trim() || !editing?.heroImage?.trim()) {
            showToast("Slide headline/name and header image are required", "warning");
            return;
        }
        setSaving(true);
        try {
            let nextList;
            if (editing.id) {
                nextList = slides.map((s) => (String(s.id) === String(editing.id) ? editing : s));
            } else {
                const nextId = `slide-${Date.now()}`;
                nextList = [...slides, { ...editing, id: nextId }];
            }
            await persistList(nextList, editing.id ? "Slide updated" : "Slide added");
            setEditing(null);
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async () => {
        if (!deleteTarget) return;
        const nextList = slides.filter((s) => String(s.id) !== String(deleteTarget.id));
        await persistList(nextList, "Slide deleted");
        setDeleteTarget(null);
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
                        <ArrowLeft size={14} /> Back to Header Slideshow
                    </button>
                </div>

                <form className="admin-card" onSubmit={handleSave}>
                    <div className="admin-card__header">
                        <h3 className="admin-card__title">
                            {editing.id ? `Edit Slide: ${editing.title}` : "Add Header Slideshow Item"}
                        </h3>
                    </div>

                    <div className="admin-form-grid">
                        <div className="admin-field admin-field--full">
                            <label className="admin-label">Slide Headline / Name *</label>
                            <input
                                className="admin-input"
                                value={editing.title || ""}
                                onChange={(e) => setEditing((s) => ({ ...s, title: e.target.value }))}
                                placeholder="e.g., Inside Pune's Most Exclusive Penthouses: Architecture & Value"
                                required
                            />
                        </div>

                        <div className="admin-field">
                            <label className="admin-label">Featured Property / Place Name</label>
                            <input
                                className="admin-input"
                                value={editing.estateName || ""}
                                onChange={(e) => setEditing((s) => ({ ...s, estateName: e.target.value }))}
                                placeholder="e.g., Trump Towers & Presidential Suites"
                            />
                        </div>

                        <div className="admin-field">
                            <label className="admin-label">Location</label>
                            <input
                                className="admin-input"
                                value={editing.estateLocation || ""}
                                onChange={(e) => setEditing((s) => ({ ...s, estateLocation: e.target.value }))}
                                placeholder="e.g., Kalyani Nagar, Pune 411006"
                            />
                        </div>

                        <div className="admin-field admin-field--full">
                            <ImageUploader
                                label="Header Slideshow Image *"
                                value={editing.heroImage || ""}
                                onChange={(url) => setEditing((s) => ({ ...s, heroImage: url }))}
                                helperText="Recommended wide landscape image (1920x900px) for the Insights header slideshow."
                            />
                        </div>

                        <div className="admin-field admin-field--full">
                            <ImageUploader
                                label="Inline Feature Image (Optional)"
                                value={editing.inlineImage || ""}
                                onChange={(url) => setEditing((s) => ({ ...s, inlineImage: url }))}
                                helperText="Optional secondary image shown inside the featured article body."
                            />
                        </div>

                        <div className="admin-field admin-field--full">
                            <label className="admin-checkbox">
                                <input
                                    type="checkbox"
                                    checked={editing.visible !== false}
                                    onChange={(e) => setEditing((s) => ({ ...s, visible: e.target.checked }))}
                                />
                                <span>Visible in Insights Header Slideshow</span>
                            </label>
                        </div>
                    </div>

                    <div className="admin-card__footer" style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
                        <button
                            type="button"
                            className="admin-btn admin-btn--outline"
                            onClick={() => setEditing(null)}
                        >
                            Cancel
                        </button>
                        <button type="submit" className="admin-btn admin-btn--primary" disabled={saving}>
                            {saving ? "Saving..." : "Save Slide"}
                        </button>
                    </div>
                </form>
            </div>
        );
    }

    const filtered = slides.filter((s) => {
        if (!search.trim()) return true;
        const q = search.toLowerCase();
        return [s.title, s.estateName, s.estateLocation].filter(Boolean).join(" ").toLowerCase().includes(q);
    });

    const columns = [
        {
            key: "heroImage",
            label: "Image",
            render: (row) => (
                <img
                    src={resolveAssetUrl(row.heroImage)}
                    alt={row.title}
                    className="admin-thumb"
                    style={{ width: 84, height: 48, objectFit: "cover", borderRadius: 6 }}
                />
            ),
        },
        {
            key: "title",
            label: "Slide Headline & Property Name",
            render: (row) => (
                <div>
                    <div style={{ fontWeight: 600 }}>{row.title}</div>
                    <div style={{ fontSize: 12, color: "var(--admin-muted)" }}>
                        {row.estateName || "—"} {row.estateLocation ? `• ${row.estateLocation}` : ""}
                    </div>
                </div>
            ),
        },
        {
            key: "visible",
            label: "Visibility",
            render: (row) => (
                <button
                    type="button"
                    className={`admin-badge ${row.visible !== false ? "admin-badge--success" : "admin-badge--neutral"}`}
                    style={{ cursor: "pointer", border: "none" }}
                    onClick={() => handleToggleVisibility(row.id)}
                >
                    {row.visible !== false ? (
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
                        onClick={() => setEditing({ ...EMPTY_SLIDE, ...row })}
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
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14, flexWrap: "wrap", gap: 10 }}>
                <div>
                    <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700 }}>Insights Header Slideshow</h2>
                    <p style={{ margin: "4px 0 0", fontSize: 13, color: "var(--admin-muted)" }}>
                        Add and manage the hero slideshow images, slide headlines, and property names shown at the top of the Insights page.
                    </p>
                </div>
                <button
                    type="button"
                    className="admin-btn admin-btn--primary"
                    onClick={() => setEditing({ ...EMPTY_SLIDE })}
                >
                    <Plus size={16} /> Add Slideshow Item
                </button>
            </div>

            <DataTable
                columns={columns}
                rows={filtered}
                loading={loading}
                search={search}
                onSearchChange={setSearch}
                searchPlaceholder="Search slideshow items..."
                emptyTitle="No header slideshow items yet"
                emptyMessage="Add images and titles to customize the Insights page header slideshow."
            />

            <ConfirmModal
                open={Boolean(deleteTarget)}
                title="Delete Slideshow Item?"
                message={`Delete "${deleteTarget?.title}" from the Insights header slideshow?`}
                confirmLabel="Delete"
                onConfirm={handleDelete}
                onCancel={() => setDeleteTarget(null)}
            />
        </div>
    );
}

export default function InsightsManager() {
    const [activeSection, setActiveSection] = useState("insights");

    return (
        <div>
            <div className="admin-page-header" style={{ marginBottom: 16 }}>
                <div>
                    <h1 className="admin-page-title">Insights Edits</h1>
                    <p className="admin-page-subtitle">
                        Manage Insights articles and separately customize the Insights header slideshow images and names.
                    </p>
                </div>
            </div>

            <div className="admin-tabs" style={{ marginBottom: 20 }}>
                <button
                    type="button"
                    className={`admin-tab ${activeSection === "insights" ? "is-active" : ""}`}
                    onClick={() => setActiveSection("insights")}
                >
                    <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                        <FileText size={15} /> Insights Articles
                    </span>
                </button>
                <button
                    type="button"
                    className={`admin-tab ${activeSection === "slideshow" ? "is-active" : ""}`}
                    onClick={() => setActiveSection("slideshow")}
                >
                    <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                        <Images size={15} /> Header Slideshow
                    </span>
                </button>
            </div>

            {activeSection === "insights" ? <ArticlesManager /> : <HeaderSlideshowManager />}
        </div>
    );
}
