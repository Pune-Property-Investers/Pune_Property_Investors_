"use client";

import { useEffect, useState } from "react";
import { Save, Image as ImageIcon, Plus, Trash2 } from "lucide-react";
import { contentService } from "../../../services/content.service";
import { useToast } from "../../../context/ToastContext";
import ImageUploader, { resolveAssetUrl } from "./ImageUploader";

const PAGE_OPTIONS = [
    {
        key: "career",
        label: "Career",
        description: "Hero section background image on the Careers page (/career).",
    },
    {
        key: "insights",
        label: "Insights",
        description: "Manage multiple header slideshow images, property location badges, and headlines on the Insights page (/insights).",
    },
    {
        key: "about",
        label: "About Us",
        description: "Hero section background image on the About Us page (/about).",
    },
];

const DEFAULT_INSIGHTS_SLIDES = [
    {
        id: "luxury-rebound-high-end-homes",
        title: "Luxury Rebound: High-End Homes Back in Vogue?",
        estateName: "The Grand Reserve",
        estateLocation: "2715 Ash Dr. San Jose, South Dakota 83475",
        heroImage: "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=2000&q=85",
        visible: true,
    },
    {
        id: "pune-expensive-penthouses",
        title: "Inside Pune's Most Exclusive Penthouses: Architecture & Value",
        estateName: "Trump Towers & Presidential Suites",
        estateLocation: "Kalyani Nagar, Pune 411006",
        heroImage: "https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=2000&q=85",
        visible: true,
    },
    {
        id: "rental-boom-infrastructure",
        title: "Rental Boom & Infrastructure Corridors: Kharadi to Baner",
        estateName: "The Riverside Promenade",
        estateLocation: "Riverside Kharadi, Pune 411014",
        heroImage: "https://images.unsplash.com/photo-1580587771525-78b9dba3b914?auto=format&fit=crop&w=2000&q=85",
        visible: true,
    },
    {
        id: "biophilic-sanctuary-living",
        title: "Biophilic Sanctuary Living: The Rise of Modern Garden Estates",
        estateName: "Panchshil One North",
        estateLocation: "Hadapsar South, Pune 411028",
        heroImage: "https://images.unsplash.com/photo-1613977257363-707ba9348227?auto=format&fit=crop&w=2000&q=85",
        visible: true,
    },
];

