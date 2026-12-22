"use client";

import { useEffect, useState } from "react";
import { ArrowLeft, Save, Send, CheckCircle2, RotateCcw, Plus, Trash2, ExternalLink } from "lucide-react";
import { seoService } from "../../services/seo.service";
import { useSeoAuth } from "../../context/SeoAuthContext";
import { useToast } from "../../context/ToastContext";

const TABS = [
    { key: "info", label: "1. Property Info" },
    { key: "basic", label: "2. Basic SEO" },
    { key: "content", label: "3. Detailed Content & FAQs" },
    { key: "keywords", label: "4. Keywords" },
    { key: "social", label: "5. Social SEO" },
    { key: "schema", label: "6. Structured Data" },
    { key: "media", label: "7. Image & Video SEO" },
    { key: "links", label: "8. Internal Linking" },
    { key: "technical", label: "9. Technical SEO" },
    { key: "performance", label: "10. Performance" },
    { key: "revisions", label: "11. Revision History" },
];

const CONTENT_SECTIONS = [
    { key: "overview", label: "Project Overview" },
    { key: "highlights", label: "Project Highlights" },
    { key: "aboutDeveloper", label: "About Developer" },
    { key: "specifications", label: "Project Specifications & Towers" },
    { key: "locationAdvantages", label: "Location Advantages & Connectivity" },
    { key: "nearbyHubs", label: "Nearby IT Parks, Schools & Hospitals" },
    { key: "reraDetails", label: "MahaRERA & Possession Details" },
    { key: "prosCons", label: "Property Advantages & Considerations" },
];

