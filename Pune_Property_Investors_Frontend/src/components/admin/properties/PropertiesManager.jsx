"use client";

import { useEffect, useMemo, useState } from "react";
import { Plus, Pencil, Trash2, Star, Eye, EyeOff, ArrowUp, ArrowDown, X, Building2 } from "lucide-react";
import { propertyService } from "../../../services/property.service";
import { developerService } from "../../../services/developer.service";
import { useToast } from "../../../context/ToastContext";
import { resolveDeveloperLogoUrl } from "../../../lib/developerLogos";
import { mergeAmenities } from "../../../lib/amenities";
import DataTable from "../common/DataTable";
import { getPropertyPriceRange } from "../../../lib/propertyPrice";
import { priceText } from "../../../lib/propertyDisplay";
import StatusBadge from "../common/StatusBadge";
import AdminModal from "../common/AdminModal";
import ConfirmModal from "../common/ConfirmModal";
import SectionSyncBar from "../common/SectionSyncBar";
import ImageUploader, { resolveAssetUrl } from "../content/ImageUploader";
import RichTextEditor from "../content/RichTextEditor";
import PropertyListingCard from "../../properties/PropertyListingCard";

const EMPTY_PROPERTY = {
    title: "",
    developer: "",
    developerLogo: "",
    developerLogoSize: 100,
    projectName: "",
    location: "",
    locality: "",
    city: "",
    propertyType: "Apartment",
    purpose: "Buy",
    bhk: "",
    bedrooms: "",
    bathrooms: "",
    area: "",
    areaUnit: "sq.ft.",
    price: "",
    priceLabel: "",
    possession: "",
    furnishing: "",
    reraId: "",
    featured: false,
    verified: false,
    isVisible: true,
    displayOrder: 0,
    status: "",
    publicationStatus: "Published",
    image: "",
    cardImages: [""],
    cardImageAdjustments: [{ zoom: 100, posX: 50, posY: 50 }],
    images: [],
    floorPlans: [],
    amenities: [],
    description: "",
};

const PURPOSE_TABS = [
    { key: "all", label: "All Properties" },
    { key: "Buy", label: "Buy" },
    { key: "Rent", label: "Rent" },
    { key: "Commercial", label: "Commercial" },
    { key: "featured", label: "Featured" },
    { key: "draft", label: "Drafts" },
    { key: "hidden", label: "Hidden" },
];

