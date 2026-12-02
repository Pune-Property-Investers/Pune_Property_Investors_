"use client";

import { useEffect, useState } from "react";
import { Palette, Save, RotateCcw, Send, CheckCircle2, Clock } from "lucide-react";
import { settingsService } from "../../../services/settings.service";
import { clearApiCache } from "../../../services/api";
import { useToast } from "../../../context/ToastContext";
import FooterColorPanel from "./FooterColorPanel";

const DEFAULT_FOOTER_BG = "#1b4263";
const DEFAULT_MOBILE_NAV_BG = "#ffffff";

const MOBILE_NAV_PRESETS = [
    { name: "Pure White (Default)", color: "#ffffff" },
    { name: "Warm Ivory", color: "#fbfaf8" },
    { name: "Soft Pearl", color: "#f8fafc" },
    { name: "Sapphire Ocean", color: "#1b4263" },
    { name: "Midnight Navy", color: "#0f172a" },
    { name: "Royal Charcoal", color: "#18181b" },
    { name: "Deep Emerald", color: "#064e3b" },
    { name: "Forest Teal", color: "#0f3d3e" },
    { name: "Imperial Plum", color: "#2e1065" },
    { name: "Rich Espresso", color: "#2c1810" },
    { name: "Burgundy Wine", color: "#4c0519" },
    { name: "Obsidian Black", color: "#09090b" },
];

