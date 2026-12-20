"use client";

import { useEffect, useState } from "react";
import SeoWorkspaceShell from "../../../components/seo/SeoWorkspaceShell";
import { seoService } from "../../../services/seo.service";
import { useToast } from "../../../context/ToastContext";

export default function SeoTeamPerformancePage() {
    const { showToast } = useToast();
    const [rows, setRows] = useState([]);

    useEffect(() => {
        seoService.getTeamPerformance()
            .then((res) => setRows(Array.isArray(res) ? res : []))
            .catch((err) => showToast(err.message || "Failed to load team performance", "error"));
    }, []);

    return (
        <SeoWorkspaceShell>
            <div className="seo-page-header">
                <div>
                    <h1 className="seo-page-title">SEO Team Performance</h1>
                    <p className="seo-page-subtitle">Monitor completed tasks, assigned pages, and average page SEO health per team member.</p>
                </div>
            </div>

            <div className="seo-table-wrap">
                <table className="seo-table">
                    <thead><tr><th>Name</th><th>Role</th><th>Assigned Pages</th><th>Completed / Total Tasks</th><th>Avg Page Health</th><th>Daily Target</th></tr></thead>
                    <tbody>
                        {rows.length === 0 ? (
                            <tr><td colSpan={6} style={{ color: "#64748b" }}>No SEO team members found.</td></tr>
                        ) : (
                            rows.map((m) => (
                                <tr key={m.id}>
                                    <td><div><strong>{m.name}</strong></div><div style={{ fontSize: 12, color: "#64748b" }}>{m.email}</div></td>
                                    <td><span className="seo-badge seo-badge--info">{m.role.replace("_", " ")}</span></td>
                                    <td>{m.assigned_pages}</td>
                                    <td>{m.completed_tasks} / {m.total_tasks}</td>
                                    <td><strong>{m.avg_page_health ?? 0}/100</strong></td>
                                    <td>{m.daily_target}</td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>
        </SeoWorkspaceShell>
    );
}
