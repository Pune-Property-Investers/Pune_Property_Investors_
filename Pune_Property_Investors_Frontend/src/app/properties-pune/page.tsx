import type { Metadata } from "next";
import { Suspense } from "react";
import BuyProperties from "../../components/pages/BuyProperties";
import PublishedSeoRenderer from "../../components/seo/PublishedSeoRenderer";
import { fetchPublishedSeo, resolvePublishedMetadata } from "../../lib/seoResolver";

const BASE_METADATA: Metadata = {
    title: "Properties Pune | Verified Flats, Villas & Commercial Spaces in Pune",
    description:
        "Find verified properties in Pune with Pune Property Investors. Explore residential flats, new launches, and commercial properties across Pune with 0% brokerage.",
    keywords: [
        "properties Pune",
        "Properties in Pune",
        "Pune properties",
        "properties",
        "residential properties Pune",
        "Pune Property Investors",
    ],
    alternates: { canonical: "/properties-pune/" },
    openGraph: {
        title: "Properties Pune | Pune Property Investors",
        description:
            "Explore verified properties in Pune with transparent pricing, floor plans, and 0% brokerage.",
        url: "https://punepropertyinvestor.com/properties-pune/",
        siteName: "Pune Property Investors",
        locale: "en_IN",
        type: "website",
    },
};

export async function generateMetadata(): Promise<Metadata> {
    return resolvePublishedMetadata("/properties-pune", BASE_METADATA);
}

export default async function PropertiesPunePage() {
    const initialSeo = await fetchPublishedSeo("/properties-pune");
    return (
        <>
            <Suspense fallback={<div className="page-loading-fallback">Loading properties...</div>}>
                <BuyProperties />
            </Suspense>
            <PublishedSeoRenderer urlPath="/properties-pune" record={initialSeo} />
        </>
    );
}
