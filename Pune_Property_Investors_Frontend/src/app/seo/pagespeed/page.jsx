"use client";

import { useState } from "react";
import SeoWorkspaceShell from "../../../components/seo/SeoWorkspaceShell";
import { seoService } from "../../../services/seo.service";
import { useToast } from "../../../context/ToastContext";

function getScoreTheme(score) {
    const val = Number(score);
    if (!Number.isFinite(val)) {
        return {
            stroke: "#64748b",
            track: "rgba(100, 116, 139, 0.2)",
            text: "#94a3b8",
            pillBg: "rgba(100, 116, 139, 0.16)",
            label: "Unavailable",
        };
    }
    if (val >= 90) {
        return {
            stroke: "#18c964",
            track: "rgba(24, 201, 100, 0.18)",
            text: "#18c964",
            pillBg: "rgba(24, 201, 100, 0.15)",
            label: "Good",
        };
    }
    if (val >= 50) {
        return {
            stroke: "#f5a524",
            track: "rgba(245, 165, 36, 0.18)",
            text: "#f5a524",
            pillBg: "rgba(245, 165, 36, 0.16)",
            label: "Needs improvement",
        };
    }
    return {
        stroke: "#f31260",
        track: "rgba(243, 18, 96, 0.18)",
        text: "#f31260",
        pillBg: "rgba(243, 18, 96, 0.16)",
        label: "Poor",
    };
}

function ScoreGaugeCard({ label, score }) {
    const num = Number.isFinite(Number(score)) ? Math.max(0, Math.min(100, Number(score))) : 0;
    const theme = getScoreTheme(score);
    const radius = 42;
    const circumference = 2 * Math.PI * radius;
    const dashOffset = circumference * (1 - num / 100);

    return (
        <div
            style={{
                background: "#16181d",
                border: "1px solid rgba(255, 255, 255, 0.08)",
                borderRadius: 14,
                padding: "22px 16px",
                display: "flex",
                flexDirection: "column",
                alignItems: "center",
                justifyContent: "center",
                gap: 12,
            }}
        >
            <div style={{ position: "relative", width: 104, height: 104 }}>
                <svg width="104" height="104" viewBox="0 0 104 104" style={{ transform: "rotate(-90deg)" }}>
                    <circle
                        cx="52"
                        cy="52"
                        r={radius}
                        fill="none"
                        stroke={theme.track}
                        strokeWidth="8"
                    />
                    <circle
                        cx="52"
                        cy="52"
                        r={radius}
                        fill="none"
                        stroke={theme.stroke}
                        strokeWidth="8"
                        strokeLinecap="round"
                        strokeDasharray={circumference}
                        strokeDashoffset={dashOffset}
                        style={{ transition: "stroke-dashoffset 0.6s ease" }}
                    />
                </svg>
                <div
                    style={{
                        position: "absolute",
                        inset: 0,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontSize: 28,
                        fontWeight: 700,
                        color: theme.text,
                    }}
                >
                    {Number.isFinite(Number(score)) ? num : "—"}
                </div>
            </div>

            <div style={{ fontSize: 15, fontWeight: 600, color: "#f8fafc", textAlign: "center" }}>
                {label}
            </div>

            <span
                style={{
                    fontSize: 12,
                    fontWeight: 600,
                    color: theme.text,
                    background: theme.pillBg,
                    padding: "4px 12px",
                    borderRadius: 999,
                }}
            >
                {theme.label}
            </span>
        </div>
    );
}

function getVitalStatus(metric, value) {
    if (!value || value === "Unavailable") return { rating: "Unavailable", color: "#94a3b8" };
    if (metric === "inp") {
        const upper = String(value).toUpperCase();
        if (upper === "FAST") return { rating: "Good", color: "#18c964" };
        if (upper === "AVERAGE") return { rating: "Needs improvement", color: "#f5a524" };
        return { rating: "Poor", color: "#f31260" };
    }
    const num = parseFloat(String(value).replace(/[^0-9.]/g, ""));
    if (!Number.isFinite(num)) return { rating: "Measured", color: "#18c964" };
    if (metric === "cls") {
        if (num <= 0.1) return { rating: "Excellent", color: "#18c964" };
        if (num <= 0.25) return { rating: "Needs improvement", color: "#f5a524" };
        return { rating: "Poor", color: "#f31260" };
    }
    if (metric === "lcp") {
        const sec = String(value).includes("ms") ? num / 1000 : num;
        if (sec <= 2.5) return { rating: "Excellent", color: "#18c964" };
        if (sec <= 4.0) return { rating: "Needs improvement", color: "#f5a524" };
        return { rating: "Poor", color: "#f31260" };
    }
    if (metric === "fcp") {
        const sec = String(value).includes("ms") ? num / 1000 : num;
        if (sec <= 1.8) return { rating: "Excellent", color: "#18c964" };
        if (sec <= 3.0) return { rating: "Needs improvement", color: "#f5a524" };
        return { rating: "Poor", color: "#f31260" };
    }
    if (metric === "tbt") {
        const ms = String(value).includes("s") && !String(value).includes("ms") ? num * 1000 : num;
        if (ms <= 200) return { rating: "Excellent", color: "#18c964" };
        if (ms <= 600) return { rating: "Needs improvement", color: "#f5a524" };
        return { rating: "Poor", color: "#f31260" };
    }
    if (metric === "ttfb") {
        const ms = String(value).includes("s") && !String(value).includes("ms") ? num * 1000 : num;
        if (ms <= 800) return { rating: "Excellent", color: "#18c964" };
        if (ms <= 1800) return { rating: "Needs improvement", color: "#f5a524" };
        return { rating: "Poor", color: "#f31260" };
    }
    return { rating: "Good", color: "#18c964" };
}

