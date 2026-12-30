import type { Metadata } from "next";
import { Suspense } from "react";
import BuyProperties from "../../components/pages/BuyProperties";
import PublishedSeoRenderer from "../../components/seo/PublishedSeoRenderer";
import { fetchPublishedSeo, resolvePublishedMetadata } from "../../lib/seoResolver";

const BASE_METADATA: Metadata = {
    title: "Properties in Pune | Verified Pune Properties & New Projects",
    description:
        "Explore the best properties in Pune with Pune Property Investors. Browse verified 2 BHK, 3 BHK flats, luxury apartments, commercial spaces, and plots in Pune with 0% brokerage.",
    keywords: [
        "Properties in Pune",
        "Pune properties",
        "properties",
        "properties Pune",
        "buy property in Pune",
        "flats in Pune",
        "Pune Property Investors",
    ],
    alternates: { canonical: "/properties-in-pune/" },
    openGraph: {
        title: "Properties in Pune | Verified Pune Properties & New Projects",
        description:
            "Browse verified properties in Pune across Kharadi, Dhanori, Wagholi, Baner, Wakad, and Hinjewadi with 0% brokerage.",
        url: "https://punepropertyinvestor.com/properties-in-pune/",
        siteName: "Pune Property Investors",
        locale: "en_IN",
        type: "website",
    },
};

export async function generateMetadata(): Promise<Metadata> {
    return resolvePublishedMetadata("/properties-in-pune", BASE_METADATA);
}

export default async function PropertiesInPunePage() {
    const initialSeo = await fetchPublishedSeo("/properties-in-pune");
    return (
        <>
            <Suspense fallback={<div className="page-loading-fallback">Loading properties...</div>}>
                <BuyProperties />
            </Suspense>
            <PublishedSeoRenderer urlPath="/properties-in-pune" record={initialSeo} />
        </>
    );
}
