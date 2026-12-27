import type { Metadata } from "next";
import { Suspense } from "react";
import BuyProperties from "../../components/pages/BuyProperties";
import PublishedSeoRenderer from "../../components/seo/PublishedSeoRenderer";
import { fetchPublishedSeo, resolvePublishedMetadata } from "../../lib/seoResolver";

const BASE_METADATA: Metadata = {
    title: "2 BHK in Kharadi, Pune | Verified Flats & New Launches",
    description:
        "Explore verified 2 BHK in Kharadi, Pune. Check floor plans, pricing, possession dates, and zero-brokerage deals with Pune Property Investors.",
    keywords: [
        "2 bhk in kharadi",
        "2 BHK Flats in Kharadi",
        "flats in kharadi",
        "properties in kharadi",
        "Pune Property Investors",
    ],
    alternates: { canonical: "/2-bhk-in-kharadi/" },
    openGraph: {
        title: "2 BHK in Kharadi, Pune | Pune Property Investors",
        description: "Explore verified 2 BHK flats and new residential projects in Kharadi, Pune with 0% brokerage.",
        url: "https://punepropertyinvestor.com/2-bhk-in-kharadi/",
        siteName: "Pune Property Investors",
        type: "website",
    },
};

export async function generateMetadata(): Promise<Metadata> {
    return resolvePublishedMetadata("/2-bhk-in-kharadi", BASE_METADATA);
}

export default async function TwoBhkInKharadiPage() {
    const initialSeo = await fetchPublishedSeo("/2-bhk-in-kharadi");
    return (
        <>
            <Suspense fallback={<div className="page-loading-fallback">Loading properties...</div>}>
                <BuyProperties defaultLocation="Kharadi" defaultBhk="2" />
            </Suspense>
            <PublishedSeoRenderer urlPath="/2-bhk-in-kharadi" record={initialSeo} />
        </>
    );
}
