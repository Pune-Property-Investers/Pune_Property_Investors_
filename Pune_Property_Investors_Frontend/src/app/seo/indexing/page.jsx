"use client";

import { useEffect, useState } from "react";
import SeoWorkspaceShell from "../../../components/seo/SeoWorkspaceShell";
import { seoService } from "../../../services/seo.service";
import { useToast } from "../../../context/ToastContext";

export default function SeoIndexingPage() {
    const { showToast } = useToast();
    const [rows, setRows] = useState([]);

    useEffect(() => {
        seoService.getIndexing()
            .then((res) => setRows(Array.isArray(res) ? res : []))
            .catch((err) => showToast(err.message || "Failed to load indexing status", "error"));
    }, []);

    return (
        <SeoWorkspaceShell>
            <div className="seo-page-header">
                <div>
                    <h1 className="seo-page-title">Indexing Monitor</h1>
                    <p className="seo-page-subtitle">Distinguishes local indexability directives from confirmed Google Search Console URL Inspection verdicts.</p>
                </div>
            </div>

            <div className="seo-table-wrap">
                <table className="seo-table">
                    <thead><tr><th>URL</th><th>Local Directive</th><th>Sitemap</th><th>GSC Inspection Verdict</th><th>Google Canonical</th></tr></thead>
                    <tbody>
                        {rows.map((r) => (
                            <tr key={r.id}>
                                <td><code>{r.url_path}</code></td>
                                <td><span className={`seo-badge ${r.indexability === "index" ? "seo-badge--success" : "seo-badge--warning"}`}>{r.indexability}</span></td>
                                <td>{r.sitemap_included ? "Yes" : "No"}</td>
                                <td>{r.gsc_verdict || <span style={{ color: "#64748b" }}>Not inspected</span>}</td>
                                <td>{r.google_canonical || "—"}</td>
                            </tr>
                        ))}
                    </tbody>
                </table>
            </div>
        </SeoWorkspaceShell>
    );
}
