import type { Metadata } from "next";
import { Suspense } from "react";
import BuyProperties from "../../components/pages/BuyProperties";
import PublishedSeoRenderer from "../../components/seo/PublishedSeoRenderer";
import { fetchPublishedSeo, resolvePublishedMetadata } from "../../lib/seoResolver";

const BASE_METADATA: Metadata = {
    title: "Properties in Kharadi, Pune | Residential & Commercial Projects",
    description:
        "Discover verified properties in Kharadi, Pune. Explore 2 BHK, 3 BHK apartments, luxury residences, and new launches with 0% brokerage.",
    keywords: [
        "properties in kharadi",
        "flats in kharadi",
        "2 bhk in kharadi",
        "2 BHK Flats in Kharadi",
        "Pune Property Investors",
    ],
    alternates: { canonical: "/properties-in-kharadi/" },
    openGraph: {
        title: "Properties in Kharadi, Pune | Pune Property Investors",
        description: "Explore verified properties and residential projects in Kharadi, Pune with 0% brokerage.",
        url: "https://punepropertyinvestor.com/properties-in-kharadi/",
        siteName: "Pune Property Investors",
        type: "website",
    },
};

export async function generateMetadata(): Promise<Metadata> {
    return resolvePublishedMetadata("/properties-in-kharadi", BASE_METADATA);
}

export default async function PropertiesInKharadiPage() {
    const initialSeo = await fetchPublishedSeo("/properties-in-kharadi");
    return (
        <>
            <Suspense fallback={<div className="page-loading-fallback">Loading properties...</div>}>
                <BuyProperties defaultLocation="Kharadi" />
            </Suspense>
            <PublishedSeoRenderer urlPath="/properties-in-kharadi" record={initialSeo} />
        </>
    );
}