export default function PropertySeoEditor({ propertyId, onBack }) {
    const { hasPermission } = useSeoAuth();
    const { showToast } = useToast();

    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [activeTab, setActiveTab] = useState("basic");
    const [detail, setDetail] = useState(null);

    const [seoMode, setSeoMode] = useState("hybrid");
    const [indexability, setIndexability] = useState("index");
    const [followDirective, setFollowDirective] = useState("follow");
    const [sitemapIncluded, setSitemapIncluded] = useState(true);

    const [draftData, setDraftData] = useState({});
    const [draftSections, setDraftSections] = useState({});
    const [faqs, setFaqs] = useState([]);

    const [newKw, setNewKw] = useState({ keyword: "", intent: "commercial", role: "secondary" });
    const [newLink, setNewLink] = useState({ targetUrl: "", anchorText: "" });
    const [mediaForm, setMediaForm] = useState({ mediaUrl: "", mediaType: "image", altText: "", caption: "", filename: "" });

    async function load() {
        setLoading(true);
        try {
            const data = await seoService.getPropertyDetail(propertyId);
            setDetail(data);
            setSeoMode(data.metadata?.seoMode || "hybrid");
            setIndexability(data.page?.indexability || "index");
            setFollowDirective(data.page?.follow_directive || "follow");
            setSitemapIncluded(data.page?.sitemap_included !== 0);
            setDraftData(data.metadata?.draftData || {});
            setDraftSections(data.content?.draftSections || {});
            setFaqs(Array.isArray(data.faqs) ? data.faqs : []);
        } catch (err) {
            showToast(err.message || "Failed to load property SEO workspace", "error");
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        if (propertyId) load();
    }, [propertyId]);

    const handleSaveDraft = async () => {
        if (!detail?.page?.id) return;
        setSaving(true);
        try {
            await seoService.savePageDraft(detail.page.id, {
                seoMode,
                draftData,
                draftSections,
                faqs,
                ...(hasPermission("seo.pages.edit_indexing") ? { indexability, followDirective, sitemapIncluded } : {}),
            });
            showToast("SEO draft saved", "success");
            await load();
        } catch (err) {
            showToast(err.message || "Failed to save draft", "error");
        } finally {
            setSaving(false);
        }
    };

    const handleSubmit = async () => {
        try {
            await seoService.submitPage(detail.page.id);
            showToast("Submitted for Manager/Admin approval", "success");
            await load();
        } catch (err) {
            showToast(err.message || "Submit failed", "error");
        }
    };

    const handlePublish = async () => {
        try {
            await seoService.publishPage(detail.page.id);
            showToast("SEO changes published live", "success");
            await load();
        } catch (err) {
            showToast(err.message || "Publish failed", "error");
        }
    };

    const handleRestore = async (revId) => {
        try {
            await seoService.restoreRevision(detail.page.id, revId);
            showToast("Revision restored to draft", "success");
            await load();
        } catch (err) {
            showToast(err.message || "Restore failed", "error");
        }
    };

    const handleAddKeyword = async (e) => {
        e.preventDefault();
        if (!newKw.keyword.trim()) return;
        try {
            await seoService.createKeyword({
                keyword: newKw.keyword.trim(),
                intent: newKw.intent,
                targetLocation: detail?.property?.locality || "Pune",
                pageId: detail.page.id,
                role: newKw.role,
            });
            setNewKw({ keyword: "", intent: "commercial", role: "secondary" });
            showToast("Keyword mapped to property", "success");
            await load();
        } catch (err) {
            showToast(err.message || "Failed to add keyword", "error");
        }
    };

    const handleAddLink = async (e) => {
        e.preventDefault();
        if (!newLink.targetUrl.trim() || !newLink.anchorText.trim()) return;
        try {
            await seoService.createInternalLink({
                sourcePageId: detail.page.id,
                targetUrl: newLink.targetUrl.trim(),
                anchorText: newLink.anchorText.trim(),
                status: "approved",
            });
            setNewLink({ targetUrl: "", anchorText: "" });
            showToast("Internal link added", "success");
            await load();
        } catch (err) {
            showToast(err.message || "Failed to add internal link", "error");
        }
    };

    const handleSaveMedia = async (e) => {
        e.preventDefault();
        if (!mediaForm.mediaUrl.trim()) return;
        try {
            await seoService.saveMedia({
                ...mediaForm,
                pageId: detail.page.id,
                resourceType: "property",
                resourceId: String(detail.property.id),
            });
            setMediaForm({ mediaUrl: "", mediaType: "image", altText: "", caption: "", filename: "" });
            showToast("Media SEO saved", "success");
            await load();
        } catch (err) {
            showToast(err.message || "Failed to save media SEO", "error");
        }
    };

    if (loading || !detail) {
        return <div className="seo-card">Loading Property SEO Workspace...</div>;
    }

    const { property, page, health, schemaPreview } = detail;
    const titleLen = (draftData.metaTitle || "").length;
    const descLen = (draftData.metaDescription || "").length;

    return (
        <div>
            <div className="seo-page-header">
                <div>
                    <button type="button" onClick={onBack} className="seo-btn seo-btn--outline seo-btn--sm" style={{ marginBottom: 10 }}>
                        <ArrowLeft size={14} /> Back to Property SEO
                    </button>
                    <h1 className="seo-page-title">{property.title}</h1>
                    <p className="seo-page-subtitle">
                        {property.developer || "Verified Developer"} • {property.location || property.locality} • Health Score:{" "}
                        <strong>{health?.score ?? page.health_score}/100</strong> (Internal Readiness) • Status:{" "}
                        <span className="seo-badge seo-badge--info">{page.publishing_status}</span>
                    </p>
                </div>

                <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                    <a href={page.url_path} target="_blank" rel="noreferrer" className="seo-btn seo-btn--outline seo-btn--sm" style={{ textDecoration: "none" }}>
                        <ExternalLink size={14} /> View Live
                    </a>
                    <button type="button" onClick={handleSaveDraft} className="seo-btn seo-btn--outline" disabled={saving}>
                        <Save size={15} /> {saving ? "Saving..." : "Save Draft"}
                    </button>
                    {hasPermission("seo.pages.submit") && (
                        <button type="button" onClick={handleSubmit} className="seo-btn seo-btn--primary">
                            <Send size={15} /> Submit for Approval
                        </button>
                    )}
                    {hasPermission("seo.pages.publish") && (
                        <button type="button" onClick={handlePublish} className="seo-btn seo-btn--success">
                            <CheckCircle2 size={15} /> Publish Live
                        </button>
                    )}
                </div>
            </div>

            <div className="seo-tabs">
                {TABS.map((t) => (
                    <button
                        key={t.key}
                        type="button"
                        className={`seo-tab ${activeTab === t.key ? "is-active" : ""}`}
                        onClick={() => setActiveTab(t.key)}
                    >
                        {t.label}
                    </button>
                ))}
            </div>

            {activeTab === "info" && (
                <div className="seo-card">
                    <h3 style={{ marginTop: 0 }}>Verified Property Information (Read-Only)</h3>
                    <p style={{ fontSize: 13, color: "#64748b" }}>
                        Core pricing, RERA, and specifications are synchronized from the master property database and cannot be altered by SEO executives.
                    </p>
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))", gap: 14, marginTop: 14 }}>
                        <div><div className="seo-label">Title</div><div>{property.title}</div></div>
                        <div><div className="seo-label">Developer</div><div>{property.developer || "—"}</div></div>
                        <div><div className="seo-label">Location / Locality</div><div>{property.location || property.locality || "—"}</div></div>
                        <div><div className="seo-label">City</div><div>{property.city || "Pune"}</div></div>
                        <div><div className="seo-label">Property Type</div><div>{property.property_type || "—"}</div></div>
                        <div><div className="seo-label">BHK Config</div><div>{Array.isArray(property.bhk) ? property.bhk.join(", ") : property.bhk || "—"}</div></div>
                        <div><div className="seo-label">Price Range</div><div>{property.price || "On Request"}</div></div>
                        <div><div className="seo-label">Carpet Area</div><div>{property.area || "—"}</div></div>
                        <div><div className="seo-label">Possession</div><div>{property.possession || "—"}</div></div>
                        <div><div className="seo-label">Status</div><div>{property.status || "—"}</div></div>
                    </div>
                </div>
            )}

            {activeTab === "basic" && (
                <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1.4fr) minmax(0, 1fr)", gap: 20 }}>
                    <div className="seo-card">
                        <div style={{ marginBottom: 14 }}>
                            <label className="seo-label">SEO Mode</label>
                            <select className="seo-select" value={seoMode} onChange={(e) => setSeoMode(e.target.value)}>
                                <option value="hybrid">Hybrid (Preserve manual fields, auto-fill missing)</option>
                                <option value="manual">Manual (Full manual control)</option>
                                <option value="automatic">Automatic (Driven by SEO Templates)</option>
                            </select>
                        </div>

                        <div style={{ marginBottom: 14 }}>
                            <div style={{ display: "flex", justifyContent: "space-between" }}>
                                <label className="seo-label">SEO Meta Title</label>
                                <span style={{ fontSize: 11.5, color: titleLen > 65 ? "#d97706" : "#64748b" }}>{titleLen} / 60 recommended</span>
                            </div>
                            <input
                                className="seo-input"
                                value={draftData.metaTitle || ""}
                                onChange={(e) => setDraftData((d) => ({ ...d, metaTitle: e.target.value }))}
                                placeholder={`${property.title} in ${property.locality || "Pune"} | Pune Property Investors`}
                            />
                        </div>

                        <div style={{ marginBottom: 14 }}>
                            <div style={{ display: "flex", justifyContent: "space-between" }}>
                                <label className="seo-label">SEO Meta Description</label>
                                <span style={{ fontSize: 11.5, color: descLen > 160 ? "#d97706" : "#64748b" }}>{descLen} / 155 recommended</span>
                            </div>
                            <textarea
                                className="seo-textarea"
                                rows={3}
                                value={draftData.metaDescription || ""}
                                onChange={(e) => setDraftData((d) => ({ ...d, metaDescription: e.target.value }))}
                            />
                        </div>

                        <div style={{ marginBottom: 14 }}>
                            <label className="seo-label">H1 Heading</label>
                            <input
                                className="seo-input"
                                value={draftData.h1 || ""}
                                onChange={(e) => setDraftData((d) => ({ ...d, h1: e.target.value }))}
                            />
                        </div>

                        <div style={{ marginBottom: 14 }}>
                            <label className="seo-label">Canonical URL</label>
                            <input
                                className="seo-input"
                                value={draftData.canonicalUrl || page.url_path}
                                disabled={!hasPermission("seo.pages.edit_url_canonical")}
                                onChange={(e) => setDraftData((d) => ({ ...d, canonicalUrl: e.target.value }))}
                            />
                        </div>

                        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, marginBottom: 14 }}>
                            <div>
                                <label className="seo-label">Focus Keyword</label>
                                <input
                                    className="seo-input"
                                    value={draftData.focusKeyword || ""}
                                    onChange={(e) => setDraftData((d) => ({ ...d, focusKeyword: e.target.value }))}
                                />
                            </div>
                            <div>
                                <label className="seo-label">Search Intent</label>
                                <select
                                    className="seo-select"
                                    value={draftData.searchIntent || "commercial"}
                                    onChange={(e) => setDraftData((d) => ({ ...d, searchIntent: e.target.value }))}
                                >
                                    <option value="commercial">Commercial</option>
                                    <option value="transactional">Transactional</option>
                                    <option value="informational">Informational</option>
                                    <option value="navigational">Navigational</option>
                                </select>
                            </div>
                        </div>

                        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 10 }}>
                            <div>
                                <label className="seo-label">Robots Index</label>
                                <select
                                    className="seo-select"
                                    value={indexability}
                                    disabled={!hasPermission("seo.pages.edit_indexing")}
                                    onChange={(e) => setIndexability(e.target.value)}
                                >
                                    <option value="index">index</option>
                                    <option value="noindex">noindex</option>
                                </select>
                            </div>
                            <div>
                                <label className="seo-label">Robots Follow</label>
                                <select
                                    className="seo-select"
                                    value={followDirective}
                                    disabled={!hasPermission("seo.pages.edit_indexing")}
                                    onChange={(e) => setFollowDirective(e.target.value)}
                                >
                                    <option value="follow">follow</option>
                                    <option value="nofollow">nofollow</option>
                                </select>
                            </div>
                            <div>
                                <label className="seo-label">XML Sitemap</label>
                                <select
                                    className="seo-select"
                                    value={sitemapIncluded ? "yes" : "no"}
                                    disabled={!hasPermission("seo.pages.edit_indexing")}
                                    onChange={(e) => setSitemapIncluded(e.target.value === "yes")}
                                >
                                    <option value="yes">Included</option>
                                    <option value="no">Excluded</option>
                                </select>
                            </div>
                        </div>
                    </div>

                    <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
                        <div className="seo-card">
                            <h4 style={{ margin: "0 0 10px" }}>Live Google Search Preview</h4>
                            <div className="seo-serp-preview">
                                <div className="seo-serp-url">https://puneproperty.ppiinfra.com{page.url_path}</div>
                                <h3 className="seo-serp-title">{draftData.metaTitle || `${property.title} | Pune Property Investors`}</h3>
                                <p className="seo-serp-desc">
                                    {draftData.metaDescription || "Add a compelling meta description to preview how your snippet may appear in search results."}
                                </p>
                            </div>
                            <p style={{ fontSize: 11.5, color: "#64748b", marginTop: 8, marginBottom: 0 }}>
                                Note: Google may dynamically rewrite search titles or descriptions based on user query intent.
                            </p>
                        </div>

                        <div className="seo-card">
                            <h4 style={{ margin: "0 0 10px" }}>Internal SEO Health Breakdown ({health?.score}/100)</h4>
                            <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
                                {(health?.checks || []).map((c) => (
                                    <div key={c.key} style={{ display: "flex", justifyContent: "space-between", fontSize: 12.5 }}>
                                        <span>{c.label}</span>
                                        <span className={`seo-badge seo-badge--${c.status === "pass" ? "success" : c.status === "warn" ? "warning" : "error"}`}>
                                            {c.score}/{c.max}
                                        </span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            )}

            {activeTab === "content" && (
                <div className="seo-card">
                    <h3 style={{ marginTop: 0 }}>Detailed SEO Content Sections</h3>
                    <div style={{ display: "grid", gap: 16 }}>
                        {CONTENT_SECTIONS.map((sec) => (
                            <div key={sec.key}>
                                <label className="seo-label">{sec.label}</label>
                                <textarea
                                    className="seo-textarea"
                                    rows={4}
                                    value={draftSections[sec.key] || ""}
                                    onChange={(e) => setDraftSections((s) => ({ ...s, [sec.key]: e.target.value }))}
                                    placeholder={`Enter ${sec.label.toLowerCase()} (HTML or plain text; scripts are sanitized on save)...`}
                                />
                            </div>
                        ))}
                    </div>

                    <div style={{ marginTop: 24, paddingTop: 18, borderTop: "1px solid #e2e8f0" }}>
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 12 }}>
                            <h4 style={{ margin: 0 }}>Frequently Asked Questions (FAQPage Schema)</h4>
                            <button
                                type="button"
                                className="seo-btn seo-btn--outline seo-btn--sm"
                                onClick={() => setFaqs((f) => [...f, { question: "", answer: "", is_published: true }])}
                            >
                                <Plus size={14} /> Add FAQ
                            </button>
                        </div>
                        {faqs.map((faq, idx) => (
                            <div key={idx} style={{ display: "grid", gap: 8, padding: 12, border: "1px solid #e2e8f0", borderRadius: 8, marginBottom: 10 }}>
                                <input
                                    className="seo-input"
                                    placeholder="Question"
                                    value={faq.question || ""}
                                    onChange={(e) => setFaqs((list) => list.map((it, i) => (i === idx ? { ...it, question: e.target.value } : it)))}
                                />
                                <textarea
                                    className="seo-textarea"
                                    rows={2}
                                    placeholder="Answer"
                                    value={faq.answer || ""}
                                    onChange={(e) => setFaqs((list) => list.map((it, i) => (i === idx ? { ...it, answer: e.target.value } : it)))}
                                />
                                <button
                                    type="button"
                                    className="seo-btn seo-btn--outline seo-btn--sm"
                                    style={{ justifySelf: "start", color: "#dc2626" }}
                                    onClick={() => setFaqs((list) => list.filter((_, i) => i !== idx))}
                                >
                                    <Trash2 size={13} /> Remove
                                </button>
                            </div>
                        ))}
                    </div>
                </div>
            )}

            {activeTab === "keywords" && (
                <div className="seo-card">
                    <h3 style={{ marginTop: 0 }}>Mapped Keywords</h3>
                    <form onSubmit={handleAddKeyword} style={{ display: "flex", gap: 10, marginBottom: 16, flexWrap: "wrap" }}>
                        <input
                            className="seo-input"
                            style={{ flex: 2, minWidth: 220 }}
                            placeholder="Add keyword (e.g., 2 bhk flats in kharadi)"
                            value={newKw.keyword}
                            onChange={(e) => setNewKw((k) => ({ ...k, keyword: e.target.value }))}
                        />
                        <select className="seo-select" style={{ flex: 1, minWidth: 140 }} value={newKw.role} onChange={(e) => setNewKw((k) => ({ ...k, role: e.target.value }))}>
                            <option value="primary">Primary</option>
                            <option value="secondary">Secondary</option>
                            <option value="long_tail">Long-tail</option>
                        </select>
                        <button type="submit" className="seo-btn seo-btn--primary">Add Keyword</button>
                    </form>
                    <div className="seo-table-wrap">
                        <table className="seo-table">
                            <thead>
                                <tr><th>Keyword</th><th>Role</th><th>Intent</th><th>Impressions</th><th>Clicks</th><th>Avg Position</th></tr>
                            </thead>
                            <tbody>
                                {(detail.keywords || []).length === 0 ? (
                                    <tr><td colSpan={6} style={{ color: "#64748b" }}>No keywords mapped yet.</td></tr>
                                ) : (
                                    detail.keywords.map((k) => (
                                        <tr key={k.id}>
                                            <td><strong>{k.keyword}</strong></td>
                                            <td><span className="seo-badge seo-badge--info">{k.keyword_role}</span></td>
                                            <td>{k.intent}</td>
                                            <td>{k.impressions}</td>
                                            <td>{k.clicks}</td>
                                            <td>{k.current_position ?? "—"}</td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {activeTab === "social" && (
                <div className="seo-card">
                    <h3 style={{ marginTop: 0 }}>Open Graph &amp; Twitter/X Social SEO</h3>
                    <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 14 }}>
                        <div>
                            <label className="seo-label">OG Title</label>
                            <input className="seo-input" value={draftData.ogTitle || ""} onChange={(e) => setDraftData((d) => ({ ...d, ogTitle: e.target.value }))} />
                        </div>
                        <div>
                            <label className="seo-label">OG Image URL</label>
                            <input className="seo-input" value={draftData.ogImage || property.image || ""} onChange={(e) => setDraftData((d) => ({ ...d, ogImage: e.target.value }))} />
                        </div>
                        <div style={{ gridColumn: "1 / -1" }}>
                            <label className="seo-label">OG Description</label>
                            <textarea className="seo-textarea" rows={2} value={draftData.ogDescription || ""} onChange={(e) => setDraftData((d) => ({ ...d, ogDescription: e.target.value }))} />
                        </div>
                        <div>
                            <label className="seo-label">Twitter/X Title</label>
                            <input className="seo-input" value={draftData.twitterTitle || ""} onChange={(e) => setDraftData((d) => ({ ...d, twitterTitle: e.target.value }))} />
                        </div>
                        <div>
                            <label className="seo-label">Twitter/X Card</label>
                            <select className="seo-select" value={draftData.twitterCard || "summary_large_image"} onChange={(e) => setDraftData((d) => ({ ...d, twitterCard: e.target.value }))}>
                                <option value="summary_large_image">summary_large_image</option>
                                <option value="summary">summary</option>
                            </select>
                        </div>
                    </div>
                </div>
            )}

            {activeTab === "schema" && (
                <div className="seo-card">
                    <h3 style={{ marginTop: 0 }}>Generated JSON-LD Structured Data Preview</h3>
                    <p style={{ fontSize: 13, color: "#64748b" }}>
                        Auto-generated exclusively from verified database records and published FAQs (no synthetic ratings or fabricated prices).
                    </p>
                    <pre style={{ background: "#0f172a", color: "#e2e8f0", padding: 16, borderRadius: 10, overflowX: "auto", fontSize: 12.5 }}>
                        {JSON.stringify(schemaPreview, null, 2)}
                    </pre>
                </div>
            )}

            {activeTab === "media" && (
                <div className="seo-card">
                    <h3 style={{ marginTop: 0 }}>Image &amp; Video SEO</h3>
                    <form onSubmit={handleSaveMedia} style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 16 }}>
                        <input className="seo-input" placeholder="Media URL" value={mediaForm.mediaUrl} onChange={(e) => setMediaForm((m) => ({ ...m, mediaUrl: e.target.value }))} />
                        <input className="seo-input" placeholder="Alt Text" value={mediaForm.altText} onChange={(e) => setMediaForm((m) => ({ ...m, altText: e.target.value }))} />
                        <input className="seo-input" placeholder="Caption" value={mediaForm.caption} onChange={(e) => setMediaForm((m) => ({ ...m, caption: e.target.value }))} />
                        <button type="submit" className="seo-btn seo-btn--primary">Save Media SEO</button>
                    </form>
                    <div className="seo-table-wrap">
                        <table className="seo-table">
                            <thead><tr><th>URL</th><th>Type</th><th>Alt Text</th><th>Caption</th></tr></thead>
                            <tbody>
                                {(detail.media || []).length === 0 ? (
                                    <tr><td colSpan={4} style={{ color: "#64748b" }}>No tracked media SEO overrides yet.</td></tr>
                                ) : (
                                    detail.media.map((m) => (
                                        <tr key={m.id}>
                                            <td style={{ maxWidth: 260, overflow: "hidden", textOverflow: "ellipsis" }}>{m.media_url}</td>
                                            <td>{m.media_type}</td>
                                            <td>{m.alt_text || "—"}</td>
                                            <td>{m.caption || "—"}</td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {activeTab === "links" && (
                <div className="seo-card">
                    <h3 style={{ marginTop: 0 }}>Internal Linking</h3>
                    <form onSubmit={handleAddLink} style={{ display: "flex", gap: 10, marginBottom: 16, flexWrap: "wrap" }}>
                        <input className="seo-input" style={{ flex: 1 }} placeholder="Target URL (e.g., /buy?locality=Kharadi)" value={newLink.targetUrl} onChange={(e) => setNewLink((l) => ({ ...l, targetUrl: e.target.value }))} />
                        <input className="seo-input" style={{ flex: 1 }} placeholder="Anchor Text (e.g., Flats in Kharadi)" value={newLink.anchorText} onChange={(e) => setNewLink((l) => ({ ...l, anchorText: e.target.value }))} />
                        <button type="submit" className="seo-btn seo-btn--primary">Add Link</button>
                    </form>
                    <div className="seo-table-wrap">
                        <table className="seo-table">
                            <thead><tr><th>Anchor Text</th><th>Target URL</th><th>Status</th></tr></thead>
                            <tbody>
                                {(detail.internalLinks || []).length === 0 ? (
                                    <tr><td colSpan={3} style={{ color: "#64748b" }}>No internal links configured yet.</td></tr>
                                ) : (
                                    detail.internalLinks.map((l) => (
                                        <tr key={l.id}>
                                            <td>{l.anchor_text}</td>
                                            <td>{l.target_url}</td>
                                            <td><span className="seo-badge seo-badge--success">{l.status}</span></td>
                                        </tr>
                                    ))
                                )}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            {activeTab === "technical" && (
                <div className="seo-card">
                    <h3 style={{ marginTop: 0 }}>Technical SEO Status</h3>
                    <p style={{ fontSize: 13, color: "#64748b" }}>
                        URL: <code>{page.url_path}</code> • Robots: <code>{indexability}, {followDirective}</code> • Sitemap: <code>{sitemapIncluded ? "Included" : "Excluded"}</code>
                    </p>
                    {(detail.auditIssues || []).length === 0 ? (
                        <div className="seo-badge seo-badge--success">No open technical audit issues recorded for this page.</div>
                    ) : (
                        <div className="seo-table-wrap">
                            <table className="seo-table">
                                <thead><tr><th>Issue</th><th>Severity</th><th>Evidence</th><th>Status</th></tr></thead>
                                <tbody>
                                    {detail.auditIssues.map((iss) => (
                                        <tr key={iss.id}>
                                            <td>{iss.issue_type}</td>
                                            <td><span className="seo-badge seo-badge--warning">{iss.severity}</span></td>
                                            <td>{iss.evidence}</td>
                                            <td>{iss.resolution_status}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            )}

            {activeTab === "performance" && (
                <div className="seo-card">
                    <h3 style={{ marginTop: 0 }}>Google Search Console Performance</h3>
                    {(detail.performance || []).length === 0 ? (
                        <p style={{ color: "#64748b", fontSize: 13.5 }}>
                            No Search Console metrics synced for this URL yet. Connect Google Search Console in SEO Settings and run a sync to view real clicks, impressions, CTR, and average position.
                        </p>
                    ) : (
                        <div className="seo-table-wrap">
                            <table className="seo-table">
                                <thead><tr><th>Date</th><th>Query</th><th>Device</th><th>Clicks</th><th>Impressions</th><th>Avg Position</th></tr></thead>
                                <tbody>
                                    {detail.performance.map((p, i) => (
                                        <tr key={i}>
                                            <td>{String(p.metric_date).slice(0, 10)}</td>
                                            <td>{p.query_text || "—"}</td>
                                            <td>{p.device}</td>
                                            <td>{p.clicks}</td>
                                            <td>{p.impressions}</td>
                                            <td>{p.position}</td>
                                        </tr>
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    )}
                </div>
            )}

            {activeTab === "revisions" && (
                <div className="seo-card">
                    <h3 style={{ marginTop: 0 }}>Revision History</h3>
                    <div className="seo-table-wrap">
                        <table className="seo-table">
                            <thead><tr><th>Field</th><th>Changed By</th><th>Status</th><th>Date</th><th>Action</th></tr></thead>
                            <tbody>
                                {(detail.revisions || []).map((r) => (
                                    <tr key={r.id}>
                                        <td>{r.changed_field}</td>
                                        <td>{r.changed_by_name || "System"}</td>
                                        <td><span className="seo-badge seo-badge--neutral">{r.approval_status}</span></td>
                                        <td>{new Date(r.created_at).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}</td>
                                        <td>
                                            {r.snapshot_json && hasPermission("seo.pages.restore_revision") && (
                                                <button type="button" className="seo-btn seo-btn--outline seo-btn--sm" onClick={() => handleRestore(r.id)}>
                                                    <RotateCcw size={13} /> Restore
                                                </button>
                                            )}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}
        </div>
    );
}
