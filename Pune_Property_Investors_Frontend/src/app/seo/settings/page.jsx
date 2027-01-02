"use client";

import { useEffect, useState } from "react";
import SeoWorkspaceShell from "../../../components/seo/SeoWorkspaceShell";
import { seoService } from "../../../services/seo.service";
import { useSeoAuth } from "../../../context/SeoAuthContext";
import { useToast } from "../../../context/ToastContext";

export default function SeoSettingsPage() {
    const { hasPermission } = useSeoAuth();
    const { showToast } = useToast();

    const [integrations, setIntegrations] = useState([]);
    const [gscForm, setGscForm] = useState({ siteUrl: "", clientEmail: "", privateKey: "" });
    const [ga4Form, setGa4Form] = useState({ propertyId: "", clientEmail: "", privateKey: "" });
    const [psiKey, setPsiKey] = useState("");
    const [pwForm, setPwForm] = useState({ currentPassword: "", newPassword: "" });

    async function load() {
        try {
            const list = await seoService.listIntegrations();
            const arr = Array.isArray(list) ? list : [];
            setIntegrations(arr);
            const gscCfg = arr.find((i) => i.provider === "gsc")?.config;
            if (gscCfg) {
                setGscForm((prev) => ({
                    ...prev,
                    siteUrl: prev.siteUrl || gscCfg.siteUrl || "",
                    clientEmail: prev.clientEmail || gscCfg.clientEmail || "",
                }));
            }
        } catch { /* ignore */ }
    }

    const handleGscJsonUpload = async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        try {
            const text = await file.text();
            const parsed = JSON.parse(text);
            if (!parsed?.client_email || !parsed?.private_key) {
                showToast("Selected JSON file does not contain client_email and private_key.", "error");
                return;
            }
            setGscForm((f) => ({
                ...f,
                clientEmail: parsed.client_email,
                privateKey: parsed.private_key,
            }));
            showToast("Loaded Service Account email & private key from JSON. Click Save GSC Credentials.", "success");
        } catch {
            showToast("Invalid JSON file.", "error");
        } finally {
            e.target.value = "";
        }
    };

    useEffect(() => { load(); }, []);

    const saveProvider = async (provider, payload) => {
        try {
            await seoService.updateIntegration(provider, payload);
            showToast(`${provider.toUpperCase()} configuration saved`, "success");
            load();
        } catch (err) {
            showToast(err.message || "Failed to save integration", "error");
        }
    };

    const handleChangePassword = async (e) => {
        e.preventDefault();
        try {
            await seoService.changePassword(pwForm);
            showToast("Password changed. Please sign in again.", "success");
            setPwForm({ currentPassword: "", newPassword: "" });
        } catch (err) {
            showToast(err.message || "Password change failed", "error");
        }
    };

    return (
        <SeoWorkspaceShell>
            <div className="seo-page-header">
                <div>
                    <h1 className="seo-page-title">SEO Settings &amp; Integrations</h1>
                    <p className="seo-page-subtitle">Configure Google Search Console, Google Analytics 4, PageSpeed Insights, and account security.</p>
                </div>
            </div>

            {hasPermission("seo.integrations.manage") && (
                <div style={{ display: "grid", gap: 18, marginBottom: 22 }}>
                    <div className="seo-card">
                        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 10 }}>
                            <h3 style={{ margin: 0 }}>Google Search Console</h3>
                            <span className={`seo-badge ${integrations.find((i) => i.provider === "gsc")?.isConnected ? "seo-badge--success" : "seo-badge--warning"}`}>
                                {integrations.find((i) => i.provider === "gsc")?.isConnected
                                    ? integrations.find((i) => i.provider === "gsc")?.authMode === "oauth2"
                                        ? "Connected (OAuth 2.0)"
                                        : "Connected"
                                    : "Not Connected"}
                            </span>
                        </div>
                        {integrations.find((i) => i.provider === "gsc")?.authMode === "oauth2" && (
                            <div style={{ fontSize: 13, color: "#166534", background: "#f0fdf4", border: "1px solid #bbf7d0", borderRadius: 8, padding: "8px 12px", marginBottom: 10 }}>
                                Authenticated via server-side OAuth 2.0 environment variables for <strong>{integrations.find((i) => i.provider === "gsc")?.config?.siteUrl}</strong>.
                            </div>
                        )}
                        <div style={{ display: "grid", gap: 10 }}>
                            <input className="seo-input" placeholder="Verified Site URL (e.g., https://punepropertyinvestor.com/)" value={gscForm.siteUrl} onChange={(e) => setGscForm((f) => ({ ...f, siteUrl: e.target.value }))} />
                            <div>
                                <label style={{ display: "block", fontSize: 12, color: "#64748b", marginBottom: 4 }}>
                                    Upload Google Service Account JSON key file (recommended — auto-fills email &amp; private key):
                                </label>
                                <input type="file" accept=".json,application/json" onChange={handleGscJsonUpload} className="seo-input" style={{ padding: "6px 10px" }} />
                            </div>
                            <input className="seo-input" placeholder="Service Account Client Email" value={gscForm.clientEmail} onChange={(e) => setGscForm((f) => ({ ...f, clientEmail: e.target.value }))} />
                            <textarea className="seo-textarea" rows={3} placeholder="Service Account Private Key (-----BEGIN PRIVATE KEY----- ... -----END PRIVATE KEY-----)" value={gscForm.privateKey} onChange={(e) => setGscForm((f) => ({ ...f, privateKey: e.target.value }))} />
                            <button type="button" className="seo-btn seo-btn--primary" style={{ justifySelf: "start" }} onClick={() => saveProvider("gsc", gscForm)}>Save GSC Credentials</button>
                        </div>
                    </div>

                    <div className="seo-card">
                        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 10 }}>
                            <h3 style={{ margin: 0 }}>Google Analytics 4</h3>
                            <span className={`seo-badge ${integrations.find((i) => i.provider === "ga4")?.isConnected ? "seo-badge--success" : "seo-badge--warning"}`}>
                                {integrations.find((i) => i.provider === "ga4")?.isConnected ? "Connected" : "Not Connected"}
                            </span>
                        </div>
                        <div style={{ display: "grid", gap: 10 }}>
                            <input className="seo-input" placeholder="GA4 Property ID (numeric)" value={ga4Form.propertyId} onChange={(e) => setGa4Form((f) => ({ ...f, propertyId: e.target.value }))} />
                            <input className="seo-input" placeholder="Service Account Client Email" value={ga4Form.clientEmail} onChange={(e) => setGa4Form((f) => ({ ...f, clientEmail: e.target.value }))} />
                            <textarea className="seo-textarea" rows={3} placeholder="Service Account Private Key (stored server-side only)" value={ga4Form.privateKey} onChange={(e) => setGa4Form((f) => ({ ...f, privateKey: e.target.value }))} />
                            <button type="button" className="seo-btn seo-btn--primary" style={{ justifySelf: "start" }} onClick={() => saveProvider("ga4", ga4Form)}>Save GA4 Credentials</button>
                        </div>
                    </div>

                    <div className="seo-card">
                        <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 10 }}>
                            <h3 style={{ margin: 0 }}>PageSpeed Insights API</h3>
                            <span className={`seo-badge ${integrations.find((i) => i.provider === "pagespeed")?.isConnected ? "seo-badge--success" : "seo-badge--warning"}`}>
                                {integrations.find((i) => i.provider === "pagespeed")?.isConnected ? "Connected" : "Not Connected"}
                            </span>
                        </div>
                        <div style={{ display: "flex", gap: 10 }}>
                            <input className="seo-input" type="password" placeholder="Google PageSpeed Insights API Key" value={psiKey} onChange={(e) => setPsiKey(e.target.value)} />
                            <button type="button" className="seo-btn seo-btn--primary" onClick={() => saveProvider("pagespeed", { apiKey: psiKey })}>Save Key</button>
                        </div>
                    </div>
                </div>
            )}

            <form className="seo-card" onSubmit={handleChangePassword}>
                <h3 style={{ marginTop: 0 }}>Change My Password</h3>
                <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr auto", gap: 10 }}>
                    <input type="password" className="seo-input" placeholder="Current password" value={pwForm.currentPassword} onChange={(e) => setPwForm((f) => ({ ...f, currentPassword: e.target.value }))} required />
                    <input type="password" className="seo-input" placeholder="New password (min 8 chars)" minLength={8} value={pwForm.newPassword} onChange={(e) => setPwForm((f) => ({ ...f, newPassword: e.target.value }))} required />
                    <button type="submit" className="seo-btn seo-btn--outline">Update Password</button>
                </div>
            </form>
        </SeoWorkspaceShell>
    );
}
