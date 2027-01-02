import { apiRequest } from "../services/api.js";

export async function fetchPublishedSeo(urlPath) {
    try {
        return await apiRequest("/seo/public/resolve?url=" + encodeURIComponent(urlPath), { timeoutMs: 5000 });
    } catch {
        return null;
    }
}

function nonEmpty(value) {
    if (typeof value !== "string") return undefined;
    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed : undefined;
}

function collectKeywords(metadata, seoKeywords) {
    const out = [];
    const add = (val) => {
        if (Array.isArray(val)) {
            val.forEach(add);
            return;
        }
        if (typeof val === "string") {
            val.split(",").forEach((part) => {
                const trimmed = part.trim();
                if (trimmed && !out.includes(trimmed)) out.push(trimmed);
            });
        }
    };

    add(metadata?.focusKeyword);
    add(metadata?.keywords);
    add(metadata?.secondaryKeywords);
    add(seoKeywords);
    return out;
}

export async function resolvePublishedMetadata(urlPath, fallbackMetadata = {}) {
    const seo = await fetchPublishedSeo(urlPath).catch(() => null);
    if (!seo || !seo.metadata) return fallbackMetadata;

    const m = seo.metadata;
    const title = nonEmpty(m.metaTitle) ?? fallbackMetadata.title;
    const description = nonEmpty(m.metaDescription) ?? fallbackMetadata.description;
    const publishedKeywords = collectKeywords(m, seo.keywords);
    const keywords = publishedKeywords.length > 0 ? publishedKeywords : fallbackMetadata.keywords;

    const robots = {
        index: seo.indexability !== "noindex",
        follow: seo.followDirective !== "nofollow",
    };

    return {
        ...fallbackMetadata,
        title,
        description,
        ...(keywords ? { keywords } : {}),
        alternates: {
            ...(fallbackMetadata.alternates || {}),
            canonical: nonEmpty(m.canonicalUrl) ?? fallbackMetadata.alternates?.canonical ?? urlPath,
        },
        openGraph: {
            ...(fallbackMetadata.openGraph || {}),
            title: nonEmpty(m.ogTitle) ?? nonEmpty(m.metaTitle) ?? fallbackMetadata.openGraph?.title,
            description: nonEmpty(m.ogDescription) ?? nonEmpty(m.metaDescription) ?? fallbackMetadata.openGraph?.description,
            ...(nonEmpty(m.ogImage) ? { images: [{ url: nonEmpty(m.ogImage) }] } : {}),
        },
        twitter: {
            ...(fallbackMetadata.twitter || {}),
            card: nonEmpty(m.twitterCard) ?? fallbackMetadata.twitter?.card ?? "summary_large_image",
            title: nonEmpty(m.twitterTitle) ?? nonEmpty(m.metaTitle) ?? fallbackMetadata.twitter?.title,
            description: nonEmpty(m.twitterDescription) ?? nonEmpty(m.metaDescription) ?? fallbackMetadata.twitter?.description,
        },
        robots,
    };
}
