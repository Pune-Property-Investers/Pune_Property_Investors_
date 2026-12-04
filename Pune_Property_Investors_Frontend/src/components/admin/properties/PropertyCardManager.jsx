"use client";

import { useEffect, useMemo, useState } from "react";
import { Plus, Pencil, Trash2, LayoutGrid, Images, ArrowUp, ArrowDown, AlertCircle, CheckCircle2 } from "lucide-react";
import { featuredProjectService } from "../../../services/featuredProject.service";
import { developerService } from "../../../services/developer.service";
import { useToast } from "../../../context/ToastContext";
import { resolveDeveloperLogoUrl } from "../../../lib/developerLogos";
import PropertyCard from "../../properties/PropertyCard";
import DataTable from "../common/DataTable";
import AdminModal from "../common/AdminModal";
import ConfirmModal from "../common/ConfirmModal";
import SectionSyncBar from "../common/SectionSyncBar";
import ImageUploader, { resolveAssetUrl } from "../content/ImageUploader";

const EMPTY_CARD = {
    name: "",
    slug: "",
    developer: "",
    logo: "",
    logoSize: 100,
    domain: "",
    location: "Pune",
    configuration: "",
    startPrice: "",
    endPrice: "",
    price: "",
    priceValue: "",
    status: "Under Construction",
    possession: "Under Construction",
    reraId: "",
    badge: "Featured",
    description: "",
    displayOrder: 0,
    imageUrls: ["", "", ""],
};

function splitPriceRange(priceStr = "") {
    if (!priceStr || typeof priceStr !== "string") return { start: "", end: "" };
    const cleaned = priceStr.trim();
    const parts = cleaned.split(/\s*-\s*/);
    if (parts.length >= 2) {
        return {
            start: parts[0].trim(),
            end: parts.slice(1).join(" - ").trim(),
        };
    }
    return { start: cleaned, end: "" };
}

function buildPriceRange(start = "", end = "") {
    const s = start.trim();
    const e = end.trim();
    if (s && e) return `${s} - ${e}`;
    return s || e || "Price on Request";
}

