import { query, isDBConnected } from "../config/db.js";

const STATIC_PUBLIC_PAGES = [
    { resource_type: "static", resource_id: "home", url_path: "/", title: "Homepage | Pune Property Investors" },
    { resource_type: "static", resource_id: "buy", url_path: "/buy", title: "Buy Properties in Pune" },
    { resource_type: "category", resource_id: "commercial", url_path: "/commercial", title: "Commercial Properties in Pune" },
    { resource_type: "category", resource_id: "plots", url_path: "/plots", title: "Plots & Land in Pune" },
    { resource_type: "category", resource_id: "new-launches", url_path: "/new-launches", title: "New Launch Projects in Pune" },
    { resource_type: "category", resource_id: "investment", url_path: "/investment", title: "Investment Properties in Pune" },
    { resource_type: "static", resource_id: "projects", url_path: "/projects", title: "Projects in Pune" },
    { resource_type: "static", resource_id: "properties", url_path: "/properties", title: "All Verified Properties in Pune" },
    { resource_type: "static", resource_id: "about", url_path: "/about", title: "About Pune Property Investors" },
    { resource_type: "static", resource_id: "contact", url_path: "/contact", title: "Contact Pune Property Investors" },
    { resource_type: "static", resource_id: "career", url_path: "/career", title: "Careers at Pune Property Investors" },
    { resource_type: "static", resource_id: "insights", url_path: "/insights", title: "Pune Real Estate Market Insights" },
    { resource_type: "static", resource_id: "shorts", url_path: "/shorts", title: "Property Video Shorts" },
];

