"use client";

import { useEffect, useMemo, useState } from "react";
import { Plus, Pencil, Trash2, MapPin, Star, Images, ArrowUp, ArrowDown } from "lucide-react";
import { locationService } from "../../../services/location.service";
import { useToast } from "../../../context/ToastContext";
import DataTable from "../common/DataTable";
import AdminModal from "../common/AdminModal";
import ConfirmModal from "../common/ConfirmModal";
import SectionSyncBar from "../common/SectionSyncBar";
import ImageUploader, { resolveAssetUrl } from "../content/ImageUploader";
import { LocalityCard } from "../../home/BrowseLocations";

const EMPTY_LOCATION = {
    name: "",
    city: "Pune",
    zone: "West Pune",
    areaType: "Locality",
    subtitle: "",
    description: "",
    avgRate: "₹8,500 / sq.ft",
    listingsCount: "0 Properties",
    image: "",
    imageUrls: [""],
    isFeatured: false,
};

const ZONE_OPTIONS = [
    { value: "North Pune", label: "North Pune" },
    { value: "North-East Pune", label: "North-East Pune" },
    { value: "East Pune", label: "East Pune" },
    { value: "South-East Pune", label: "South-East Pune" },
    { value: "South Pune", label: "South Pune" },
    { value: "South-West Pune", label: "South-West Pune" },
    { value: "West Pune", label: "West Pune" },
    { value: "North-West Pune", label: "North-West Pune" },
    { value: "Central", label: "Central Pune" },
];

const ZONE_TABS = [
    { key: "all", label: "All Locations" },
    ...ZONE_OPTIONS.map((z) => ({ key: z.value, label: z.label })),
];

