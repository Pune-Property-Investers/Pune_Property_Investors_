"use client";

import { useEffect, useState } from "react";
import SeoWorkspaceShell from "../../../components/seo/SeoWorkspaceShell";
import { seoService } from "../../../services/seo.service";
import { useToast } from "../../../context/ToastContext";

export default function SeoBulkPage() {
    const { showToast } = useToast();
    const [pages, setPages] = useState([]);
    const [templates, setTemplates] = useState([]);
    const [selectedIds, setSelectedIds] = useState([]);
    const [templateId, setTemplateId] = useState("");
    const [skipManualOverrides, setSkipManualOverrides] = useState(true);
    const [previewResult, setPreviewResult] = useState(null);
    const [running, setRunning] = useState(false);

    useEffect(() => {
        Promise.all([seoService.listPages({ limit: 100 }), seoService.listTemplates()])
            .then(([p, t]) => {
                setPages(Array.isArray(p?.items) ? p.items : []);
                setTemplates(Array.isArray(t) ? t : []);
            })
            .catch(error => showToast(error.message || "Unable to load SEO data", "error"));
    }, []);

    const toggleId = (id) => {
        setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
    };

    const runJob = async (dryRun) => {
        if (selectedIds.length === 0) {
            showToast("Select at least one page", "warning");
            return;
        }
        setRunning(true);
        try {
            const res = await seoService.runBulkJob({
                jobType: "apply_template",
                pageIds: selectedIds,
                templateId: templateId ? Number(templateId) : null,
                dryRun,
                skipManualOverrides,
            });
            setPreviewResult(res);
            showToast(dryRun ? "Dry-run diff preview ready" : `Updated ${res.processedItems} pages`, "success");
        } catch (err) {
            showToast(err.message || "Bulk job failed", "error");
        } finally {
            setRunning(false);
        }
    };

    return (
        <SeoWorkspaceShell>
            <div className="seo-page-header">
                <div>
                    <h1 className="seo-page-title">Bulk SEO Editor</h1>
                    <p className="seo-page-subtitle">Safely generate missing metadata or apply templates with dry-run diff previews and manual-override protection.</p>
                </div>
            </div>

            <div className="seo-card" style={{ marginBottom: 16, display: "flex", gap: 12, flexWrap: "wrap", alignItems: "center" }}>
                <select className="seo-select" style={{ maxWidth: 260 }} value={templateId} onChange={(e) => setTemplateId(e.target.value)}>
                    <option value="">Fill missing titles &amp; descriptions</option>
                    {templates.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
                </select>
                <label style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 13 }}>
                    <input type="checkbox" checked={skipManualOverrides} onChange={(e) => setSkipManualOverrides(e.target.checked)} />
                    Skip manually optimized fields (recommended)
                </label>
                <button type="button" className="seo-btn seo-btn--outline" onClick={() => runJob(true)} disabled={running}>
                    Dry-Run Preview ({selectedIds.length})
                </button>
                <button type="button" className="seo-btn seo-btn--primary" onClick={() => runJob(false)} disabled={running}>
                    Apply Bulk Changes
                </button>
            </div>

            {previewResult?.diffs?.length > 0 && (
                <div className="seo-card" style={{ marginBottom: 16 }}>
                    <h3 style={{ marginTop: 0 }}>{previewResult.dryRun ? "Before / After Dry-Run Diff" : "Applied Bulk Changes"}</h3>
                    <div className="seo-table-wrap">
                        <table className="seo-table">
                            <thead><tr><th>URL</th><th>Before Title</th><th>After Title</th></tr></thead>
                            <tbody>
                                {previewResult.diffs.map((d) => (
                                    <tr key={d.pageId}>
                                        <td>{d.url}</td>
                                        <td style={{ color: "#64748b" }}>{d.before?.metaTitle || "—"}</td>
                                        <td><strong>{d.after?.metaTitle || "—"}</strong></td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                </div>
            )}

            <div className="seo-table-wrap">
                <table className="seo-table">
                    <thead>
                        <tr>
                            <th>
                                <input
                                    type="checkbox"
                                    checked={pages.length > 0 && selectedIds.length === pages.length}
                                    onChange={(e) => setSelectedIds(e.target.checked ? pages.map((p) => p.id) : [])}
                                />
                            </th>
                            <th>Page</th>
                            <th>Type</th>
                            <th>Health</th>
                            <th>SEO Mode</th>
                        </tr>
                    </thead>
                    <tbody>
                        {pages.map((p) => (
                            <tr key={p.id}>
                                <td><input type="checkbox" checked={selectedIds.includes(p.id)} onChange={() => toggleId(p.id)} /></td>
                                <td><div><strong>{p.title}</strong></div><div style={{ fontSize: 12, color: "#64748b" }}>{p.url_path}</div></td>
                                <td>{p.resource_type}</td>
                                <td>{p.health_score}/100</td>
                                <td>{p.seo_mode || "hybrid"}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </SeoWorkspaceShell>
    );
}
