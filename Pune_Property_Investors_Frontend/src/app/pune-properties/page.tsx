import type { Metadata } from "next";
import { Suspense } from "react";
import BuyProperties from "../../components/pages/BuyProperties";
import PublishedSeoRenderer from "../../components/seo/PublishedSeoRenderer";
import { fetchPublishedSeo, resolvePublishedMetadata } from "../../lib/seoResolver";

const BASE_METADATA: Metadata = {
    title: "Pune Properties | Top Residential & Commercial Properties in Pune",
    description:
        "Discover verified Pune properties for homebuyers and investors. Compare prices, floor plans, and RERA-approved projects across Pune with 0% brokerage.",
    keywords: [
        "Pune properties",
        "Properties in Pune",
        "properties",
        "properties Pune",
        "Pune real estate",
        "Pune Property Investors",
    ],
    alternates: { canonical: "/pune-properties/" },
    openGraph: {
        title: "Pune Properties | Pune Property Investors",
        description:
            "Explore verified Pune properties, luxury residences, and high-ROI investment projects with 0% brokerage.",
        url: "https://punepropertyinvestor.com/pune-properties/",
        siteName: "Pune Property Investors",
        locale: "en_IN",
        type: "website",
    },
};

export async function generateMetadata(): Promise<Metadata> {
    return resolvePublishedMetadata("/pune-properties", BASE_METADATA);
}

export default async function PunePropertiesPage() {
    const initialSeo = await fetchPublishedSeo("/pune-properties");
    return (
        <>
            <Suspense fallback={<div className="page-loading-fallback">Loading properties...</div>}>
                <BuyProperties />
            </Suspense>
            <PublishedSeoRenderer urlPath="/pune-properties" record={initialSeo} />
        </>
    );
}
