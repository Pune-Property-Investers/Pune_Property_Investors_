"use client";

import { useState } from "react";
import Link from "next/link";
import { X, ExternalLink, FileEdit, CheckSquare } from "lucide-react";
import { computeCtrPercent, formatTitleFromUrl } from "./analyticsUtils";

export default function PageAnalyticsDrawer({
    page,
    seoRecord,
    indexingRecord,
    onClose,
    onCreateTask,
    canEditSeo,
    canCreateTask,
}) {
    const [taskOpen, setTaskOpen] = useState(false);
    const [taskTitle, setTaskTitle] = useState("");
    const [taskPriority, setTaskPriority] = useState("high");
    const [savingTask, setSavingTask] = useState(false);

    if (!page) return null;

    const ctr = computeCtrPercent(page.clicks, page.impressions);
    const liveUrl = `https://punepropertyinvestor.com${page.url.startsWith("/") ? page.url : `/${page.url}`}`;

    const handleTaskSubmit = async (e) => {
        e.preventDefault();
        if (!taskTitle.trim() || !onCreateTask) return;
        setSavingTask(true);
        try {
            await onCreateTask({
                title: taskTitle.trim(),
                priority: taskPriority,
                targetUrl: page.url,
                description: `Created from SEO Analytics for ${page.url}`,
            });
            setTaskOpen(false);
            setTaskTitle("");
        } finally {
            setSavingTask(false);
        }
    };

    return (
        <div className="seo-an-drawer-backdrop" onClick={onClose} role="dialog" aria-modal="true" aria-label="Page Analytics Details">
            <div className="seo-an-drawer" onClick={(e) => e.stopPropagation()}>
                <div style={{ padding: "18px 20px", borderBottom: "1px solid #e2e8f0", display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: 12 }}>
                    <div style={{ minWidth: 0 }}>
                        <span className="seo-an-badge seo-an-badge--blue" style={{ marginBottom: 6 }}>
                            {page.category}
                        </span>
                        <h2 style={{ margin: 0, fontSize: 18, fontWeight: 700, color: "#0f172a" }}>
                            {seoRecord?.meta_title || page.title || formatTitleFromUrl(page.url)}
                        </h2>
                        <div style={{ fontSize: 12.5, color: "#64748b", marginTop: 4, wordBreak: "break-all" }}>
                            <code>{page.url}</code>
                        </div>
                    </div>
                    <button type="button" className="seo-an-btn seo-an-btn--sm" onClick={onClose} aria-label="Close drawer">
                        <X size={16} />
                    </button>
                </div>

                <div className="seo-an-drawer-body">
                    {/* Metrics */}
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(2, minmax(0, 1fr))", gap: 10, marginBottom: 18 }}>
                        <div className="seo-an-card" style={{ padding: 14 }}>
                            <div style={{ fontSize: 12, color: "#64748b" }}>Clicks</div>
                            <div style={{ fontSize: 22, fontWeight: 700, color: "#2563eb" }}>{Number(page.clicks || 0).toLocaleString()}</div>
                        </div>
                        <div className="seo-an-card" style={{ padding: 14 }}>
                            <div style={{ fontSize: 12, color: "#64748b" }}>Impressions</div>
                            <div style={{ fontSize: 22, fontWeight: 700, color: "#9333ea" }}>{Number(page.impressions || 0).toLocaleString()}</div>
                        </div>
                        <div className="seo-an-card" style={{ padding: 14 }}>
                            <div style={{ fontSize: 12, color: "#64748b" }}>Exact CTR</div>
                            <div style={{ fontSize: 22, fontWeight: 700, color: "#16a34a" }}>
                                {ctr !== null ? `${ctr.toFixed(2)}%` : "Data unavailable"}
                            </div>
                        </div>
                        <div className="seo-an-card" style={{ padding: 14 }}>
                            <div style={{ fontSize: 12, color: "#64748b" }}>Avg Position</div>
                            <div style={{ fontSize: 22, fontWeight: 700, color: "#ea580c" }}>
                                {Number(page.position) > 0 ? Number(page.position).toFixed(1) : "Data unavailable"}
                            </div>
                        </div>
                    </div>

                    {/* Actions */}
                    <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginBottom: 18 }}>
                        <a href={liveUrl} target="_blank" rel="noopener noreferrer" className="seo-an-btn">
                            <ExternalLink size={14} /> Open Live Page
                        </a>
                        {canEditSeo && (
                            <Link href="/seo/pages" className="seo-an-btn">
                                <FileEdit size={14} /> Edit Page SEO
                            </Link>
                        )}
                        {canCreateTask && (
                            <button
                                type="button"
                                className="seo-an-btn seo-an-btn--primary"
                                onClick={() => {
                                    setTaskTitle(`Optimize SEO for ${page.url}`);
                                    setTaskOpen((v) => !v);
                                }}
                            >
                                <CheckSquare size={14} /> Create SEO Task
                            </button>
                        )}
                    </div>

                    {taskOpen && (
                        <form className="seo-an-card" onSubmit={handleTaskSubmit} style={{ marginBottom: 18, background: "#f8fafc" }}>
                            <div style={{ fontWeight: 600, fontSize: 13, marginBottom: 8 }}>New SEO Task</div>
                            <div style={{ display: "grid", gap: 8 }}>
                                <input
                                    className="seo-an-input"
                                    value={taskTitle}
                                    onChange={(e) => setTaskTitle(e.target.value)}
                                    placeholder="Task title"
                                    required
                                />
                                <select className="seo-an-select" value={taskPriority} onChange={(e) => setTaskPriority(e.target.value)}>
                                    <option value="critical">Critical</option>
                                    <option value="high">High</option>
                                    <option value="medium">Medium</option>
                                    <option value="low">Low</option>
                                </select>
                                <div style={{ display: "flex", gap: 8 }}>
                                    <button type="submit" className="seo-an-btn seo-an-btn--primary seo-an-btn--sm" disabled={savingTask}>
                                        {savingTask ? "Creating..." : "Save Task"}
                                    </button>
                                    <button type="button" className="seo-an-btn seo-an-btn--sm" onClick={() => setTaskOpen(false)}>
                                        Cancel
                                    </button>
                                </div>
                            </div>
                        </form>
                    )}

                    {/* Indexing Status */}
                    <div className="seo-an-card" style={{ marginBottom: 14 }}>
                        <h4 style={{ margin: "0 0 8px", fontSize: 13.5, color: "#0f172a" }}>Indexing &amp; Attribution</h4>
                        <div style={{ display: "grid", gap: 6, fontSize: 13 }}>
                            <div>
                                <span style={{ color: "#64748b" }}>Indexing Status: </span>
                                <strong>{indexingRecord?.index_status || "Data unavailable"}</strong>
                            </div>
                            <div>
                                <span style={{ color: "#64748b" }}>Organic Enquiries: </span>
                                <strong>{page.enquiries !== null && page.enquiries !== undefined ? page.enquiries : "Data unavailable"}</strong>
                            </div>
                        </div>
                    </div>

                    {/* Existing SEO Metadata */}
                    <div className="seo-an-card">
                        <h4 style={{ margin: "0 0 8px", fontSize: 13.5, color: "#0f172a" }}>Existing SEO Metadata</h4>
                        {seoRecord ? (
                            <div style={{ display: "grid", gap: 8, fontSize: 12.5 }}>
                                <div>
                                    <div style={{ color: "#64748b" }}>Meta Title</div>
                                    <div style={{ fontWeight: 600 }}>{seoRecord.meta_title || "Not set"}</div>
                                </div>
                                <div>
                                    <div style={{ color: "#64748b" }}>Meta Description</div>
                                    <div>{seoRecord.meta_description || "Not set"}</div>
                                </div>
                                <div>
                                    <div style={{ color: "#64748b" }}>Canonical</div>
                                    <div><code>{seoRecord.canonical_url || page.url}</code></div>
                                </div>
                            </div>
                        ) : (
                            <div style={{ fontSize: 12.5, color: "#64748b" }}>
                                No custom SEO record matched in SEO Pages for this URL yet.
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