export default function PropertyCardManager() {
    const { showToast } = useToast();
    const [cards, setCards] = useState([]);
    const [developers, setDevelopers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState("");

    const [modalOpen, setModalOpen] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [form, setForm] = useState(EMPTY_CARD);
    const [saving, setSaving] = useState(false);

    const [deleteTarget, setDeleteTarget] = useState(null);
    const [deleting, setDeleting] = useState(false);

    const load = async () => {
        setLoading(true);
        try {
            const [cardList, devList] = await Promise.all([
                featuredProjectService.list(),
                developerService.list(),
            ]);
            setCards(Array.isArray(cardList) ? cardList : []);
            setDevelopers(Array.isArray(devList) ? devList : []);
        } catch (err) {
            showToast(err.message || "Failed to load property cards", "error");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        load();
    }, []);

    const filteredCards = useMemo(() => {
        if (!search.trim()) return cards;
        const q = search.toLowerCase();
        return cards.filter((c) =>
            [c.name, c.developer, c.location, c.configuration, c.reraId, c.price]
                .filter(Boolean)
                .join(" ")
                .toLowerCase()
                .includes(q)
        );
    }, [cards, search]);

    const openCreate = () => {
        setEditingId(null);
        setForm({
            ...EMPTY_CARD,
            displayOrder: cards.length + 1,
            imageUrls: ["", "", ""],
        });
        setModalOpen(true);
    };

    const openEdit = (card) => {
        const { start, end } = splitPriceRange(card.price || "");
        const existingImgs = Array.isArray(card.imageUrls) && card.imageUrls.length > 0
            ? [...card.imageUrls]
            : (card.image ? [card.image] : []);
        while (existingImgs.length < 3) {
            existingImgs.push("");
        }
        setEditingId(card.id);
        setForm({
            ...EMPTY_CARD,
            ...card,
            logo: card.logo || card.logoUrl || "",
            logoSize: Number(card.logoSize) || 100,
            startPrice: start,
            endPrice: end,
            imageUrls: existingImgs,
        });
        setModalOpen(true);
    };

    const handleDeveloperSelect = (devName) => {
        const matched = developers.find(
            (d) => (d.name || "").toLowerCase() === devName.toLowerCase()
        );
        if (!matched) {
            setForm((p) => ({ ...p, developer: devName }));
            return;
        }
        const resolvedLogo = resolveDeveloperLogoUrl(matched.logo || matched.logoUrl, matched.name);
        setForm((p) => ({
            ...p,
            developer: matched.name,
            logo: matched.logo || matched.logoUrl || resolvedLogo || p.logo,
            domain: matched.domain || p.domain,
            name: p.name || matched.name,
        }));
    };

    const updateSlideImage = (idx, url) => {
        setForm((p) => {
            const next = [...p.imageUrls];
            next[idx] = url;
            return { ...p, imageUrls: next };
        });
    };

    const addSlideSlot = () => {
        setForm((p) => ({ ...p, imageUrls: [...p.imageUrls, ""] }));
    };

    const removeSlideSlot = (idx) => {
        setForm((p) => {
            if (p.imageUrls.length <= 1) return p;
            return { ...p, imageUrls: p.imageUrls.filter((_, i) => i !== idx) };
        });
    };

    const moveSlide = (idx, dir) => {
        setForm((p) => {
            const target = idx + dir;
            if (target < 0 || target >= p.imageUrls.length) return p;
            const next = [...p.imageUrls];
            [next[idx], next[target]] = [next[target], next[idx]];
            return { ...p, imageUrls: next };
        });
    };

    const validSlideUrls = useMemo(
        () => form.imageUrls.map((u) => (u || "").trim()).filter(Boolean),
        [form.imageUrls]
    );

    const previewProperty = useMemo(() => {
        const composedPrice = buildPriceRange(form.startPrice, form.endPrice);
        return {
            id: editingId || "preview",
            slug: form.slug || "preview-card",
            name: form.name || "Developer Showcase",
            developer: form.developer || "Prime Developer",
            logo: form.logo,
            logoUrl: form.logo,
            logoSize: Number(form.logoSize) || 100,
            domain: form.domain || "punepropertyinvestor.com",
            location: form.location || "Pune",
            configuration: form.configuration || "2, 3 & 4 BHK Residences",
            price: composedPrice,
            status: form.status || "Under Construction",
            possession: form.possession || form.status || "Under Construction",
            reraId: form.reraId || "RERA Approved",
            badge: form.badge || "Featured",
            image: validSlideUrls[0] || "",
            imageUrls: validSlideUrls,
        };
    }, [editingId, form, validSlideUrls]);

    const handleSave = async (e) => {
        e?.preventDefault();
        if (!form.name.trim()) {
            showToast("Card / Project title is required", "warning");
            return;
        }
        if (!form.developer.trim()) {
            showToast("Please select or enter a developer", "warning");
            return;
        }
        if (!editingId && validSlideUrls.length < 3) {
            showToast("Please add at least 3 property images for the slideshow", "warning");
            return;
        }
        if (editingId && validSlideUrls.length < 1) {
            showToast("Please add at least 1 property image", "warning");
            return;
        }

        setSaving(true);
        try {
            const composedPrice = buildPriceRange(form.startPrice, form.endPrice);
            const payload = {
                name: form.name.trim(),
                slug:
                    (form.slug || "").trim() ||
                    form.name
                        .toLowerCase()
                        .trim()
                        .replace(/[^a-z0-9]+/g, "-")
                        .replace(/^-+|-+$/g, ""),
                developer: form.developer.trim(),
                logo: form.logo,
                logoUrl: form.logo,
                logoSize: Number(form.logoSize) || 100,
                domain: form.domain || "punepropertyinvestor.com",
                location: form.location || "Pune",
                configuration: form.configuration || "",
                price: composedPrice,
                priceValue: Number(form.priceValue) || 0,
                status: form.status || "Under Construction",
                possession: form.possession || form.status || "Under Construction",
                reraId: form.reraId || "RERA Approved",
                badge: form.badge || "Featured",
                description: form.description || "",
                displayOrder: Number(form.displayOrder) || 0,
                image: validSlideUrls[0],
                imageUrls: validSlideUrls,
                isActive: true,
            };

            if (editingId) {
                const updated = await featuredProjectService.update(editingId, payload);
                setCards((prev) => prev.map((c) => (String(c.id) === String(editingId) ? updated : c)));
                showToast("Property card updated", "success");
            } else {
                const created = await featuredProjectService.create(payload);
                setCards((prev) => [created, ...prev]);
                showToast("Property card created", "success");
            }
            setModalOpen(false);
        } catch (err) {
            showToast(err.message || "Failed to save property card", "error");
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async () => {
        if (!deleteTarget) return;
        setDeleting(true);
        try {
            await featuredProjectService.remove(deleteTarget.id);
            setCards((prev) => prev.filter((c) => String(c.id) !== String(deleteTarget.id)));
            showToast("Property card deleted", "success");
            setDeleteTarget(null);
        } catch (err) {
            showToast(err.message || "Failed to delete property card", "error");
        } finally {
            setDeleting(false);
        }
    };

    const columns = [
        {
            key: "name",
            label: "Developer Card",
            render: (row) => {
                const logoUrl = resolveDeveloperLogoUrl(row.logo || row.logoUrl, row.developer);
                const imgCount = Array.isArray(row.imageUrls) && row.imageUrls.length > 0
                    ? row.imageUrls.length
                    : (row.image ? 1 : 0);
                return (
                    <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                        <img
                            src={resolveAssetUrl(row.image || (Array.isArray(row.imageUrls) ? row.imageUrls[0] : ""))}
                            alt={row.name}
                            className="admin-thumb"
                            style={{ objectFit: "cover" }}
                        />
                        <div>
                            <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                                {logoUrl && (
                                    <img
                                        src={logoUrl}
                                        alt={row.developer}
                                        style={{ width: 18, height: 18, borderRadius: "50%", objectFit: "contain", background: "#fff" }}
                                    />
                                )}
                                <span style={{ fontWeight: 600, color: "#0f172a" }}>{row.name}</span>
                            </div>
                            <div style={{ fontSize: 12, color: "#64748b" }}>
                                {row.developer} • {imgCount} slide{imgCount === 1 ? "" : "s"}
                            </div>
                        </div>
                    </div>
                );
            },
        },
        {
            key: "price",
            label: "Price Range & Config",
            render: (row) => (
                <div>
                    <div style={{ fontWeight: 600, color: "#0f172a" }}>{row.price || "Price on Request"}</div>
                    <div style={{ fontSize: 12, color: "#64748b" }}>{row.configuration || "—"}</div>
                </div>
            ),
        },
        {
            key: "location",
            label: "Location & RERA",
            render: (row) => (
                <div>
                    <div style={{ fontWeight: 500, color: "#0f172a" }}>{row.location || "Pune"}</div>
                    <div style={{ fontSize: 11.5, color: "#64748b", marginTop: 2 }}>RERA Approved</div>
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
                            <LayoutGrid size={22} /> Property Card Management
                        </h1>
                        <span
                            style={{
                                padding: "4px 12px",
                                borderRadius: 999,
                                fontSize: "0.78rem",
                                fontWeight: 700,
                                background: "rgba(212, 175, 55, 0.16)",
                                color: "#facc15",
                                border: "1px solid rgba(212, 175, 55, 0.35)",
                            }}
                        >
                            Total Cards: {cards.length}
                        </span>
                    </div>
                    <p className="admin-page-subtitle">
                        Create one showcase card per developer with 3+ slideshow property images, full project price range, RERA ID, and live card preview.
                    </p>
                </div>
                <div className="admin-page-actions">
                    <SectionSyncBar sectionKey="featured-projects" label="Property Cards" onRetrieved={load} />
                    <button type="button" className="admin-btn admin-btn--gold" onClick={openCreate}>
                        <Plus size={16} /> Create Developer Card
                    </button>
                </div>
            </div>

            <DataTable
                columns={columns}
                rows={filteredCards}
                loading={loading}
                searchValue={search}
                onSearchChange={setSearch}
                searchPlaceholder="Search by developer, project title, configuration, or RERA..."
                emptyTitle="No developer property cards yet"
                emptyDescription="Create a developer showcase card with 3+ property slideshow images and price range."
                emptyAction={
                    <button type="button" className="admin-btn admin-btn--primary" onClick={openCreate}>
                        <Plus size={15} /> Create Developer Card
                    </button>
                }
            />

            <AdminModal
                open={modalOpen}
                onClose={() => setModalOpen(false)}
                title={editingId ? `Edit Property Card: ${form.name}` : "Create Developer Property Card"}
                size="xl"
                maxWidth="1060px"
                closeOnBackdrop={false}
                footer={
                    <>
                        <button type="button" className="admin-btn admin-btn--outline" onClick={() => setModalOpen(false)}>
                            Cancel
                        </button>
                        <button type="button" className="admin-btn admin-btn--gold" onClick={handleSave} disabled={saving}>
                            {saving ? "Saving..." : editingId ? "Save Card Changes" : "Save Developer Card"}
                        </button>
                    </>
                }
            >
                <div
                    style={{
                        display: "grid",
                        gridTemplateColumns: "minmax(340px, 1.35fr) minmax(290px, 340px)",
                        gap: 24,
                        alignItems: "start",
                    }}
                >
                    {/* Left: Editable Form */}
                    <form onSubmit={handleSave}>
                        <div className="admin-form-grid">
                            <div className="admin-field admin-field--full">
                                <label className="admin-label">Select Developer *</label>
                                <select
                                    className="admin-select"
                                    value={form.developer}
                                    onChange={(e) => handleDeveloperSelect(e.target.value)}
                                >
                                    <option value="">-- Choose Developer --</option>
                                    {developers.map((d) => (
                                        <option key={d.id} value={d.name}>
                                            {d.name}
                                        </option>
                                    ))}
                                </select>
                            </div>

                            <div className="admin-field">
                                <label className="admin-label">Card / Project Title *</label>
                                <input
                                    className="admin-input"
                                    value={form.name}
                                    onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                                    placeholder="e.g. Lodha Belmondo"
                                    required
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

                            <div className="admin-field">
                                <label className="admin-label">Start Price *</label>
                                <input
                                    className="admin-input"
                                    value={form.startPrice}
                                    onChange={(e) => setForm((p) => ({ ...p, startPrice: e.target.value }))}
                                    placeholder="e.g. ₹ 1.45 Cr"
                                />
                            </div>

                            <div className="admin-field">
                                <label className="admin-label">End Price *</label>
                                <input
                                    className="admin-input"
                                    value={form.endPrice}
                                    onChange={(e) => setForm((p) => ({ ...p, endPrice: e.target.value }))}
                                    placeholder="e.g. 4.50 Cr"
                                />
                            </div>

                            <div className="admin-field admin-field--full">
                                <label className="admin-label">Configuration / Subtitle</label>
                                <input
                                    className="admin-input"
                                    value={form.configuration}
                                    onChange={(e) => setForm((p) => ({ ...p, configuration: e.target.value }))}
                                    placeholder="e.g. 3, 4 & 5 BHK Golf Villas, Pune"
                                />
                            </div>

                            <div className="admin-field">
                                <label className="admin-label">Location</label>
                                <input
                                    className="admin-input"
                                    value={form.location}
                                    onChange={(e) => setForm((p) => ({ ...p, location: e.target.value }))}
                                    placeholder="e.g. Kharadi, Pune"
                                />
                            </div>

                            <div className="admin-field">
                                <label className="admin-label">Top Badge</label>
                                <input
                                    className="admin-input"
                                    value={form.badge}
                                    onChange={(e) => setForm((p) => ({ ...p, badge: e.target.value }))}
                                    placeholder="Featured"
                                />
                            </div>

                            <div className="admin-field admin-field--full">
                                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 4 }}>
                                    <label className="admin-label" style={{ marginBottom: 0 }}>
                                        Developer Logo Size ({Number(form.logoSize) || 100}%)
                                    </label>
                                    <button
                                        type="button"
                                        className="admin-btn admin-btn--outline admin-btn--sm"
                                        onClick={() => setForm((p) => ({ ...p, logoSize: 100 }))}
                                    >
                                        Reset 100%
                                    </button>
                                </div>
                                <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                                    <span style={{ fontSize: "0.75rem", color: "#64748b" }}>50%</span>
                                    <input
                                        type="range"
                                        min={50}
                                        max={160}
                                        step={5}
                                        value={Number(form.logoSize) || 100}
                                        onChange={(e) => setForm((p) => ({ ...p, logoSize: Number(e.target.value) }))}
                                        style={{ flex: 1, accentColor: "#d4af37", cursor: "pointer" }}
                                    />
                                    <span style={{ fontSize: "0.75rem", color: "#64748b" }}>160%</span>
                                </div>
                            </div>
                        </div>

                        {/* Slideshow Images (Minimum 3) */}
                        <div
                            style={{
                                marginTop: 14,
                                padding: 14,
                                borderRadius: 12,
                                background: "#f8fafc",
                                border: "1px solid #e2e8f0",
                            }}
                        >
                            <div
                                style={{
                                    display: "flex",
                                    justifyContent: "space-between",
                                    alignItems: "center",
                                    marginBottom: 10,
                                    flexWrap: "wrap",
                                    gap: 8,
                                }}
                            >
                                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                                    <Images size={16} color="#0f172a" />
                                    <span style={{ fontWeight: 700, fontSize: "0.88rem", color: "#0f172a" }}>
                                        Slideshow Property Images ({validSlideUrls.length} / 3+ required)
                                    </span>
                                </div>
                                <span
                                    style={{
                                        display: "inline-flex",
                                        alignItems: "center",
                                        gap: 4,
                                        fontSize: "0.74rem",
                                        fontWeight: 700,
                                        color: validSlideUrls.length >= 3 ? "#059669" : "#d97706",
                                    }}
                                >
                                    {validSlideUrls.length >= 3 ? (
                                        <>
                                            <CheckCircle2 size={13} /> Ready for Slideshow
                                        </>
                                    ) : (
                                        <>
                                            <AlertCircle size={13} /> Add {3 - validSlideUrls.length} more image(s)
                                        </>
                                    )}
                                </span>
                            </div>

                            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                                {form.imageUrls.map((url, idx) => (
                                    <div
                                        key={idx}
                                        style={{
                                            padding: 10,
                                            borderRadius: 8,
                                            background: "#ffffff",
                                            border: "1px solid #e2e8f0",
                                        }}
                                    >
                                        <div
                                            style={{
                                                display: "flex",
                                                justifyContent: "space-between",
                                                alignItems: "center",
                                                marginBottom: 6,
                                            }}
                                        >
                                            <span style={{ fontSize: "0.76rem", fontWeight: 700, color: "#334155" }}>
                                                Slide #{idx + 1} {idx === 0 ? "(Primary Cover)" : ""}
                                            </span>
                                            <div style={{ display: "flex", gap: 4 }}>
                                                <button
                                                    type="button"
                                                    className="admin-btn admin-btn--outline admin-btn--sm"
                                                    onClick={() => moveSlide(idx, -1)}
                                                    disabled={idx === 0}
                                                    title="Move up"
                                                >
                                                    <ArrowUp size={12} />
                                                </button>
                                                <button
                                                    type="button"
                                                    className="admin-btn admin-btn--outline admin-btn--sm"
                                                    onClick={() => moveSlide(idx, 1)}
                                                    disabled={idx === form.imageUrls.length - 1}
                                                    title="Move down"
                                                >
                                                    <ArrowDown size={12} />
                                                </button>
                                                {form.imageUrls.length > 3 && (
                                                    <button
                                                        type="button"
                                                        className="admin-btn admin-btn--danger admin-btn--sm"
                                                        onClick={() => removeSlideSlot(idx)}
                                                        title="Remove slide"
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
                                            onChange={(val) => updateSlideImage(idx, val)}
                                        />
                                    </div>
                                ))}
                            </div>

                            <button
                                type="button"
                                className="admin-btn admin-btn--outline"
                                style={{ marginTop: 10, width: "100%", justifyContent: "center" }}
                                onClick={addSlideSlot}
                            >
                                <Plus size={14} /> Add Another Slideshow Image
                            </button>
                        </div>
                    </form>

                    {/* Right: Actual Live PropertyCard Preview */}
                    <div style={{ position: "sticky", top: 12 }}>
                        <div
                            style={{
                                fontSize: "0.76rem",
                                fontWeight: 700,
                                textTransform: "uppercase",
                                letterSpacing: 1.2,
                                color: "#e5c285",
                                marginBottom: 10,
                                textAlign: "center",
                            }}
                        >
                            Actual Card Live Preview
                        </div>
                        <div style={{ maxWidth: 320, margin: "0 auto" }}>
                            <PropertyCard property={previewProperty} disableLink />
                        </div>
                        <p
                            style={{
                                fontSize: "0.75rem",
                                color: "#94a3b8",
                                textAlign: "center",
                                marginTop: 10,
                                lineHeight: 1.4,
                            }}
                        >
                            Slideshow cycles automatically every 3.2s (pauses on hover) or click the dots on the image.
                        </p>
                    </div>
                </div>
            </AdminModal>

            <ConfirmModal
                open={Boolean(deleteTarget)}
                onClose={() => setDeleteTarget(null)}
                onConfirm={handleDelete}
                loading={deleting}
                title="Delete Property Card"
                message={`Delete "${deleteTarget?.name}" (${deleteTarget?.developer})?`}
                confirmText="Delete Card"
                confirmTone="danger"
            />
        </div>
    );
}
