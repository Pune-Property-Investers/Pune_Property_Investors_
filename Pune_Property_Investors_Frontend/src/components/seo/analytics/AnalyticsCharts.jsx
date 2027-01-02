"use client";

import { useMemo, useState } from "react";
import { METRIC_COLORS } from "./analyticsUtils";

export function Sparkline({ values = [], color = "#2563EB", invert = false }) {
    const clean = values.map((v) => Number(v)).filter((v) => Number.isFinite(v));
    if (clean.length < 2) {
        return <span style={{ fontSize: 11, color: "#94a3b8" }}>No trend</span>;
    }

    const w = 88;
    const h = 28;
    const min = Math.min(...clean);
    const max = Math.max(...clean);
    const range = max - min || 1;

    const pts = clean
        .map((v, i) => {
            const x = (i / (clean.length - 1)) * w;
            const norm = (v - min) / range;
            const y = invert ? 3 + norm * (h - 6) : h - 3 - norm * (h - 6);
            return `${x.toFixed(1)},${y.toFixed(1)}`;
        })
        .join(" ");

    return (
        <svg width={w} height={h} viewBox={`0 0 ${w} ${h}`} aria-hidden="true" style={{ overflow: "visible" }}>
            <polyline
                fill="none"
                stroke={color}
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                points={pts}
            />
        </svg>
    );
}

