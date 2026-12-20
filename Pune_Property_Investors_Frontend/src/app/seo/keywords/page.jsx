"use client";

import { useEffect, useState } from "react";
import SeoWorkspaceShell from "../../../components/seo/SeoWorkspaceShell";
import { seoService } from "../../../services/seo.service";
import { useToast } from "../../../context/ToastContext";

export default function SeoKeywordsPage() {
    const { showToast } = useToast();
    const [keywords, setKeywords] = useState([]);
    const [conflicts, setConflicts] = useState([]);
    const [form, setForm] = useState({ keyword: "", intent: "commercial", targetLocation: "Pune" });

    async function load() {
        try {
            const [kw, can] = await Promise.all([seoService.listKeywords(), seoService.getCannibalization()]);
            setKeywords(Array.isArray(kw) ? kw : []);
            setConflicts(Array.isArray(can) ? can : []);
        } catch (err) {
            showToast(err.message || "Failed to load keywords", "error");
        }
    }

    useEffect(() => { load(); }, []);

    const handleCreate = async (e) => {
        e.preventDefault();
        if (!form.keyword.trim()) return;
        try {
            await seoService.createKeyword(form);
            showToast("Keyword added", "success");
            setForm({ keyword: "", intent: "commercial", targetLocation: "Pune" });
            load();
        } catch (err) {
            showToast(err.message || "Failed to add keyword", "error");
        }
    };

    return (
        <SeoWorkspaceShell>
            <div className="seo-page-header">
                <div>
                    <h1 className="seo-page-title">Keyword Management &amp; Cannibalization</h1>
                    <p className="seo-page-subtitle">Plan primary and long-tail keywords and detect overlapping primary keyword intent.</p>
                </div>
            </div>

            <form className="seo-card" style={{ marginBottom: 18, display: "flex", gap: 10, flexWrap: "wrap" }} onSubmit={handleCreate}>
                <input className="seo-input" style={{ flex: 2, minWidth: 220 }} placeholder="Keyword (e.g., 3 bhk flats in kharadi)" value={form.keyword} onChange={(e) => setForm((f) => ({ ...f, keyword: e.target.value }))} required />
                <select className="seo-select" style={{ flex: 1, minWidth: 140 }} value={form.intent} onChange={(e) => setForm((f) => ({ ...f, intent: e.target.value }))}>
                    <option value="commercial">Commercial</option>
                    <option value="transactional">Transactional</option>
                    <option value="informational">Informational</option>
                    <option value="navigational">Navigational</option>
                </select>
                <input className="seo-input" style={{ flex: 1, minWidth: 140 }} placeholder="Target Location" value={form.targetLocation} onChange={(e) => setForm((f) => ({ ...f, targetLocation: e.target.value }))} />
                <button type="submit" className="seo-btn seo-btn--primary">Add Keyword</button>
            </form>

            {conflicts.length > 0 && (
                <div className="seo-card" style={{ marginBottom: 18, borderColor: "#fde68a", background: "#fffbeb" }}>
                    <h3 style={{ marginTop: 0, color: "#92400e" }}>Keyword Cannibalization Warnings ({conflicts.length})</h3>
                    {conflicts.map((c) => (
                        <div key={c.keywordId} style={{ marginBottom: 8, fontSize: 13 }}>
                            <strong>{c.keyword}</strong> is assigned as primary on multiple pages:{" "}
                            {c.pages.map((p) => p.url).join(", ")}
                        </div>
                    ))}
                </div>
            )}

            <div className="seo-table-wrap">
                <table className="seo-table">
                    <thead><tr><th>Keyword</th><th>Intent</th><th>Location</th><th>Mapped Pages</th><th>Clicks</th><th>Impressions</th><th>Avg Pos</th></tr></thead>
                    <tbody>
                        {keywords.length === 0 ? (
                            <tr><td colSpan={7} style={{ color: "#64748b" }}>No keywords added yet.</td></tr>
                        ) : (
                            keywords.map((k) => (
                                <tr key={k.id}>
                                    <td><strong>{k.keyword}</strong></td>
                                    <td><span className="seo-badge seo-badge--info">{k.intent}</span></td>
                                    <td>{k.target_location || "Pune"}</td>
                                    <td>{k.assigned_pages_count}</td>
                                    <td>{k.total_clicks}</td>
                                    <td>{k.total_impressions}</td>
                                    <td>{k.avg_position ?? "—"}</td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>
        </SeoWorkspaceShell>
    );
}
