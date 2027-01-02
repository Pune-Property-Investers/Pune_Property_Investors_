"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, Download, Search, Clock, ChevronLeft, ChevronRight } from "lucide-react";
import { contentService } from "../../../../services/content.service";
import { useAdminAuth } from "../../../../context/AdminAuthContext";

function formatRoleLabel(role) {
    if (!role) return "";
    return String(role)
        .toLowerCase()
        .replace(/_/g, " ")
        .replace(/\b\w/g, (c) => c.toUpperCase());
}

function formatDateTime(val) {
    if (!val) return "—";
    const d = new Date(val);
    if (Number.isNaN(d.getTime())) return String(val);
    return d.toLocaleString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    });
}

export default function AdminActivitiesPage() {
    const router = useRouter();
    const { user, loading: authLoading } = useAdminAuth();
    const isSuperAdmin =
        String(user?.role || "")
            .trim()
            .toUpperCase()
            .replace(/[\s-]+/g, "_") === "SUPER_ADMIN";

    const [month, setMonth] = useState(() => {
        const now = new Date();
        return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
    });
    const [search, setSearch] = useState("");
    const [appliedSearch, setAppliedSearch] = useState("");
    const [page, setPage] = useState(1);
    const [data, setData] = useState({ items: [], total: 0, totalPages: 1 });
    const [loading, setLoading] = useState(true);
    const [downloading, setDownloading] = useState(false);

    useEffect(() => {
        if (authLoading) return;
        if (!isSuperAdmin) {
            router.replace("/admin/properties");
            return;
        }
        let active = true;
        setLoading(true);
        contentService
            .getDashboardActivities({ month, search: appliedSearch, page, limit: 30 })
            .then((res) => {
                if (active && res) setData(res);
            })
            .catch(() => {})
            .finally(() => {
                if (active) setLoading(false);
            });
        return () => {
            active = false;
        };
    }, [authLoading, isSuperAdmin, month, appliedSearch, page, router]);

    const handleSearch = (e) => {
        e.preventDefault();
        setPage(1);
        setAppliedSearch(search.trim());
    };

    const handleDownloadCsv = async () => {
        if (downloading) return;
        setDownloading(true);
        try {
            await contentService.downloadDashboardActivitiesCsv({ month, search: appliedSearch });
        } catch (err) {
            console.error(err);
        } finally {
            setDownloading(false);
        }
    };

    return (
        <div>
            <div className="admin-page-header" style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12, flexWrap: "wrap" }}>
                <div>
                    <Link href="/admin" style={{ display: "inline-flex", alignItems: "center", gap: 6, fontSize: 13, color: "#475569", marginBottom: 8, textDecoration: "none" }}>
                        <ArrowLeft size={14} /> Back to Dashboard
                    </Link>
                    <h1 className="admin-page-title">Admin &amp; SEO Activity Logs</h1>
                    <p className="admin-page-subtitle">
                        Detailed log of all updates, who made them, and what fields were changed.
                    </p>
                </div>

                <button
                    type="button"
                    className="admin-btn admin-btn--primary"
                    onClick={handleDownloadCsv}
                    disabled={downloading}
                >
                    <Download size={15} />
                    {downloading ? "Downloading CSV..." : `Download ${month ? `${month} ` : ""}CSV Report`}
                </button>
            </div>

            <div className="admin-card" style={{ marginBottom: 16 }}>
                <div className="admin-card__body" style={{ padding: "14px 18px", display: "flex", gap: 10, flexWrap: "wrap", alignItems: "center" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                        <label style={{ fontSize: 12.5, fontWeight: 600, color: "#475569" }}>Month:</label>
                        <input
                            type="month"
                            value={month}
                            onChange={(e) => {
                                setPage(1);
                                setMonth(e.target.value);
                            }}
                            style={{
                                height: 34,
                                padding: "0 10px",
                                fontSize: 13,
                                borderRadius: 8,
                                border: "1px solid #cbd5e1",
                                background: "#fff",
                            }}
                        />
                        {month && (
                            <button
                                type="button"
                                className="admin-btn admin-btn--outline admin-btn--sm"
                                onClick={() => {
                                    setPage(1);
                                    setMonth("");
                                }}
                            >
                                All Months
                            </button>
                        )}
                    </div>

                    <form onSubmit={handleSearch} style={{ display: "flex", gap: 8, flex: 1, minWidth: 220 }}>
                        <input
                            type="text"
                            placeholder="Search by user, page, or change..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                            style={{
                                flex: 1,
                                height: 34,
                                padding: "0 12px",
                                fontSize: 13,
                                borderRadius: 8,
                                border: "1px solid #cbd5e1",
                            }}
                        />
                        <button type="submit" className="admin-btn admin-btn--outline admin-btn--sm">
                            <Search size={14} /> Search
                        </button>
                    </form>

                    <div style={{ fontSize: 12.5, color: "#64748b", marginLeft: "auto" }}>
                        {data.total ?? 0} total activities
                    </div>
                </div>
            </div>

            <div className="admin-card">
                <div className="admin-table-wrap">
                    <table className="admin-table">
                        <thead>
                            <tr>
                                <th>Activity &amp; What Changed</th>
                                <th>Updated By</th>
                                <th>Module</th>
                                <th>Date &amp; Time</th>
                            </tr>
                        </thead>
                        <tbody>
                            {loading ? (
                                <tr>
                                    <td colSpan={4} style={{ textAlign: "center", padding: 28, color: "#64748b" }}>
                                        Loading activities...
                                    </td>
                                </tr>
                            ) : (data.items || []).length === 0 ? (
                                <tr>
                                    <td colSpan={4} style={{ textAlign: "center", padding: 28, color: "#64748b" }}>
                                        No activities found for the selected filter.
                                    </td>
                                </tr>
                            ) : (
                                data.items.map((row) => {
                                    const roleLabel = formatRoleLabel(row.actor_role);
                                    return (
                                        <tr key={row.id}>
                                            <td>
                                                <div style={{ display: "flex", alignItems: "flex-start", gap: 8 }}>
                                                    <Clock size={14} style={{ color: "#64748b", marginTop: 3, flexShrink: 0 }} />
                                                    <div>
                                                        <div style={{ fontWeight: 500, color: "#0f172a", fontSize: 13.5 }}>
                                                            {row.action}
                                                        </div>
                                                        {row.path && (
                                                            <div style={{ fontSize: 11.5, color: "#64748b", marginTop: 2 }}>
                                                                {row.method} {row.path}
                                                            </div>
                                                        )}
                                                    </div>
                                                </div>
                                            </td>
                                            <td>
                                                <div style={{ fontWeight: 600, fontSize: 13 }}>{row.actor_name || "Admin"}</div>
                                                <div style={{ fontSize: 11.5, color: "#64748b" }}>
                                                    {roleLabel || row.actor_email || "—"}
                                                </div>
                                            </td>
                                            <td>
                                                <span style={{ fontSize: 12, padding: "2px 8px", borderRadius: 999, background: "#f1f5f9", color: "#334155" }}>
                                                    {row.resource || "admin"}
                                                </span>
                                            </td>
                                            <td style={{ fontSize: 12.5, color: "#475569", whiteSpace: "nowrap" }}>
                                                {formatDateTime(row.created_at)}
                                            </td>
                                        </tr>
                                    );
                                })
                            )}
                        </tbody>
                    </table>
                </div>

                {(data.totalPages || 1) > 1 && (
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "12px 18px", borderTop: "1px solid #f1f5f9" }}>
                        <span style={{ fontSize: 12.5, color: "#64748b" }}>
                            Page {page} of {data.totalPages}
                        </span>
                        <div style={{ display: "flex", gap: 8 }}>
                            <button
                                type="button"
                                className="admin-btn admin-btn--outline admin-btn--sm"
                                disabled={page <= 1}
                                onClick={() => setPage((p) => Math.max(1, p - 1))}
                            >
                                <ChevronLeft size={14} /> Prev
                            </button>
                            <button
                                type="button"
                                className="admin-btn admin-btn--outline admin-btn--sm"
                                disabled={page >= (data.totalPages || 1)}
                                onClick={() => setPage((p) => p + 1)}
                            >
                                Next <ChevronRight size={14} />
                            </button>
                        </div>
                    </div>
                )}
            </div>
        </div>
    );
}
