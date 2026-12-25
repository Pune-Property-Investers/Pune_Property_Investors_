"use client";

import { useEffect } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { usePublicData } from "../../hooks/usePublicData";
import Link from "next/link";
import { fetchPublishedSeo } from "../../lib/seoResolver";

/**
 * Renders published SEO content sections, FAQs, approved internal links,
 * and JSON-LD structured data, and syncs head metadata on client navigation.
 * Never renders draft SEO data.
 */
export function RouteSeo() {
    const path = usePathname()?.replace(/\/+$/, "") || "/";
    const params = useSearchParams();
    if (/^\/(admin|seo|property|properties\/[^/]+|insights\/.+)(\/|$)/.test(path)) return null;
    const key = path === "/buy" ? "locality" : path === "/projects" ? "developer" : null;
    const query = key && params.get(key) ? "?" + key + "=" + encodeURIComponent(params.get(key)) : "";
    return <PublishedSeoRenderer urlPath={path + query} />;
}

export default function PublishedSeoRenderer({ urlPath, record = null }) {
    const { data: seo } = usePublicData(fetchPublishedSeo, urlPath, "seo,articles,properties");
    useEffect(() => {
        const meta = seo?.metadata ?? {};
        const undo = [];
        function sync(selector, tag, attrs, key, value) {
            if (value == null) return;
            let el = document.head.querySelector(selector);
            const created = !el;
            if (!el) {
                el = document.createElement(tag);
                for (const [attr, val] of Object.entries(attrs)) el.setAttribute(attr, val);
                document.head.appendChild(el);
            }
            const before = el.getAttribute(key);
            el.setAttribute(key, value);
            undo.push(() => {
                if (el.getAttribute(key) !== String(value)) return;
                if (created) el.remove();
                else if (before === null) el.removeAttribute(key);
                else el.setAttribute(key, before);
            });
        }
        const previous = document.title;
        const title = meta.metaTitle ?? record?.title;
        if (title != null) document.title = title;
        const description = meta.metaDescription ?? record?.description ?? record?.excerpt;
        sync('meta[name="description"]', "meta", { name: "description" }, "content", description);
        sync('link[rel="canonical"]', "link", { rel: "canonical" }, "href", meta.canonicalUrl || (record ? urlPath : null));
        for (const [name, value] of Object.entries({
            "og:title": meta.ogTitle ?? title, "og:description": meta.ogDescription ?? description,
            "og:image": meta.ogImage ?? record?.image,
        })) sync('meta[property="' + name + '"]', "meta", { property: name }, "content", value);
        if (seo) sync('meta[name="robots"]', "meta", { name: "robots" }, "content",
            [seo.indexability === "noindex" ? "noindex" : "index", seo.followDirective === "nofollow" ? "nofollow" : "follow"].join(", "));
        return () => {
            if (document.title === title) document.title = previous;
            undo.forEach(restore => restore());
        };
    }, [seo, record, urlPath]);

    if (!seo && !record) return null;

    const sections = seo?.sections && typeof seo.sections === "object"
        ? Object.entries(seo.sections).filter(([, val]) => typeof val === "string" && val.trim().length > 0)
        : [];
    const faqs = Array.isArray(seo?.faqs) ? seo.faqs : [];
    const links = Array.isArray(seo?.internalLinks) ? seo.internalLinks : [];
    const jsonLd = Array.isArray(seo?.jsonLd) ? [...seo.jsonLd] : [];
    if (record && !jsonLd.length) {
        const article = urlPath.startsWith("/insights/");
        const schema = {
            "@context": "https://schema.org",
            "@type": article ? "BlogPosting" : "RealEstateListing",
            [article ? "headline" : "name"]: record.title,
            description: record.description ?? record.excerpt,
            image: record.image || undefined,
            datePublished: article ? record.publishDate || undefined : undefined,
            url: urlPath,
        };
        jsonLd.push(schema);
    }

    if (sections.length === 0 && faqs.length === 0 && links.length === 0 && jsonLd.length === 0) {
        return null;
    }

    return (
        <>
            {jsonLd.map((schemaObj, idx) => (
                <script
                    key={`seo-ld-${idx}`}
                    type="application/ld+json"
                    dangerouslySetInnerHTML={{ __html: JSON.stringify(schemaObj).replace(/</g, "\\u003c") }}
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
