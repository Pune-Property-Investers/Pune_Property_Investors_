"use client";

import { useEffect, useState } from "react";
import { Plus, RefreshCw, Pencil, CheckCircle2, Save, Send, ExternalLink } from "lucide-react";
import { seoService } from "../../services/seo.service";
import { useSeoAuth } from "../../context/SeoAuthContext";
import { useToast } from "../../context/ToastContext";

export default function SeoPagesDirectory({ resourceType = "", title = "Website Pages SEO", subtitle = "Manage metadata, headings, schema, and publishing status." }) {
    const { hasPermission } = useSeoAuth();
    const { showToast } = useToast();

    const [pages, setPages] = useState([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState("");
    const [editingPage, setEditingPage] = useState(null);
    const [draftData, setDraftData] = useState({});
    const [draftSections, setDraftSections] = useState({});
    const [indexability, setIndexability] = useState("index");
    const [showCreate, setShowCreate] = useState(false);
    const [createForm, setCreateForm] = useState({ urlPath: "", title: "", resourceType: resourceType || "category" });

    async function load() {
        setLoading(true);
        try {
            const params = { limit: 100 };
            if (resourceType) params.resourceType = resourceType;
            if (search.trim()) params.search = search.trim();
            const res = await seoService.listPages(params);
            setPages(Array.isArray(res?.items) ? res.items : []);
        } catch (err) {
            showToast(err.message || "Failed to load SEO pages", "error");
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        load();
    }, [resourceType]);

    const openEditor = async (page) => {
        try {
            const meta = await seoService.getPageMetadata(page.id);
            setEditingPage(meta.page);
            setDraftData(meta.draftData || {});
            setDraftSections(meta.draftSections || {});
            setIndexability(meta.page?.indexability || "index");
        } catch (err) {
            showToast(err.message || "Failed to load page metadata", "error");
        }
    };

    const handleSave = async () => {
        if (!editingPage) return;
        try {
            await seoService.savePageDraft(editingPage.id, {
                draftData,
                draftSections,
                ...(hasPermission("seo.pages.edit_indexing") ? { indexability } : {}),
            });
            showToast("Draft saved", "success");
            setEditingPage(null);
            await load();
        } catch (err) {
            showToast(err.message || "Save failed", "error");
        }
    };

    const handlePublish = async (id) => {
        try {
            await seoService.publishPage(id);
            showToast("Published live", "success");
            setEditingPage(null);
            await load();
        } catch (err) {
            showToast(err.message || "Publish failed", "error");
        }
    };

    const handleCreate = async (e) => {
        e.preventDefault();
        try {
            await seoService.createPage(createForm);
            showToast("Landing page registered", "success");
            setShowCreate(false);
            setCreateForm({ urlPath: "", title: "", resourceType: resourceType || "category" });
            await load();
        } catch (err) {
            showToast(err.message || "Failed to register page", "error");
        }
    };

    const handleSync = async () => {
        try {
            const res = await seoService.syncPages();
            showToast(`Synced ${res?.synced || 0} pages`, "success");
            await load();
        } catch (err) {
            showToast(err.message || "Sync failed", "error");
        }
    };

    return (
        <div>
            <div className="seo-page-header">
                <div>
                    <h1 className="seo-page-title">{title}</h1>
                    <p className="seo-page-subtitle">{subtitle}</p>
                </div>
                <div style={{ display: "flex", gap: 8 }}>
                    <button type="button" className="seo-btn seo-btn--outline" onClick={handleSync}>
                        <RefreshCw size={15} /> Sync Registry
                    </button>
                    <button type="button" className="seo-btn seo-btn--primary" onClick={() => setShowCreate((s) => !s)}>
                        <Plus size={15} /> Add SEO Page
                    </button>
                </div>
            </div>

            {showCreate && (
                <form className="seo-card" style={{ marginBottom: 18, display: "grid", gridTemplateColumns: "1fr 1fr auto", gap: 12 }} onSubmit={handleCreate}>
                    <input className="seo-input" placeholder="URL Path (e.g., /buy?bhk=2&locality=Kharadi)" value={createForm.urlPath} onChange={(e) => setCreateForm((f) => ({ ...f, urlPath: e.target.value }))} required />
                    <input className="seo-input" placeholder="Page Title (e.g., 2 BHK Flats in Kharadi)" value={createForm.title} onChange={(e) => setCreateForm((f) => ({ ...f, title: e.target.value }))} required />
                    <button type="submit" className="seo-btn seo-btn--primary">Register Page</button>
                </form>
            )}

            {editingPage ? (
                <div className="seo-card">
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16 }}>
                        <div>
                            <h3 style={{ margin: 0 }}>{editingPage.title}</h3>
                            <code style={{ fontSize: 12, color: "#64748b" }}>{editingPage.url_path}</code>
                        </div>
                        <div style={{ display: "flex", gap: 8 }}>
                            <button type="button" className="seo-btn seo-btn--outline" onClick={() => setEditingPage(null)}>Cancel</button>
                            <button type="button" className="seo-btn seo-btn--primary" onClick={handleSave}><Save size={14} /> Save Draft</button>
                            {hasPermission("seo.pages.publish") && (
                                <button type="button" className="seo-btn seo-btn--success" onClick={() => handlePublish(editingPage.id)}><CheckCircle2 size={14} /> Publish</button>
                            )}
                        </div>
                    </div>

                    <div style={{ display: "grid", gap: 14 }}>
                        <div>
                            <label className="seo-label">Meta Title ({(draftData.metaTitle || "").length} chars)</label>
                            <input className="seo-input" value={draftData.metaTitle || ""} onChange={(e) => setDraftData((d) => ({ ...d, metaTitle: e.target.value }))} />
                        </div>
                        <div>
                            <label className="seo-label">Meta Description ({(draftData.metaDescription || "").length} chars)</label>
                            <textarea className="seo-textarea" rows={3} value={draftData.metaDescription || ""} onChange={(e) => setDraftData((d) => ({ ...d, metaDescription: e.target.value }))} />
                        </div>
                        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12 }}>
                            <div>
                                <label className="seo-label">H1 Heading</label>
                                <input className="seo-input" value={draftData.h1 || ""} onChange={(e) => setDraftData((d) => ({ ...d, h1: e.target.value }))} />
                            </div>
                            <div>
                                <label className="seo-label">Indexability</label>
                                <select className="seo-select" value={indexability} disabled={!hasPermission("seo.pages.edit_indexing")} onChange={(e) => setIndexability(e.target.value)}>
                                    <option value="index">index</option>
                                    <option value="noindex">noindex</option>
                                </select>
                            </div>
                        </div>
                        <div>
                            <label className="seo-label">Page SEO Overview Content</label>
                            <textarea className="seo-textarea" rows={4} value={draftSections.overview || ""} onChange={(e) => setDraftSections((s) => ({ ...s, overview: e.target.value }))} />
                        </div>
                    </div>
                </div>
            ) : (
                <>
                    <div style={{ display: "flex", gap: 10, marginBottom: 14 }}>
                        <input
                            className="seo-input"
                            style={{ maxWidth: 360 }}
                            placeholder="Search URL or title..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            onKeyDown={(e) => e.key === "Enter" && load()}
                        />
                        <button type="button" className="seo-btn seo-btn--outline" onClick={load}>Search</button>
                    </div>

                    <div className="seo-table-wrap">
                        <table className="seo-table">
                            <thead>
                                <tr>
                                    <th>Page Title &amp; URL</th>
                                    <th>Type</th>
                                    <th>Health</th>
                                    <th>Indexability</th>
                                    <th>Publishing</th>
                                    <th style={{ textAlign: "right" }}>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {loading ? (
                                    <tr><td colSpan={6}>Loading pages...</td></tr>
                                ) : pages.length === 0 ? (
                                    <tr><td colSpan={6} style={{ color: "#64748b" }}>No pages registered for this category yet. Click Sync Registry.</td></tr>
                                ) : (
                                    pages.map((p) => (
                                        <tr key={p.id}>
                                            <td>
                                                <div style={{ fontWeight: 600 }}>{p.title || "Untitled"}</div>
                                                <div style={{ fontSize: 12, color: "#64748b" }}>{p.url_path}</div>
                                            </td>
                                            <td><span className="seo-badge seo-badge--neutral">{p.resource_type}</span></td>
                                            <td><strong>{p.health_score}/100</strong></td>
                                            <td><span className={`seo-badge ${p.indexability === "index" ? "seo-badge--success" : "seo-badge--warning"}`}>{p.indexability}</span></td>
                                            <td><span className="seo-badge seo-badge--info">{p.publishing_status}</span></td>
                                            <td style={{ textAlign: "right" }}>
                                                <div style={{ display: "inline-flex", gap: 6 }}>
                                                    <a href={p.url_path} target="_blank" rel="noreferrer" className="seo-btn seo-btn--outline seo-btn--sm" style={{ textDecoration: "none" }}>
                                                        <ExternalLink size={13} />
                                                    </a>
                                                    <button type="button" className="seo-btn seo-btn--primary seo-btn--sm" onClick={() => openEditor(p)}>
                                                        <Pencil size={13} /> Edit SEO
                                                    </button>
                                                </div>
                                            </td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </>
            )}
        </div>
    );
}
