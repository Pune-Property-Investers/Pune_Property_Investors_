"use client";

import { useEffect, useState } from "react";
import { Save, Sparkles, Eye, EyeOff, RotateCcw } from "lucide-react";
import { contentService } from "../../../services/content.service";
import { useToast } from "../../../context/ToastContext";
import ImageUploader from "./ImageUploader";
import FestivalPreview from "./FestivalPreview";
import {
    DEFAULT_FESTIVAL_CONFIG,
    FESTIVAL_PRESETS,
    fromIstDatetimeLocal,
    isFestivalScheduleActive,
    mergeFestivalConfig,
    toIstDatetimeLocal,
} from "../../festival/festivalConfig";

const TABS = [
    { id: "general", label: "General & Schedule" },
    { id: "santa", label: "Santa Controls" },
    { id: "gifts", label: "Gift Controls" },
    { id: "snowfall", label: "Snowfall & Accumulation" },
    { id: "cursor", label: "Cursor Snowball" },
];

export default function FestivalSettings() {
    const { showToast } = useToast();
    const [activeTab, setActiveTab] = useState("general");
    const [config, setConfig] = useState(DEFAULT_FESTIVAL_CONFIG);
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [showPreview, setShowPreview] = useState(false);

    useEffect(() => {
        setLoading(true);
        contentService
            .getFestivalCelebration()
            .then((res) => {
                const data = res?.data || res;
                if (data && typeof data === "object") {
                    setConfig(mergeFestivalConfig(data));
                }
            })
            .catch((err) => showToast(err.message || "Failed to load festival settings", "error"))
            .finally(() => setLoading(false));
    }, []);

    const updateSection = (section, key, value) => {
        setConfig((prev) => ({
            ...prev,
            [section]: {
                ...prev[section],
                [key]: value,
            },
        }));
    };

    const handleSave = async (e) => {
        e?.preventDefault();
        setSaving(true);
        try {
            const res = await contentService.saveFestivalCelebration(config);
            const saved = mergeFestivalConfig(res?.data || res || config);
            setConfig(saved);
            if (typeof window !== "undefined") {
                window.dispatchEvent(new CustomEvent("ppi:festival-updated", { detail: saved }));
            }
            showToast("Festival celebration settings published", "success");
        } catch (err) {
            showToast(err.message || "Failed to save festival settings", "error");
        } finally {
            setSaving(false);
        }
    };

    const handleResetDefaults = () => {
        setConfig(DEFAULT_FESTIVAL_CONFIG);
        showToast("Reset to default Christmas 2026 configuration (click Save & Publish to apply)", "info");
    };

    if (loading) {
        return <div className="admin-card" style={{ padding: 24 }}>Loading Festival & Celebration settings...</div>;
    }

    const scheduleActiveNow = isFestivalScheduleActive(config);

    return (
        <form onSubmit={handleSave}>
            <div className="admin-page-header" style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 12 }}>
                <div>
                    <h1 className="admin-page-title" style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <Sparkles size={22} /> Festival &amp; Celebration Management
                    </h1>
                    <p className="admin-page-subtitle">
                        Configure Christmas snowfall, Santa flyover, falling gifts, snow accumulation, and schedule (Asia/Kolkata).
                        {" "}
                        <strong style={{ color: scheduleActiveNow ? "#16a34a" : "#d97706" }}>
                            Status: {config.enabled ? (scheduleActiveNow ? "Active Now" : "Scheduled (Waiting for Start/End Window)") : "Disabled"}
                        </strong>
                    </p>
                </div>

                <div style={{ display: "flex", gap: 10, flexWrap: "wrap" }}>
                    <a
                        href="/?festivalPreview=1"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="admin-btn admin-btn--outline"
                    >
                        <Eye size={15} /> Preview Full Website
                    </a>
                    <button
                        type="button"
                        className="admin-btn admin-btn--outline"
                        onClick={() => setShowPreview((p) => !p)}
                    >
                        {showPreview ? <EyeOff size={15} /> : <Eye size={15} />}
                        {showPreview ? "Hide Live Preview" : "Live Preview"}
                    </button>
                    <button
                        type="button"
                        className="admin-btn admin-btn--outline"
                        onClick={handleResetDefaults}
                    >
                        <RotateCcw size={15} /> Reset Defaults
                    </button>
                    <button type="submit" className="admin-btn admin-btn--primary" disabled={saving}>
                        <Save size={15} /> {saving ? "Publishing..." : "Save & Publish"}
                    </button>
                </div>
            </div>

            {showPreview && <FestivalPreview config={config} />}

            <div className="admin-tabs" style={{ marginBottom: 18 }}>
                {TABS.map((t) => (
                    <button
                        key={t.id}
                        type="button"
                        className={`admin-tab ${activeTab === t.id ? "admin-tab--active" : ""}`}
                        onClick={() => setActiveTab(t.id)}
                    >
                        {t.label}
                    </button>
                ))}
            </div>

            {activeTab === "general" && (
                <div className="admin-card">
                    <div className="admin-card__header">
                        <h3 className="admin-card__title">General Settings &amp; IST Schedule</h3>
                    </div>
                    <div className="admin-form-grid">
                        <div className="admin-field">
                            <label className="admin-label">Festival Mode</label>
                            <div style={{ display: "flex", flexDirection: "column", gap: 6, paddingTop: 4 }}>
                                <label style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer" }}>
                                    <input
                                        type="checkbox"
                                        checked={Boolean(config.enabled)}
                                        onChange={(e) => setConfig((p) => ({ ...p, enabled: e.target.checked }))}
                                    />
                                    <span>Enable Festival Celebration Mode</span>
                                </label>
                                <label style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer" }}>
                                    <input
                                        type="checkbox"
                                        checked={Boolean(config.forceActive)}
                                        onChange={(e) => setConfig((p) => ({ ...p, forceActive: e.target.checked }))}
                                    />
                                    <span>Force Active Now (Ignore Schedule for Testing)</span>
                                </label>
                            </div>
                        </div>

                        <div className="admin-field">
                            <label className="admin-label">Festival Preset</label>
                            <select
                                className="admin-input"
                                value={config.festivalType || "christmas"}
                                onChange={(e) => {
                                    const preset = FESTIVAL_PRESETS.find((x) => x.id === e.target.value);
                                    setConfig((p) => ({
                                        ...p,
                                        festivalType: e.target.value,
                                        festivalName: preset?.defaultName || p.festivalName,
                                    }));
                                }}
                            >
                                {FESTIVAL_PRESETS.map((preset) => (
                                    <option key={preset.id} value={preset.id}>
                                        {preset.label}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="admin-field admin-field--full">
                            <label className="admin-label">Festival Name</label>
                            <input
                                className="admin-input"
                                value={config.festivalName || ""}
                                onChange={(e) => setConfig((p) => ({ ...p, festivalName: e.target.value }))}
                                placeholder="Christmas Celebration"
                            />
                        </div>

                        <div className="admin-field">
                            <label className="admin-label">Start Date &amp; Time (IST — Asia/Kolkata)</label>
                            <input
                                type="datetime-local"
                                className="admin-input"
                                value={toIstDatetimeLocal(config.startAt)}
                                onChange={(e) =>
                                    setConfig((p) => ({ ...p, startAt: fromIstDatetimeLocal(e.target.value) }))
                                }
                            />
                        </div>

                        <div className="admin-field">
                            <label className="admin-label">End Date &amp; Time (IST — Asia/Kolkata)</label>
                            <input
                                type="datetime-local"
                                className="admin-input"
                                value={toIstDatetimeLocal(config.endAt)}
                                onChange={(e) =>
                                    setConfig((p) => ({ ...p, endAt: fromIstDatetimeLocal(e.target.value) }))
                                }
                            />
                        </div>

                        <div className="admin-field">
                            <label className="admin-label">Display Scope</label>
                            <select
                                className="admin-input"
                                value={config.scope || "all"}
                                onChange={(e) => setConfig((p) => ({ ...p, scope: e.target.value }))}
                            >
                                <option value="all">All Public Pages (Excludes Admin &amp; SEO)</option>
                                <option value="homepage">Homepage Only</option>
                            </select>
                        </div>

                        <div className="admin-field">
                            <label className="admin-label">Mobile Animations</label>
                            <label style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer", paddingTop: 6 }}>
                                <input
                                    type="checkbox"
                                    checked={Boolean(config.mobileAnimations)}
                                    onChange={(e) => setConfig((p) => ({ ...p, mobileAnimations: e.target.checked }))}
                                />
                                <span>Enable festival animations on mobile devices</span>
                            </label>
                        </div>
                    </div>
                </div>
            )}

            {activeTab === "santa" && (
                <div className="admin-card">
                    <div className="admin-card__header">
                        <h3 className="admin-card__title">Santa Claus &amp; Reindeer Flyover Controls</h3>
                    </div>
                    <div className="admin-form-grid">
                        <div className="admin-field">
                            <label className="admin-label">Santa Animation</label>
                            <label style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer", paddingTop: 6 }}>
                                <input
                                    type="checkbox"
                                    checked={Boolean(config.santa.enabled)}
                                    onChange={(e) => updateSection("santa", "enabled", e.target.checked)}
                                />
                                <span>Enable Santa &amp; Reindeer Flyover</span>
                            </label>
                        </div>

                        <div className="admin-field">
                            <label className="admin-label">Flight Paths &amp; Trail</label>
                            <div style={{ display: "flex", flexDirection: "column", gap: 6, paddingTop: 4 }}>
                                <label style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer" }}>
                                    <input
                                        type="checkbox"
                                        checked={Boolean(config.santa.randomDirection)}
                                        onChange={(e) => updateSection("santa", "randomDirection", e.target.checked)}
                                    />
                                    <span>Random diagonal &amp; horizontal flight directions</span>
                                </label>
                                <label style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer" }}>
                                    <input
                                        type="checkbox"
                                        checked={Boolean(config.santa.goldenTrail)}
                                        onChange={(e) => updateSection("santa", "goldenTrail", e.target.checked)}
                                    />
                                    <span>Golden sparkling trail behind sleigh</span>
                                </label>
                            </div>
                        </div>

                        <div className="admin-field admin-field--full">
                            <ImageUploader
                                label="Santa Animated WebP / GIF Asset"
                                value={config.santa.assetUrl || ""}
                                onChange={(url) => updateSection("santa", "assetUrl", url)}
                                helperText="Default: /images/festival/santa_clean.webp (transparent animated WebP)."
                            />
                        </div>

                        <div className="admin-field">
                            <label className="admin-label">Desktop Width (px) (200–240 recommended)</label>
                            <input
                                type="number"
                                min={120}
                                max={360}
                                className="admin-input"
                                value={config.santa.desktopWidth}
                                onChange={(e) => updateSection("santa", "desktopWidth", Number(e.target.value))}
                            />
                        </div>

                        <div className="admin-field">
                            <label className="admin-label">Tablet Width (px) (160–190 recommended)</label>
                            <input
                                type="number"
                                min={100}
                                max={280}
                                className="admin-input"
                                value={config.santa.tabletWidth}
                                onChange={(e) => updateSection("santa", "tabletWidth", Number(e.target.value))}
                            />
                        </div>

                        <div className="admin-field">
                            <label className="admin-label">Mobile Width (px) (110–150 recommended)</label>
                            <input
                                type="number"
                                min={80}
                                max={220}
                                className="admin-input"
                                value={config.santa.mobileWidth}
                                onChange={(e) => updateSection("santa", "mobileWidth", Number(e.target.value))}
                            />
                        </div>

                        <div className="admin-field">
                            <label className="admin-label">Flight Speed Multiplier (1 = 10–15s)</label>
                            <input
                                type="number"
                                step="0.1"
                                min={0.4}
                                max={2.5}
                                className="admin-input"
                                value={config.santa.flightSpeed}
                                onChange={(e) => updateSection("santa", "flightSpeed", Number(e.target.value))}
                            />
                        </div>

                        <div className="admin-field">
                            <label className="admin-label">Min Repeat Delay (seconds)</label>
                            <input
                                type="number"
                                min={3}
                                max={180}
                                className="admin-input"
                                value={config.santa.minDelaySec}
                                onChange={(e) => updateSection("santa", "minDelaySec", Number(e.target.value))}
                            />
                        </div>

                        <div className="admin-field">
                            <label className="admin-label">Max Repeat Delay (seconds)</label>
                            <input
                                type="number"
                                min={5}
                                max={300}
                                className="admin-input"
                                value={config.santa.maxDelaySec}
                                onChange={(e) => updateSection("santa", "maxDelaySec", Number(e.target.value))}
                            />
                        </div>

                        <div className="admin-field">
                            <label className="admin-label">Floating / Bounce Intensity (0–2.5)</label>
                            <input
                                type="number"
                                step="0.1"
                                min={0}
                                max={2.5}
                                className="admin-input"
                                value={config.santa.floatingIntensity}
                                onChange={(e) => updateSection("santa", "floatingIntensity", Number(e.target.value))}
                            />
                        </div>
                    </div>
                </div>
            )}

            {activeTab === "gifts" && (
                <div className="admin-card">
                    <div className="admin-card__header">
                        <h3 className="admin-card__title">Falling Christmas Gifts Controls</h3>
                    </div>
                    <div className="admin-form-grid">
                        <div className="admin-field admin-field--full">
                            <label style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer" }}>
                                <input
                                    type="checkbox"
                                    checked={Boolean(config.gifts.enabled)}
                                    onChange={(e) => updateSection("gifts", "enabled", e.target.checked)}
                                />
                                <span>Enable Falling Christmas Gifts from Sleigh</span>
                            </label>
                        </div>

                        <div className="admin-field">
                            <label className="admin-label">Average Gifts Per Flight (5–10 recommended)</label>
                            <input
                                type="number"
                                min={1}
                                max={15}
                                className="admin-input"
                                value={config.gifts.countPerFlight}
                                onChange={(e) => updateSection("gifts", "countPerFlight", Number(e.target.value))}
                            />
                        </div>

                        <div className="admin-field">
                            <label className="admin-label">Gift Size (px)</label>
                            <input
                                type="number"
                                min={14}
                                max={48}
                                className="admin-input"
                                value={config.gifts.size}
                                onChange={(e) => updateSection("gifts", "size", Number(e.target.value))}
                            />
                        </div>

                        <div className="admin-field">
                            <label className="admin-label">Falling Speed Multiplier</label>
                            <input
                                type="number"
                                step="0.1"
                                min={0.4}
                                max={2.5}
                                className="admin-input"
                                value={config.gifts.fallingSpeed}
                                onChange={(e) => updateSection("gifts", "fallingSpeed", Number(e.target.value))}
                            />
                        </div>

                        <div className="admin-field">
                            <label className="admin-label">Release Sparkle Intensity</label>
                            <input
                                type="number"
                                step="0.1"
                                min={0}
                                max={2.5}
                                className="admin-input"
                                value={config.gifts.sparkleIntensity}
                                onChange={(e) => updateSection("gifts", "sparkleIntensity", Number(e.target.value))}
                            />
                        </div>
                    </div>
                </div>
            )}

            {activeTab === "snowfall" && (
                <div className="admin-card">
                    <div className="admin-card__header">
                        <h3 className="admin-card__title">Snowfall &amp; Accumulation Controls</h3>
                    </div>
                    <div className="admin-form-grid">
                        <div className="admin-field">
                            <label className="admin-label">Snowfall</label>
                            <label style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer", paddingTop: 6 }}>
                                <input
                                    type="checkbox"
                                    checked={Boolean(config.snowfall.enabled)}
                                    onChange={(e) => updateSection("snowfall", "enabled", e.target.checked)}
                                />
                                <span>Enable Full-Website Snowfall</span>
                            </label>
                        </div>

                        <div className="admin-field">
                            <label className="admin-label">Snow Intensity</label>
                            <select
                                className="admin-input"
                                value={config.snowfall.intensity || "medium"}
                                onChange={(e) => updateSection("snowfall", "intensity", e.target.value)}
                            >
                                <option value="low">Low (Subtle)</option>
                                <option value="medium">Medium (Balanced)</option>
                                <option value="high">High (Festive)</option>
                            </select>
                        </div>

                        <div className="admin-field">
                            <label className="admin-label">Snowflake Size Multiplier</label>
                            <input
                                type="number"
                                step="0.1"
                                min={0.5}
                                max={2.5}
                                className="admin-input"
                                value={config.snowfall.flakeSize}
                                onChange={(e) => updateSection("snowfall", "flakeSize", Number(e.target.value))}
                            />
                        </div>

                        <div className="admin-field">
                            <label className="admin-label">Falling Speed Multiplier</label>
                            <input
                                type="number"
                                step="0.1"
                                min={0.4}
                                max={2.5}
                                className="admin-input"
                                value={config.snowfall.fallingSpeed}
                                onChange={(e) => updateSection("snowfall", "fallingSpeed", Number(e.target.value))}
                            />
                        </div>

                        <div className="admin-field">
                            <label className="admin-label">Wind Intensity</label>
                            <input
                                type="number"
                                step="0.1"
                                min={0}
                                max={2.5}
                                className="admin-input"
                                value={config.snowfall.windIntensity}
                                onChange={(e) => updateSection("snowfall", "windIntensity", Number(e.target.value))}
                            />
                        </div>

                        <div className="admin-field">
                            <label className="admin-label">Max Footer Snow Height (px) (20–35 recommended)</label>
                            <input
                                type="number"
                                min={10}
                                max={45}
                                className="admin-input"
                                value={config.snowfall.maxAccumulationHeight}
                                onChange={(e) => updateSection("snowfall", "maxAccumulationHeight", Number(e.target.value))}
                            />
                        </div>

                        <div className="admin-field">
                            <label className="admin-label">Snow Melting Speed Multiplier</label>
                            <input
                                type="number"
                                step="0.1"
                                min={0.2}
                                max={3}
                                className="admin-input"
                                value={config.snowfall.meltingSpeed}
                                onChange={(e) => updateSection("snowfall", "meltingSpeed", Number(e.target.value))}
                            />
                        </div>

                        <div className="admin-field">
                            <label className="admin-label">Accumulation Layers</label>
                            <div style={{ display: "flex", flexDirection: "column", gap: 6, paddingTop: 4 }}>
                                <label style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer" }}>
                                    <input
                                        type="checkbox"
                                        checked={Boolean(config.snowfall.footerAccumulation)}
                                        onChange={(e) => updateSection("snowfall", "footerAccumulation", e.target.checked)}
                                    />
                                    <span>Footer snow pile accumulation</span>
                                </label>
                                <label style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer" }}>
                                    <input
                                        type="checkbox"
                                        checked={Boolean(config.snowfall.containerAccumulation)}
                                        onChange={(e) => updateSection("snowfall", "containerAccumulation", e.target.checked)}
                                    />
                                    <span>Container top-edge snow caps</span>
                                </label>
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {activeTab === "cursor" && (
                <div className="admin-card">
                    <div className="admin-card__header">
                        <h3 className="admin-card__title">Interactive Snowball Cursor Click Controls</h3>
                    </div>
                    <div className="admin-form-grid">
                        <div className="admin-field">
                            <label className="admin-label">Snowball Click Effect</label>
                            <label style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer", paddingTop: 6 }}>
                                <input
                                    type="checkbox"
                                    checked={Boolean(config.cursorSnowball.enabled)}
                                    onChange={(e) => updateSection("cursorSnowball", "enabled", e.target.checked)}
                                />
                                <span>Enable snowball burst on click/tap</span>
                            </label>
                        </div>

                        <div className="admin-field">
                            <label className="admin-label">Mobile Touch</label>
                            <label style={{ display: "flex", alignItems: "center", gap: 8, cursor: "pointer", paddingTop: 6 }}>
                                <input
                                    type="checkbox"
                                    checked={Boolean(config.cursorSnowball.mobileTouch)}
                                    onChange={(e) => updateSection("cursorSnowball", "mobileTouch", e.target.checked)}
                                />
                                <span>Enable snowball burst on mobile touch</span>
                            </label>
                        </div>

                        <div className="admin-field">
                            <label className="admin-label">Snowball Size (px)</label>
                            <input
                                type="number"
                                min={8}
                                max={28}
                                className="admin-input"
                                value={config.cursorSnowball.size}
                                onChange={(e) => updateSection("cursorSnowball", "size", Number(e.target.value))}
                            />
                        </div>

                        <div className="admin-field">
                            <label className="admin-label">Particle Count (8–15 recommended)</label>
                            <input
                                type="number"
                                min={6}
                                max={20}
                                className="admin-input"
                                value={config.cursorSnowball.particleCount}
                                onChange={(e) => updateSection("cursorSnowball", "particleCount", Number(e.target.value))}
                            />
                        </div>

                        <div className="admin-field">
                            <label className="admin-label">Animation Duration (ms) (400–800 recommended)</label>
                            <input
                                type="number"
                                step={50}
                                min={350}
                                max={1000}
                                className="admin-input"
                                value={config.cursorSnowball.durationMs}
                                onChange={(e) => updateSection("cursorSnowball", "durationMs", Number(e.target.value))}
                            />
                        </div>
                    </div>
                </div>
            )}
        </form>
    );
}
