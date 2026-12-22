"use client";

import { useEffect, useState } from "react";
import SeoWorkspaceShell from "../../../components/seo/SeoWorkspaceShell";
import { seoService } from "../../../services/seo.service";
import { useToast } from "../../../context/ToastContext";

export default function SeoTemplatesPage() {
    const { showToast } = useToast();
    const [templates, setTemplates] = useState([]);
    const [form, setForm] = useState({
        name: "Default Property Template",
        resourceType: "property",
        titleTemplate: "{{property_name}} {{location}} | {{bhk_types}} Flats in {{city}}",
        descriptionTemplate: "Explore {{property_name}} in {{location}}, {{city}}. Discover {{bhk_types}} apartments, carpet areas, pricing, amenities and floor plans.",
        h1Template: "{{property_name}} in {{locality}}",
        schemaType: "RealEstateListing",
        isDefault: true,
    });

    async function load() {
        try {
            const list = await seoService.listTemplates();
            setTemplates(Array.isArray(list) ? list : []);
        } catch (err) {
            showToast(err.message || "Failed to load templates", "error");
        }
    }

    useEffect(() => { load(); }, []);

    const handleSave = async (e) => {
        e.preventDefault();
        try {
            await seoService.saveTemplate(form);
            showToast("Template saved", "success");
            load();
        } catch (err) {
            showToast(err.message || "Failed to save template", "error");
        }
    };

    return (
        <SeoWorkspaceShell>
            <div className="seo-page-header">
                <div>
                    <h1 className="seo-page-title">Dynamic SEO Template Engine</h1>
                    <p className="seo-page-subtitle">
                        Supported variables: <code>{"{{property_name}}"}</code>, <code>{"{{location}}"}</code>, <code>{"{{locality}}"}</code>, <code>{"{{city}}"}</code>, <code>{"{{developer}}"}</code>, <code>{"{{bhk_types}}"}</code>, <code>{"{{starting_price}}"}</code>, <code>{"{{carpet_area}}"}</code>, <code>{"{{possession_date}}"}</code>, <code>{"{{brand_name}}"}</code>.
                    </p>
                </div>
            </div>

            <form className="seo-card" style={{ marginBottom: 18, display: "grid", gap: 12 }} onSubmit={handleSave}>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr", gap: 12 }}>
                    <div>
                        <label className="seo-label">Template Name</label>
                        <input className="seo-input" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} required />
                    </div>
                    <div>
                        <label className="seo-label">Resource Type</label>
                        <select className="seo-select" value={form.resourceType} onChange={(e) => setForm((f) => ({ ...f, resourceType: e.target.value }))}>
                            <option value="property">Property</option>
                            <option value="location">Location</option>
                            <option value="category">Category</option>
                            <option value="developer">Developer</option>
                            <option value="blog">Blog</option>
                            <option value="static">Static Page</option>
                        </select>
                    </div>
                    <div>
                        <label className="seo-label">Schema Type</label>
                        <input className="seo-input" value={form.schemaType} onChange={(e) => setForm((f) => ({ ...f, schemaType: e.target.value }))} />
                    </div>
                </div>
                <div>
                    <label className="seo-label">Meta Title Template</label>
                    <input className="seo-input" value={form.titleTemplate} onChange={(e) => setForm((f) => ({ ...f, titleTemplate: e.target.value }))} required />
                </div>
                <div>
                    <label className="seo-label">Meta Description Template</label>
                    <textarea className="seo-textarea" rows={2} value={form.descriptionTemplate} onChange={(e) => setForm((f) => ({ ...f, descriptionTemplate: e.target.value }))} required />
                </div>
                <div>
                    <button type="submit" className="seo-btn seo-btn--primary">Save SEO Template</button>
                </div>
            </form>

            <div className="seo-table-wrap">
                <table className="seo-table">
                    <thead><tr><th>Name</th><th>Type</th><th>Title Template</th><th>Schema</th></tr></thead>
                    <tbody>
                        {templates.map((t) => (
                            <tr key={t.id}>
                                <td><strong>{t.name}</strong></td>
                                <td><span className="seo-badge seo-badge--info">{t.resource_type}</span></td>
                                <td>{t.title_template}</td>
                                <td>{t.schema_type}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </SeoWorkspaceShell>
    );
}
