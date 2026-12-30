import type { Metadata } from "next";

export function buildKeywordMetadata({
    path,
    title,
    description,
    keywords,
    ogTitle,
    ogDescription,
}: {
    path: string;
    title: string;
    description: string;
    keywords: string[];
    ogTitle?: string;
    ogDescription?: string;
}): Metadata {
    const cleanPath = path.startsWith("/") ? path : `/${path}`;
    const canonicalPath = cleanPath.endsWith("/") ? cleanPath : `${cleanPath}/`;
    return {
        title,
        description,
        keywords,
        alternates: { canonical: canonicalPath },
        openGraph: {
            title: ogTitle || title,
            description: ogDescription || description,
            url: `https://punepropertyinvestor.com${canonicalPath}`,
            siteName: "Pune Property Investors",
            locale: "en_IN",
            type: "website",
        },
    };
}
