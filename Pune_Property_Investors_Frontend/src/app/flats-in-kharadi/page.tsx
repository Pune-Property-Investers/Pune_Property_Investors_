import type { Metadata } from "next";
import { Suspense } from "react";
import BuyProperties from "../../components/pages/BuyProperties";
import PublishedSeoRenderer from "../../components/seo/PublishedSeoRenderer";
import { fetchPublishedSeo, resolvePublishedMetadata } from "../../lib/seoResolver";

const BASE_METADATA: Metadata = {
    title: "Flats in Kharadi, Pune | 2 & 3 BHK Homes & New Launches",
    description:
        "Find verified flats in Kharadi, Pune. Explore 2 BHK & 3 BHK apartments, ready-to-move homes, and new launches with 0% brokerage.",
    keywords: [
        "flats in kharadi",
        "2 bhk in kharadi",
        "2 BHK Flats in Kharadi",
        "properties in kharadi",
        "Pune Property Investors",
    ],
    alternates: { canonical: "/flats-in-kharadi/" },
    openGraph: {
        title: "Flats in Kharadi, Pune | Pune Property Investors",
        description: "Explore verified flats and residential projects in Kharadi, Pune with 0% brokerage.",
        url: "https://punepropertyinvestor.com/flats-in-kharadi/",
        siteName: "Pune Property Investors",
        type: "website",
    },
};

export async function generateMetadata(): Promise<Metadata> {
    return resolvePublishedMetadata("/flats-in-kharadi", BASE_METADATA);
}

export default async function FlatsInKharadiPage() {
    const initialSeo = await fetchPublishedSeo("/flats-in-kharadi");
    return (
        <>
            <Suspense fallback={<div className="page-loading-fallback">Loading properties...</div>}>
                <BuyProperties defaultLocation="Kharadi" />
            </Suspense>
            <PublishedSeoRenderer urlPath="/flats-in-kharadi" record={initialSeo} />
        </>
    );
}