export default function ThemeColorsManager() {
    const { showToast } = useToast();
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [publishing, setPublishing] = useState(false);
    const [activeTarget, setActiveTarget] = useState("footer"); // "footer" | "mobileNav"
    const [website, setWebsite] = useState({});
    const [draftColors, setDraftColors] = useState({
        footerBgColor: DEFAULT_FOOTER_BG,
        mobileNavBgColor: DEFAULT_MOBILE_NAV_BG,
    });

    async function load() {
        setLoading(true);
        try {
            const data = await settingsService.getSettings();
            const site = data?.website || {};
            setWebsite(site);
            setDraftColors({
                footerBgColor: site.footerBgColorDraft || site.footerBgColor || DEFAULT_FOOTER_BG,
                mobileNavBgColor: site.mobileNavBgColorDraft || site.mobileNavBgColor || DEFAULT_MOBILE_NAV_BG,
            });
        } catch (err) {
            showToast(err.message || "Failed to load theme colors", "error");
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        load();
    }, []);

    const publishedFooter = website.footerBgColor || DEFAULT_FOOTER_BG;
    const publishedMobileNav = website.mobileNavBgColor || DEFAULT_MOBILE_NAV_BG;
    const hasUnpublishedChanges =
        draftColors.footerBgColor !== publishedFooter ||
        draftColors.mobileNavBgColor !== publishedMobileNav;

    const handleSaveDraft = async () => {
        setSaving(true);
        try {
            const updated = await settingsService.updateSection("website", {
                footerBgColorDraft: draftColors.footerBgColor,
                mobileNavBgColorDraft: draftColors.mobileNavBgColor,
                themeColorsDraftUpdatedAt: new Date().toISOString(),
            });
            clearApiCache("/settings");
            setWebsite((prev) => ({ ...prev, ...updated }));
            showToast("Theme color draft saved (not yet published to live site)", "success");
        } catch (err) {
            showToast(err.message || "Failed to save draft", "error");
        } finally {
            setSaving(false);
        }
    };

    const handlePublishColors = async () => {
        setPublishing(true);
        try {
            const now = new Date().toISOString();
            const updated = await settingsService.updateSection("website", {
                footerBgColor: draftColors.footerBgColor,
                mobileNavBgColor: draftColors.mobileNavBgColor,
                footerBgColorDraft: draftColors.footerBgColor,
                mobileNavBgColorDraft: draftColors.mobileNavBgColor,
                themeColorsDraftUpdatedAt: now,
                themeColorsPublishedAt: now,
            });
            clearApiCache("/settings");
            setWebsite((prev) => ({ ...prev, ...updated }));
            if (typeof window !== "undefined") {
                window.dispatchEvent(new CustomEvent("ppi:settings-updated", { detail: updated }));
            }
            showToast("Theme colors published to live website!", "success");
        } catch (err) {
            showToast(err.message || "Failed to publish theme colors", "error");
        } finally {
            setPublishing(false);
        }
    };

    const handleResetAll = () => {
        setDraftColors({
            footerBgColor: DEFAULT_FOOTER_BG,
            mobileNavBgColor: DEFAULT_MOBILE_NAV_BG,
        });
    };

    if (loading) {
        return (
            <div className="admin-card">
                <div className="admin-card__body" style={{ color: "#64748b", padding: 36 }}>
                    Loading theme color settings...
                </div>
            </div>
        );
    }

    return (
        <div>
            <div className="admin-page-header">
                <div>
                    <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                        <h1 className="admin-page-title" style={{ display: "flex", alignItems: "center", gap: 10, margin: 0 }}>
                            <Palette size={22} /> Theme Colors
                        </h1>
                        <span
                            style={{
                                display: "inline-flex",
                                alignItems: "center",
                                gap: 5,
                                padding: "3px 10px",
                                borderRadius: 999,
                                fontSize: "0.75rem",
                                fontWeight: 600,
                                background: hasUnpublishedChanges
                                    ? "rgba(251, 191, 36, 0.16)"
                                    : "rgba(52, 211, 153, 0.16)",
                                color: hasUnpublishedChanges ? "#fbbf24" : "#34d399",
                                border: hasUnpublishedChanges
                                    ? "1px solid rgba(251, 191, 36, 0.35)"
                                    : "1px solid rgba(52, 211, 153, 0.35)",
                            }}
                        >
                            {hasUnpublishedChanges ? <Clock size={12} /> : <CheckCircle2 size={12} />}
                            {hasUnpublishedChanges ? "Unpublished Changes" : "Published Live"}
                        </span>
                    </div>
                    <p className="admin-page-subtitle">
                        Customize the background colors for your website Footer and Mobile Bottom Navigation Bar, save a draft, and publish to live.
                    </p>
                </div>
                <div className="admin-page-actions">
                    <button
                        type="button"
                        className="admin-btn admin-btn--outline"
                        onClick={handleResetAll}
                        disabled={saving || publishing}
                    >
                        <RotateCcw size={14} /> Reset Defaults
                    </button>
                    <button
                        type="button"
                        className="admin-btn admin-btn--outline"
                        onClick={handleSaveDraft}
                        disabled={saving || publishing}
                    >
                        <Save size={14} /> {saving ? "Saving Draft..." : "Save Draft"}
                    </button>
                    <button
                        type="button"
                        className="admin-btn admin-btn--gold"
                        onClick={handlePublishColors}
                        disabled={saving || publishing}
                    >
                        <Send size={14} /> {publishing ? "Publishing..." : "Publish Colors"}
                    </button>
                </div>
            </div>

            <div className="admin-tabs">
                <button
                    type="button"
                    className={`admin-tab ${activeTarget === "footer" ? "admin-tab--active" : ""}`}
                    onClick={() => setActiveTarget("footer")}
                >
                    Footer Color
                </button>
                <button
                    type="button"
                    className={`admin-tab ${activeTarget === "mobileNav" ? "admin-tab--active" : ""}`}
                    onClick={() => setActiveTarget("mobileNav")}
                >
                    Mobile Bottom Nav Bar Color
                </button>
            </div>

            <div className="admin-card">
                <div className="admin-card__body">
                    {activeTarget === "footer" && (
                        <div>
                            <div style={{ marginBottom: 16 }}>
                                <h3 style={{ fontSize: "1.05rem", fontWeight: 600, color: "#f8fafc", margin: 0 }}>
                                    Footer Background Color
                                </h3>
                                <p style={{ fontSize: "0.84rem", color: "#94a3b8", margin: "4px 0 0" }}>
                                    Applies across the main footer and bottom copyright bar on all pages once published.
                                </p>
                            </div>
                            <FooterColorPanel
                                value={draftColors.footerBgColor}
                                defaultColor={DEFAULT_FOOTER_BG}
                                previewType="footer"
                                onChange={(nextColor) =>
                                    setDraftColors((p) => ({ ...p, footerBgColor: nextColor }))
                                }
                            />
                        </div>
                    )}

                    {activeTarget === "mobileNav" && (
                        <div>
                            <div style={{ marginBottom: 16 }}>
                                <h3 style={{ fontSize: "1.05rem", fontWeight: 600, color: "#f8fafc", margin: 0 }}>
                                    Mobile Bottom Navigation Bar Color
                                </h3>
                                <p style={{ fontSize: "0.84rem", color: "#94a3b8", margin: "4px 0 0" }}>
                                    Applies to the floating bottom navigation bar shown on mobile devices (Home, Shorts, WhatsApp, Menu) once published.
                                </p>
                            </div>
                            <FooterColorPanel
                                value={draftColors.mobileNavBgColor}
                                defaultColor={DEFAULT_MOBILE_NAV_BG}
                                presets={MOBILE_NAV_PRESETS}
                                previewType="mobileNav"
                                onChange={(nextColor) =>
                                    setDraftColors((p) => ({ ...p, mobileNavBgColor: nextColor }))
                                }
                            />
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
