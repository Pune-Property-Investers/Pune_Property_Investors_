"use client";

import { useEffect, useState } from "react";
import SeoWorkspaceShell from "../../../components/seo/SeoWorkspaceShell";
import { seoService } from "../../../services/seo.service";
import { useToast } from "../../../context/ToastContext";

export default function SeoInternalLinksPage() {
    const { showToast } = useToast();
    const [links, setLinks] = useState([]);

    async function load() {
        try {
            const list = await seoService.listInternalLinks();
            setLinks(Array.isArray(list) ? list : []);
        } catch (err) {
            showToast(err.message || "Failed to load internal links", "error");
        }
    }

    useEffect(() => { load(); }, []);

    const updateStatus = async (id, status) => {
        try {
            await seoService.updateInternalLink(id, status);
            showToast(`Link marked ${status}`, "success");
            load();
        } catch (err) {
            showToast(err.message || "Update failed", "error");
        }
    };

    return (
        <SeoWorkspaceShell>
            <div className="seo-page-header">
                <div>
                    <h1 className="seo-page-title">Internal Linking Manager</h1>
                    <p className="seo-page-subtitle">Review and approve crawlable HTML internal links across properties, locations, and insights.</p>
                </div>
            </div>

            <div className="seo-table-wrap">
                <table className="seo-table">
                    <thead><tr><th>Source Page</th><th>Anchor Text</th><th>Target URL</th><th>Status</th><th>Action</th></tr></thead>
                    <tbody>
                        {links.length === 0 ? (
                            <tr><td colSpan={5} style={{ color: "#64748b" }}>No internal links configured yet. Add links inside any Property SEO editor.</td></tr>
                        ) : (
                            links.map((l) => (
                                <tr key={l.id}>
                                    <td>{l.source_url}</td>
                                    <td><strong>{l.anchor_text}</strong></td>
                                    <td>{l.target_url}</td>
                                    <td><span className="seo-badge seo-badge--info">{l.status}</span></td>
                                    <td style={{ display: "flex", gap: 6 }}>
                                        <button type="button" className="seo-btn seo-btn--success seo-btn--sm" onClick={() => updateStatus(l.id, "approved")}>Approve</button>
                                        <button type="button" className="seo-btn seo-btn--outline seo-btn--sm" onClick={() => updateStatus(l.id, "rejected")}>Reject</button>
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>
        </SeoWorkspaceShell>
    );
}
