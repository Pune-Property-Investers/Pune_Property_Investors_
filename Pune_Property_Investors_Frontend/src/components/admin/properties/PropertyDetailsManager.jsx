"use client";

import { useEffect, useMemo, useState } from "react";
import { FileText, Pencil, Trash2, X, Building2 } from "lucide-react";
import { propertyService } from "../../../services/property.service";
import { useToast } from "../../../context/ToastContext";
import DataTable from "../common/DataTable";
import StatusBadge from "../common/StatusBadge";
import AdminModal from "../common/AdminModal";
import { resolveAssetUrl } from "../content/ImageUploader";
import RichTextEditor from "../content/RichTextEditor";

export default function PropertyDetailsManager() {
    const { showToast } = useToast();
    const [items, setItems] = useState([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState("");

    const [modalOpen, setModalOpen] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [form, setForm] = useState({
        title: "",
        projectName: "",
        propertyType: "Apartment",
        locality: "",
        city: "Pune",
        price: 0,
        bedrooms: 2,
        bathrooms: 2,
        furnishing: "Semi-Furnished",
        featured: false,
        verified: true,
        amenities: [],
        floorPlans: [],
        description: "",
    });
    const [amenityInput, setAmenityInput] = useState("");
    const [saving, setSaving] = useState(false);

    const loadProperties = async () => {
        setLoading(true);
        try {
            const data = await propertyService.list();
            setItems(Array.isArray(data) ? data : []);
        } catch (err) {
            showToast(err.message || "Failed to load property details", "error");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadProperties();
    }, []);

    const filteredItems = useMemo(() => {
        if (!search.trim()) return items;
        const q = search.toLowerCase();
        return items.filter((item) =>
            [item.title, item.projectName, item.developer, item.location, item.locality]
                .filter(Boolean)
                .join(" ")
                .toLowerCase()
                .includes(q)
        );
    }, [items, search]);

    const openEditModal = (item) => {
        setEditingId(item.id);
        setForm({
            ...item,
            title: item.title || "",
            projectName: item.projectName || item.developer || "",
            propertyType: item.propertyType || "Apartment",
            locality: item.locality || "",
            city: item.city || "Pune",
            price: Number(item.price) || 0,
            bedrooms: Number(item.bedrooms) || Number(item.bhk) || 2,
            bathrooms: Number(item.bathrooms) || 2,
            furnishing: item.furnishing || "Semi-Furnished",
            featured: Boolean(item.featured),
            verified: item.verified !== undefined ? Boolean(item.verified) : true,
            amenities: Array.isArray(item.amenities) ? item.amenities : [],
            floorPlans: Array.isArray(item.floorPlans) ? item.floorPlans : [],
            description: item.description || "",
        });
        setAmenityInput("");
        setModalOpen(true);
    };

    const handleField = (key, value) => {
        setForm((prev) => ({ ...prev, [key]: value }));
    };

    const addAmenity = () => {
        const val = amenityInput.trim();
        if (!val) return;
        if (!form.amenities.includes(val)) {
            handleField("amenities", [...form.amenities, val]);
        }
        setAmenityInput("");
    };

    const removeAmenity = (idx) => {
        handleField(
            "amenities",
            form.amenities.filter((_, i) => i !== idx)
        );
    };

    const addFloorPlan = () => {
        handleField("floorPlans", [
            ...form.floorPlans,
            { label: `${form.bedrooms || 2} BHK Layout`, area: `${form.area || 950} sq.ft.`, image: "" },
        ]);
    };

    const updateFloorPlan = (idx, key, val) => {
        const next = form.floorPlans.map((fp, i) => (i === idx ? { ...fp, [key]: val } : fp));
        handleField("floorPlans", next);
    };

    const removeFloorPlan = (idx) => {
        handleField(
            "floorPlans",
            form.floorPlans.filter((_, i) => i !== idx)
        );
    };

    const handleSave = async (e) => {
        e?.preventDefault();
        if (!editingId) return;
        setSaving(true);
        try {
            const payload = {
                ...form,
                price: Number(form.price) || 0,
                bedrooms: Number(form.bedrooms) || 0,
                bathrooms: Number(form.bathrooms) || 1,
            };
            const updated = await propertyService.update(editingId, payload);
            setItems((prev) => prev.map((it) => (String(it.id) === String(editingId) ? updated : it)));
            showToast("Property details updated", "success");
            setModalOpen(false);
        } catch (err) {
            showToast(err.message || "Failed to update property details", "error");
        } finally {
            setSaving(false);
        }
    };

    const columns = [
        {
            key: "title",
            label: "Property",
            render: (row) => (
                <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                    {row.image ? (
                        <img
                            src={resolveAssetUrl(row.image)}
                            alt={row.title}
                            className="admin-thumb"
                            style={{ objectFit: "cover" }}
                        />
                    ) : (
                        <div className="admin-thumb" style={{ display: "grid", placeItems: "center" }}>
                            <Building2 size={16} color="#94a3b8" />
                        </div>
                    )}
                    <div>
                        <div style={{ fontWeight: 600, color: "#0f172a" }}>{row.title}</div>
                        <div style={{ fontSize: 12, color: "#64748b" }}>
                            {row.developer || row.projectName || "—"} • {row.location || "Pune"}
                        </div>
                    </div>
                </div>
            ),
        },
        {
            key: "specs",
            label: "Specs & Furnishing",
            render: (row) => (
                <div>
                    <div style={{ fontWeight: 500, color: "#0f172a" }}>
                        {row.bedrooms || row.bhk || 2} Bed • {row.bathrooms || 2} Bath
                    </div>
                    <div style={{ fontSize: 12, color: "#64748b" }}>{row.furnishing || "Semi-Furnished"}</div>
                </div>
            ),
        },
        {
            key: "details",
            label: "Amenities & Floor Plans",
            render: (row) => (
                <div style={{ fontSize: 12, color: "#475569" }}>
                    <div>{(row.amenities || []).length} amenities</div>
                    <div>{(row.floorPlans || []).length} floor plan(s)</div>
                </div>
            ),
        },
        {
            key: "status",
            label: "Status",
            render: (row) => <StatusBadge status={row.status || "Published"} />,
        },
        {
            key: "actions",
            label: "Actions",
            render: (row) => (
                <button
                    type="button"
                    className="admin-btn admin-btn--outline admin-btn--sm"
                    onClick={() => openEditModal(row)}
                >
                    <Pencil size={13} /> Edit Details
                </button>
            ),
        },
    ];

    return (
        <div>
            <div className="admin-page-header">
                <div>
                    <h1 className="admin-page-title" style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <FileText size={22} /> Property Details Editor
                    </h1>
                    <p className="admin-page-subtitle">
                        Edit full Property Details Page specs (amenities, floor plans, bedrooms/bathrooms, furnishing, numeric price, and rich description) separately from the Explore Property cards.
                    </p>
                </div>
            </div>

            <DataTable
                columns={columns}
                rows={filteredItems}
                loading={loading}
                searchValue={search}
                onSearchChange={setSearch}
                searchPlaceholder="Search properties to edit details..."
                emptyTitle="No properties found"
                emptyDescription="Create a property card in All Properties first, then edit its full details here."
            />

            <AdminModal
                open={modalOpen}
                onClose={() => setModalOpen(false)}
                title={`Edit Property Details: ${form.title}`}
                size="xl"
                maxWidth="820px"
                closeOnBackdrop={false}
                footer={
                    <>
                        <button type="button" className="admin-btn admin-btn--outline" onClick={() => setModalOpen(false)}>
                            Cancel
                        </button>
                        <button type="button" className="admin-btn admin-btn--gold" onClick={handleSave} disabled={saving}>
                            {saving ? "Saving..." : "Save Property Details"}
                        </button>
                    </>
                }
            >
                <form onSubmit={handleSave}>
                    <div className="admin-form-grid">
                        <div className="admin-field">
                            <label className="admin-label">Project / Society Name</label>
                            <input
                                className="admin-input"
                                value={form.projectName}
                                onChange={(e) => handleField("projectName", e.target.value)}
                            />
                        </div>
                        <div className="admin-field">
                            <label className="admin-label">Property Type</label>
                            <select
                                className="admin-select"
                                value={form.propertyType}
                                onChange={(e) => handleField("propertyType", e.target.value)}
                            >
                                <option value="Apartment">Apartment</option>
                                <option value="Villa">Villa</option>
                                <option value="Penthouse">Penthouse</option>
                                <option value="Plot">Plot</option>
                                <option value="Office Space">Office Space</option>
                                <option value="Retail">Retail</option>
                            </select>
                        </div>

                        <div className="admin-field">
                            <label className="admin-label">Locality</label>
                            <input
                                className="admin-input"
                                value={form.locality}
                                onChange={(e) => handleField("locality", e.target.value)}
                            />
                        </div>
                        <div className="admin-field">
                            <label className="admin-label">City</label>
                            <input
                                className="admin-input"
                                value={form.city}
                                onChange={(e) => handleField("city", e.target.value)}
                            />
                        </div>

                        <div className="admin-field">
                            <label className="admin-label">Bedrooms</label>
                            <input
                                type="number"
                                className="admin-input"
                                value={form.bedrooms}
                                onChange={(e) => handleField("bedrooms", e.target.value)}
                            />
                        </div>
                        <div className="admin-field">
                            <label className="admin-label">Bathrooms</label>
                            <input
                                type="number"
                                className="admin-input"
                                value={form.bathrooms}
                                onChange={(e) => handleField("bathrooms", e.target.value)}
                            />
                        </div>

                        <div className="admin-field">
                            <label className="admin-label">Furnishing</label>
                            <select
                                className="admin-select"
                                value={form.furnishing}
                                onChange={(e) => handleField("furnishing", e.target.value)}
                            >
                                <option value="Unfurnished">Unfurnished</option>
                                <option value="Semi-Furnished">Semi-Furnished</option>
                                <option value="Fully Furnished">Fully Furnished</option>
                            </select>
                        </div>
                        <div className="admin-field">
                            <label className="admin-label">Numeric Price (INR)</label>
                            <input
                                type="number"
                                className="admin-input"
                                value={form.price}
                                onChange={(e) => handleField("price", e.target.value)}
                            />
                        </div>
                    </div>

                    <div style={{ display: "flex", gap: 18, margin: "4px 0 16px" }}>
                        <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13, fontWeight: 600 }}>
                            <input
                                type="checkbox"
                                checked={Boolean(form.featured)}
                                onChange={(e) => handleField("featured", e.target.checked)}
                            />
                            Featured Listing
                        </label>
                        <label style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13, fontWeight: 600 }}>
                            <input
                                type="checkbox"
                                checked={Boolean(form.verified)}
                                onChange={(e) => handleField("verified", e.target.checked)}
                            />
                            RERA Verified
                        </label>
                    </div>

                    <div className="admin-field">
                        <label className="admin-label">Amenities</label>
                        <div style={{ display: "flex", gap: 8 }}>
                            <input
                                className="admin-input"
                                value={amenityInput}
                                onChange={(e) => setAmenityInput(e.target.value)}
                                onKeyDown={(e) => {
                                    if (e.key === "Enter") {
                                        e.preventDefault();
                                        addAmenity();
                                    }
                                }}
                                placeholder="e.g. Swimming Pool, Clubhouse"
                            />
                            <button type="button" className="admin-btn admin-btn--outline" onClick={addAmenity}>
                                Add
                            </button>
                        </div>
                        <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 8 }}>
                            {form.amenities.map((am, idx) => (
                                <span
                                    key={idx}
                                    className="admin-badge admin-badge--slate"
                                    style={{ cursor: "pointer" }}
                                    onClick={() => removeAmenity(idx)}
                                    title="Click to remove"
                                >
                                    {am} <X size={11} />
                                </span>
                            ))}
                        </div>
                    </div>

                    <div className="admin-field">
                        <label className="admin-label">
                            <span>Floor Plans</span>
                            <button type="button" className="admin-btn admin-btn--outline admin-btn--sm" onClick={addFloorPlan}>
                                + Add Floor Plan
                            </button>
                        </label>
                        {form.floorPlans.map((fp, idx) => (
                            <div
                                key={idx}
                                style={{
                                    display: "grid",
                                    gridTemplateColumns: "1fr 1fr auto",
                                    gap: 8,
                                    marginBottom: 8,
                                    alignItems: "center",
                                }}
                            >
                                <input
                                    className="admin-input"
                                    value={fp.label}
                                    onChange={(e) => updateFloorPlan(idx, "label", e.target.value)}
                                    placeholder="Plan Name (e.g. 2 BHK Type A)"
                                />
                                <input
                                    className="admin-input"
                                    value={fp.area}
                                    onChange={(e) => updateFloorPlan(idx, "area", e.target.value)}
                                    placeholder="Area (e.g. 950 sq.ft.)"
                                />
                                <button
                                    type="button"
                                    className="admin-btn admin-btn--danger admin-btn--sm"
                                    onClick={() => removeFloorPlan(idx)}
                                >
                                    <Trash2 size={13} />
                                </button>
                            </div>
                        ))}
                    </div>

                    <div className="admin-field">
                        <label className="admin-label">Full Property Details Description</label>
                        <RichTextEditor
                            value={form.description}
                            onChange={(val) => handleField("description", val)}
                            placeholder="Write full property highlights, nearby landmarks, and investment thesis..."
                        />
                    </div>
                </form>
            </AdminModal>
        </div>
    );
}