export default function PropertiesManager() {
    const { showToast } = useToast();
    const [items, setItems] = useState([]);
    const [developers, setDevelopers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [activeTab, setActiveTab] = useState("all");
    const [search, setSearch] = useState("");
    const [locationFilter, setLocationFilter] = useState("");
    const [sortByLocation, setSortByLocation] = useState(false);

    const [modalOpen, setModalOpen] = useState(false);
    const [showPreviewPane, setShowPreviewPane] = useState(true);
    const [editingId, setEditingId] = useState(null);
    const [form, setForm] = useState(EMPTY_PROPERTY);
    const [amenityInput, setAmenityInput] = useState("");
    const [galleryInput, setGalleryInput] = useState("");
    const [saving, setSaving] = useState(false);

    const [deleteTarget, setDeleteTarget] = useState(null);
    const [deleting, setDeleting] = useState(false);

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
            showToast(err.message || "Failed to load properties", "error");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadProperties();
    }, []);

    const sortedItems = useMemo(() => {
        return [...items].sort((a, b) => {
            const orderA = Number(a.displayOrder) > 0 ? Number(a.displayOrder) : Number.MAX_SAFE_INTEGER;
            const orderB = Number(b.displayOrder) > 0 ? Number(b.displayOrder) : Number.MAX_SAFE_INTEGER;
            if (orderA !== orderB) return orderA - orderB;
            return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime();
        });
    }, [items]);

    const visibilityStats = useMemo(() => {
        const shown = items.filter((item) => item.isVisible !== false).length;
        const unshown = items.length - shown;
        return { total: items.length, shown, unshown };
    }, [items]);

    const locationOptions = useMemo(() => {
        const set = new Set();
        items.forEach((it) => {
            const loc = String(it.locality || it.location || "").trim();
            if (loc) set.add(loc);
        });
        return Array.from(set).sort((a, b) => a.localeCompare(b));
    }, [items]);

    const filteredItems = useMemo(() => {
        const list = sortedItems.filter((item) => {
            if (activeTab === "Buy" && item.purpose !== "Buy") return false;
            if (activeTab === "Rent" && item.purpose !== "Rent") return false;
            if (activeTab === "Commercial" && item.purpose !== "Commercial" && item.propertyType !== "Commercial") return false;
            if (activeTab === "featured" && !item.featured) return false;
            if (activeTab === "draft" && (item.publicationStatus || "Published") !== "Draft") return false;
            if (activeTab === "hidden" && item.isVisible !== false) return false;

            if (locationFilter.trim()) {
                const locQ = locationFilter.trim().toLowerCase();
                const locHay = `${item.locality || ""} ${item.location || ""} ${item.city || ""}`.toLowerCase();
                if (!locHay.includes(locQ)) return false;
            }

            if (search.trim()) {
                const q = search.toLowerCase();
                const hay = [item.title, item.projectName, item.location, item.locality, item.propertyType]
                    .filter(Boolean)
                    .join(" ")
                    .toLowerCase();
                if (!hay.includes(q)) return false;
            }
            return true;
        });

        if (sortByLocation || locationFilter.trim()) {
            return [...list].sort((a, b) => {
                const locA = String(a.locality || a.location || "").toLowerCase();
                const locB = String(b.locality || b.location || "").toLowerCase();
                const cmp = locA.localeCompare(locB);
                if (cmp !== 0) return cmp;
                return (Number(a.displayOrder) || 0) - (Number(b.displayOrder) || 0);
            });
        }

        return list;
    }, [sortedItems, activeTab, search, locationFilter, sortByLocation]);

    const handleToggleVisibility = async (row) => {
        const nextVisible = row.isVisible === false;
        setItems((prev) =>
            prev.map((it) => (String(it.id) === String(row.id) ? { ...it, isVisible: nextVisible } : it))
        );
        try {
            await propertyService.update(row.id, { isVisible: nextVisible });
            showToast(
                nextVisible
                    ? `"${row.title}" is now visible on the live website`
                    : `"${row.title}" is now hidden from the live website`,
                "success"
            );
        } catch (err) {
            setItems((prev) =>
                prev.map((it) => (String(it.id) === String(row.id) ? { ...it, isVisible: !nextVisible } : it))
            );
            showToast(err.message || "Failed to update visibility", "error");
        }
    };

    const handleMoveSequence = async (id, direction) => {
        const list = [...sortedItems];
        const idx = list.findIndex((it) => String(it.id) === String(id));
        const targetIdx = direction === "up" ? idx - 1 : idx + 1;
        if (idx < 0 || targetIdx < 0 || targetIdx >= list.length) return;

        const swapped = [...list];
        [swapped[idx], swapped[targetIdx]] = [swapped[targetIdx], swapped[idx]];
        const reordered = swapped.map((item, i) => ({ ...item, displayOrder: i + 1 }));
        setItems(reordered);

        try {
            const changed = reordered.filter((item, i) => {
                const orig = list.find((o) => String(o.id) === String(item.id));
                return Number(orig?.displayOrder || 0) !== i + 1;
            });
            await Promise.all(
                changed.map((item) => propertyService.update(item.id, { displayOrder: item.displayOrder }))
            );
            showToast("Property sequence order updated", "success");
        } catch (err) {
            setItems(list);
            showToast(err.message || "Failed to update sequence order", "error");
        }
    };

    const handleSetSequenceOrder = async (row, rawVal) => {
        const nextOrder = Math.max(0, Math.round(Number(rawVal) || 0));
        if (Number(row.displayOrder || 0) === nextOrder) return;
        const prevOrder = Number(row.displayOrder || 0);
        setItems((prev) =>
            prev.map((it) => (String(it.id) === String(row.id) ? { ...it, displayOrder: nextOrder } : it))
        );
        try {
            await propertyService.update(row.id, { displayOrder: nextOrder });
            showToast(`Sequence for "${row.title}" set to ${nextOrder || "Default"}`, "success");
        } catch (err) {
            setItems((prev) =>
                prev.map((it) => (String(it.id) === String(row.id) ? { ...it, displayOrder: prevOrder } : it))
            );
            showToast(err.message || "Failed to update sequence order", "error");
        }
    };

    const openCreateModal = () => {
        setEditingId(null);
        setForm({
            ...EMPTY_PROPERTY,
            cardImages: [""],
            cardImageAdjustments: [{ zoom: 100, posX: 50, posY: 50 }],
        });
        setAmenityInput("");
        setGalleryInput("");
        setModalOpen(true);
    };

    const openEditModal = (item) => {
        setEditingId(item.id);
        const existingCardImages =
            Array.isArray(item.cardImages) && item.cardImages.length > 0
                ? item.cardImages
                : item.image
                    ? [item.image]
                    : [""];
        const existingAdjustments = existingCardImages.map((_, idx) => {
            const adj = Array.isArray(item.cardImageAdjustments) ? item.cardImageAdjustments[idx] : null;
            return {
                zoom: Math.min(200, Math.max(50, Number(adj?.zoom) || 100)),
                posX: adj?.posX !== undefined ? Number(adj.posX) : 50,
                posY: adj?.posY !== undefined ? Number(adj.posY) : 50,
            };
        });
        setForm({
            ...EMPTY_PROPERTY,
            ...item,
            bhk: Array.isArray(item.bhk) ? item.bhk.join(", ") : String(item.bhk ?? ""),
            area: String(item.area ?? ""),
            developerLogoSize: Number(item.developerLogoSize) || 100,
            cardImages: existingCardImages,
            cardImageAdjustments: existingAdjustments,
            images: Array.isArray(item.images) ? item.images : [],
            floorPlans: Array.isArray(item.floorPlans) ? item.floorPlans : [],
            amenities: Array.isArray(item.amenities) ? item.amenities : [],
            isVisible: item.isVisible !== false,
            displayOrder: Number(item.displayOrder) || 0,
            publicationStatus: item.publicationStatus ?? "Published",
        });
        setAmenityInput("");
        setGalleryInput("");
        setModalOpen(true);
    };

    const handleDeveloperChange = (devName) => {
        const matched = developers.find(
            (d) => (d.name || "").toLowerCase() === devName.toLowerCase()
        );
        const resolvedLogo = matched
            ? resolveDeveloperLogoUrl(matched.logo || matched.logoUrl, matched.name)
            : resolveDeveloperLogoUrl("", devName);
        setForm((prev) => ({
            ...prev,
            developer: devName,
            developerLogo: matched?.logo || matched?.logoUrl || resolvedLogo || "",
        }));
    };

    const handleField = (key, value) => {
        setForm((prev) => ({ ...prev, [key]: value }));
    };

    const addAmenity = (rawVal) => {
        const val = typeof rawVal === "string" ? rawVal : amenityInput;
        if (!val || !val.trim()) return;
        const merged = mergeAmenities(form.amenities, val);
        if (merged.length !== form.amenities.length) {
            handleField("amenities", merged);
        }
        setAmenityInput("");
    };

    const removeAmenity = (idx) => {
        handleField(
            "amenities",
            form.amenities.filter((_, i) => i !== idx)
        );
    };

    const addCardImageSlot = () => {
        setForm((p) => ({
            ...p,
            cardImages: [...(p.cardImages || [""]), ""],
            cardImageAdjustments: [
                ...(p.cardImageAdjustments || [{ zoom: 100, posX: 50, posY: 50 }]),
                { zoom: 100, posX: 50, posY: 50 },
            ],
        }));
    };

    const updateCardImageSlot = (idx, val) => {
        const current = Array.isArray(form.cardImages) && form.cardImages.length > 0 ? form.cardImages : [""];
        const next = current.map((img, i) => (i === idx ? val : img));
        setForm((p) => ({
            ...p,
            cardImages: next,
            image: next[0] || "",
        }));
    };

    const updateCardImageAdjustment = (idx, key, val) => {
        setForm((p) => {
            const currentImgs = Array.isArray(p.cardImages) && p.cardImages.length > 0 ? p.cardImages : [""];
            const currentAdj = currentImgs.map((_, i) => ({
                zoom: 100,
                posX: 50,
                posY: 50,
                ...(Array.isArray(p.cardImageAdjustments) ? p.cardImageAdjustments[i] : {}),
            }));
            currentAdj[idx] = { ...currentAdj[idx], [key]: val };
            return { ...p, cardImageAdjustments: currentAdj };
        });
    };

    const resetCardImageAdjustment = (idx) => {
        setForm((p) => {
            const currentImgs = Array.isArray(p.cardImages) && p.cardImages.length > 0 ? p.cardImages : [""];
            const currentAdj = currentImgs.map((_, i) => ({
                zoom: 100,
                posX: 50,
                posY: 50,
                ...(Array.isArray(p.cardImageAdjustments) ? p.cardImageAdjustments[i] : {}),
            }));
            currentAdj[idx] = { zoom: 100, posX: 50, posY: 50 };
            return { ...p, cardImageAdjustments: currentAdj };
        });
    };

    const removeCardImageSlot = (idx) => {
        const current = Array.isArray(form.cardImages) && form.cardImages.length > 0 ? form.cardImages : [""];
        if (current.length <= 1) return;
        const next = current.filter((_, i) => i !== idx);
        const nextAdj = (form.cardImageAdjustments || []).filter((_, i) => i !== idx);
        setForm((p) => ({
            ...p,
            cardImages: next,
            cardImageAdjustments: nextAdj,
            image: next[0] || "",
        }));
    };

    const addGallerySlot = () => {
        handleField("images", [...form.images, ""]);
    };

    const updateGallerySlot = (idx, val) => {
        const next = form.images.map((img, i) => (i === idx ? val : img));
        handleField("images", next);
        if (!form.image && val) {
            handleField("image", val);
        }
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

    const addFloorPlan = () => {
        handleField("floorPlans", [
            ...form.floorPlans,
                { label: "", area: "", image: "" },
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
        if (!form.title.trim()) {
            showToast("Property title is required", "warning");
            return;
        }
        setSaving(true);
        try {
            const bhkText = String(form.bhk ?? "").trim();
            const parsedBhkNum = parseInt(bhkText, 10);
            const pairedCardImages = (form.cardImages || [])
                .map((u, idx) => ({
                    url: String(u || "").trim(),
                    adj: {
                        zoom: 100,
                        posX: 50,
                        posY: 50,
                        ...(Array.isArray(form.cardImageAdjustments) ? form.cardImageAdjustments[idx] : {}),
                    },
                }))
                .filter((entry) => Boolean(entry.url));
            const cleanCardImages = pairedCardImages.map((e) => e.url);
            const cleanCardAdjustments = pairedCardImages.map((e) => e.adj);
            const cleanImages = (form.images || []).map((u) => String(u || "").trim()).filter(Boolean);
            const coverImg = cleanCardImages[0] || String(form.image || "").trim() || "";
            const payload = {
                ...form,
                image: coverImg,
                cardImages: cleanCardImages,
                cardImageAdjustments: cleanCardAdjustments,
                bhk: bhkText,
                bedrooms: Number.isFinite(parsedBhkNum) ? parsedBhkNum : 0,
                bathrooms: form.bathrooms,
                area: String(form.area ?? "").trim(),
                developerLogoSize: Number(form.developerLogoSize) || 100,
                isVisible: form.isVisible !== false,
                displayOrder: Math.max(0, Math.round(Number(form.displayOrder) || 0)),
                price: form.priceLabel,
                numericPrice: getPropertyPriceRange({ priceLabel: form.priceLabel }).min ?? "",
                images: cleanImages,
            };
            if (editingId) {
                const original = items.find(row => String(row.id) === String(editingId));
                if (original && original.priceLabel === payload.priceLabel) {
                    delete payload.price;
                    delete payload.priceLabel;
                    delete payload.numericPrice;
                }
                if (original && bhkText === (Array.isArray(original.bhk) ? original.bhk.join(", ") : String(original.bhk ?? ""))) {
                    delete payload.bhk;
                    delete payload.bedrooms;
                }
                const updated = await propertyService.update(editingId, payload);
                setItems((prev) => prev.map((it) => (String(it.id) === String(editingId) ? updated : it)));
                showToast("Property updated successfully", "success");
            } else {
                const created = await propertyService.create(payload);
                setItems((prev) => [created, ...prev]);
                showToast("Property created successfully", "success");
            }
            setModalOpen(false);
        } catch (err) {
            showToast(err.message || "Failed to save property", "error");
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async () => {
        if (!deleteTarget) return;
        setDeleting(true);
        try {
            await propertyService.remove(deleteTarget.id);
            setItems((prev) => prev.filter((it) => String(it.id) !== String(deleteTarget.id)));
            showToast("Property deleted", "success");
            setDeleteTarget(null);
        } catch (err) {
            showToast(err.message || "Failed to delete property", "error");
        } finally {
            setDeleting(false);
        }
    };

    const columns = [
        {
            key: "title",
            label: "Property",
            render: (row) => (
                <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                    {row.image ? (
                        <img src={resolveAssetUrl(row.image)} alt={row.title} className="admin-thumb" />
                    ) : (
                        <div className="admin-thumb" style={{ display: "grid", placeItems: "center", color: "#94a3b8" }}>
                            <Building2 size={16} />
                        </div>
                    )}
                    <div>
                        <div style={{ fontWeight: 600, color: "#0f172a" }}>{row.title}</div>
                        <div style={{ fontSize: 12, color: "#64748b" }}>
                            {row.developer ?? ""} • {row.purpose || "Buy"}
                        </div>
                    </div>
                </div>
            ),
        },
        {
            key: "location",
            label: "Location & Type",
            render: (row) => (
                <div>
                    <div style={{ fontWeight: 500 }}>{row.location || `${row.locality || ""}, ${row.city || "Pune"}`}</div>
                    <div style={{ fontSize: 12, color: "#64748b" }}>
                        {row.propertyType} • {row.bhk ? `${row.bhk} BHK` : "Custom"} • {row.area} {row.areaUnit || "sq.ft."}
                    </div>
                </div>
            ),
        },
        {
            key: "priceLabel",
            label: "Price",
            render: (row) => (
                <div>
                    <div style={{ fontWeight: 700, color: "#0f172a" }}>{priceText(row)}</div>
                    <div style={{ fontSize: 11.5, color: "#64748b" }}>{row.possession ?? ""}</div>
                </div>
            ),
        },
        {
            key: "status",
            label: "Status",
            render: (row) => (
                <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                    <StatusBadge status={row.publicationStatus || "Published"} />
                    {row.featured && (
                        <span className="admin-badge admin-badge--amber">
                            <Star size={11} fill="currentColor" /> Featured
                        </span>
                    )}
                </div>
            ),
        },
        {
            key: "displayOrder",
            label: "Sequence",
            render: (row) => {
                const idx = sortedItems.findIndex((it) => String(it.id) === String(row.id));
                return (
                    <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                        <input
                            type="number"
                            min={0}
                            defaultValue={Number(row.displayOrder) || 0}
                            key={`${row.id}-${row.displayOrder || 0}`}
                            onBlur={(e) => handleSetSequenceOrder(row, e.target.value)}
                            onKeyDown={(e) => {
                                if (e.key === "Enter") {
                                    e.currentTarget.blur();
                                }
                            }}
                            title="Set sequence order (1 = first, 0 = default)"
                            style={{
                                width: 52,
                                padding: "4px 6px",
                                borderRadius: 6,
                                border: "1px solid #cbd5e1",
                                fontSize: 12,
                                fontWeight: 700,
                                textAlign: "center",
                                color: "#0f172a",
                                background: "#ffffff",
                            }}
                        />
                        <button
                            type="button"
                            className="admin-btn admin-btn--outline admin-btn--sm"
                            onClick={() => handleMoveSequence(row.id, "up")}
                            disabled={idx <= 0}
                            title="Move Up"
                            style={{ padding: "4px 6px" }}
                        >
                            <ArrowUp size={12} />
                        </button>
                        <button
                            type="button"
                            className="admin-btn admin-btn--outline admin-btn--sm"
                            onClick={() => handleMoveSequence(row.id, "down")}
                            disabled={idx < 0 || idx >= sortedItems.length - 1}
                            title="Move Down"
                            style={{ padding: "4px 6px" }}
                        >
                            <ArrowDown size={12} />
                        </button>
                    </div>
                );
            },
        },
        {
            key: "isVisible",
            label: "Live Website",
            render: (row) => (
                <button
                    type="button"
                    className={`admin-badge ${row.isVisible !== false ? "admin-badge--green" : "admin-badge--slate"}`}
                    style={{ border: "none", cursor: "pointer" }}
                    onClick={() => handleToggleVisibility(row)}
                    title={row.isVisible !== false ? "Click to hide from live website" : "Click to show on live website"}
                >
                    {row.isVisible !== false ? <Eye size={12} /> : <EyeOff size={12} />}
                    {row.isVisible !== false ? "Visible" : "Hidden"}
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
                        onClick={() => openEditModal(row)}
                        title="Edit & Live Preview"
                    >
                        <Pencil size={13} /> Edit
                    </button>
                    <button
                        type="button"
                        className="admin-btn admin-btn--danger admin-btn--sm"
                        onClick={() => setDeleteTarget(row)}
                        title="Delete property"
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
                    <h1 className="admin-page-title">Property Management</h1>
                    <p className="admin-page-subtitle">
                        Manage buy, rent, and commercial listings with gallery images, floor plans, and live card preview.
                    </p>
                </div>
                <div className="admin-page-actions">
                    <SectionSyncBar sectionKey="properties" label="Properties" onRetrieved={loadProperties} />
                    <button type="button" className="admin-btn admin-btn--gold" onClick={openCreateModal}>
                        <Plus size={16} /> Add Property
                    </button>
                </div>
            </div>

            <div
                style={{
                    display: "flex",
                    flexWrap: "wrap",
                    gap: 12,
                    marginBottom: 16,
                }}
            >
                <button
                    type="button"
                    onClick={() => setActiveTab("all")}
                    style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 8,
                        padding: "8px 14px",
                        borderRadius: 10,
                        border: "1px solid #e2e8f0",
                        background: "#ffffff",
                        color: "#0f172a",
                        fontSize: 13,
                        fontWeight: 600,
                        cursor: "pointer",
                    }}
                >
                    <Building2 size={15} color="#475569" />
                    <span>All Properties:</span>
                    <strong>{visibilityStats.total}</strong>
                </button>

                <button
                    type="button"
                    onClick={() => setActiveTab("all")}
                    style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 8,
                        padding: "8px 14px",
                        borderRadius: 10,
                        border: "1px solid #bbf7d0",
                        background: "#f0fdf4",
                        color: "#166534",
                        fontSize: 13,
                        fontWeight: 600,
                        cursor: "pointer",
                    }}
                >
                    <Eye size={15} />
                    <span>Shown:</span>
                    <strong>{visibilityStats.shown}</strong>
                </button>

                <button
                    type="button"
                    onClick={() => setActiveTab("hidden")}
                    style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 8,
                        padding: "8px 14px",
                        borderRadius: 10,
                        border: "1px solid #fde68a",
                        background: "#fffbeb",
                        color: "#92400e",
                        fontSize: 13,
                        fontWeight: 600,
                        cursor: "pointer",
                    }}
                >
                    <EyeOff size={15} />
                    <span>Unshown:</span>
                    <strong>{visibilityStats.unshown}</strong>
                </button>
            </div>

            <div className="admin-tabs">
                {PURPOSE_TABS.map((tab) => (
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

            <div
                style={{
                    display: "flex",
                    flexWrap: "wrap",
                    alignItems: "center",
                    gap: 10,
                    marginBottom: 14,
                    padding: "10px 14px",
                    background: "#ffffff",
                    border: "1px solid #e2e8f0",
                    borderRadius: 10,
                }}
            >
                <span style={{ fontSize: 13, fontWeight: 600, color: "#334155" }}>
                    Location Filter:
                </span>
                <input
                    className="admin-input"
                    list="admin-property-locations"
                    style={{ maxWidth: 240 }}
                    placeholder="Type or select location (e.g. Kharadi)..."
                    value={locationFilter}
                    onChange={(e) => setLocationFilter(e.target.value)}
                />
                <datalist id="admin-property-locations">
                    {locationOptions.map((loc) => (
                        <option key={loc} value={loc} />
                    ))}
                </datalist>

                <select
                    className="admin-input"
                    style={{ maxWidth: 200 }}
                    value={locationFilter}
                    onChange={(e) => setLocationFilter(e.target.value)}
                >
                    <option value="">All Locations</option>
                    {locationOptions.map((loc) => (
                        <option key={loc} value={loc}>{loc}</option>
                    ))}
                </select>

                <label style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 13, color: "#334155", cursor: "pointer" }}>
                    <input
                        type="checkbox"
                        checked={sortByLocation}
                        onChange={(e) => setSortByLocation(e.target.checked)}
                    />
                    Sort by Location (A–Z)
                </label>

                {locationFilter && (
                    <button
                        type="button"
                        className="admin-btn admin-btn--outline admin-btn--sm"
                        onClick={() => setLocationFilter("")}
                    >
                        Clear Location
                    </button>
                )}
            </div>

            <DataTable
                columns={columns}
                rows={filteredItems}
                loading={loading}
                searchValue={search}
                onSearchChange={setSearch}
                searchPlaceholder="Search properties by title, project, locality..."
                emptyTitle="No properties found"
                emptyDescription="Try clearing your filter or add a new property listing."
                emptyAction={
                    <button type="button" className="admin-btn admin-btn--primary" onClick={openCreateModal}>
                        <Plus size={15} /> Add First Property
                    </button>
                }
            />

            <AdminModal
                open={modalOpen}
                onClose={() => setModalOpen(false)}
                title={editingId ? `Edit Property: ${form.title}` : "Add New Property"}
                size="xl"
                maxWidth="1120px"
                closeOnBackdrop={false}
                footer={
                    <>
                        <button
                            type="button"
                            className="admin-btn admin-btn--outline"
                            onClick={() => setShowPreviewPane((s) => !s)}
                        >
                            <Eye size={14} /> {showPreviewPane ? "Hide Live Preview" : "Show Live Preview"}
                        </button>
                        <button
                            type="button"
                            className="admin-btn admin-btn--outline"
                            onClick={() => setModalOpen(false)}
                        >
                            Cancel
                        </button>
                        <button
                            type="button"
                            className="admin-btn admin-btn--gold"
                            onClick={handleSave}
                            disabled={saving}
                        >
                            {saving ? "Saving..." : editingId ? "Save Changes" : "Create Property"}
                        </button>
                    </>
                }
            >
                <div
                    style={{
                        display: "grid",
                        gridTemplateColumns: showPreviewPane ? "minmax(0, 1fr) 420px" : "1fr",
                        gap: 24,
                        alignItems: "start",
                    }}
                >
                    <form onSubmit={handleSave} style={{ minWidth: 0, width: "100%", overflow: "hidden" }}>
                        <div className="admin-form-grid">
                            <div className="admin-field admin-field--full">
                                <label className="admin-label">Property Title *</label>
                                <input
                                    className="admin-input"
                                    value={form.title}
                                    onChange={(e) => handleField("title", e.target.value)}
                                    placeholder="e.g. Premium 3 BHK Apartment in Kharadi"
                                    required
                                />
                            </div>

                            <div className="admin-field">
                                <label className="admin-label">Developer (Top-Right Logo Badge)</label>
                                <select
                                    className="admin-select"
                                    value={form.developer || ""}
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
                                <label className="admin-label">RERA Number (Top-Left Pill)</label>
                                <input
                                    className="admin-input"
                                    value={form.reraId}
                                    onChange={(e) => handleField("reraId", e.target.value)}
                                    placeholder="e.g. P52100000401"
                                />
                            </div>

                            <div className="admin-field">
                                <label className="admin-label">Purpose</label>
                                <select
                                    className="admin-select"
                                    value={form.purpose}
                                    onChange={(e) => handleField("purpose", e.target.value)}
                                >
                                    <option value="Buy">Buy</option>
                                    <option value="Rent">Rent</option>
                                    <option value="Commercial">Commercial</option>
                                </select>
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
                                    <option value="Office Space">Office Space</option>
                                    <option value="Retail">Retail</option>
                                </select>
                            </div>

                            <div className="admin-field">
                                <label className="admin-label">BHK (e.g. 2, 3 &amp; 4)</label>
                                <input
                                    type="text"
                                    className="admin-input"
                                    value={form.bhk}
                                    onChange={(e) => handleField("bhk", e.target.value)}
                                    placeholder="e.g. 2, 3 & 4"
                                />
                            </div>

                            <div className="admin-field">
                                <label className="admin-label">Display Location</label>
                                <input
                                    className="admin-input"
                                    value={form.location}
                                    onChange={(e) => handleField("location", e.target.value)}
                                    placeholder="e.g. Manjari, Pune"
                                />
                            </div>

                            <div className="admin-field">
                                <label className="admin-label">Price Label (Starts from ...)</label>
                                <input
                                    className="admin-input"
                                    value={form.priceLabel}
                                    onChange={(e) => handleField("priceLabel", e.target.value)}
                                    placeholder="e.g. ₹52 Lakh*"
                                />
                            </div>

                            <div className="admin-field">
                                <label className="admin-label">Area (sq.ft.)</label>
                                <input
                                    type="text"
                                    className="admin-input"
                                    value={form.area}
                                    onChange={(e) => handleField("area", e.target.value)}
                                    placeholder="e.g. 750 - 1,250"
                                />
                            </div>

                            <div className="admin-field">
                                <label className="admin-label">Possession</label>
                                <input
                                    type="text"
                                    className="admin-input"
                                    value={form.possession}
                                    onChange={(e) => handleField("possession", e.target.value)}
                                    placeholder="e.g. Under Construction, Ready to Move, Dec 2027"
                                />
                            </div>

                            <div className="admin-field">
                                <label className="admin-label">Construction Status</label>
                                <input className="admin-input" value={form.status ?? ""}
                                    onChange={e => handleField("status", e.target.value)} />
                            </div>
                            <div className="admin-field">
                                <label className="admin-label">Publication Status</label>
                                <select
                                    className="admin-select"
                                    value={form.publicationStatus}
                                    onChange={(e) => handleField("publicationStatus", e.target.value)}
                                >
                                    <option value="Published">Published</option>
                                    <option value="Draft">Draft</option>
                                </select>
                            </div>

                            <div className="admin-field">
                                <label className="admin-label">Live Website Visibility</label>
                                <select
                                    className="admin-select"
                                    value={form.isVisible !== false ? "visible" : "hidden"}
                                    onChange={(e) => handleField("isVisible", e.target.value === "visible")}
                                >
                                    <option value="visible">Visible on Live Website</option>
                                    <option value="hidden">Hidden from Live Website</option>
                                </select>
                            </div>

                            <div className="admin-field">
                                <label className="admin-label">Sequence Order (1 = First, 0 = Default)</label>
                                <input
                                    type="number"
                                    min={0}
                                    className="admin-input"
                                    value={form.displayOrder ?? 0}
                                    onChange={(e) => handleField("displayOrder", Math.max(0, Math.round(Number(e.target.value) || 0)))}
                                    placeholder="0"
                                />
                            </div>
                        </div>

                        <div className="admin-field" style={{ minWidth: 0, maxWidth: "100%" }}>
                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                                <label className="admin-label" style={{ marginBottom: 0 }}>
                                    Primary Cover Images — Outer Card Slideshow ({(form.cardImages || []).filter(Boolean).length})
                                </label>
                                <button
                                    type="button"
                                    className="admin-btn admin-btn--outline admin-btn--sm"
                                    onClick={addCardImageSlot}
                                >
                                    <Plus size={13} /> Add More Photos
                                </button>
                            </div>
                            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                                {(Array.isArray(form.cardImages) && form.cardImages.length > 0 ? form.cardImages : [""]).map((imgUrl, idx) => {
                                    const adj = {
                                        zoom: 100,
                                        posX: 50,
                                        posY: 50,
                                        ...(Array.isArray(form.cardImageAdjustments) ? form.cardImageAdjustments[idx] : {}),
                                    };
                                    const isModified = adj.zoom !== 100 || adj.posX !== 50 || adj.posY !== 50;
                                    return (
                                        <div
                                            key={idx}
                                            style={{
                                                padding: 10,
                                                borderRadius: 10,
                                                background: "#f8fafc",
                                                border: "1px solid #e2e8f0",
                                                minWidth: 0,
                                                maxWidth: "100%",
                                            }}
                                        >
                                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                                                <span style={{ fontSize: "0.76rem", fontWeight: 700, color: "#334155" }}>
                                                    {idx === 0 ? "Primary Cover Image #1" : `Card Slideshow Photo #${idx + 1}`}
                                                </span>
                                                {(form.cardImages || []).length > 1 && (
                                                    <button
                                                        type="button"
                                                        className="admin-btn admin-btn--danger admin-btn--sm"
                                                        onClick={() => removeCardImageSlot(idx)}
                                                        title="Remove photo"
                                                    >
                                                        <Trash2 size={12} /> Remove
                                                    </button>
                                                )}
                                            </div>
                                            <ImageUploader
                                                label=""
                                                value={imgUrl}
                                                developerSlug={form.developer}
                                                projectSlug={form.title}
                                                onChange={(val) => updateCardImageSlot(idx, val)}
                                            />
                                            <div
                                                style={{
                                                    marginTop: 8,
                                                    padding: "8px 10px",
                                                    borderRadius: 8,
                                                    background: "#ffffff",
                                                    border: "1px solid #e2e8f0",
                                                    display: "flex",
                                                    flexDirection: "column",
                                                    gap: 6,
                                                }}
                                            >
                                                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                                                    <span style={{ fontSize: "0.72rem", fontWeight: 700, color: "#475569" }}>
                                                        Image Adjuster (Photo #{idx + 1})
                                                    </span>
                                                    {isModified && (
                                                        <button
                                                            type="button"
                                                            onClick={() => resetCardImageAdjustment(idx)}
                                                            style={{
                                                                border: "none",
                                                                background: "transparent",
                                                                color: "#b45309",
                                                                fontSize: "0.7rem",
                                                                fontWeight: 700,
                                                                cursor: "pointer",
                                                            }}
                                                        >
                                                            Reset
                                                        </button>
                                                    )}
                                                </div>
                                                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 8 }}>
                                                    <label style={{ fontSize: "0.7rem", color: "#64748b", display: "flex", flexDirection: "column", gap: 2 }}>
                                                        <span>Zoom: {Math.min(200, Math.max(50, Number(adj.zoom) || 100))}%</span>
                                                        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                                                            <span style={{ fontWeight: 700, fontSize: "0.85rem", lineHeight: 1, color: "#475569", userSelect: "none" }} title="Zoom Out (−)">−</span>
                                                            <input
                                                                type="range"
                                                                min={50}
                                                                max={200}
                                                                step={5}
                                                                value={Math.min(200, Math.max(50, Number(adj.zoom) || 100))}
                                                                onChange={(e) => updateCardImageAdjustment(idx, "zoom", Math.min(200, Math.max(50, Number(e.target.value) || 100)))}
                                                                style={{ flex: 1, width: "100%", cursor: "pointer" }}
                                                            />
                                                            <span style={{ fontWeight: 700, fontSize: "0.85rem", lineHeight: 1, color: "#475569", userSelect: "none" }} title="Zoom In (+)">+</span>
                                                        </div>
                                                    </label>
                                                    <label style={{ fontSize: "0.7rem", color: "#64748b", display: "flex", flexDirection: "column", gap: 2 }}>
                                                        <span>Left/Right: {adj.posX}%</span>
                                                        <input
                                                            type="range"
                                                            min={0}
                                                            max={100}
                                                            step={5}
                                                            value={adj.posX}
                                                            onChange={(e) => updateCardImageAdjustment(idx, "posX", Number(e.target.value))}
                                                            style={{ width: "100%", cursor: "pointer" }}
                                                        />
                                                    </label>
                                                    <label style={{ fontSize: "0.7rem", color: "#64748b", display: "flex", flexDirection: "column", gap: 2 }}>
                                                        <span>Up/Down: {adj.posY}%</span>
                                                        <input
                                                            type="range"
                                                            min={0}
                                                            max={100}
                                                            step={5}
                                                            value={adj.posY}
                                                            onChange={(e) => updateCardImageAdjustment(idx, "posY", Number(e.target.value))}
                                                            style={{ width: "100%", cursor: "pointer" }}
                                                        />
                                                    </label>
                                                </div>
                                            </div>
                                        </div>
                                    );
                                })}
                            </div>
                        </div>

                        <div className="admin-field">
                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                                <label className="admin-label" style={{ marginBottom: 0 }}>
                                    Gallery Images ({form.images.filter(Boolean).length})
                                </label>
                                <button
                                    type="button"
                                    className="admin-btn admin-btn--outline admin-btn--sm"
                                    onClick={addGallerySlot}
                                >
                                    <Plus size={13} /> Add More Image
                                </button>
                            </div>
                            <div style={{ display: "flex", gap: 8, marginBottom: form.images.length > 0 ? 10 : 0 }}>
                                <input
                                    className="admin-input"
                                    value={galleryInput}
                                    onChange={(e) => setGalleryInput(e.target.value)}
                                    placeholder="Or paste image URL and click Add"
                                />
                                <button type="button" className="admin-btn admin-btn--outline" onClick={addGalleryImage}>
                                    Add
                                </button>
                            </div>
                            {form.images.length > 0 && (
                                <div style={{ display: "flex", flexDirection: "column", gap: 10, marginTop: 8 }}>
                                    {form.images.map((imgUrl, idx) => (
                                        <div
                                            key={idx}
                                            style={{
                                                padding: 10,
                                                borderRadius: 10,
                                                background: "#f8fafc",
                                                border: "1px solid #e2e8f0",
                                            }}
                                        >
                                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                                                <span style={{ fontSize: "0.76rem", fontWeight: 700, color: "#334155" }}>
                                                    Gallery Image #{idx + 1}
                                                </span>
                                                <button
                                                    type="button"
                                                    className="admin-btn admin-btn--danger admin-btn--sm"
                                                    onClick={() => removeGalleryImage(idx)}
                                                    title="Remove image"
                                                >
                                                    <Trash2 size={12} /> Remove
                                                </button>
                                            </div>
                                            <ImageUploader
                                                label=""
                                                value={imgUrl}
                                                developerSlug={form.developer}
                                                projectSlug={form.title}
                                                onChange={(val) => updateGallerySlot(idx, val)}
                                            />
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>

                        <div className="admin-field">
                            <label className="admin-label">Card Snippet (Bottom Description)</label>
                            <textarea
                                className="admin-textarea"
                                rows={2}
                                value={form.description}
                                onChange={(e) => handleField("description", e.target.value)}
                                placeholder="e.g. Pre-launch opportunity within Godrej Rivergreens 100+ acre township in East Pune."
                            />
                        </div>
                    </form>

                    {showPreviewPane && (
                        <div style={{ position: "sticky", top: 12, width: "100%", minWidth: 0 }}>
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
                            <div style={{ width: "100%", maxWidth: 420, margin: "0 auto" }}>
                                <PropertyListingCard
                                    property={(() => {
                                        const paired = (form.cardImages || [])
                                            .map((u, idx) => ({
                                                url: String(u || "").trim(),
                                                adj: (Array.isArray(form.cardImageAdjustments) && form.cardImageAdjustments[idx]) || {
                                                    zoom: 100,
                                                    posX: 50,
                                                    posY: 50,
                                                },
                                            }))
                                            .filter((p) => Boolean(p.url));
                                        return {
                                            id: editingId || "preview",
                                            ...form,
                                            cardImages: paired.map((p) => p.url),
                                            cardImageAdjustments: paired.map((p) => p.adj),
                                        };
                                    })()}
                                    disableLink={true}
                                />
                            </div>
                        </div>
                    )}
                </div>
            </AdminModal>

            <ConfirmModal
                open={Boolean(deleteTarget)}
                onClose={() => setDeleteTarget(null)}
                onConfirm={handleDelete}
                loading={deleting}
                title="Delete Property"
                message={`Are you sure you want to delete "${deleteTarget?.title}"? This action cannot be undone.`}
                confirmText="Delete Property"
                confirmTone="danger"
            />
        </div>
    );
}

