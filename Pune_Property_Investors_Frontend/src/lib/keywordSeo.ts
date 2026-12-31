import type { Metadata } from "next";

export const PRIMARY_KEYWORD_SEO_LINKS = [
    { label: "Properties in Pune", href: "/properties-in-pune" },
    { label: "Pune Properties", href: "/pune-properties" },
    { label: "Properties Pune", href: "/properties-pune" },
    { label: "Flats in Pune", href: "/flats-in-pune" },
    { label: "3 BHK in Pune", href: "/3-bhk-in-pune" },
    { label: "3 BHK Flats in Pune", href: "/3-bhk-flats-in-pune" },
    { label: "Flat for Sale", href: "/flat-for-sale" },
    { label: "Flat Sale in Pune", href: "/flat-sale-in-pune" },
];

export const PUNE_3BHK_SEO_LINKS = [
    { name: "Kharadi", href: "/3-bhk-in-kharadi" },
    { name: "Dhanori", href: "/3-bhk-in-dhanori" },
    { name: "Wagholi", href: "/3-bhk-in-wagholi" },
    { name: "Keshav Nagar", href: "/3-bhk-in-keshav-nagar" },
    { name: "Mundhwa", href: "/3-bhk-in-mundhwa" },
    { name: "Baner", href: "/3-bhk-in-baner" },
    { name: "Wakad", href: "/3-bhk-in-wakad" },
    { name: "Hinjewadi", href: "/3-bhk-in-hinjewadi" },
    { name: "Hadapsar", href: "/3-bhk-in-hadapsar" },
    { name: "Viman Nagar", href: "/3-bhk-in-viman-nagar" },
    { name: "Kalyani Nagar", href: "/3-bhk-in-kalyani-nagar" },
    { name: "Magarpatta", href: "/3-bhk-in-magarpatta" },
    { name: "Wadgaon Sheri", href: "/3-bhk-in-wadgaon-sheri" },
    { name: "Charoli", href: "/3-bhk-in-charoli" },
    { name: "Kothrud", href: "/3-bhk-in-kothrud" },
    { name: "Bavdhan", href: "/3-bhk-in-bavdhan" },
    { name: "Balewadi", href: "/3-bhk-in-balewadi" },
    { name: "NIBM Road", href: "/3-bhk-in-nibm-road" },
    { name: "Mahalunge", href: "/3-bhk-in-mahalunge" },
    { name: "Manjari", href: "/3-bhk-in-manjari" },
    { name: "Gahunje", href: "/3-bhk-in-gahunje" },
    { name: "Pirangut", href: "/3-bhk-in-pirangut" },
];

export const PUNE_LOCALITY_SEO_LINKS = [
    { name: "Kharadi", href: "/flats-in-kharadi" },
    { name: "Dhanori", href: "/flats-in-dhanori" },
    { name: "Wagholi", href: "/flats-in-wagholi" },
    { name: "Keshav Nagar", href: "/flats-in-keshav-nagar" },
    { name: "Mundhwa", href: "/flats-in-mundhwa" },
    { name: "Baner", href: "/flats-in-baner" },
    { name: "Wakad", href: "/flats-in-wakad" },
    { name: "Hinjewadi", href: "/flats-in-hinjewadi" },
    { name: "Hadapsar", href: "/flats-in-hadapsar" },
    { name: "Viman Nagar", href: "/flats-in-viman-nagar" },
    { name: "Kalyani Nagar", href: "/flats-in-kalyani-nagar" },
    { name: "Magarpatta", href: "/flats-in-magarpatta" },
    { name: "Wadgaon Sheri", href: "/flats-in-wadgaon-sheri" },
    { name: "Charoli", href: "/flats-in-charoli" },
    { name: "Kothrud", href: "/flats-in-kothrud" },
    { name: "Bavdhan", href: "/flats-in-bavdhan" },
    { name: "Balewadi", href: "/flats-in-balewadi" },
    { name: "NIBM Road", href: "/flats-in-nibm-road" },
    { name: "Mahalunge", href: "/flats-in-mahalunge" },
    { name: "Manjari", href: "/flats-in-manjari" },
    { name: "Gahunje", href: "/flats-in-gahunje" },
    { name: "Pirangut", href: "/flats-in-pirangut" },
];

export function getLocationSeoHref(rawLocation: string): string {
    const clean = String(rawLocation || "")
        .toLowerCase()
        .replace(/charholi/g, "charoli")
        .replace(/hinjawadi/g, "hinjewadi")
        .replace(/vadgaon/g, "wadgaon")
        .trim();
    const match = PUNE_LOCALITY_SEO_LINKS.find(
        (loc) => loc.name.toLowerCase() === clean || clean.includes(loc.name.toLowerCase())
    );
    if (match) return match.href;
    return `/buy?location=${encodeURIComponent(rawLocation || "")}`;
}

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
