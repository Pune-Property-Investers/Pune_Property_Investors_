"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
    FileText,
    Pencil,
    Trash2,
    X,
    Building2,
    Image as ImageIcon,
    Layers,
    Sparkles,
    Plus,
    Info,
    Maximize2,
} from "lucide-react";
import { propertyService } from "../../../services/property.service";
import { developerService } from "../../../services/developer.service";
import { useToast } from "../../../context/ToastContext";
import { resolveDeveloperLogoUrl } from "../../../lib/developerLogos";
import DataTable from "../common/DataTable";
import StatusBadge from "../common/StatusBadge";
import AdminModal from "../common/AdminModal";
import ImageUploader, { resolveAssetUrl } from "../content/ImageUploader";
import RichTextEditor from "../content/RichTextEditor";
import { PropertyDetailsContent } from "../../pages/PropertyDetails";

const DETAIL_TABS = [
    { key: "main-hero", label: "1. Main Image & Hero", icon: ImageIcon },
    { key: "overview", label: "2. Overview & Specs", icon: Info },
    { key: "floor-plans", label: "3. Floor Plans (By BHK)", icon: Layers },
    { key: "amenities", label: "4. Amenities", icon: Sparkles },
];

const RESIDENTIAL_BHK_OPTIONS = [
    "2 BHK",
    "2.5 BHK",
    "3 BHK",
    "3.5 BHK",
    "4 BHK",
    "4.5 BHK",
    "5 BHK",
    "5.5 BHK",
    "6 BHK",
    "6.5 BHK",
];

const BHK_CATEGORIES = [...RESIDENTIAL_BHK_OPTIONS, "Commercial"];

const COMMON_AMENITIES = [
    "Swimming Pool",
    "Clubhouse",
    "Gymnasium",
    "24x7 Security",
    "Power Backup",
    "Children's Play Area",
    "EV Charging",
    "Landscaped Garden",
    "Jogging Track",
    "Covered Parking",
];

function normalizePlan(fp, idx) {
    const bhkCat = fp.bhkCategory || fp.bhk || "2 BHK";
    return {
        id: fp.id || `plan-${idx}-${Date.now()}`,
        bhkCategory: bhkCat,
        bhk: bhkCat,
        name: fp.name || fp.label || `${bhkCat} Layout`,
        label: fp.label || fp.name || `${bhkCat} Layout`,
        config: fp.config || `${bhkCat} Layout`,
        carpetArea: fp.carpetArea || fp.area || "",
        superArea: fp.superArea || "",
        area: fp.area || fp.carpetArea || "",
        price: fp.price || "",
        facing: fp.facing || "East Facing (Vastu)",
        tag: fp.tag || "",
        image: fp.image || fp.imageUrl || "",
    };
}