export default function SeoPageSpeedPage() {
    const { showToast } = useToast();
    const [url, setUrl] = useState("https://punepropertyinvestor.com/");
    const [strategy, setStrategy] = useState("mobile");
    const [loading, setLoading] = useState(false);
    const [result, setResult] = useState(null);
    const [errorMsg, setErrorMsg] = useState("");

    const handleCheck = async (e) => {
        e.preventDefault();
        setLoading(true);
        setErrorMsg("");
        try {
            const res = await seoService.runPageSpeed({ url, strategy });
            setResult(res);
            if (!res.connected) showToast(res.message, "warning");
        } catch (err) {
            const msg = err.message || "PageSpeed check failed";
            setErrorMsg(msg);
            showToast(msg, "error");
        } finally {
            setLoading(false);
        }
    };

    const vitalRows = result?.connected
        ? [
              { title: "Largest Contentful Paint", value: result.labData?.lcp || "—", key: "lcp" },
              { title: "First Contentful Paint", value: result.labData?.fcp || "—", key: "fcp" },
              { title: "Total Blocking Time", value: result.labData?.tbt || "—", key: "tbt" },
              { title: "Cumulative Layout Shift", value: result.labData?.cls ?? "—", key: "cls" },
              { title: "Server Response Time (TTFB)", value: result.labData?.ttfb || "—", key: "ttfb" },
              { title: "Interaction to Next Paint", value: result.fieldData?.inpCategory || "Unavailable", key: "inp" },
          ]
        : [];

    return (
        <SeoWorkspaceShell>
            <div className="seo-page-header">
                <div>
                    <h1 className="seo-page-title">PageSpeed &amp; Core Web Vitals Monitor</h1>
                    <p className="seo-page-subtitle">Measure live Lighthouse lab metrics and CrUX field data (LCP, INP, CLS) via PageSpeed Insights API.</p>
                </div>
            </div>

            <form className="seo-card" style={{ marginBottom: 18, display: "flex", gap: 10, flexWrap: "wrap" }} onSubmit={handleCheck}>
                <input className="seo-input" style={{ flex: 2, minWidth: 260 }} value={url} onChange={(e) => setUrl(e.target.value)} required />
                <select className="seo-select" style={{ width: 140 }} value={strategy} onChange={(e) => setStrategy(e.target.value)}>
                    <option value="mobile">Mobile</option>
                    <option value="desktop">Desktop</option>
                </select>
                <button type="submit" className="seo-btn seo-btn--primary" disabled={loading}>
                    {loading ? "Running..." : "Run PageSpeed Check"}
                </button>
            </form>

            {errorMsg && (
                <div className="seo-card" style={{ borderColor: "#fecaca", background: "#fef2f2", color: "#b91c1c", marginBottom: 16 }}>
                    <strong>PageSpeed Check Error:</strong> {errorMsg}
                </div>
            )}

            {result && !result.connected && (
                <div className="seo-card" style={{ borderColor: "#fde68a", background: "#fffbeb" }}>
                    <strong>Connection Required:</strong> {result.message}
                </div>
            )}

            {result?.connected && (
                <div
                    style={{
                        background: "#0b0d11",
                        border: "1px solid rgba(255, 255, 255, 0.08)",
                        borderRadius: 18,
                        padding: 20,
                        color: "#f8fafc",
                    }}
                >
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 16, flexWrap: "wrap", gap: 10 }}>
                        <div style={{ fontSize: 13, color: "#94a3b8" }}>
                            Audit Report for <strong style={{ color: "#f8fafc" }}>{result.url}</strong> ·{" "}
                            <span style={{ textTransform: "capitalize" }}>{result.strategy}</span>
                        </div>
                        <button
                            type="button"
                            onClick={() => window.print()}
                            style={{
                                background: "#1e293b",
                                color: "#f8fafc",
                                border: "1px solid rgba(255, 255, 255, 0.14)",
                                borderRadius: 8,
                                padding: "7px 14px",
                                fontSize: 12.5,
                                fontWeight: 600,
                                cursor: "pointer",
                            }}
                        >
                            Download / Print PDF Report
                        </button>
                    </div>

                    {/* 4 Circular Gauge Cards */}
                    <div
                        style={{
                            display: "grid",
                            gridTemplateColumns: "repeat(auto-fit, minmax(190px, 1fr))",
                            gap: 14,
                            marginBottom: 16,
                        }}
                    >
                        <ScoreGaugeCard label="Performance" score={result.labData?.performanceScore} />
                        <ScoreGaugeCard label="SEO" score={result.labData?.seoScore} />
                        <ScoreGaugeCard label="Accessibility" score={result.labData?.accessibilityScore} />
                        <ScoreGaugeCard label="Best Practices" score={result.labData?.bestPracticesScore} />
                    </div>

                    {/* Core Web Vitals & Timing Rows Card */}
                    <div
                        style={{
                            background: "#16181d",
                            border: "1px solid rgba(255, 255, 255, 0.08)",
                            borderRadius: 14,
                            padding: "8px 20px",
                            marginBottom: 16,
                        }}
                    >
                        {vitalRows.map((row, idx) => {
                            const status = getVitalStatus(row.key, row.value);
                            return (
                                <div
                                    key={row.key}
                                    style={{
                                        display: "flex",
                                        alignItems: "center",
                                        justifyContent: "space-between",
                                        gap: 16,
                                        padding: "14px 0",
                                        borderBottom:
                                            idx < vitalRows.length - 1
                                                ? "1px solid rgba(255, 255, 255, 0.06)"
                                                : "none",
                                    }}
                                >
                                    <div>
                                        <div style={{ fontSize: 15, fontWeight: 600, color: "#f8fafc" }}>
                                            {row.title}
                                        </div>
                                        <div style={{ fontSize: 13, color: "#94a3b8", marginTop: 2 }}>
                                            {status.rating}
                                        </div>
                                    </div>
                                    <div style={{ fontSize: 20, fontWeight: 700, color: status.color, whiteSpace: "nowrap" }}>
                                        {row.value}
                                    </div>
                                </div>
                            );
                        })}
                    </div>

                    {/* Failed SEO Audits & Performance Suggestions */}
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(300px, 1fr))", gap: 14 }}>
                        <div
                            style={{
                                background: "#16181d",
                                border: "1px solid rgba(255, 255, 255, 0.08)",
                                borderRadius: 14,
                                padding: 18,
                            }}
                        >
                            <h3 style={{ margin: "0 0 12px", fontSize: 15, color: "#f8fafc" }}>
                                Failed SEO Audits ({(result.failedSeoAudits || []).length})
                            </h3>
                            {(result.failedSeoAudits || []).length === 0 ? (
                                <div style={{ color: "#18c964", fontSize: 13 }}>All Lighthouse SEO audits passed.</div>
                            ) : (
                                <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                                    {result.failedSeoAudits.map((item) => (
                                        <div
                                            key={item.id}
                                            style={{
                                                paddingBottom: 10,
                                                borderBottom: "1px solid rgba(255, 255, 255, 0.06)",
                                            }}
                                        >
                                            <div style={{ fontWeight: 600, fontSize: 13.5, color: "#f5a524" }}>
                                                {item.title} {item.displayValue ? `(${item.displayValue})` : ""}
                                            </div>
                                            {item.description && (
                                                <div style={{ fontSize: 12.5, color: "#94a3b8", marginTop: 4, lineHeight: 1.45 }}>
                                                    {item.description}
                                                </div>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>

                        <div
                            style={{
                                background: "#16181d",
                                border: "1px solid rgba(255, 255, 255, 0.08)",
                                borderRadius: 14,
                                padding: 18,
                            }}
                        >
                            <h3 style={{ margin: "0 0 12px", fontSize: 15, color: "#f8fafc" }}>
                                Performance Optimization Suggestions ({(result.performanceOpportunities || []).length})
                            </h3>
                            {(result.performanceOpportunities || []).length === 0 ? (
                                <div style={{ color: "#18c964", fontSize: 13 }}>No major performance bottlenecks detected.</div>
                            ) : (
                                <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                                    {result.performanceOpportunities.map((item) => (
                                        <div
                                            key={item.id}
                                            style={{
                                                paddingBottom: 10,
                                                borderBottom: "1px solid rgba(255, 255, 255, 0.06)",
                                            }}
                                        >
                                            <div style={{ display: "flex", justifyContent: "space-between", gap: 8, alignItems: "baseline" }}>
                                                <span style={{ fontWeight: 600, fontSize: 13.5, color: "#f8fafc" }}>{item.title}</span>
                                                <span style={{ fontSize: 12, fontWeight: 600, color: "#f5a524", whiteSpace: "nowrap" }}>
                                                    {item.savingsMs > 0 ? `Save ~${item.savingsMs} ms` : item.savingsKb > 0 ? `Save ~${item.savingsKb} KB` : item.displayValue || ""}
                                                </span>
                                            </div>
                                            {item.description && (
                                                <div style={{ fontSize: 12.5, color: "#94a3b8", marginTop: 4, lineHeight: 1.45 }}>
                                                    {item.description}
                                                </div>
                                            )}
                                        </div>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </SeoWorkspaceShell>
    );
}
