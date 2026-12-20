"use client";

import { useEffect, useState } from "react";
import SeoWorkspaceShell from "../../../components/seo/SeoWorkspaceShell";
import { seoService } from "../../../services/seo.service";
import { useToast } from "../../../context/ToastContext";

export default function SeoApprovalsPage() {
    const { showToast } = useToast();
    const [pages, setPages] = useState([]);

    async function load() {
        try {
            const res = await seoService.listPages({ publishingStatus: "submitted", limit: 100 });
            setPages(Array.isArray(res?.items) ? res.items : []);
        } catch (err) {
            showToast(err.message || "Failed to load approval queue", "error");
        }
    }

    useEffect(() => { load(); }, []);

    const handleDecision = async (pageId, action) => {
        try {
            if (action === "publish") {
                await seoService.publishPage(pageId);
                showToast("Approved and published live", "success");
            } else {
                await seoService.approvePage(pageId, { action });
                showToast(`Page ${action}`, "success");
            }
            load();
        } catch (err) {
            showToast(err.message || "Action failed", "error");
        }
    };

    return (
        <SeoWorkspaceShell>
            <div className="seo-page-header">
                <div>
                    <h1 className="seo-page-title">Content Approvals &amp; Publishing Queue</h1>
                    <p className="seo-page-subtitle">Review SEO drafts submitted by executives before publishing to the live website.</p>
                </div>
            </div>

            <div className="seo-table-wrap">
                <table className="seo-table">
                    <thead><tr><th>Page</th><th>Type</th><th>Health</th><th>Submitted</th><th>Actions</th></tr></thead>
                    <tbody>
                        {pages.length === 0 ? (
                            <tr><td colSpan={5} style={{ color: "#64748b" }}>No pending submissions awaiting review.</td></tr>
                        ) : (
                            pages.map((p) => (
                                <tr key={p.id}>
                                    <td><div><strong>{p.title}</strong></div><div style={{ fontSize: 12, color: "#64748b" }}>{p.url_path}</div></td>
                                    <td>{p.resource_type}</td>
                                    <td>{p.health_score}/100</td>
                                    <td>{p.last_modified_at ? new Date(p.last_modified_at).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" }) : "—"}</td>
                                    <td style={{ display: "flex", gap: 6 }}>
                                        <button type="button" className="seo-btn seo-btn--success seo-btn--sm" onClick={() => handleDecision(p.id, "publish")}>Approve &amp; Publish</button>
                                        <button type="button" className="seo-btn seo-btn--outline seo-btn--sm" onClick={() => handleDecision(p.id, "reject")}>Request Changes</button>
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
