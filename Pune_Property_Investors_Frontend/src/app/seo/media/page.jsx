"use client";

import { useEffect, useState } from "react";
import SeoWorkspaceShell from "../../../components/seo/SeoWorkspaceShell";
import { seoService } from "../../../services/seo.service";
import { useToast } from "../../../context/ToastContext";

export default function SeoMediaPage() {
    const { showToast } = useToast();
    const [items, setItems] = useState([]);
    const [form, setForm] = useState({ mediaUrl: "", mediaType: "image", altText: "", caption: "", filename: "", videoTitle: "", videoDescription: "", videoDuration: "" });

    async function load() {
        try {
            const list = await seoService.listMedia();
            setItems(Array.isArray(list) ? list : []);
        } catch (err) {
            showToast(err.message || "Failed to load media SEO", "error");
        }
    }

    useEffect(() => { load(); }, []);

    const handleSave = async (e) => {
        e.preventDefault();
        try {
            await seoService.saveMedia(form);
            showToast("Media SEO saved", "success");
            setForm({ mediaUrl: "", mediaType: "image", altText: "", caption: "", filename: "", videoTitle: "", videoDescription: "", videoDuration: "" });
            load();
        } catch (err) {
            showToast(err.message || "Save failed", "error");
        }
    };

    return (
        <SeoWorkspaceShell>
            <div className="seo-page-header">
                <div>
                    <h1 className="seo-page-title">Image &amp; Video SEO</h1>
                    <p className="seo-page-subtitle">Manage alt text, captions, filenames, and VideoObject metadata without altering existing Gumlet/YouTube URLs.</p>
                </div>
            </div>

            <form className="seo-card" style={{ marginBottom: 18, display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 12 }} onSubmit={handleSave}>
                <input className="seo-input" placeholder="Media URL *" value={form.mediaUrl} onChange={(e) => setForm((f) => ({ ...f, mediaUrl: e.target.value }))} required />
                <select className="seo-select" value={form.mediaType} onChange={(e) => setForm((f) => ({ ...f, mediaType: e.target.value }))}>
                    <option value="image">Image</option>
                    <option value="video">Video</option>
                </select>
                <input className="seo-input" placeholder="Alt Text" value={form.altText} onChange={(e) => setForm((f) => ({ ...f, altText: e.target.value }))} />
                <input className="seo-input" placeholder="Caption / Video Title" value={form.caption} onChange={(e) => setForm((f) => ({ ...f, caption: e.target.value }))} />
                <button type="submit" className="seo-btn seo-btn--primary">Save Media SEO</button>
            </form>

            <div className="seo-table-wrap">
                <table className="seo-table">
                    <thead><tr><th>Media URL</th><th>Type</th><th>Alt Text</th><th>Caption</th></tr></thead>
                    <tbody>
                        {items.length === 0 ? (
                            <tr><td colSpan={4} style={{ color: "#64748b" }}>No media SEO records added yet.</td></tr>
                        ) : (
                            items.map((m) => (
                                <tr key={m.id}>
                                    <td style={{ maxWidth: 280, overflow: "hidden", textOverflow: "ellipsis" }}>{m.media_url}</td>
                                    <td><span className="seo-badge seo-badge--info">{m.media_type}</span></td>
                                    <td>{m.alt_text || <span className="seo-badge seo-badge--warning">Missing alt</span>}</td>
                                    <td>{m.caption || "—"}</td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>
        </SeoWorkspaceShell>
    );
}
