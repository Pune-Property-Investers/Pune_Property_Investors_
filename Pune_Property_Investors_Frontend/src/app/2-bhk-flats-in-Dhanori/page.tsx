import type { Metadata } from "next";
import { Suspense } from "react";
import BuyProperties from "../../components/pages/BuyProperties";
import PublishedSeoRenderer from "../../components/seo/PublishedSeoRenderer";
import { fetchPublishedSeo, resolvePublishedMetadata } from "../../lib/seoResolver";

const BASE_METADATA: Metadata = {
    title: "2 BHK Flats in Dhanori, Pune | Verified Properties & New Launches",
    description:
        "Explore verified 2 BHK flats and residential apartments in Dhanori, Pune. Check floor plans, pricing, possession dates, and zero-brokerage deals with Pune Property Investors.",
    keywords: [
        "2 BHK flats in Dhanori",
        "2 BHK apartments in Dhanori Pune",
        "Dhanori properties",
        "buy 2 BHK flat in Dhanori",
        "Pune Property Investors",
    ],
    alternates: {
        canonical: "/2-bhk-flats-in-Dhanori/",
    },
    openGraph: {
        title: "2 BHK Flats in Dhanori, Pune | Pune Property Investors",
        description:
            "Explore verified 2 BHK flats and new residential projects in Dhanori, Pune with 0% brokerage.",
        url: "https://punepropertyinvestor.com/2-bhk-flats-in-Dhanori/",
        siteName: "Pune Property Investors",
        type: "website",
    },
};

export async function generateMetadata(): Promise<Metadata> {
    return resolvePublishedMetadata("/2-bhk-flats-in-Dhanori", BASE_METADATA);
}

export default async function TwoBhkDhanoriPage() {
    const initialSeo = await fetchPublishedSeo("/2-bhk-flats-in-Dhanori");
    return (
        <>
            <Suspense fallback={<div className="page-loading-fallback">Loading properties...</div>}>
                <BuyProperties defaultLocation="Dhanori" defaultBhk="2" />
            </Suspense>
            <PublishedSeoRenderer urlPath="/2-bhk-flats-in-Dhanori" record={initialSeo} />
        </>
    );
}