export function sanitizeRichHtml(html = "") {
    if (typeof html !== "string") return "";
    return html
        .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, "")
        .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, "")
        .replace(/\son[a-z]+\s*=\s*(['"]).*?\1/gi, "")
        .replace(/\son[a-z]+\s*=\s*[^\s>]+/gi, "")
        .replace(/javascript:/gi, "")
        .trim();
}

export function resolveTemplateString(template = "", vars = {}) {
    if (!template || typeof template !== "string") return "";
    const replaced = template.replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g, (_, key) => {
        const val = vars[key];
        return val !== undefined && val !== null ? String(val).trim() : "";
    });
    return replaced
        .replace(/\s+\|\s+\|/g, " |")
        .replace(/^\s*\|\s*|\s*\|\s*$/g, "")
        .replace(/\s{2,}/g, " ")
        .replace(/\s+,/g, ",")
        .replace(/,\s*,/g, ",")
        .trim();
}

export function computeHealthScore({
    metaTitle = "",
    metaDescription = "",
    h1 = "",
    canonicalUrl = "",
    urlPath = "",
    focusKeyword = "",
    contentWordCount = 0,
    internalLinksCount = 0,
    totalImages = 0,
    imagesWithAlt = 0,
    hasSchema = true,
    indexability = "index",
    performanceScore = null,
}) {
    const checks = [];
    let score = 0;

    // 1. Meta title & description (15)
    let metaPts = 0;
    const titleLen = metaTitle.trim().length;
    const descLen = metaDescription.trim().length;
    if (titleLen >= 25 && titleLen <= 68) metaPts += 8;
    else if (titleLen > 0) metaPts += 4;
    if (descLen >= 70 && descLen <= 165) metaPts += 7;
    else if (descLen > 0) metaPts += 3;
    score += metaPts;
    checks.push({
        key: "meta",
        label: "Meta Title & Description",
        score: metaPts,
        max: 15,
        status: metaPts >= 13 ? "pass" : metaPts > 0 ? "warn" : "fail",
        detail: `Title ${titleLen} chars, Description ${descLen} chars`,
    });

    // 2. URL & Canonical (10)
    const cleanUrl = urlPath && urlPath.startsWith("/") && !/\s/.test(urlPath);
    const hasCanonical = Boolean(canonicalUrl && canonicalUrl.trim());
    const urlPts = (cleanUrl ? 5 : 0) + (hasCanonical ? 5 : 0);
    score += urlPts;
    checks.push({
        key: "url_canonical",
        label: "URL & Canonical",
        score: urlPts,
        max: 10,
        status: urlPts === 10 ? "pass" : urlPts > 0 ? "warn" : "fail",
        detail: hasCanonical ? "Clean URL and canonical set" : "Canonical URL not configured",
    });

    // 3. Headings & Keyword Relevance (10)
    let headingPts = 0;
    if (h1.trim().length > 0) headingPts += 5;
    if (focusKeyword.trim().length > 0) {
        const kw = focusKeyword.trim().toLowerCase();
        if (metaTitle.toLowerCase().includes(kw) || h1.toLowerCase().includes(kw)) {
            headingPts += 5;
        } else {
            headingPts += 2;
        }
    }
    score += headingPts;
    checks.push({
        key: "headings_keywords",
        label: "H1 & Focus Keyword",
        score: headingPts,
        max: 10,
        status: headingPts >= 8 ? "pass" : headingPts > 0 ? "warn" : "fail",
        detail: h1 ? `H1 present${focusKeyword ? ` • Keyword: ${focusKeyword}` : ""}` : "Missing H1 heading",
    });

    // 4. Content Quality & Completeness (20)
    let contentPts = 0;
    if (contentWordCount >= 300) contentPts = 20;
    else if (contentWordCount >= 120) contentPts = 14;
    else if (contentWordCount >= 40) contentPts = 8;
    score += contentPts;
    checks.push({
        key: "content",
        label: "Content Completeness",
        score: contentPts,
        max: 20,
        status: contentPts >= 16 ? "pass" : contentPts > 0 ? "warn" : "fail",
        detail: `${contentWordCount} words in SEO content`,
    });

    // 5. Internal Linking (10)
    const linkPts = internalLinksCount >= 3 ? 10 : internalLinksCount >= 1 ? 6 : 0;
    score += linkPts;
    checks.push({
        key: "internal_links",
        label: "Internal Linking",
        score: linkPts,
        max: 10,
        status: linkPts === 10 ? "pass" : linkPts > 0 ? "warn" : "fail",
        detail: `${internalLinksCount} approved internal links`,
    });

    // 6. Image SEO (10)
    let imgPts = 10;
    if (totalImages > 0) {
        const ratio = imagesWithAlt / totalImages;
        imgPts = Math.round(ratio * 10);
    }
    score += imgPts;
    checks.push({
        key: "image_seo",
        label: "Image Alt Text",
        score: imgPts,
        max: 10,
        status: imgPts >= 8 ? "pass" : imgPts > 0 ? "warn" : "fail",
        detail: totalImages > 0 ? `${imagesWithAlt}/${totalImages} images have alt text` : "No tracked media issues",
    });

    // 7. Structured Data (10)
    const schemaPts = hasSchema ? 10 : 0;
    score += schemaPts;
    checks.push({
        key: "schema",
        label: "Structured Data (JSON-LD)",
        score: schemaPts,
        max: 10,
        status: schemaPts === 10 ? "pass" : "fail",
        detail: hasSchema ? "Factual JSON-LD schema active" : "Schema missing",
    });

    // 8. Intended Indexability (5)
    const idxPts = indexability === "index" ? 5 : 2;
    score += idxPts;
    checks.push({
        key: "indexability",
        label: "Indexability Directive",
        score: idxPts,
        max: 5,
        status: indexability === "index" ? "pass" : "warn",
        detail: `Robots: ${indexability}`,
    });

    // 9. Page Performance (10)
    const perfPts = performanceScore !== null && performanceScore !== undefined
        ? Math.round((Math.min(100, Math.max(0, Number(performanceScore))) / 100) * 10)
        : 5;
    score += perfPts;
    checks.push({
        key: "performance",
        label: "Page Performance",
        score: perfPts,
        max: 10,
        status: performanceScore === null ? "warn" : perfPts >= 8 ? "pass" : "warn",
        detail: performanceScore !== null ? `Measured score: ${performanceScore}/100` : "PageSpeed not yet measured (neutral baseline)",
    });

    return {
        score: Math.min(100, Math.max(0, score)),
        checks,
        disclaimer: "Internal SEO health score (readiness indicator, not a Google ranking score).",
    };
}

export function generateJsonLd({ page, metadata = {}, resource = null, faqs = [] }) {
    const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://puneproperty.ppiinfra.com").replace(/\/+$/, "");
    const pageUrl = `${siteUrl}${page.url_path}`;
    const schemas = [];

    if (page.resource_type === "property" && resource) {
        const listing = {
            "@context": "https://schema.org",
            "@type": "RealEstateListing",
            name: metadata.h1 || resource.title || page.title,
            description: metadata.metaDescription || resource.description || undefined,
            url: pageUrl,
            image: resource.image || undefined,
            address: {
                "@type": "PostalAddress",
                addressLocality: resource.locality || resource.location || "Pune",
                addressRegion: "Maharashtra",
                addressCountry: "IN",
            },
        };
        if (resource.price && String(resource.price).trim() && !/on request/i.test(resource.price)) {
            listing.offers = {
                "@type": "Offer",
                price: resource.numeric_price || resource.price,
                priceCurrency: "INR",
                availability: "https://schema.org/InStock",
            };
        }
        schemas.push(listing);
    } else if (page.resource_type === "blog" && resource) {
        schemas.push({
            "@context": "https://schema.org",
            "@type": "BlogPosting",
            headline: metadata.h1 || resource.title || page.title,
            description: metadata.metaDescription || resource.excerpt || undefined,
            image: resource.image || undefined,
            datePublished: resource.publish_date || resource.created_at || undefined,
            author: {
                "@type": "Organization",
                name: resource.author || "Pune Property Investors",
            },
            publisher: {
                "@type": "Organization",
                name: "Pune Property Investors",
            },
            mainEntityOfPage: pageUrl,
        });
    } else {
        schemas.push({
            "@context": "https://schema.org",
            "@type": "WebPage",
            name: metadata.h1 || metadata.metaTitle || page.title,
            description: metadata.metaDescription || undefined,
            url: pageUrl,
        });
    }

    // BreadcrumbList
    const segments = String(page.url_path || "/").split("/").filter(Boolean);
    const breadcrumbItems = [
        { "@type": "ListItem", position: 1, name: "Home", item: siteUrl },
        ...segments.map((seg, i) => ({
            "@type": "ListItem",
            position: i + 2,
            name: seg.replace(/-/g, " "),
            item: `${siteUrl}/${segments.slice(0, i + 1).join("/")}`,
        })),
    ];
    schemas.push({
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        itemListElement: breadcrumbItems,
    });

    // FAQPage (only if published FAQs exist)
    const publishedFaqs = (faqs || []).filter((f) => f.is_published !== 0 && f.question && f.answer);
    if (publishedFaqs.length > 0) {
        schemas.push({
            "@context": "https://schema.org",
            "@type": "FAQPage",
            mainEntity: publishedFaqs.map((f) => ({
                "@type": "Question",
                name: f.question,
                acceptedAnswer: {
                    "@type": "Answer",
                    text: f.answer,
                },
            })),
        });
    }

    return schemas;
}

/**
 * Discovers all existing public pages (properties, localities, developers, articles, static pages)
 * and registers missing entries into seo_pages + seo_metadata (hybrid mode) without overwriting existing ones.
 */
export async function syncPageRegistry() {
    if (!isDBConnected()) return { synced: 0, total: 0 };

    const candidates = [...STATIC_PUBLIC_PAGES];

    try {
        const properties = await query("SELECT id, slug, title, developer, location, locality, city, bhk, price, area, possession, description, image, is_visible FROM properties");
        for (const p of properties || []) {
            if (!p.slug) continue;
            candidates.push({
                resource_type: "property",
                resource_id: String(p.id),
                url_path: `/properties/${p.slug}`,
                title: p.title,
                indexability: p.is_visible === 0 ? "noindex" : "index",
                sitemap_included: p.is_visible === 0 ? 0 : 1,
                seedMeta: {
                    metaTitle: `${p.title} | Pune Property Investors`,
                    metaDescription: p.description
                        ? String(p.description).slice(0, 160)
                        : `Explore ${p.title} in ${p.location || p.locality || "Pune"}. Check pricing, configurations, and floor plans.`,
                    h1: p.title,
                    canonicalUrl: `/properties/${p.slug}`,
                    ogImage: p.image || "",
                },
            });
        }
    } catch { /* ignore if table empty */ }

    try {
        const localities = await query("SELECT id, slug, name, description FROM localities");
        for (const loc of localities || []) {
            const slug = loc.slug || String(loc.name || "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
            if (!slug) continue;
            candidates.push({
                resource_type: "location",
                resource_id: String(loc.id),
                url_path: `/buy?locality=${encodeURIComponent(loc.name || slug)}`,
                title: `Properties in ${loc.name}, Pune`,
                seedMeta: {
                    metaTitle: `Properties in ${loc.name}, Pune | Verified Flats & Projects`,
                    metaDescription: loc.description ? String(loc.description).slice(0, 160) : `Explore verified residential and commercial properties in ${loc.name}, Pune.`,
                    h1: `Properties in ${loc.name}, Pune`,
                    canonicalUrl: `/buy?locality=${encodeURIComponent(loc.name || slug)}`,
                },
            });
        }
    } catch { /* ignore */ }

    try {
        const developers = await query("SELECT id, slug, name, description FROM developers");
        for (const dev of developers || []) {
            const slug = dev.slug || String(dev.name || "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
            if (!slug) continue;
            candidates.push({
                resource_type: "developer",
                resource_id: String(dev.id),
                url_path: `/projects?developer=${encodeURIComponent(slug)}`,
                title: `${dev.name} Projects in Pune`,
                seedMeta: {
                    metaTitle: `${dev.name} Projects in Pune | Verified Listings`,
                    metaDescription: dev.description ? String(dev.description).slice(0, 160) : `Explore verified residential and commercial projects by ${dev.name} in Pune.`,
                    h1: `${dev.name} Projects in Pune`,
                    canonicalUrl: `/projects?developer=${encodeURIComponent(slug)}`,
                },
            });
        }
    } catch { /* ignore */ }

    try {
        const articles = await query("SELECT id, slug, title, excerpt, image, status FROM articles");
        for (const art of articles || []) {
            if (!art.slug) continue;
            const isDraft = String(art.status || "").toLowerCase() === "draft";
            candidates.push({
                resource_type: "blog",
                resource_id: String(art.id),
                url_path: `/insights/${art.slug}`,
                title: art.title,
                indexability: isDraft ? "noindex" : "index",
                sitemap_included: isDraft ? 0 : 1,
                seedMeta: {
                    metaTitle: `${art.title} | Pune Property Investors`,
                    metaDescription: art.excerpt ? String(art.excerpt).slice(0, 160) : "",
                    h1: art.title,
                    canonicalUrl: `/insights/${art.slug}`,
                    ogImage: art.image || "",
                },
            });
        }
    } catch { /* ignore */ }

    let synced = 0;
    for (const item of candidates) {
        const existing = await query("SELECT id FROM seo_pages WHERE url_path = ? LIMIT 1", [item.url_path]);
        if (existing && existing.length > 0) continue;

        const seed = item.seedMeta || {
            metaTitle: item.title,
            metaDescription: "",
            h1: item.title,
            canonicalUrl: item.url_path,
        };
        const health = computeHealthScore({
            metaTitle: seed.metaTitle || "",
            metaDescription: seed.metaDescription || "",
            h1: seed.h1 || "",
            canonicalUrl: seed.canonicalUrl || item.url_path,
            urlPath: item.url_path,
        });

        const res = await query(
            `INSERT INTO seo_pages (resource_type, resource_id, url_path, title, seo_status, indexability, sitemap_included, publishing_status, health_score)
             VALUES (?, ?, ?, ?, 'in_progress', ?, ?, 'published', ?)`,
            [
                item.resource_type,
                item.resource_id || null,
                item.url_path,
                item.title,
                item.indexability || "index",
                item.sitemap_included !== undefined ? item.sitemap_included : 1,
                health.score,
            ]
        );

        await query(
            `INSERT INTO seo_metadata (page_id, seo_mode, draft_data, published_data, manual_overrides)
             VALUES (?, 'hybrid', ?, ?, '{}')`,
            [res.insertId, JSON.stringify(seed), JSON.stringify(seed)]
        );

        synced++;
    }

    return { synced, total: candidates.length };
}