export default function MainBackgroundManager() {
    const { showToast } = useToast();
    const [activeKey, setActiveKey] = useState("about");
    const [backgrounds, setBackgrounds] = useState({
        career: "",
        insights: "",
        about: "",
        careerSubImages: [],
    });
    const [insightsSlides, setInsightsSlides] = useState([]);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        setLoading(true);
        Promise.allSettled([
            contentService.getPageBackgrounds(),
            contentService.listInsightsSlides(),
        ])
            .then(([bgRes, slidesRes]) => {
                if (bgRes.status === "fulfilled") {
                    const data = bgRes.value?.data || bgRes.value;
                    if (data && typeof data === "object") {
                        setBackgrounds({
                            career: data.career || "",
                            insights: data.insights || "",
                            about: data.about || "",
                            careerSubImages: Array.isArray(data.careerSubImages) ? data.careerSubImages : [],
                        });
                    }
                }
                if (slidesRes.status === "fulfilled") {
                    const list = Array.isArray(slidesRes.value) ? slidesRes.value : slidesRes.value?.data;
                    setInsightsSlides(
                        Array.isArray(list) && list.length > 0 ? list : DEFAULT_INSIGHTS_SLIDES
                    );
                } else {
                    setInsightsSlides(DEFAULT_INSIGHTS_SLIDES);
                }
            })
            .catch((err) => showToast(err.message || "Failed to load background images", "error"))
            .finally(() => setLoading(false));
    }, []);

    const handleSave = async (e) => {
        e?.preventDefault();
        setSaving(true);
        try {
            if (activeKey === "insights") {
                const validSlides = insightsSlides.filter((s) => s.heroImage?.trim() || s.title?.trim());
                await contentService.saveInsightsSlides(validSlides);
                setInsightsSlides(validSlides);
                showToast("Insights header images and titles saved", "success");
            } else {
                const saved = await contentService.savePageBackgrounds(backgrounds);
                const data = saved?.data || saved;
                if (data && typeof data === "object") {
                    setBackgrounds({
                        career: data.career || "",
                        insights: data.insights || "",
                        about: data.about || "",
                        careerSubImages: Array.isArray(data.careerSubImages) ? data.careerSubImages : [],
                    });
                }
                showToast("Main background image updated", "success");
            }
        } catch (err) {
            showToast(err.message || "Failed to save background settings", "error");
        } finally {
            setSaving(false);
        }
    };

    const addInsightsSlide = () => {
        setInsightsSlides((prev) => [
            ...prev,
            {
                id: `slide-${Date.now()}`,
                title: "",
                estateName: "",
                estateLocation: "Pune",
                heroImage: "",
                visible: true,
            },
        ]);
    };

    const updateSlide = (idx, field, value) => {
        setInsightsSlides((prev) =>
            prev.map((slide, i) => (i === idx ? { ...slide, [field]: value } : slide))
        );
    };

    const removeSlide = (idx) => {
        setInsightsSlides((prev) => prev.filter((_, i) => i !== idx));
    };

    const addCareerSubImage = () => {
        setBackgrounds((prev) => ({
            ...prev,
            careerSubImages: [...(prev.careerSubImages || []), ""],
        }));
    };

    const updateCareerSubImage = (idx, url) => {
        setBackgrounds((prev) => ({
            ...prev,
            careerSubImages: (prev.careerSubImages || []).map((item, i) => (i === idx ? url : item)),
        }));
    };

    const removeCareerSubImage = (idx) => {
        setBackgrounds((prev) => ({
            ...prev,
            careerSubImages: (prev.careerSubImages || []).filter((_, i) => i !== idx),
        }));
    };

    const currentOpt = PAGE_OPTIONS.find((p) => p.key === activeKey) || PAGE_OPTIONS[0];
    const currentUrl = backgrounds[activeKey] || "";

    if (loading) {
        return <div className="admin-card" style={{ padding: 24 }}>Loading Main Background Image settings...</div>;
    }

    return (
        <div>
            <div className="admin-page-header">
                <div>
                    <h1 className="admin-page-title">Main Background Image</h1>
                    <p className="admin-page-subtitle">
                        Customize the hero section background images for Career, Insights, and About Us pages.
                    </p>
                </div>
            </div>

            <div className="admin-tabs" style={{ marginBottom: 18 }}>
                {PAGE_OPTIONS.map((opt) => (
                    <button
                        key={opt.key}
                        type="button"
                        className={`admin-tab ${activeKey === opt.key ? "admin-tab--active" : ""}`}
                        onClick={() => setActiveKey(opt.key)}
                    >
                        {opt.label}
                    </button>
                ))}
            </div>

            {activeKey === "insights" ? (
                <form onSubmit={handleSave}>
                    <div className="admin-card" style={{ marginBottom: 16 }}>
                        <div className="admin-card__header" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
                            <div>
                                <h3 className="admin-card__title" style={{ display: "flex", alignItems: "center", gap: 8 }}>
                                    <ImageIcon size={18} /> Insights Header Slideshow ({insightsSlides.length})
                                </h3>
                                <p style={{ fontSize: 13, color: "var(--admin-muted)", margin: "4px 0 0" }}>
                                    {currentOpt.description}
                                </p>
                            </div>
                            <div style={{ display: "flex", gap: 10 }}>
                                <button
                                    type="button"
                                    className="admin-btn admin-btn--outline"
                                    onClick={addInsightsSlide}
                                >
                                    <Plus size={15} /> Add More Image
                                </button>
                                <button type="submit" className="admin-btn admin-btn--primary" disabled={saving}>
                                    <Save size={15} /> {saving ? "Saving..." : "Save Insights Slides"}
                                </button>
                            </div>
                        </div>
                    </div>

                    <div style={{ display: "grid", gap: 16 }}>
                        {insightsSlides.map((slide, idx) => (
                            <div key={slide.id || idx} className="admin-card">
                                <div className="admin-card__header" style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                                    <h4 className="admin-card__title" style={{ margin: 0 }}>
                                        Slide {idx + 1}{slide.estateName ? ` — ${slide.estateName}` : ""}
                                    </h4>
                                    <button
                                        type="button"
                                        className="admin-btn admin-btn--danger admin-btn--sm"
                                        onClick={() => removeSlide(idx)}
                                    >
                                        <Trash2 size={13} /> Remove
                                    </button>
                                </div>

                                <div className="admin-form-grid">
                                    <div className="admin-field admin-field--full">
                                        <ImageUploader
                                            label="Background Image *"
                                            value={slide.heroImage || ""}
                                            onChange={(url) => updateSlide(idx, "heroImage", url)}
                                            helperText="Recommended wide landscape image (1920x900px)."
                                        />
                                    </div>

                                    <div className="admin-field admin-field--full">
                                        <label className="admin-label">Slide Headline / Title (Bottom-Left Text) *</label>
                                        <input
                                            className="admin-input"
                                            value={slide.title || ""}
                                            onChange={(e) => updateSlide(idx, "title", e.target.value)}
                                            placeholder="e.g., Biophilic Sanctuary Living: The Rise of Modern Garden Estates"
                                        />
                                    </div>

                                    <div className="admin-field">
                                        <label className="admin-label">Property / Place Name (Top-Right Badge)</label>
                                        <input
                                            className="admin-input"
                                            value={slide.estateName || ""}
                                            onChange={(e) => updateSlide(idx, "estateName", e.target.value)}
                                            placeholder="e.g., Trump Towers & Presidential Suites"
                                        />
                                    </div>

                                    <div className="admin-field">
                                        <label className="admin-label">Location (Top-Right Badge Subtext)</label>
                                        <input
                                            className="admin-input"
                                            value={slide.estateLocation || ""}
                                            onChange={(e) => updateSlide(idx, "estateLocation", e.target.value)}
                                            placeholder="e.g., Kalyani Nagar, Pune 411006"
                                        />
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>

                    <div style={{ display: "flex", justifyContent: "space-between", marginTop: 16 }}>
                        <button type="button" className="admin-btn admin-btn--outline" onClick={addInsightsSlide}>
                            <Plus size={15} /> Add More Image
                        </button>
                        <button type="submit" className="admin-btn admin-btn--primary" disabled={saving}>
                            <Save size={15} /> {saving ? "Saving..." : "Save Insights Slides"}
                        </button>
                    </div>
                </form>
            ) : (
                <form className="admin-card" onSubmit={handleSave}>
                    <div className="admin-card__header">
                        <h3 className="admin-card__title" style={{ display: "flex", alignItems: "center", gap: 8 }}>
                            <ImageIcon size={18} /> {currentOpt.label} Page Background Image
                        </h3>
                    </div>

                    <p style={{ fontSize: 13, color: "var(--admin-muted)", marginTop: 0, marginBottom: 14 }}>
                        {currentOpt.description}
                    </p>

                    <ImageUploader
                        label={`${currentOpt.label} Hero Background Image`}
                        value={currentUrl}
                        onChange={(url) => setBackgrounds((prev) => ({ ...prev, [activeKey]: url }))}
                        helperText="Recommended wide landscape image (1920x900px). Leave blank to use the default theme image."
                    />

                    {currentUrl && (
                        <div style={{ marginTop: 16 }}>
                            <div className="admin-label" style={{ marginBottom: 6 }}>Preview</div>
                            <img
                                src={resolveAssetUrl(currentUrl)}
                                alt={`${currentOpt.label} preview`}
                                style={{ width: "100%", maxHeight: 280, objectFit: "cover", borderRadius: 10, border: "1px solid #e2e8f0" }}
                            />
                        </div>
                    )}

                    {activeKey === "career" && (
                        <div style={{ marginTop: 24, paddingTop: 20, borderTop: "1px solid #e2e8f0" }}>
                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10, marginBottom: 12 }}>
                                <div>
                                    <h4 className="admin-card__title" style={{ margin: 0 }}>
                                        Sub Images (Culture Slideshow) ({(backgrounds.careerSubImages || []).length})
                                    </h4>
                                    <p style={{ fontSize: 13, color: "var(--admin-muted)", margin: "4px 0 0" }}>
                                        Images shown in the Career page &ldquo;Life at PPI&rdquo; photo slideshow container.
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    className="admin-btn admin-btn--outline"
                                    onClick={addCareerSubImage}
                                >
                                    <Plus size={15} /> Add More Image
                                </button>
                            </div>

                            {(backgrounds.careerSubImages || []).length === 0 ? (
                                <p style={{ fontSize: 13, color: "var(--admin-muted)", margin: "8px 0" }}>
                                    No sub images added yet. Click &ldquo;Add More Image&rdquo; to add slideshow photos.
                                </p>
                            ) : (
                                <div style={{ display: "grid", gap: 14 }}>
                                    {(backgrounds.careerSubImages || []).map((imgUrl, idx) => (
                                        <div
                                            key={idx}
                                            style={{
                                                padding: 14,
                                                borderRadius: 10,
                                                border: "1px solid #e2e8f0",
                                                background: "#f8fafc",
                                            }}
                                        >
                                            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 8 }}>
                                                <span style={{ fontSize: 13, fontWeight: 600 }}>Sub Image {idx + 1}</span>
                                                <button
                                                    type="button"
                                                    className="admin-btn admin-btn--danger admin-btn--sm"
                                                    onClick={() => removeCareerSubImage(idx)}
                                                >
                                                    <Trash2 size={13} /> Remove
                                                </button>
                                            </div>
                                            <ImageUploader
                                                label={`Slide Image ${idx + 1}`}
                                                value={imgUrl || ""}
                                                onChange={(url) => updateCareerSubImage(idx, url)}
                                                helperText="Recommended landscape image (1200x900px)."
                                            />
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    )}

                    <div className="admin-card__footer" style={{ display: "flex", justifyContent: "space-between", gap: 10, marginTop: 18 }}>
                        <button
                            type="button"
                            className="admin-btn admin-btn--outline"
                            onClick={() => setBackgrounds((prev) => ({ ...prev, [activeKey]: "" }))}
                        >
                            Reset to Default
                        </button>
                        <button type="submit" className="admin-btn admin-btn--primary" disabled={saving}>
                            <Save size={15} /> {saving ? "Saving..." : "Save Background Images"}
                        </button>
                    </div>
                </form>
            )}
        </div>
    );
}
