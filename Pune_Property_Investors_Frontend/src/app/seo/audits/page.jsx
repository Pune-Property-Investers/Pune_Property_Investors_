"use client";

import { useEffect, useState } from "react";
import { Play, CheckCircle2 } from "lucide-react";
import SeoWorkspaceShell from "../../../components/seo/SeoWorkspaceShell";
import { seoService } from "../../../services/seo.service";
import { useSeoAuth } from "../../../context/SeoAuthContext";
import { useToast } from "../../../context/ToastContext";

export default function SeoAuditsPage() {
    const { hasPermission } = useSeoAuth();
    const { showToast } = useToast();
    const [audits, setAudits] = useState([]);
    const [issues, setIssues] = useState([]);
    const [running, setRunning] = useState(false);

    async function load() {
        try {
            const res = await seoService.listAudits();
            setAudits(res?.audits || []);
            setIssues(res?.issues || []);
        } catch (err) {
            showToast(err.message || "Failed to load audits", "error");
        }
    }

    useEffect(() => { load(); }, []);

    const handleRunAudit = async () => {
        setRunning(true);
        try {
            const res = await seoService.runAudit({ scope: "full" });
            showToast(`Audit completed: ${res.issuesCount} issues across ${res.totalPages} pages`, "success");
            await load();
        } catch (err) {
            showToast(err.message || "Audit failed", "error");
        } finally {
            setRunning(false);
        }
    };

    const resolveIssue = async (id) => {
        try {
            await seoService.updateAuditIssue(id, { resolutionStatus: "resolved" });
            showToast("Issue marked resolved", "success");
            load();
        } catch (err) {
            showToast(err.message || "Failed to update issue", "error");
        }
    };

    return (
        <SeoWorkspaceShell>
            <div className="seo-page-header">
                <div>
                    <h1 className="seo-page-title">Technical SEO Audit Engine</h1>
                    <p className="seo-page-subtitle">Scans registered public URLs and metadata for missing/duplicate tags, canonicals, sitemap conflicts, and alt text.</p>
                </div>
                {hasPermission("seo.audits.run") && (
                    <button type="button" className="seo-btn seo-btn--primary" onClick={handleRunAudit} disabled={running}>
                        <Play size={15} /> {running ? "Auditing..." : "Run Full Site Audit"}
                    </button>
                )}
            </div>

            <div className="seo-table-wrap" style={{ marginBottom: 20 }}>
                <table className="seo-table">
                    <thead><tr><th>URL</th><th>Issue Type</th><th>Severity</th><th>Evidence</th><th>Suggested Fix</th><th>Action</th></tr></thead>
                    <tbody>
                        {issues.length === 0 ? (
                            <tr><td colSpan={6} style={{ color: "#16a34a" }}>No open technical SEO issues found. Run an audit to scan current pages.</td></tr>
                        ) : (
                            issues.map((iss) => (
                                <tr key={iss.id}>
                                    <td><code>{iss.url}</code></td>
                                    <td>{iss.issue_type}</td>
                                    <td>
                                        <span className={`seo-badge seo-badge--${iss.severity === "critical" ? "error" : iss.severity === "warning" ? "warning" : "info"}`}>
                                            {iss.severity}
                                        </span>
                                    </td>
                                    <td>{iss.evidence}</td>
                                    <td style={{ fontSize: 12.5, color: "#475569" }}>{iss.suggested_fix}</td>
                                    <td>
                                        <button type="button" className="seo-btn seo-btn--outline seo-btn--sm" onClick={() => resolveIssue(iss.id)}>
                                            <CheckCircle2 size={13} /> Resolve
                                        </button>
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
