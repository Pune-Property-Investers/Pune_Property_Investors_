"use client";

import { useEffect, useState } from "react";
import { Save, Image as ImageIcon } from "lucide-react";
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
        description: "Main hero background image on the Insights page (/insights).",
    },
    {
        key: "about",
        label: "About Us",
        description: "Hero section background image on the About Us page (/about).",
    },
];

export default function MainBackgroundManager() {
    const { showToast } = useToast();
    const [activeKey, setActiveKey] = useState("about");
    const [backgrounds, setBackgrounds] = useState({ career: "", insights: "", about: "" });
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        setLoading(true);
        contentService
            .getPageBackgrounds()
            .then((res) => {
                const data = res?.data || res;
                if (data && typeof data === "object") {
                    setBackgrounds({
                        career: data.career || "",
                        insights: data.insights || "",
                        about: data.about || "",
                    });
                }
            })
            .catch((err) => showToast(err.message || "Failed to load background images", "error"))
            .finally(() => setLoading(false));
    }, []);

    const handleSave = async (e) => {
        e?.preventDefault();
        setSaving(true);
        try {
            const saved = await contentService.savePageBackgrounds(backgrounds);
            const data = saved?.data || saved;
            if (data && typeof data === "object") {
                setBackgrounds({
                    career: data.career || "",
                    insights: data.insights || "",
                    about: data.about || "",
                });
            }
            showToast("Main background images updated", "success");
        } catch (err) {
            showToast(err.message || "Failed to save background images", "error");
        } finally {
            setSaving(false);
        }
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
        </div>
    );
}
