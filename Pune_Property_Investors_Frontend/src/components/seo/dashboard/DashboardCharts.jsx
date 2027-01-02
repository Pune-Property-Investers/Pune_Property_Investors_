"use client";

import { useState } from "react";
import Link from "next/link";
import { getHealthClassification } from "./dashboardUtils";

export function HealthGauge({ score, evaluatedPages = 0, lastSyncAt = null }) {
    const valid = Number.isFinite(Number(score));
    const val = valid ? Math.max(0, Math.min(100, Number(score))) : 0;
    const cls = getHealthClassification(valid ? val : NaN);

    const r = 74;
    const cx = 96;
    const cy = 90;
    const halfCircumference = Math.PI * r;
    const dashOffset = halfCircumference * (1 - val / 100);

    return (
        <div style={{ display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", padding: "6px 0" }}>
            <svg width="192" height="108" viewBox="0 0 192 108" aria-label={`Overall SEO Health ${val} out of 100`}>
                <path
                    d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`}
                    fill="none"
                    stroke="#f1f5f9"
                    strokeWidth="14"
                    strokeLinecap="round"
                />
                <path
                    d={`M ${cx - r} ${cy} A ${r} ${r} 0 0 1 ${cx + r} ${cy}`}
                    fill="none"
                    stroke={cls.color}
                    strokeWidth="14"
                    strokeLinecap="round"
                    strokeDasharray={halfCircumference}
                    strokeDashoffset={dashOffset}
                    style={{ transition: "stroke-dashoffset 0.5s ease" }}
                />
                <text x={cx} y={cy - 18} textAnchor="middle" fontSize="28" fontWeight="700" fill="#0f172a">
                    {valid ? val.toFixed(1).replace(/\.0$/, "") : "—"}
                </text>
                <text x={cx} y={cy - 1} textAnchor="middle" fontSize="11.5" fill="#64748b">
                    out of 100
                </text>
            </svg>

            <span className={`seo-db-badge seo-db-badge--${cls.tone}`} style={{ marginTop: 4 }}>
                {cls.label}
            </span>

            <div style={{ fontSize: 12, color: "#64748b", marginTop: 10, textAlign: "center" }}>
                {evaluatedPages} evaluated pages
                {lastSyncAt ? ` · Updated ${new Date(lastSyncAt).toLocaleDateString("en-IN", { day: "numeric", month: "short" })}` : ""}
            </div>
        </div>
    );
}

export function OptimizationDonut({ segments = [], totalPages = 0 }) {
    const total = segments.reduce((s, x) => s + Number(x.count || 0), 0);
    const optimized = segments.find((s) => s.key === "optimized")?.count || 0;
    const pct = totalPages > 0 ? Math.round((optimized / totalPages) * 100) : total > 0 ? Math.round((optimized / total) * 100) : 0;

    if (total === 0) {
        return (
            <div style={{ textAlign: "center", padding: "28px 12px", color: "#64748b", fontSize: 13 }}>
                No workflow status data available yet.
            </div>
        );
    }

    const r = 52;
    const circ = 2 * Math.PI * r;
    let offset = 0;

    return (
        <div style={{ display: "flex", alignItems: "center", gap: 18, flexWrap: "wrap" }}>
            <svg width="136" height="136" viewBox="0 0 136 136" aria-label={`SEO Optimization ${pct}% complete`}>
                <g transform="rotate(-90 68 68)">
                    {segments.map((seg) => {
                        const dash = (seg.count / total) * circ;
                        const el = (
                            <circle
                                key={seg.key}
                                cx="68"
                                cy="68"
                                r={r}
                                fill="none"
                                stroke={seg.color}
                                strokeWidth="18"
                                strokeDasharray={`${dash} ${circ}`}
                                strokeDashoffset={-offset}
                            />
                        );
                        offset += dash;
                        return el;
                    })}
                </g>
                <text x="68" y="65" textAnchor="middle" fontSize="20" fontWeight="700" fill="#0f172a">
                    {pct}%
                </text>
                <text x="68" y="81" textAnchor="middle" fontSize="10.5" fill="#64748b">
                    Optimized
                </text>
            </svg>

            <div style={{ display: "grid", gap: 6, flex: 1, minWidth: 140 }}>
                {segments.map((seg) => (
                    <Link
                        key={seg.key}
                        href="/seo/pages"
                        style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, fontSize: 12.5, color: "#334155", textDecoration: "none" }}
                    >
                        <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                            <span style={{ width: 8, height: 8, borderRadius: "50%", background: seg.color }} />
                            {seg.label}
                        </span>
                        <strong>{seg.count}</strong>
                    </Link>
                ))}
            </div>
        </div>
    );
}

export function GscMiniTrendChart({ daily = [] }) {
    const [showClicks, setShowClicks] = useState(true);
    const [showImpr, setShowImpr] = useState(true);
    const [hoverIdx, setHoverIdx] = useState(null);

    if (!Array.isArray(daily) || daily.length === 0) {
        return (
            <div style={{ padding: "24px 12px", textAlign: "center", color: "#64748b", fontSize: 13, border: "1px dashed #e2e8f0", borderRadius: 10 }}>
                No historical GSC daily trend rows synced yet.
            </div>
        );
    }

    const sorted = [...daily].sort((a, b) => String(a.metric_date).localeCompare(String(b.metric_date)));
    const w = 640;
    const h = 190;
    const pad = { top: 14, right: 16, bottom: 26, left: 42 };
    const pw = w - pad.left - pad.right;
    const ph = h - pad.top - pad.bottom;

    const maxClicks = Math.max(5, ...sorted.map((d) => Number(d.clicks || 0))) * 1.15;
    const maxImpr = Math.max(10, ...sorted.map((d) => Number(d.impressions || 0))) * 1.15;

    const makePath = (key, maxVal) =>
        sorted
            .map((d, i) => {
                const x = sorted.length === 1 ? pad.left + pw / 2 : pad.left + (i / (sorted.length - 1)) * pw;
                const y = pad.top + (1 - Math.min(1, Number(d[key] || 0) / maxVal)) * ph;
                return `${i === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`;
            })
            .join(" ");

    const hovered = hoverIdx !== null && hoverIdx < sorted.length ? sorted[hoverIdx] : null;

    return (
        <div>
            <div style={{ display: "flex", gap: 8, marginBottom: 8 }}>
                <button
                    type="button"
                    onClick={() => setShowClicks((v) => !v)}
                    className="seo-db-btn seo-db-btn--sm"
                    style={{ borderColor: showClicks ? "#2563EB" : "#e2e8f0", color: showClicks ? "#2563EB" : "#64748b" }}
                >
                    Clicks
                </button>
                <button
                    type="button"
                    onClick={() => setShowImpr((v) => !v)}
                    className="seo-db-btn seo-db-btn--sm"
                    style={{ borderColor: showImpr ? "#9333EA" : "#e2e8f0", color: showImpr ? "#9333EA" : "#64748b" }}
                >
                    Impressions
                </button>
            </div>

            <div style={{ position: "relative" }}>
                <svg viewBox={`0 0 ${w} ${h}`} style={{ width: "100%", height: "auto", display: "block" }} onMouseLeave={() => setHoverIdx(null)}>
                    {[0, 0.5, 1].map((t, i) => (
                        <line key={i} x1={pad.left} x2={w - pad.right} y1={pad.top + t * ph} y2={pad.top + t * ph} stroke="#f1f5f9" />
                    ))}
                    {showImpr && <path d={makePath("impressions", maxImpr)} fill="none" stroke="#9333EA" strokeWidth="2" />}
                    {showClicks && <path d={makePath("clicks", maxClicks)} fill="none" stroke="#2563EB" strokeWidth="2.5" />}
                    {sorted.map((d, i) => {
                        const x = sorted.length === 1 ? pad.left + pw / 2 : pad.left + (i / (sorted.length - 1)) * pw;
                        const cw = Math.max(8, pw / sorted.length);
                        return (
                            <rect key={i} x={x - cw / 2} y={pad.top} width={cw} height={ph} fill="transparent" onMouseEnter={() => setHoverIdx(i)} />
                        );
                    })}
                    <text x={pad.left} y={h - 6} fontSize="10.5" fill="#64748b">{String(sorted[0].metric_date).slice(0, 10)}</text>
                    <text x={w - pad.right} y={h - 6} textAnchor="end" fontSize="10.5" fill="#64748b">{String(sorted[sorted.length - 1].metric_date).slice(0, 10)}</text>
                </svg>

                {hovered && (
                    <div style={{ position: "absolute", top: 6, right: 10, background: "#0f172a", color: "#fff", padding: "6px 10px", borderRadius: 8, fontSize: 11.5, pointerEvents: "none" }}>
                        <strong>{String(hovered.metric_date).slice(0, 10)}</strong>: {hovered.clicks} clicks · {hovered.impressions} impr
                    </div>
                )}
            </div>
        </div>
    );
}