export function PerformanceChart({
    series = [],
    previousSeries = [],
    compareEnabled = false,
    visibleMetrics,
    onToggleMetric,
    granularity,
    onGranularityChange,
    loading = false,
}) {
    const [hoverIdx, setHoverIdx] = useState(null);

    const width = 920;
    const height = 310;
    const pad = { top: 20, right: 56, bottom: 38, left: 56 };
    const plotW = width - pad.left - pad.right;
    const plotH = height - pad.top - pad.bottom;

    const normalizedSeries = useMemo(() => {
        if (!Array.isArray(series)) return [];
        return series;
    }, [series]);

    const scales = useMemo(() => {
        const calcMax = (arr, key, minFloor = 1) => {
            const vals = arr.map((d) => Number(d[key])).filter((v) => Number.isFinite(v) && v >= 0);
            const m = vals.length ? Math.max(...vals) : 0;
            return Math.max(minFloor, m * 1.15);
        };
        const all = compareEnabled && previousSeries.length ? [...normalizedSeries, ...previousSeries] : normalizedSeries;
        const posVals = all.map((d) => Number(d.position)).filter((v) => Number.isFinite(v) && v > 0);
        const maxPos = posVals.length ? Math.max(10, Math.ceil(Math.max(...posVals) * 1.1)) : 50;

        return {
            clicks: calcMax(all, "clicks", 5),
            impressions: calcMax(all, "impressions", 10),
            ctr: calcMax(all, "ctr", 5),
            positionMax: maxPos,
        };
    }, [normalizedSeries, previousSeries, compareEnabled]);

    const buildPath = (rows, key, scaleMax, invert = false) => {
        if (rows.length === 0) return "";
        const points = [];
        rows.forEach((d, idx) => {
            const raw = d[key];
            if (raw === null || raw === undefined || !Number.isFinite(Number(raw))) return;
            const val = Number(raw);
            const x = rows.length === 1 ? pad.left + plotW / 2 : pad.left + (idx / (rows.length - 1)) * plotW;
            let ratio = val / (scaleMax || 1);
            ratio = Math.max(0, Math.min(1, ratio));
            const y = invert ? pad.top + ratio * plotH : pad.top + (1 - ratio) * plotH;
            points.push(`${points.length === 0 ? "M" : "L"}${x.toFixed(1)},${y.toFixed(1)}`);
        });
        return points.join(" ");
    };

    const activeIdx = hoverIdx !== null && hoverIdx < normalizedSeries.length ? hoverIdx : null;
    const hoveredRow = activeIdx !== null ? normalizedSeries[activeIdx] : null;
    const prevHoveredRow = activeIdx !== null && compareEnabled ? previousSeries[activeIdx] : null;

    return (
        <div className="seo-an-card" style={{ marginBottom: 18 }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap", marginBottom: 14 }}>
                <div>
                    <h3 style={{ margin: 0, fontSize: 16, fontWeight: 700, color: "#0f172a" }}>Search Performance Trend</h3>
                    <p style={{ margin: "2px 0 0", fontSize: 12.5, color: "#64748b" }}>
                        Actual Google Search Console daily data. Click KPI cards or legend pills to toggle metrics.
                    </p>
                </div>

                <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
                    {[
                        { key: "clicks", label: "Clicks", color: METRIC_COLORS.clicks },
                        { key: "impressions", label: "Impressions", color: METRIC_COLORS.impressions },
                        { key: "ctr", label: "CTR %", color: METRIC_COLORS.ctr },
                        { key: "position", label: "Avg Position", color: METRIC_COLORS.position },
                    ].map((m) => {
                        const on = visibleMetrics[m.key];
                        return (
                            <button
                                key={m.key}
                                type="button"
                                onClick={() => onToggleMetric(m.key)}
                                className="seo-an-btn seo-an-btn--sm"
                                style={{
                                    borderColor: on ? m.color : "#e2e8f0",
                                    background: on ? `${m.color}12` : "#ffffff",
                                    color: on ? m.color : "#64748b",
                                }}
                            >
                                <span style={{ width: 8, height: 8, borderRadius: "50%", background: on ? m.color : "#cbd5e1" }} />
                                {m.label}
                            </button>
                        );
                    })}

                    <div style={{ display: "inline-flex", border: "1px solid #e2e8f0", borderRadius: 8, overflow: "hidden" }}>
                        {["daily", "weekly", "monthly"].map((g) => (
                            <button
                                key={g}
                                type="button"
                                onClick={() => onGranularityChange(g)}
                                style={{
                                    border: "none",
                                    padding: "5px 10px",
                                    fontSize: 12,
                                    fontWeight: 600,
                                    textTransform: "capitalize",
                                    cursor: "pointer",
                                    background: granularity === g ? "#2563eb" : "#ffffff",
                                    color: granularity === g ? "#ffffff" : "#64748b",
                                }}
                            >
                                {g}
                            </button>
                        ))}
                    </div>
                </div>
            </div>

            {loading && normalizedSeries.length === 0 ? (
                <div style={{ height: 240, display: "grid", placeItems: "center" }}>
                    <div className="seo-an-skeleton" style={{ width: "100%", height: 200 }} />
                </div>
            ) : normalizedSeries.length === 0 ? (
                <div style={{ height: 220, display: "grid", placeItems: "center", color: "#64748b", fontSize: 13.5, border: "1px dashed #e2e8f0", borderRadius: 10 }}>
                    No Google Search Console time-series data for this filter selection yet. Click <strong>Sync GSC</strong> to pull search data.
                </div>
            ) : (
                <div style={{ position: "relative", width: "100%", overflowX: "auto" }}>
                    <svg
                        viewBox={`0 0 ${width} ${height}`}
                        style={{ width: "100%", minWidth: 520, height: "auto", display: "block" }}
                        onMouseLeave={() => setHoverIdx(null)}
                    >
                        {/* Horizontal grid lines */}
                        {[0, 0.25, 0.5, 0.75, 1].map((t, idx) => {
                            const y = pad.top + t * plotH;
                            return (
                                <line
                                    key={idx}
                                    x1={pad.left}
                                    x2={width - pad.right}
                                    y1={y}
                                    y2={y}
                                    stroke="#f1f5f9"
                                    strokeWidth="1"
                                />
                            );
                        })}

                        {/* Left Axis labels (Clicks / Impressions) */}
                        {visibleMetrics.clicks && (
                            <>
                                <text x={pad.left - 8} y={pad.top + 4} textAnchor="end" fontSize="11" fill={METRIC_COLORS.clicks}>
                                    {Math.round(scales.clicks).toLocaleString()}
                                </text>
                                <text x={pad.left - 8} y={pad.top + plotH} textAnchor="end" fontSize="11" fill={METRIC_COLORS.clicks}>
                                    0
                                </text>
                            </>
                        )}

                        {/* Right Axis labels (Position reversed: 1 at top) */}
                        {visibleMetrics.position && (
                            <>
                                <text x={width - pad.right + 8} y={pad.top + 4} textAnchor="start" fontSize="11" fill={METRIC_COLORS.position}>
                                    #1
                                </text>
                                <text x={width - pad.right + 8} y={pad.top + plotH} textAnchor="start" fontSize="11" fill={METRIC_COLORS.position}>
                                    #{scales.positionMax}
                                </text>
                            </>
                        )}

                        {/* Previous period dashed lines */}
                        {compareEnabled && previousSeries.length > 0 && visibleMetrics.clicks && (
                            <path d={buildPath(previousSeries, "clicks", scales.clicks)} fill="none" stroke={METRIC_COLORS.clicks} strokeWidth="1.75" strokeDasharray="5 4" opacity="0.55" />
                        )}
                        {compareEnabled && previousSeries.length > 0 && visibleMetrics.impressions && (
                            <path d={buildPath(previousSeries, "impressions", scales.impressions)} fill="none" stroke={METRIC_COLORS.impressions} strokeWidth="1.75" strokeDasharray="5 4" opacity="0.55" />
                        )}
                        {compareEnabled && previousSeries.length > 0 && visibleMetrics.ctr && (
                            <path d={buildPath(previousSeries, "ctr", scales.ctr)} fill="none" stroke={METRIC_COLORS.ctr} strokeWidth="1.75" strokeDasharray="5 4" opacity="0.55" />
                        )}
                        {compareEnabled && previousSeries.length > 0 && visibleMetrics.position && (
                            <path d={buildPath(previousSeries, "position", scales.positionMax, true)} fill="none" stroke={METRIC_COLORS.position} strokeWidth="1.75" strokeDasharray="5 4" opacity="0.55" />
                        )}

                        {/* Current period lines */}
                        {visibleMetrics.impressions && (
                            <path d={buildPath(normalizedSeries, "impressions", scales.impressions)} fill="none" stroke={METRIC_COLORS.impressions} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
                        )}
                        {visibleMetrics.clicks && (
                            <path d={buildPath(normalizedSeries, "clicks", scales.clicks)} fill="none" stroke={METRIC_COLORS.clicks} strokeWidth="2.75" strokeLinecap="round" strokeLinejoin="round" />
                        )}
                        {visibleMetrics.ctr && (
                            <path d={buildPath(normalizedSeries, "ctr", scales.ctr)} fill="none" stroke={METRIC_COLORS.ctr} strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round" />
                        )}
                        {visibleMetrics.position && (
                            <path d={buildPath(normalizedSeries, "position", scales.positionMax, true)} fill="none" stroke={METRIC_COLORS.position} strokeWidth="2.25" strokeLinecap="round" strokeLinejoin="round" />
                        )}

                        {/* X-axis labels */}
                        {normalizedSeries.map((d, i) => {
                            const step = Math.max(1, Math.ceil(normalizedSeries.length / 7));
                            if (i % step !== 0 && i !== normalizedSeries.length - 1) return null;
                            const x = normalizedSeries.length === 1 ? pad.left + plotW / 2 : pad.left + (i / (normalizedSeries.length - 1)) * plotW;
                            return (
                                <text key={d.label} x={x} y={height - 12} textAnchor="middle" fontSize="11" fill="#64748b">
                                    {d.label}
                                </text>
                            );
                        })}

                        {/* Hover columns */}
                        {normalizedSeries.map((d, i) => {
                            const x = normalizedSeries.length === 1 ? pad.left + plotW / 2 : pad.left + (i / (normalizedSeries.length - 1)) * plotW;
                            const colW = Math.max(10, plotW / Math.max(1, normalizedSeries.length));
                            return (
                                <g key={`h-${i}`}>
                                    {activeIdx === i && (
                                        <line x1={x} x2={x} y1={pad.top} y2={pad.top + plotH} stroke="#cbd5e1" strokeWidth="1.5" strokeDasharray="3 3" />
                                    )}
                                    <rect
                                        x={x - colW / 2}
                                        y={pad.top}
                                        width={colW}
                                        height={plotH}
                                        fill="transparent"
                                        onMouseEnter={() => setHoverIdx(i)}
                                    />
                                </g>
                            );
                        })}
                    </svg>

                    {hoveredRow && (
                        <div
                            style={{
                                position: "absolute",
                                top: 14,
                                right: 64,
                                background: "#0f172a",
                                color: "#f8fafc",
                                borderRadius: 10,
                                padding: "10px 14px",
                                fontSize: 12,
                                boxShadow: "0 8px 24px rgba(15, 23, 42, 0.25)",
                                pointerEvents: "none",
                                minWidth: 190,
                            }}
                        >
                            <div style={{ fontWeight: 700, marginBottom: 6, color: "#e2e8f0" }}>{hoveredRow.label}</div>
                            {visibleMetrics.clicks && (
                                <div style={{ display: "flex", justifyContent: "space-between", gap: 12 }}>
                                    <span style={{ color: "#93c5fd" }}>Clicks:</span>
                                    <strong>{hoveredRow.clicks.toLocaleString()}</strong>
                                </div>
                            )}
                            {visibleMetrics.impressions && (
                                <div style={{ display: "flex", justifyContent: "space-between", gap: 12 }}>
                                    <span style={{ color: "#d8b4fe" }}>Impressions:</span>
                                    <strong>{hoveredRow.impressions.toLocaleString()}</strong>
                                </div>
                            )}
                            {visibleMetrics.ctr && (
                                <div style={{ display: "flex", justifyContent: "space-between", gap: 12 }}>
                                    <span style={{ color: "#86efac" }}>CTR:</span>
                                    <strong>{hoveredRow.ctr !== null ? `${hoveredRow.ctr.toFixed(2)}%` : "Data unavailable"}</strong>
                                </div>
                            )}
                            {visibleMetrics.position && (
                                <div style={{ display: "flex", justifyContent: "space-between", gap: 12 }}>
                                    <span style={{ color: "#fdba74" }}>Avg Position:</span>
                                    <strong>{hoveredRow.position !== null ? hoveredRow.position.toFixed(1) : "Data unavailable"}</strong>
                                </div>
                            )}
                            {prevHoveredRow && (
                                <div style={{ marginTop: 6, paddingTop: 6, borderTop: "1px solid rgba(255,255,255,0.14)", fontSize: 11, color: "#cbd5e1" }}>
                                    Prev ({prevHoveredRow.label}): {prevHoveredRow.clicks} clicks · {prevHoveredRow.impressions} impr
                                </div>
                            )}
                        </div>
                    )}
                </div>
            )}
        </div>
    );
}

export function KeywordDistributionChart({ buckets = [] }) {
    const maxCount = Math.max(1, ...buckets.map((b) => b.count || 0));
    return (
        <div className="seo-an-card">
            <div style={{ marginBottom: 12 }}>
                <h3 style={{ margin: 0, fontSize: 15, fontWeight: 700, color: "#0f172a" }}>Keyword Position Distribution</h3>
                <p style={{ margin: "3px 0 0", fontSize: 12, color: "#64748b" }}>
                    Based on Google Search Console reported average positions (not live rank-tracking).
                </p>
            </div>
            <div style={{ display: "grid", gap: 10 }}>
                {buckets.map((b) => {
                    const pct = Math.round(((b.count || 0) / maxCount) * 100);
                    return (
                        <div key={b.label} style={{ display: "grid", gridTemplateColumns: "82px 1fr 48px", alignItems: "center", gap: 10 }}>
                            <span style={{ fontSize: 12.5, fontWeight: 600, color: "#334155" }}>{b.label}</span>
                            <div style={{ height: 12, background: "#f1f5f9", borderRadius: 999, overflow: "hidden" }}>
                                <div style={{ width: `${pct}%`, height: "100%", background: b.color, borderRadius: 999, transition: "width 0.3s ease" }} />
                            </div>
                            <span style={{ fontSize: 12.5, fontWeight: 700, color: "#0f172a", textAlign: "right" }}>{b.count}</span>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}

export function DeviceDonutChart({ devices = [] }) {
    const totalClicks = devices.reduce((sum, d) => sum + Number(d.clicks || 0), 0);
    if (!devices.length || totalClicks <= 0) {
        return (
            <div className="seo-an-card" style={{ textAlign: "center", padding: "32px 20px", color: "#64748b" }}>
                <h3 style={{ margin: "0 0 6px", fontSize: 15, color: "#0f172a" }}>Clicks by Device (Donut Chart)</h3>
                <p style={{ margin: 0, fontSize: 13 }}>
                    Device-level breakdown is <strong>Data unavailable</strong> from the current <code>/seo/performance</code> API response.
                </p>
            </div>
        );
    }

    const colors = { mobile: "#2563EB", desktop: "#9333EA", tablet: "#16A34A" };
    const radius = 56;
    const circumference = 2 * Math.PI * radius;
    let offset = 0;

    return (
        <div className="seo-an-card" style={{ display: "flex", alignItems: "center", gap: 24, flexWrap: "wrap" }}>
            <svg width="150" height="150" viewBox="0 0 150 150" aria-label="Clicks by Device">
                <g transform="rotate(-90 75 75)">
                    {devices.map((d) => {
                        const frac = Number(d.clicks || 0) / totalClicks;
                        const dash = frac * circumference;
                        const el = (
                            <circle
                                key={d.device}
                                cx="75"
                                cy="75"
                                r={radius}
                                fill="none"
                                stroke={colors[String(d.device).toLowerCase()] || "#64748B"}
                                strokeWidth="20"
                                strokeDasharray={`${dash} ${circumference}`}
                                strokeDashoffset={-offset}
                            />
                        );
                        offset += dash;
                        return el;
                    })}
                </g>
                <text x="75" y="72" textAnchor="middle" fontSize="18" fontWeight="700" fill="#0f172a">
                    {totalClicks.toLocaleString()}
                </text>
                <text x="75" y="89" textAnchor="middle" fontSize="11" fill="#64748b">
                    Total Clicks
                </text>
            </svg>
            <div style={{ display: "grid", gap: 8 }}>
                <div style={{ fontSize: 13, fontWeight: 700, color: "#0f172a" }}>Metric: Share of Organic Clicks</div>
                {devices.map((d) => {
                    const pct = ((Number(d.clicks || 0) / totalClicks) * 100).toFixed(1);
                    return (
                        <div key={d.device} style={{ display: "flex", alignItems: "center", gap: 8, fontSize: 13 }}>
                            <span style={{ width: 10, height: 10, borderRadius: "50%", background: colors[String(d.device).toLowerCase()] || "#64748B" }} />
                            <span style={{ textTransform: "capitalize", fontWeight: 600 }}>{d.device}:</span>
                            <span>{pct}% ({Number(d.clicks || 0).toLocaleString()})</span>
                        </div>
                    );
                })}
            </div>
        </div>
    );
}
