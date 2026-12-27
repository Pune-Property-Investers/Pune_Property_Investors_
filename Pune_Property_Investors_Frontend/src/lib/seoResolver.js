import { apiRequest } from "../services/api.js";

export async function fetchPublishedSeo(urlPath) {
    try {
        return await apiRequest("/seo/public/resolve?url=" + encodeURIComponent(urlPath), { timeoutMs: 5000 });
    } catch {
        return null;
    }
}

export async function resolvePublishedMetadata(urlPath, fallbackMetadata = {}) {
    const seo = await fetchPublishedSeo(urlPath).catch(() => null);
    if (!seo || !seo.metadata) return fallbackMetadata;

    const m = seo.metadata;
    const robots = {
        index: seo.indexability !== "noindex",
        follow: seo.followDirective !== "nofollow",
    };

    return {
        ...fallbackMetadata,
        title: m.metaTitle ?? fallbackMetadata.title,
        description: m.metaDescription ?? fallbackMetadata.description,
        alternates: {
            ...(fallbackMetadata.alternates || {}),
            canonical: m.canonicalUrl ?? fallbackMetadata.alternates?.canonical ?? urlPath,
        },
        openGraph: {
            ...(fallbackMetadata.openGraph || {}),
            title: m.ogTitle ?? m.metaTitle ?? fallbackMetadata.openGraph?.title,
            description: m.ogDescription ?? m.metaDescription ?? fallbackMetadata.openGraph?.description,
            ...(m.ogImage ? { images: [{ url: m.ogImage }] } : {}),
        },
        twitter: {
            ...(fallbackMetadata.twitter || {}),
            card: m.twitterCard ?? fallbackMetadata.twitter?.card ?? "summary_large_image",
            title: m.twitterTitle ?? m.metaTitle ?? fallbackMetadata.twitter?.title,
            description: m.twitterDescription ?? m.metaDescription ?? fallbackMetadata.twitter?.description,
        },
        robots,
    };
}
