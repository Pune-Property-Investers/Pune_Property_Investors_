"use client";

import { useEffect, useState } from "react";
import SeoWorkspaceShell from "../../../components/seo/SeoWorkspaceShell";
import { seoService } from "../../../services/seo.service";
import { useToast } from "../../../context/ToastContext";

export default function SeoActivityPage() {
    const { showToast } = useToast();
    const [logs, setLogs] = useState([]);

    useEffect(() => {
        seoService.listActivity()
            .then((res) => setLogs(Array.isArray(res) ? res : []))
            .catch((err) => showToast(err.message || "Failed to load activity logs", "error"));
    }, []);

    return (
        <SeoWorkspaceShell>
            <div className="seo-page-header">
                <div>
                    <h1 className="seo-page-title">Activity Logs</h1>
                    <p className="seo-page-subtitle">Immutable audit trail of logins, draft edits, approvals, publications, and team changes (IST).</p>
                </div>
            </div>

            <div className="seo-table-wrap">
                <table className="seo-table">
                    <thead><tr><th>Time (IST)</th><th>User</th><th>Role</th><th>Action</th><th>Resource</th></tr></thead>
                    <tbody>
                        {logs.length === 0 ? (
                            <tr><td colSpan={5} style={{ color: "#64748b" }}>No activity recorded yet.</td></tr>
                        ) : (
                            logs.map((l) => (
                                <tr key={l.id}>
                                    <td style={{ whiteSpace: "nowrap" }}>{new Date(l.created_at).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })}</td>
                                    <td>{l.user_email || "System"}</td>
                                    <td>{l.user_role || "—"}</td>
                                    <td><span className="seo-badge seo-badge--info">{l.action}</span></td>
                                    <td>{l.resource_type} {l.resource_id ? `#${l.resource_id}` : ""}</td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>
        </SeoWorkspaceShell>
    );
}