export default function LocationsManager() {
    const { showToast } = useToast();
    const [locations, setLocations] = useState([]);
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState("all");
    const [search, setSearch] = useState("");

    const [modalOpen, setModalOpen] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [form, setForm] = useState(EMPTY_LOCATION);
    const [saving, setSaving] = useState(false);

    const [deleteTarget, setDeleteTarget] = useState(null);
    const [deleting, setDeleting] = useState(false);

    const load = async () => {
        setLoading(true);
        try {
            const list = await locationService.list();
            setLocations(Array.isArray(list) ? list : []);
        } catch (err) {
            showToast(err.message || "Failed to load locations", "error");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        load();
    }, []);

    const filteredLocations = useMemo(() => {
        return locations.filter((loc) => {
            const zone = loc.zone || loc.region || "";
            if (activeTab !== "all" && !zone.toLowerCase().includes(activeTab.toLowerCase())) {
                return false;
            }
            if (search.trim()) {
                const q = search.toLowerCase();
                const hay = [loc.name, loc.city, zone, loc.subtitle].filter(Boolean).join(" ").toLowerCase();
                if (!hay.includes(q)) return false;
            }
            return true;
        });
    }, [locations, activeTab, search]);

    const openCreate = () => {
        setEditingId(null);
        setForm({ ...EMPTY_LOCATION, imageUrls: [""] });
        setModalOpen(true);
    };

    const openEdit = (loc) => {
        const imgs = Array.isArray(loc.imageUrls) && loc.imageUrls.length > 0
            ? [...loc.imageUrls]
            : (loc.image ? [loc.image] : [""]);
        setEditingId(loc.id);
        setForm({
            ...EMPTY_LOCATION,
            ...loc,
            zone: loc.zone || loc.region || "West Pune",
            city: loc.city || "Pune",
            areaType: loc.areaType || "Locality",
            isFeatured: Boolean(loc.isFeatured ?? loc.featured),
            imageUrls: imgs,
        });
        setModalOpen(true);
    };

    const updateLocationImage = (idx, url) => {
        setForm((p) => {
            const next = [...(p.imageUrls || [""])];
            next[idx] = url;
            return { ...p, imageUrls: next, image: next[0] || "" };
        });
    };

    const addLocationImageSlot = () => {
        setForm((p) => ({ ...p, imageUrls: [...(p.imageUrls || [""]), ""] }));
    };

    const removeLocationImageSlot = (idx) => {
        setForm((p) => {
            const cur = p.imageUrls || [""];
            if (cur.length <= 1) return p;
            const next = cur.filter((_, i) => i !== idx);
            return { ...p, imageUrls: next, image: next[0] || "" };
        });
    };

    const moveLocationImageSlot = (idx, dir) => {
        setForm((p) => {
            const cur = [...(p.imageUrls || [""])];
            const target = idx + dir;
            if (target < 0 || target >= cur.length) return p;
            [cur[idx], cur[target]] = [cur[target], cur[idx]];
            return { ...p, imageUrls: cur, image: cur[0] || "" };
        });
    };

    const handleSave = async (e) => {
        e?.preventDefault();
        if (!form.name.trim()) {
            showToast("Location name is required", "warning");
            return;
        }
        const cleanedImages = (form.imageUrls || []).map((u) => (u || "").trim()).filter(Boolean);
        setSaving(true);
        try {
            const payload = {
                ...form,
                image: cleanedImages[0] || form.image || "",
                imageUrls: cleanedImages,
                searchLocation: form.searchLocation || form.name,
                featured: Boolean(form.isFeatured),
            };
            if (editingId) {
                await locationService.update(editingId, payload);
                await load();
                showToast("Location updated", "success");
            } else {
                await locationService.create(payload);
                await load();
                showToast("Location added", "success");
            }
            setModalOpen(false);
        } catch (err) {
            showToast(err.message || "Failed to save location", "error");
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async () => {
        if (!deleteTarget) return;
        setDeleting(true);
        try {
            await locationService.remove(deleteTarget.id);
            await load();
            showToast("Location deleted", "success");
            setDeleteTarget(null);
        } catch (err) {
            showToast(err.message || "Failed to delete location", "error");
        } finally {
            setDeleting(false);
        }
    };

    const columns = [
        {
            key: "name",
            label: "Location",
            render: (row) => (
                <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                    {row.image ? (
                        <img src={resolveAssetUrl(row.image)} alt={row.name} className="admin-thumb" />
                    ) : (
                        <div className="admin-thumb" style={{ display: "grid", placeItems: "center", color: "#94a3b8" }}>
                            <MapPin size={16} />
                        </div>
                    )}
                    <div>
                        <div style={{ fontWeight: 600, color: "#0f172a" }}>{row.name}</div>
                        <div style={{ fontSize: 12, color: "#64748b" }}>
                            {row.city || "Pune"} • {row.areaType || "Locality"}
                        </div>
                    </div>
                </div>
            ),
        },
        {
            key: "zone",
            label: "Corridor / Zone",
            render: (row) => (
                <span className="admin-badge admin-badge--slate">{row.zone || row.region || "Pune"}</span>
            ),
        },
        {
            key: "avgRate",
            label: "Avg Rate & Listings",
            render: (row) => (
                <div>
                    <div style={{ fontWeight: 700, color: "#0f172a" }}>{row.avgRate || "—"}</div>
                    <div style={{ fontSize: 12, color: "#64748b" }}>{row.listingsCount || "0 Properties"}</div>
                </div>
            ),
        },
        {
            key: "featured",
            label: "Highlight",
            render: (row) =>
                row.isFeatured || row.featured ? (
                    <span className="admin-badge admin-badge--amber">
                        <Star size={11} fill="currentColor" /> Featured
                    </span>
                ) : (
                    <span style={{ color: "#94a3b8", fontSize: 12 }}>Standard</span>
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
                    <h1 className="admin-page-title">Location Management</h1>
                    <p className="admin-page-subtitle">
                        Manage Pune cities, localities, corridors, average sq.ft. rates, and browse-by-location cards.
                    </p>
                </div>
                <div className="admin-page-actions">
                    <SectionSyncBar sectionKey="locations" label="Locations" onRetrieved={load} />
                    <button type="button" className="admin-btn admin-btn--gold" onClick={openCreate}>
                        <Plus size={16} /> Add Location
                    </button>
                </div>
            </div>

            <div className="admin-tabs">
                {ZONE_TABS.map((tab) => (
                    <button
                        key={tab.key}
                        type="button"
                        className={`admin-tab ${activeTab === tab.key ? "admin-tab--active" : ""}`}
                        onClick={() => setActiveTab(tab.key)}
                    >
                        {tab.label}
                    </button>
                ))}
            </div>

            <DataTable
                columns={columns}
                rows={filteredLocations}
                loading={loading}
                searchValue={search}
                onSearchChange={setSearch}
                searchPlaceholder="Search localities, zones, or cities..."
                emptyTitle="No locations found"
                emptyDescription="Add a locality or adjust your zone filter."
                emptyAction={
                    <button type="button" className="admin-btn admin-btn--primary" onClick={openCreate}>
                        <Plus size={15} /> Add Location
                    </button>
                }
            />

            <AdminModal
                open={modalOpen}
                onClose={() => setModalOpen(false)}
                title={editingId ? `Edit Location: ${form.name}` : "Add Location"}
                size="xl"
                maxWidth="1040px"
                closeOnBackdrop={false}
                footer={
                    <>
                        <button type="button" className="admin-btn admin-btn--outline" onClick={() => setModalOpen(false)}>
                            Cancel
                        </button>
                        <button type="button" className="admin-btn admin-btn--gold" onClick={handleSave} disabled={saving}>
                            {saving ? "Saving..." : editingId ? "Save Changes" : "Add Location"}
                        </button>
                    </>
                }
            >
                <div
                    style={{
                        display: "grid",
                        gridTemplateColumns: "minmax(340px, 1.3fr) minmax(290px, 340px)",
                        gap: 24,
                        alignItems: "start",
                    }}
                >
                    <form onSubmit={handleSave}>
                    <div className="admin-form-grid">
                        <div className="admin-field">
                            <label className="admin-label">Locality / Area Name *</label>
                            <input
                                className="admin-input"
                                value={form.name}
                                onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                                placeholder="e.g. Baner"
                                required
                            />
                        </div>

                        <div className="admin-field">
                            <label className="admin-label">City</label>
                            <input
                                className="admin-input"
                                value={form.city}
                                onChange={(e) => setForm((p) => ({ ...p, city: e.target.value }))}
                                placeholder="Pune"
                            />
                        </div>

                        <div className="admin-field">
                            <label className="admin-label">Zone / Corridor</label>
                            <select
                                className="admin-select"
                                value={form.zone}
                                onChange={(e) => setForm((p) => ({ ...p, zone: e.target.value }))}
                            >
                                {ZONE_OPTIONS.map((z) => (
                                    <option key={z.value} value={z.value}>
                                        {z.label}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="admin-field">
                            <label className="admin-label">Area Classification</label>
                            <select
                                className="admin-select"
                                value={form.areaType}
                                onChange={(e) => setForm((p) => ({ ...p, areaType: e.target.value }))}
                            >
                                <option value="City">City</option>
                                <option value="Locality">Locality</option>
                                <option value="Area">Area / Micro-market</option>
                            </select>
                        </div>

                        <div className="admin-field">
                            <label className="admin-label">Average Rate</label>
                            <input
                                className="admin-input"
                                value={form.avgRate}
                                onChange={(e) => setForm((p) => ({ ...p, avgRate: e.target.value }))}
                                placeholder="₹9,800 / sq.ft"
                            />
                        </div>

                        <div className="admin-field">
                            <label className="admin-label">Properties Count (Auto-Calculated)</label>
                            <input
                                className="admin-input"
                                value={form.listingsCount || "0 Properties"}
                                readOnly
                                disabled
                                title="Automatically counted from properties added for this location"
                            />
                        </div>

                        <div className="admin-field admin-field--full">
                            <label className="admin-label">Headline / Subtitle</label>
                            <input
                                className="admin-input"
                                value={form.subtitle}
                                onChange={(e) => setForm((p) => ({ ...p, subtitle: e.target.value }))}
                                placeholder="High Street, Lifestyle & Western Corridor"
                            />
                        </div>
                    </div>

                    <div style={{ margin: "4px 0 14px" }}>
                        <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13, fontWeight: 600 }}>
                            <input
                                type="checkbox"
                                checked={Boolean(form.isFeatured)}
                                onChange={(e) => setForm((p) => ({ ...p, isFeatured: e.target.checked }))}
                            />
                            Feature this location on Homepage
                        </label>
                    </div>

                    <div
                        style={{
                            marginBottom: 14,
                            padding: 12,
                            borderRadius: 10,
                            background: "#f8fafc",
                            border: "1px solid #e2e8f0",
                        }}
                    >
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
                            <span style={{ display: "flex", alignItems: "center", gap: 6, fontSize: "0.86rem", fontWeight: 700, color: "#0f172a" }}>
                                <Images size={15} /> Location Images ({(form.imageUrls || []).filter((u) => (u || "").trim()).length})
                            </span>
                            <button
                                type="button"
                                className="admin-btn admin-btn--outline admin-btn--sm"
                                onClick={addLocationImageSlot}
                            >
                                <Plus size={12} /> Add More Image
                            </button>
                        </div>

                        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                            {(form.imageUrls || [""]).map((imgUrl, idx) => (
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
                                        <span style={{ fontSize: "0.75rem", fontWeight: 700, color: "#334155" }}>
                                            Image #{idx + 1} {idx === 0 ? "(Primary Cover)" : ""}
                                        </span>
                                        <div style={{ display: "flex", gap: 4 }}>
                                            <button
                                                type="button"
                                                className="admin-btn admin-btn--outline admin-btn--sm"
                                                onClick={() => moveLocationImageSlot(idx, -1)}
                                                disabled={idx === 0}
                                            >
                                                <ArrowUp size={12} />
                                            </button>
                                            <button
                                                type="button"
                                                className="admin-btn admin-btn--outline admin-btn--sm"
                                                onClick={() => moveLocationImageSlot(idx, 1)}
                                                disabled={idx === (form.imageUrls || [""]).length - 1}
                                            >
                                                <ArrowDown size={12} />
                                            </button>
                                            {(form.imageUrls || [""]).length > 1 && (
                                                <button
                                                    type="button"
                                                    className="admin-btn admin-btn--danger admin-btn--sm"
                                                    onClick={() => removeLocationImageSlot(idx)}
                                                >
                                                    <Trash2 size={12} />
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                    <ImageUploader
                                        label=""
                                        value={imgUrl}
                                        projectSlug={form.name}
                                        onChange={(val) => updateLocationImage(idx, val)}
                                    />
                                </div>
                            ))}
                        </div>
                    </div>

                    <div className="admin-field">
                        <label className="admin-label">Micro-market Notes</label>
                        <textarea
                            className="admin-textarea"
                            value={form.description}
                            onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                            placeholder="Connectivity, IT hubs, metro access, and appreciation outlook..."
                        />
                    </div>
                </form>

                {/* Right: Actual LocalityCard Live Preview */}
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
                        Actual Card Live Preview
                    </div>
                    <div style={{ maxWidth: 320, margin: "0 auto" }}>
                        <LocalityCard
                            location={{
                                id: editingId || "preview",
                                name: form.name || "Kharadi",
                                zone: form.zone || "East Pune",
                                description: form.description || form.subtitle || "East Pune's premier IT and residential destination...",
                                avgRate: form.avgRate || "₹11,200 / sq.ft.",
                                listingsCount: form.listingsCount || "0 Properties",
                                image: (form.imageUrls || []).find((u) => (u || "").trim()) || form.image || "",
                                imageUrls: (form.imageUrls || []).map((u) => (u || "").trim()).filter(Boolean),
                                isFeatured: Boolean(form.isFeatured),
                                searchLocation: form.name || "Kharadi",
                            }}
                            isDesktop={true}
                            isLive={true}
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
                title="Delete Location"
                message={`Delete "${deleteTarget?.name}" from locations?`}
                confirmText="Delete Location"
                confirmTone="danger"
            />
        </div>
    );
}

