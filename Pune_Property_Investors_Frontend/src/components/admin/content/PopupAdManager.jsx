"use client";

import { useEffect, useState } from "react";
import { Save, Eye, EyeOff, Trash2 } from "lucide-react";
import { FaYoutube } from "react-icons/fa";
import { advertisementPopupService } from "../../../services/advertisementPopup.service";
import { extractYouTubeId } from "../../../lib/youtube";
import { useToast } from "../../../context/ToastContext";

const DEFAULT_SETTINGS = {
    isEnabled: true,
    delaySeconds: 3,
    autoMute: true,
    sourceType: "shorts",
    pinnedVideoId: "",
    pinnedTitle: "Featured Property Reel",
    pinnedLink: "/shorts",
};

export default function PopupAdManager({ embedded = false }) {
    const { showToast } = useToast();
    const [form, setForm] = useState({ ...DEFAULT_SETTINGS });
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);

    async function load() {
        setLoading(true);
        try {
            const res = await advertisementPopupService.getSettings();
            const data = res?.data || res;
            if (data) {
                setForm({
                    ...DEFAULT_SETTINGS,
                    ...data,
                    pinnedVideoId: data.pinnedVideoId || "",
                });
            }
        } catch (err) {
            showToast(err.message || "Failed to load Popup Ad settings", "error");
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        load();
    }, []);

    const resolvedVideoId = extractYouTubeId(form.pinnedVideoId) || "";

    const handleSave = async (e) => {
        e?.preventDefault();
        if (form.pinnedVideoId && !resolvedVideoId) {
            showToast("Please enter a valid YouTube link or Shorts URL", "warning");
            return;
        }
        setSaving(true);
        try {
            const saved = await advertisementPopupService.updateSettings({
                ...form,
                pinnedVideoId: resolvedVideoId || null,
                delaySeconds: Math.max(1, Number(form.delaySeconds || 3)),
            });
            const data = saved?.data || saved;
            if (data) setForm((prev) => ({ ...prev, ...data, pinnedVideoId: data.pinnedVideoId || "" }));
            showToast("Popup Ad updated on live website", "success");
        } catch (err) {
            showToast(err.message || "Failed to save Popup Ad", "error");
        } finally {
            setSaving(false);
        }
    };

    const toggleEnabled = async () => {
        const nextEnabled = !form.isEnabled;
        setSaving(true);
        try {
            await advertisementPopupService.updateSettings({
                ...form,
                isEnabled: nextEnabled,
                pinnedVideoId: resolvedVideoId || null,
            });
            setForm((f) => ({ ...f, isEnabled: nextEnabled }));
            showToast(nextEnabled ? "Popup Ad turned ON" : "Popup Ad turned OFF", "success");
        } catch (err) {
            showToast(err.message || "Failed to toggle Popup Ad", "error");
        } finally {
            setSaving(false);
        }
    };

    if (loading) {
        return <div className="admin-card" style={{ padding: 24 }}>Loading Popup Ad settings...</div>;
    }

    return (
        <div>
            {!embedded ? (
                <div className="admin-page-header">
                    <div>
                        <h1 className="admin-page-title">Popup Ad (Daily YouTube Video)</h1>
                        <p className="admin-page-subtitle">
                            Change the floating bottom-right YouTube Shorts / video popup ad daily without touching code.
                        </p>
                    </div>
                    <div className="admin-page-actions">
                        <button
                            type="button"
                            className={`admin-btn ${form.isEnabled ? "admin-btn--outline" : "admin-btn--primary"}`}
                            onClick={toggleEnabled}
                            disabled={saving}
                        >
                            {form.isEnabled ? <EyeOff size={15} /> : <Eye size={15} />}
                            <span>{form.isEnabled ? "Hide Popup" : "Show Popup"}</span>
                        </button>
                    </div>
                </div>
            ) : (
                <div
                    className="admin-card"
                    style={{
                        marginBottom: 16,
                        padding: "14px 18px",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: 12,
                        flexWrap: "wrap",
                    }}
                >
                    <div>
                        <div style={{ fontWeight: 600, fontSize: 14, color: "#0f172a" }}>
                            Floating Video Popup Visibility
                        </div>
                        <div style={{ fontSize: 12.5, color: "#64748b" }}>
                            Control whether the floating bottom-corner video reel appears on the website.
                        </div>
                    </div>
                    <button
                        type="button"
                        className={`admin-btn ${form.isEnabled ? "admin-btn--outline" : "admin-btn--primary"}`}
                        onClick={toggleEnabled}
                        disabled={saving}
                    >
                        {form.isEnabled ? <EyeOff size={15} /> : <Eye size={15} />}
                        <span>{form.isEnabled ? "Hide on Website" : "Show on Website"}</span>
                    </button>
                </div>
            )}

            <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1.4fr) minmax(260px, 320px)", gap: 20, alignItems: "start" }}>
                <form className="admin-card" onSubmit={handleSave}>
                    <div className="admin-card__header">
                        <h3 className="admin-card__title" style={{ display: "flex", alignItems: "center", gap: 8 }}>
                            <FaYoutube size={18} color="#dc2626" /> YouTube Popup Ad Settings
                        </h3>
                    </div>

                    <div className="admin-form-grid">
                        <div className="admin-field admin-field--full">
                            <label className="admin-label">YouTube / Shorts Link *</label>
                            <input
                                className="admin-input"
                                value={form.pinnedVideoId || ""}
                                onChange={(e) => setForm((f) => ({ ...f, pinnedVideoId: e.target.value }))}
                                placeholder="https://youtube.com/shorts/... or https://youtu.be/..."
                            />
                            <span style={{ fontSize: 12, color: "var(--admin-muted)", marginTop: 4, display: "block" }}>
                                Paste any YouTube or YouTube Shorts link to pin it as today&apos;s popup ad. Clear it to fall back to your default shorts list.
                            </span>
                        </div>

                        <div className="admin-field">
                            <label className="admin-label">Ad Title</label>
                            <input
                                className="admin-input"
                                value={form.pinnedTitle || ""}
                                onChange={(e) => setForm((f) => ({ ...f, pinnedTitle: e.target.value }))}
                                placeholder="e.g., Featured Property Reel"
                            />
                        </div>

                        <div className="admin-field">
                            <label className="admin-label">Click / Target URL</label>
                            <input
                                className="admin-input"
                                value={form.pinnedLink || "/shorts"}
                                onChange={(e) => setForm((f) => ({ ...f, pinnedLink: e.target.value }))}
                                placeholder="/shorts or /properties/..."
                            />
                        </div>

                        <div className="admin-field">
                            <label className="admin-label">Show Delay (Seconds)</label>
                            <input
                                type="number"
                                min={1}
                                max={60}
                                className="admin-input"
                                value={form.delaySeconds ?? 3}
                                onChange={(e) => setForm((f) => ({ ...f, delaySeconds: Number(e.target.value) }))}
                            />
                        </div>

                        <div className="admin-field" style={{ display: "flex", alignItems: "flex-end", gap: 16 }}>
                            <label className="admin-checkbox">
                                <input
                                    type="checkbox"
                                    checked={Boolean(form.autoMute)}
                                    onChange={(e) => setForm((f) => ({ ...f, autoMute: e.target.checked }))}
                                />
                                <span>Start Muted (Recommended)</span>
                            </label>
                        </div>
                    </div>

                    <div className="admin-card__footer" style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
                        <button
                            type="button"
                            className="admin-btn admin-btn--outline"
                            onClick={() => setForm((f) => ({ ...f, pinnedVideoId: "" }))}
                        >
                            <Trash2 size={14} /> Clear Link
                        </button>
                        <button type="submit" className="admin-btn admin-btn--primary" disabled={saving}>
                            <Save size={15} /> {saving ? "Saving..." : "Save Popup Ad"}
                        </button>
                    </div>
                </form>

                <div className="admin-card">
                    <div className="admin-card__header">
                        <h3 className="admin-card__title">Live Popup Preview</h3>
                    </div>
                    {resolvedVideoId ? (
                        <div style={{ aspectRatio: "9 / 16", borderRadius: 12, overflow: "hidden", background: "#0f172a" }}>
                            <iframe
                                src={`https://www.youtube-nocookie.com/embed/${encodeURIComponent(resolvedVideoId)}?autoplay=0&mute=1&playsinline=1&rel=0`}
                                title={form.pinnedTitle || "Popup Ad Preview"}
                                style={{ width: "100%", height: "100%", border: 0 }}
                                allow="autoplay; encrypted-media; picture-in-picture"
                            />
                        </div>
                    ) : (
                        <div style={{ aspectRatio: "9 / 16", borderRadius: 12, background: "#f1f5f9", display: "grid", placeItems: "center", padding: 16, textAlign: "center", color: "#64748b", fontSize: 13 }}>
                            Paste a YouTube / Shorts link on the left to preview the popup ad here.
                        </div>
                    )}
                </div>
            </div>
        </div>
    );
}
