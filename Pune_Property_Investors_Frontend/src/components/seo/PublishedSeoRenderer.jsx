"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { fetchPublishedSeo } from "../../lib/seoResolver";

/**
 * Renders published SEO content sections, FAQs, approved internal links,
 * and JSON-LD structured data, and syncs head metadata on client navigation.
 * Never renders draft SEO data.
 */
export default function PublishedSeoRenderer({ urlPath, initialSeo = null }) {
    const [seo, setSeo] = useState(initialSeo);

    useEffect(() => {
        let mounted = true;
        if (!urlPath) return undefined;
        fetchPublishedSeo(urlPath).then((data) => {
            if (mounted && data) {
                setSeo(data);
                const m = data.metadata || {};
                if (m.metaTitle && typeof document !== "undefined") {
                    document.title = m.metaTitle;
                }
                if (m.metaDescription && typeof document !== "undefined") {
                    let metaDesc = document.querySelector('meta[name="description"]');
                    if (!metaDesc) {
                        metaDesc = document.createElement("meta");
                        metaDesc.setAttribute("name", "description");
                        document.head.appendChild(metaDesc);
                    }
                    metaDesc.setAttribute("content", m.metaDescription);
                }
            }
        });
        return () => {
            mounted = false;
        };
    }, [urlPath]);

    if (!seo) return null;

    const sections = seo.sections && typeof seo.sections === "object"
        ? Object.entries(seo.sections).filter(([, val]) => typeof val === "string" && val.trim().length > 0)
        : [];
    const faqs = Array.isArray(seo.faqs) ? seo.faqs : [];
    const links = Array.isArray(seo.internalLinks) ? seo.internalLinks : [];
    const jsonLd = Array.isArray(seo.jsonLd) ? seo.jsonLd : [];

    if (sections.length === 0 && faqs.length === 0 && links.length === 0 && jsonLd.length === 0) {
        return null;
    }

    return (
        <>
            {jsonLd.map((schemaObj, idx) => (
                <script
                    key={`seo-ld-${idx}`}
                    type="application/ld+json"
                    dangerouslySetInnerHTML={{ __html: JSON.stringify(schemaObj) }}
                />
            ))}

            {(sections.length > 0 || faqs.length > 0 || links.length > 0) && (
                <section
                    aria-label="Property & Market SEO Details"
                    style={{
                        maxWidth: 1200,
                        margin: "0 auto",
                        padding: "28px 20px 44px",
                        borderTop: "1px solid #e2e8f0",
                        color: "#334155",
                    }}
                >
                    {sections.map(([key, html]) => (
                        <div
                            key={key}
                            style={{ marginBottom: 18, lineHeight: 1.75, fontSize: 14.5 }}
                            dangerouslySetInnerHTML={{ __html: html }}
                        />
                    ))}

                    {faqs.length > 0 && (
                        <div style={{ marginTop: 22 }}>
                            <h2 style={{ fontSize: 20, fontWeight: 700, color: "#0f172a", marginBottom: 12 }}>
                                Frequently Asked Questions
                            </h2>
                            <div style={{ display: "grid", gap: 10 }}>
                                {faqs.map((f, i) => (
                                    <details key={i} style={{ padding: "12px 14px", border: "1px solid #e2e8f0", borderRadius: 8, background: "#fff" }}>
                                        <summary style={{ fontWeight: 600, cursor: "pointer", color: "#0f172a" }}>{f.question}</summary>
                                        <p style={{ margin: "8px 0 0", fontSize: 14, lineHeight: 1.65 }}>{f.answer}</p>
                                    </details>
                                ))}
                            </div>
                        </div>
                    )}

                    {links.length > 0 && (
                        <nav aria-label="Related Real Estate Links" style={{ marginTop: 20, display: "flex", flexWrap: "wrap", gap: 10 }}>
                            {links.map((l, i) => (
                                <Link
                                    key={i}
                                    href={l.target_url}
                                    style={{
                                        padding: "6px 12px",
                                        borderRadius: 999,
                                        border: "1px solid #cbd5e1",
                                        fontSize: 13,
                                        color: "#0f172a",
                                        textDecoration: "none",
                                    }}
                                >
                                    {l.anchor_text}
                                </Link>
                            ))}
                        </nav>
                    )}
                </section>
            )}
        </>
    );
}
