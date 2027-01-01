"use client";

import { useState } from "react";
import SeoWorkspaceShell from "../../../components/seo/SeoWorkspaceShell";
import { seoService } from "../../../services/seo.service";
import { useToast } from "../../../context/ToastContext";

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
                <div className="seo-kpi-grid">
                    <div className="seo-card"><div className="seo-kpi-label">Lab Performance</div><div className="seo-kpi-value">{result.labData?.performanceScore}/100</div></div>
                    <div className="seo-card"><div className="seo-kpi-label">Lab SEO Score</div><div className="seo-kpi-value">{result.labData?.seoScore}/100</div></div>
                    <div className="seo-card"><div className="seo-kpi-label">LCP (Lab)</div><div className="seo-kpi-value">{result.labData?.lcp || "—"}</div></div>
                    <div className="seo-card"><div className="seo-kpi-label">CLS (Lab)</div><div className="seo-kpi-value">{result.labData?.cls || "—"}</div></div>
                    <div className="seo-card"><div className="seo-kpi-label">Field INP</div><div className="seo-kpi-value">{result.fieldData?.inpCategory || "Unavailable"}</div></div>
                </div>
            )}
        </SeoWorkspaceShell>
    );
}