export default function PropertyDetailsManager() {
    const { showToast } = useToast();
    const [items, setItems] = useState([]);
    const [developers, setDevelopers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState("");

    const [modalOpen, setModalOpen] = useState(false);
    const [activeSectionTab, setActiveSectionTab] = useState("main-hero");
    const [activeBhkFilter, setActiveBhkFilter] = useState("All");
    const [editingId, setEditingId] = useState(null);
    const [form, setForm] = useState({
        title: "",
        developer: "",
        developerLogo: "",
        developerLogoSize: 100,
        projectName: "",
        propertyType: "Apartment",
        configuration: "",
        availableFlats: "",
        locality: "",
        city: "Pune",
        location: "",
        price: 0,
        priceLabel: "",
        area: 0,
        areaUnit: "sq.ft.",
        possession: "Under Construction",
        reraId: "",
        bedrooms: 2,
        bathrooms: 2,
        furnishing: "Semi-Furnished",
        landArea: "",
        towersCount: "",
        floorsCount: "",
        facing: "",
        featured: false,
        verified: true,
        image: "",
        images: [],
        amenities: [],
        floorPlans: [],
        description: "",
    });
    const [galleryInput, setGalleryInput] = useState("");
    const [amenityInput, setAmenityInput] = useState("");
    const [saving, setSaving] = useState(false);
    const [fullPreviewOpen, setFullPreviewOpen] = useState(false);
    const previewScrollRef = useRef(null);

    useEffect(() => {
        if (!modalOpen || !previewScrollRef.current) return;
        const container = previewScrollRef.current;
        if (activeSectionTab === "main-hero") {
            container.scrollTo({ top: 0, behavior: "smooth" });
        } else if (activeSectionTab === "overview") {
            container.scrollTo({ top: 260, behavior: "smooth" });
        } else if (activeSectionTab === "floor-plans") {
            const el = container.querySelector("#floor-plans-section");
            if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
        } else if (activeSectionTab === "amenities") {
            const el = container.querySelector("#amenities-section");
            if (el) el.scrollIntoView({ behavior: "smooth", block: "start" });
        }
    }, [activeSectionTab, modalOpen]);

    const loadProperties = async () => {
        setLoading(true);
        try {
            const [data, devList] = await Promise.all([
                propertyService.list({ includeHidden: "true" }),
                developerService.list().catch(() => []),
            ]);
            setItems(Array.isArray(data) ? data : []);
            setDevelopers(Array.isArray(devList) ? devList : []);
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

    const openEditModal = (item, initialTab = "main-hero") => {
        const rawPlans = Array.isArray(item.floorPlans) ? item.floorPlans : [];
        setEditingId(item.id);
        setActiveSectionTab(initialTab);
        setActiveBhkFilter("All");
        const devName = item.developer || item.projectName || "";
        const matchedDev = developers.find(
            (d) => (d.name || "").trim().toLowerCase() === devName.trim().toLowerCase()
        );
        const resolvedDevLogo =
            item.developerLogo ||
            matchedDev?.logo ||
            matchedDev?.logoUrl ||
            resolveDeveloperLogoUrl("", devName) ||
            "";
        setForm({
            ...item,
            title: item.title || "",
            developer: devName,
            developerLogo: resolvedDevLogo,
            developerLogoSize: Number(item.developerLogoSize) || 100,
            projectName: item.projectName || item.developer || "",
            propertyType: item.propertyType || "Apartment",
            configuration: item.configuration || "",
            availableFlats: item.availableFlats || "",
            locality: item.locality || "",
            city: item.city || "Pune",
            location: item.location || "",
            price: Number(item.price) || 0,
            priceLabel: item.priceLabel || "",
            area: Number(item.area) || 0,
            areaUnit: item.areaUnit || "sq.ft.",
            possession: item.possession || "Under Construction",
            reraId: item.reraId || "",
            bedrooms: Number(item.bedrooms) || Number(item.bhk) || 2,
            bathrooms: Number(item.bathrooms) || 2,
            furnishing: item.furnishing || "Semi-Furnished",
            landArea: item.landArea || "",
            towersCount: item.towersCount || item.towers || "",
            floorsCount: item.floorsCount || "",
            facing: item.facing || "",
            featured: Boolean(item.featured),
            verified: item.verified !== undefined ? Boolean(item.verified) : true,
            image: item.image || "",
            images: Array.isArray(item.images) ? item.images : item.image ? [item.image] : [],
            amenities: Array.isArray(item.amenities) ? item.amenities : [],
            floorPlans: rawPlans.map(normalizePlan),
            description: item.description || "",
        });
        setGalleryInput("");
        setAmenityInput("");
        setModalOpen(true);
    };

    const handleField = (key, value) => {
        setForm((prev) => ({ ...prev, [key]: value }));
    };

    const handleDeveloperChange = (devName) => {
        const matched = developers.find(
            (d) => (d.name || "").trim().toLowerCase() === devName.trim().toLowerCase()
        );
        const resolvedLogo =
            matched?.logo ||
            matched?.logoUrl ||
            resolveDeveloperLogoUrl("", devName) ||
            "";
        setForm((prev) => ({
            ...prev,
            developer: devName,
            projectName: devName || prev.projectName,
            developerLogo: resolvedLogo,
        }));
    };

    const addGalleryImage = () => {
        const val = galleryInput.trim();
        if (!val) return;
        if (!form.images.includes(val)) {
            const next = [...form.images, val];
            handleField("images", next);
            if (!form.image) handleField("image", val);
        }
        setGalleryInput("");
    };

    const removeGalleryImage = (idx) => {
        const next = form.images.filter((_, i) => i !== idx);
        handleField("images", next);
        if (form.image === form.images[idx]) {
            handleField("image", next[0] || "");
        }
    };

    const addAmenity = (valInput) => {
        const val = (valInput ?? amenityInput).trim();
        if (!val) return;
        if (!form.amenities.includes(val)) {
            handleField("amenities", [...form.amenities, val]);
        }
        if (valInput === undefined) setAmenityInput("");
    };

    const removeAmenity = (idx) => {
        handleField(
            "amenities",
            form.amenities.filter((_, i) => i !== idx)
        );
    };

    const addFloorPlan = (bhkCat = "2 BHK") => {
        const nextPlan = normalizePlan(
            {
                id: `plan-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
                bhkCategory: bhkCat,
                bhk: bhkCat,
                name: `${bhkCat} Royale Living`,
                carpetArea: form.area ? String(form.area) : "950",
                superArea: form.area ? String(Math.round(Number(form.area) * 1.25)) : "1200",
                price: form.priceLabel || "₹85 Lakhs",
                facing: "East Facing (Vastu)",
                tag: "Popular",
                image: "",
            },
            form.floorPlans.length
        );
        handleField("floorPlans", [...form.floorPlans, nextPlan]);
        if (activeBhkFilter !== "All" && activeBhkFilter !== bhkCat) {
            setActiveBhkFilter(bhkCat);
        }
    };

    const updateFloorPlan = (planId, key, val) => {
        const next = form.floorPlans.map((fp) => {
            if (fp.id !== planId) return fp;
            const updated = { ...fp, [key]: val };
            if (key === "bhkCategory") updated.bhk = val;
            if (key === "name") updated.label = val;
            if (key === "carpetArea") updated.area = val;
            return updated;
        });
        handleField("floorPlans", next);
    };

    const removeFloorPlan = (planId) => {
        handleField(
            "floorPlans",
            form.floorPlans.filter((fp) => fp.id !== planId)
        );
    };

    const visibleFloorPlans = useMemo(() => {
        if (activeBhkFilter === "All") return form.floorPlans;
        return form.floorPlans.filter((fp) => (fp.bhkCategory || fp.bhk) === activeBhkFilter);
    }, [form.floorPlans, activeBhkFilter]);

    const handleSave = async (e) => {
        e?.preventDefault();
        if (!editingId) return;
        setSaving(true);
        try {
            const payload = {
                ...form,
                towers: form.towersCount || form.towers || "",
                developerLogo: form.developerLogo || "",
                developerLogoSize: Number(form.developerLogoSize) || 100,
                price: Number(form.price) || 0,
                area: Number(form.area) || 0,
                bedrooms: Number(form.bedrooms) || 0,
                bathrooms: Number(form.bathrooms) || 1,
                images: form.images.length > 0 ? form.images : form.image ? [form.image] : [],
                floorPlans: form.floorPlans.map((fp, i) => normalizePlan(fp, i)),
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
            label: "Hero & Gallery",
            render: (row) => (
                <div style={{ fontSize: 12, color: "#475569" }}>
                    <div style={{ fontWeight: 600, color: "#0f172a" }}>
                        {Array.isArray(row.images) ? row.images.length : row.image ? 1 : 0} gallery photo(s)
                    </div>
                    <div>{row.priceLabel || "—"} • {row.area || 0} {row.areaUnit || "sq.ft."}</div>
                </div>
            ),
        },
        {
            key: "details",
            label: "Floor Plans & Amenities",
            render: (row) => (
                <div style={{ fontSize: 12, color: "#475569" }}>
                    <div>{(row.floorPlans || []).length} floor plan(s)</div>
                    <div>{(row.amenities || []).length} amenities</div>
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
            label: "Edit Sections",
            render: (row) => (
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                    <button
                        type="button"
                        className="admin-btn admin-btn--outline admin-btn--sm"
                        onClick={() => openEditModal(row, "main-hero")}
                    >
                        <Pencil size={12} /> Full Details
                    </button>
                    <button
                        type="button"
                        className="admin-btn admin-btn--outline admin-btn--sm"
                        onClick={() => openEditModal(row, "floor-plans")}
                    >
                        <Layers size={12} /> Floor Plans
                    </button>
                </div>
            ),
        },
    ];

    return (
        <div>
            <div className="admin-page-header">
                <div>
                    <h1 className="admin-page-title" style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <FileText size={22} /> Property Details Page Editor
                    </h1>
                    <p className="admin-page-subtitle">
                        Edit each section of the full Property Details page separately: Main Image &amp; Hero, Overview &amp; Specs, BHK-wise Floor Plans with blueprint images, and Amenities.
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
                title={`Property Details: ${form.title}`}
                size="xl"
                maxWidth="1240px"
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
                    <div
                        style={{
                            display: "grid",
                            gridTemplateColumns: "minmax(420px, 1.15fr) 460px",
                            gap: 24,
                            alignItems: "start",
                        }}
                    >
                <div>
                {/* Section Tabs */}
                <div className="admin-tabs" style={{ marginBottom: 16 }}>
                    {DETAIL_TABS.map((tab) => {
                        const Icon = tab.icon;
                        return (
                            <button
                                key={tab.key}
                                type="button"
                                className={`admin-tab ${activeSectionTab === tab.key ? "admin-tab--active" : ""}`}
                                onClick={() => setActiveSectionTab(tab.key)}
                                style={{ display: "inline-flex", alignItems: "center", gap: 6 }}
                            >
                                <Icon size={14} /> {tab.label}
                            </button>
                        );
                    })}
                </div>

                <form onSubmit={handleSave}>
                    {/* SECTION 1: MAIN IMAGE & HERO */}
                    {activeSectionTab === "main-hero" && (
                        <div>
                            <div className="admin-form-grid">
                                <div className="admin-field admin-field--full">
                                    <label className="admin-label">Property Title *</label>
                                    <input
                                        className="admin-input"
                                        value={form.title}
                                        onChange={(e) => handleField("title", e.target.value)}
                                        required
                                    />
                                </div>
                                <div className="admin-field">
                                    <label className="admin-label">Developer</label>
                                    <select
                                        className="admin-select"
                                        value={form.developer}
                                        onChange={(e) => handleDeveloperChange(e.target.value)}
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
                                        Developer Logo Size ({Number(form.developerLogoSize) || 100}%)
                                    </label>
                                    <div style={{ display: "flex", alignItems: "center", gap: 10, height: 38 }}>
                                        {form.developerLogo && (
                                            <div
                                                style={{
                                                    width: 34,
                                                    height: 34,
                                                    borderRadius: "50%",
                                                    background: "#ffffff",
                                                    border: "1px solid #cbd5e1",
                                                    overflow: "hidden",
                                                    display: "flex",
                                                    alignItems: "center",
                                                    justifyContent: "center",
                                                    padding: 3,
                                                    flexShrink: 0,
                                                }}
                                            >
                                                <img
                                                    src={resolveAssetUrl(form.developerLogo)}
                                                    alt={form.developer || "Developer Logo"}
                                                    style={{
                                                        width: "100%",
                                                        height: "100%",
                                                        objectFit: "contain",
                                                        transform: `scale(${(Number(form.developerLogoSize) || 100) / 100})`,
                                                    }}
                                                />
                                            </div>
                                        )}
                                        <input
                                            type="range"
                                            min={50}
                                            max={250}
                                            step={5}
                                            value={Number(form.developerLogoSize) || 100}
                                            onChange={(e) =>
                                                handleField("developerLogoSize", Number(e.target.value) || 100)
                                            }
                                            style={{ flex: 1, cursor: "pointer" }}
                                        />
                                        <span style={{ fontSize: "0.78rem", fontWeight: 700, color: "#475569", minWidth: 42, textAlign: "right" }}>
                                            {Number(form.developerLogoSize) || 100}%
                                        </span>
                                    </div>
                                </div>
                                <div className="admin-field">
                                    <label className="admin-label">RERA Number</label>
                                    <input
                                        className="admin-input"
                                        value={form.reraId}
                                        onChange={(e) => handleField("reraId", e.target.value)}
                                        placeholder="e.g. P52100000401"
                                    />
                                </div>

                                <div className="admin-field">
                                    <label className="admin-label">Configuration (e.g. 2 &amp; 3 BHK)</label>
                                    <input
                                        className="admin-input"
                                        value={form.configuration}
                                        onChange={(e) => handleField("configuration", e.target.value)}
                                        placeholder="e.g. 2 BHK"
                                    />
                                </div>
                                <div className="admin-field">
                                    <label className="admin-label">Available Flats Label</label>
                                    <input
                                        className="admin-input"
                                        value={form.availableFlats}
                                        onChange={(e) => handleField("availableFlats", e.target.value)}
                                        placeholder="e.g. 1, 2 & 3 BHK Flats"
                                    />
                                </div>

                                <div className="admin-field">
                                    <label className="admin-label">Starting Price Label</label>
                                    <input
                                        className="admin-input"
                                        value={form.priceLabel}
                                        onChange={(e) => handleField("priceLabel", e.target.value)}
                                        placeholder="e.g. ₹75 Lakhs"
                                    />
                                </div>
                                <div className="admin-field">
                                    <label className="admin-label">Carpet Area (sq.ft.)</label>
                                    <input
                                        type="number"
                                        className="admin-input"
                                        value={form.area}
                                        onChange={(e) => handleField("area", e.target.value)}
                                    />
                                </div>

                                <div className="admin-field">
                                    <label className="admin-label">Possession</label>
                                    <input
                                        className="admin-input"
                                        value={form.possession}
                                        onChange={(e) => handleField("possession", e.target.value)}
                                        placeholder="e.g. Immediate / Dec 2027"
                                    />
                                </div>
                                <div className="admin-field">
                                    <label className="admin-label">Location</label>
                                    <input
                                        className="admin-input"
                                        value={form.location}
                                        onChange={(e) => handleField("location", e.target.value)}
                                        placeholder="e.g. Hinjewadi, Pune"
                                    />
                                </div>
                            </div>

                            <ImageUploader
                                label="Main Hero Image"
                                value={form.image}
                                developerSlug={form.developer}
                                onChange={(val) => handleField("image", val)}
                            />

                            <div className="admin-field">
                                <label className="admin-label">Hero Gallery Slideshow Photos ({form.images.length})</label>
                                <div style={{ display: "flex", gap: 8 }}>
                                    <input
                                        className="admin-input"
                                        value={galleryInput}
                                        onChange={(e) => setGalleryInput(e.target.value)}
                                        placeholder="Paste image URL and click Add"
                                    />
                                    <button type="button" className="admin-btn admin-btn--outline" onClick={addGalleryImage}>
                                        Add Photo
                                    </button>
                                </div>
                                {form.images.length > 0 && (
                                    <div style={{ display: "flex", flexWrap: "wrap", gap: 8, marginTop: 8 }}>
                                        {form.images.map((imgUrl, idx) => (
                                            <div
                                                key={idx}
                                                style={{
                                                    position: "relative",
                                                    width: 78,
                                                    height: 58,
                                                    borderRadius: 6,
                                                    overflow: "hidden",
                                                    border: "1px solid #cbd5e1",
                                                }}
                                            >
                                                <img
                                                    src={resolveAssetUrl(imgUrl)}
                                                    alt={`Gallery ${idx + 1}`}
                                                    style={{ width: "100%", height: "100%", objectFit: "cover" }}
                                                />
                                                <button
                                                    type="button"
                                                    onClick={() => removeGalleryImage(idx)}
                                                    style={{
                                                        position: "absolute",
                                                        top: 2,
                                                        right: 2,
                                                        width: 18,
                                                        height: 18,
                                                        borderRadius: "50%",
                                                        background: "rgba(15,23,42,0.8)",
                                                        color: "#fff",
                                                        border: "none",
                                                        display: "grid",
                                                        placeItems: "center",
                                                        cursor: "pointer",
                                                    }}
                                                >
                                                    <X size={11} />
                                                </button>
                                            </div>
                                        ))}
                                    </div>
                                )}
                            </div>
                        </div>
                    )}

                    {/* SECTION 2: OVERVIEW & SPECIFICATIONS */}
                    {activeSectionTab === "overview" && (
                        <div>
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
                                        <option value="Apartment">Apartments &amp; Flats</option>
                                        <option value="Villa">Luxury Villas</option>
                                        <option value="Commercial">Commercial Spaces</option>
                                        <option value="Plot">Residential Plots</option>
                                        <option value="Penthouse">Penthouse</option>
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

                                <div className="admin-field">
                                    <label className="admin-label">Land Area (e.g. 6.5 Acres)</label>
                                    <input
                                        className="admin-input"
                                        value={form.landArea}
                                        onChange={(e) => handleField("landArea", e.target.value)}
                                    />
                                </div>
                                <div className="admin-field">
                                    <label className="admin-label">Towers (e.g. 6 Towers)</label>
                                    <input
                                        className="admin-input"
                                        value={form.towersCount}
                                        onChange={(e) => handleField("towersCount", e.target.value)}
                                        placeholder="e.g. 6 Towers"
                                    />
                                </div>
                                <div className="admin-field">
                                    <label className="admin-label">Floors / Structure (e.g. G + 18)</label>
                                    <input
                                        className="admin-input"
                                        value={form.floorsCount}
                                        onChange={(e) => handleField("floorsCount", e.target.value)}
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
                                <label className="admin-label">About This Property (Overview Description)</label>
                                <RichTextEditor
                                    value={form.description}
                                    onChange={(val) => handleField("description", val)}
                                    placeholder="Write full property highlights, nearby landmarks, and investment thesis..."
                                />
                            </div>
                        </div>
                    )}

                    {/* SECTION 3: FLOOR PLANS BY BHK */}
                    {activeSectionTab === "floor-plans" && (
                        <div>
                            {/* BHK Filter & Quick-Add Bar */}
                            <div
                                style={{
                                    display: "flex",
                                    flexWrap: "wrap",
                                    justifyContent: "space-between",
                                    alignItems: "center",
                                    gap: 10,
                                    marginBottom: 14,
                                    padding: 12,
                                    borderRadius: 10,
                                    background: "#f8fafc",
                                    border: "1px solid #e2e8f0",
                                }}
                            >
                                <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                                    {["All", ...BHK_CATEGORIES].map((cat) => {
                                        const count =
                                            cat === "All"
                                                ? form.floorPlans.length
                                                : form.floorPlans.filter((fp) => (fp.bhkCategory || fp.bhk) === cat).length;
                                        const isActive = activeBhkFilter === cat;
                                        return (
                                            <button
                                                key={cat}
                                                type="button"
                                                onClick={() => setActiveBhkFilter(cat)}
                                                style={{
                                                    padding: "5px 11px",
                                                    borderRadius: 8,
                                                    fontSize: "0.78rem",
                                                    fontWeight: isActive ? 700 : 500,
                                                    cursor: "pointer",
                                                    border: isActive ? "1.5px solid #d4af37" : "1px solid #cbd5e1",
                                                    background: isActive ? "#fef3c7" : "#ffffff",
                                                    color: isActive ? "#92400e" : "#0f172a",
                                                }}
                                            >
                                                {cat} ({count})
                                            </button>
                                        );
                                    })}
                                </div>

                                <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                                    {RESIDENTIAL_BHK_OPTIONS.map((bhk) => (
                                        <button
                                            key={bhk}
                                            type="button"
                                            className="admin-btn admin-btn--outline admin-btn--sm"
                                            onClick={() => addFloorPlan(bhk)}
                                        >
                                            <Plus size={12} /> {bhk}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            {visibleFloorPlans.length === 0 ? (
                                <div
                                    style={{
                                        padding: 28,
                                        textAlign: "center",
                                        borderRadius: 10,
                                        border: "1px dashed #cbd5e1",
                                        color: "#64748b",
                                        fontSize: "0.85rem",
                                    }}
                                >
                                    No floor plans in &ldquo;{activeBhkFilter}&rdquo;. Click a{" "}
                                    <strong>+ 1 BHK / + 2 BHK / + 3 BHK / + 4 BHK</strong> button above to add one with its blueprint image.
                                </div>
                            ) : (
                                <div style={{ display: "flex", flexDirection: "column", gap: 14 }}>
                                    {visibleFloorPlans.map((fp, idx) => (
                                        <div
                                            key={fp.id}
                                            style={{
                                                padding: 14,
                                                borderRadius: 10,
                                                border: "1px solid #cbd5e1",
                                                background: "#ffffff",
                                            }}
                                        >
                                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
                                                <span style={{ fontWeight: 700, fontSize: "0.86rem", color: "#0f172a" }}>
                                                    Floor Plan #{idx + 1} — {fp.bhkCategory}
                                                </span>
                                                <button
                                                    type="button"
                                                    className="admin-btn admin-btn--danger admin-btn--sm"
                                                    onClick={() => removeFloorPlan(fp.id)}
                                                >
                                                    <Trash2 size={12} /> Remove
                                                </button>
                                            </div>

                                            <div className="admin-form-grid">
                                                <div className="admin-field">
                                                    <label className="admin-label">BHK Category *</label>
                                                    <select
                                                        className="admin-select"
                                                        value={fp.bhkCategory}
                                                        onChange={(e) => updateFloorPlan(fp.id, "bhkCategory", e.target.value)}
                                                    >
                                                        {BHK_CATEGORIES.map((c) => (
                                                            <option key={c} value={c}>
                                                                {c}
                                                            </option>
                                                        ))}
                                                    </select>
                                                </div>
                                                <div className="admin-field">
                                                    <label className="admin-label">Plan Name *</label>
                                                    <input
                                                        className="admin-input"
                                                        value={fp.name}
                                                        onChange={(e) => updateFloorPlan(fp.id, "name", e.target.value)}
                                                        placeholder="e.g. 2 BHK Royale Living"
                                                    />
                                                </div>

                                                <div className="admin-field">
                                                    <label className="admin-label">Carpet Area (sq.ft.)</label>
                                                    <input
                                                        className="admin-input"
                                                        value={fp.carpetArea}
                                                        onChange={(e) => updateFloorPlan(fp.id, "carpetArea", e.target.value)}
                                                        placeholder="e.g. 1020"
                                                    />
                                                </div>
                                                <div className="admin-field">
                                                    <label className="admin-label">Super Built-up Area (sq.ft.)</label>
                                                    <input
                                                        className="admin-input"
                                                        value={fp.superArea}
                                                        onChange={(e) => updateFloorPlan(fp.id, "superArea", e.target.value)}
                                                        placeholder="e.g. 1350"
                                                    />
                                                </div>

                                                <div className="admin-field">
                                                    <label className="admin-label">Price</label>
                                                    <input
                                                        className="admin-input"
                                                        value={fp.price}
                                                        onChange={(e) => updateFloorPlan(fp.id, "price", e.target.value)}
                                                        placeholder="e.g. ₹75 Lakhs"
                                                    />
                                                </div>
                                                <div className="admin-field">
                                                    <label className="admin-label">Facing / Tag</label>
                                                    <input
                                                        className="admin-input"
                                                        value={fp.facing}
                                                        onChange={(e) => updateFloorPlan(fp.id, "facing", e.target.value)}
                                                        placeholder="e.g. East Facing (Vastu)"
                                                    />
                                                </div>
                                            </div>

                                            <ImageUploader
                                                label={`Floor Plan Blueprint Image (${fp.bhkCategory})`}
                                                value={fp.image || ""}
                                                developerSlug={form.developer}
                                                onChange={(val) => updateFloorPlan(fp.id, "image", val)}
                                            />
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}

                    {/* SECTION 4: AMENITIES */}
                    {activeSectionTab === "amenities" && (
                        <div>
                            <div className="admin-field">
                                <label className="admin-label">Selected Amenities ({form.amenities.length})</label>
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
                                        placeholder="Type an amenity and press Enter or click Add"
                                    />
                                    <button type="button" className="admin-btn admin-btn--outline" onClick={() => addAmenity()}>
                                        Add
                                    </button>
                                </div>

                                <div style={{ display: "flex", flexWrap: "wrap", gap: 6, marginTop: 10 }}>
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

                            <div style={{ marginTop: 14 }}>
                                <div style={{ fontSize: "0.78rem", fontWeight: 700, color: "#475569", marginBottom: 8 }}>
                                    Quick-Add Popular Amenities
                                </div>
                                <div style={{ display: "flex", flexWrap: "wrap", gap: 6 }}>
                                    {COMMON_AMENITIES.map((am) => {
                                        const added = form.amenities.includes(am);
                                        return (
                                            <button
                                                key={am}
                                                type="button"
                                                disabled={added}
                                                className="admin-btn admin-btn--outline admin-btn--sm"
                                                onClick={() => addAmenity(am)}
                                            >
                                                <Plus size={11} /> {am}
                                            </button>
                                        );
                                    })}
                                </div>
                            </div>
                        </div>
                    )}
                </form>
                </div>

                {/* Right: Exact Property Details Live Preview (Desktop 1120px scaled to fit) */}
                <div style={{ position: "sticky", top: 10 }}>
                    <div
                        style={{
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                            marginBottom: 8,
                        }}
                    >
                        <span
                            style={{
                                fontSize: "0.75rem",
                                fontWeight: 700,
                                textTransform: "uppercase",
                                letterSpacing: 1.1,
                                color: "#b45309",
                            }}
                        >
                            Exact Page Live Preview
                        </span>
                        <button
                            type="button"
                            className="admin-btn admin-btn--outline admin-btn--sm"
                            onClick={() => setFullPreviewOpen(true)}
                        >
                            <Maximize2 size={12} /> Fullscreen
                        </button>
                    </div>
                    <div
                        ref={previewScrollRef}
                        style={{
                            width: 460,
                            height: 640,
                            overflowY: "auto",
                            overflowX: "hidden",
                            borderRadius: 14,
                            border: "1.5px solid #cbd5e1",
                            background: "#ffffff",
                            boxShadow: "0 12px 30px rgba(15, 23, 42, 0.12)",
                            position: "relative",
                        }}
                    >
                        <div style={{ width: 1120, transform: "scale(0.41)", transformOrigin: "top left" }}>
                            <PropertyDetailsContent
                                property={{
                                    ...form,
                                    id: editingId || "preview",
                                    title: form.title || "Hinjewadi Green Meadows",
                                    location: form.location || "Hinjewadi, Pune",
                                }}
                                isPreview={true}
                                forcedThemeTab={
                                    activeSectionTab === "floor-plans"
                                        ? "Floor Plans"
                                        : activeSectionTab === "amenities"
                                            ? "Amenities"
                                            : "Overview"
                                }
                            />
                        </div>
                    </div>
                </div>
                </div>
            </AdminModal>

            {/* Fullscreen 1:1 Property Details Page Preview */}
            <AdminModal
                open={fullPreviewOpen}
                onClose={() => setFullPreviewOpen(false)}
                title={`Full Page Preview: ${form.title || "Property Details"}`}
                size="xl"
                maxWidth="1280px"
            >
                <div style={{ maxHeight: "78vh", overflowY: "auto", borderRadius: 10, border: "1px solid #e2e8f0" }}>
                    <PropertyDetailsContent
                        property={{
                            ...form,
                            id: editingId || "preview",
                            title: form.title || "Hinjewadi Green Meadows",
                            location: form.location || "Hinjewadi, Pune",
                        }}
                        isPreview={true}
                        forcedThemeTab={
                            activeSectionTab === "floor-plans"
                                ? "Floor Plans"
                                : activeSectionTab === "amenities"
                                    ? "Amenities"
                                    : "Overview"
                        }
                    />
                </div>
            </AdminModal>
        </div>
    );
}
