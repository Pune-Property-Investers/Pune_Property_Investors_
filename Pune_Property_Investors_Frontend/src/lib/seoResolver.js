const API_BASE = (process.env.NEXT_PUBLIC_API_URL || "").trim().replace(/\/+$/, "");

function buildSeoEndpoint(path) {
    if (!API_BASE) return "";
    const base = API_BASE.endsWith("/api") ? API_BASE : `${API_BASE}/api`;
    return `${base}${path}`;
}

export async function fetchPublishedSeo(urlPath) {
    const endpoint = buildSeoEndpoint(`/seo/public/resolve?url=${encodeURIComponent(urlPath || "/")}`);
    if (!endpoint) return null;
    try {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 4000);
        const res = await fetch(endpoint, { signal: controller.signal });
        clearTimeout(timer);
        if (!res.ok) return null;
        const json = await res.json();
        return json?.data || null;
    } catch {
        return null;
    }
}

export async function resolvePublishedMetadata(urlPath, fallbackMetadata = {}) {
    const seo = await fetchPublishedSeo(urlPath);
    if (!seo || !seo.metadata) return fallbackMetadata;

    const m = seo.metadata;
    const robots = {
        index: seo.indexability !== "noindex",
        follow: seo.followDirective !== "nofollow",
    };

    return {
        ...fallbackMetadata,
        title: m.metaTitle || fallbackMetadata.title,
        description: m.metaDescription || fallbackMetadata.description,
        alternates: {
            ...(fallbackMetadata.alternates || {}),
            canonical: m.canonicalUrl || fallbackMetadata.alternates?.canonical || urlPath,
        },
        openGraph: {
            ...(fallbackMetadata.openGraph || {}),
            title: m.ogTitle || m.metaTitle || fallbackMetadata.openGraph?.title,
            description: m.ogDescription || m.metaDescription || fallbackMetadata.openGraph?.description,
            ...(m.ogImage ? { images: [{ url: m.ogImage }] } : {}),
        },
        twitter: {
            ...(fallbackMetadata.twitter || {}),
            card: m.twitterCard || fallbackMetadata.twitter?.card || "summary_large_image",
            title: m.twitterTitle || m.metaTitle || fallbackMetadata.twitter?.title,
            description: m.twitterDescription || m.metaDescription || fallbackMetadata.twitter?.description,
        },
        robots,
    };
}
