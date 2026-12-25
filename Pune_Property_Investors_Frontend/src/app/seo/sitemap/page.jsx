"use client";

import { useEffect, useState } from "react";
import SeoWorkspaceShell from "../../../components/seo/SeoWorkspaceShell";
import { seoService } from "../../../services/seo.service";
import { useSeoAuth } from "../../../context/SeoAuthContext";
import { useToast } from "../../../context/ToastContext";
import { getApiBaseUrl } from "../../../services/api";

export default function SeoSitemapPage() {
    const { hasPermission } = useSeoAuth();
    const { showToast } = useToast();
    const [robotsTxt, setRobotsTxt] = useState("");
    const apiBase = getApiBaseUrl();

    useEffect(() => {
        seoService.getSettings()
            .then((s) => setRobotsTxt(s?.robots_txt?.content || ""))
            .catch(error => showToast(error.message || "Unable to load SEO settings", "error"));
    }, []);

    const saveRobots = async (e) => {
        e.preventDefault();
        try {
            await seoService.saveSettings("robots_txt", { content: robotsTxt });
            showToast("robots.txt updated", "success");
        } catch (err) {
            showToast(err.message || "Only Super Admin / Admin can update robots.txt", "error");
        }
    };

    const sitemaps = [
        { label: "Master Sitemap Index", path: "/seo/sitemap.xml" },
        { label: "Properties Sitemap", path: "/seo/sitemaps/properties.xml" },
        { label: "Locations Sitemap", path: "/seo/sitemaps/locations.xml" },
        { label: "Categories Sitemap", path: "/seo/sitemaps/categories.xml" },
        { label: "Developers Sitemap", path: "/seo/sitemaps/developers.xml" },
        { label: "Blogs Sitemap", path: "/seo/sitemaps/blogs.xml" },
        { label: "Static Pages Sitemap", path: "/seo/sitemaps/static.xml" },
    ];

    return (
        <SeoWorkspaceShell>
            <div className="seo-page-header">
                <div>
                    <h1 className="seo-page-title">Sitemap &amp; Robots.txt Manager</h1>
                    <p className="seo-page-subtitle">Dynamic XML sitemaps exclude drafts, redirects, private pages, and noindex URLs automatically.</p>
                </div>
            </div>

            <div className="seo-card" style={{ marginBottom: 18 }}>
                <h3 style={{ marginTop: 0 }}>Dynamic XML Sitemaps</h3>
                <div style={{ display: "grid", gap: 8 }}>
                    {sitemaps.map((s) => (
                        <div key={s.path} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", padding: "8px 12px", border: "1px solid #e2e8f0", borderRadius: 8 }}>
                            <span><strong>{s.label}</strong></span>
                            <a href={`${apiBase}${s.path}`} target="_blank" rel="noreferrer" style={{ color: "#2563eb", fontSize: 13 }}>
                                {apiBase}{s.path}
                            </a>
                        </div>
                    ))}
                </div>
            </div>

            <form className="seo-card" onSubmit={saveRobots}>
                <h3 style={{ marginTop: 0 }}>robots.txt Editor (Super Admin Protected)</h3>
                <textarea
                    className="seo-textarea"
                    rows={6}
                    style={{ fontFamily: "monospace", marginBottom: 12 }}
                    value={robotsTxt}
                    disabled={!hasPermission("seo.robots.manage")}
                    onChange={(e) => setRobotsTxt(e.target.value)}
                />
                {hasPermission("seo.robots.manage") && (
                    <button type="submit" className="seo-btn seo-btn--primary">Save robots.txt</button>
                )}
            </form>
        </SeoWorkspaceShell>
    );
}
