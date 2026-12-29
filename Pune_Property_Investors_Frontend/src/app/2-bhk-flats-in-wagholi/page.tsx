import type { Metadata } from "next";
import { Suspense } from "react";
import BuyProperties from "../../components/pages/BuyProperties";
import PublishedSeoRenderer from "../../components/seo/PublishedSeoRenderer";
import { fetchPublishedSeo, resolvePublishedMetadata } from "../../lib/seoResolver";

const BASE_METADATA: Metadata = {
    title: "2 BHK Flats in Wagholi, Pune | Verified Properties & New Launches",
    description:
        "Explore verified 2 BHK flats in Wagholi, Pune. Check floor plans, pricing, possession dates, and zero-brokerage deals with Pune Property Investors.",
    keywords: [
        "2 BHK Flats in Wagholi",
        "2 bhk in wagholi",
        "2 bhk apartments in wagholi",
        "Flats in Wagholi",
        "Wagholi properties",
        "Pune Property Investors",
    ],
    alternates: { canonical: "/2-bhk-flats-in-wagholi/" },
    openGraph: {
        title: "2 BHK Flats in Wagholi, Pune | Pune Property Investors",
        description: "Explore verified 2 BHK flats and new residential projects in Wagholi, Pune with 0% brokerage.",
        url: "https://punepropertyinvestor.com/2-bhk-flats-in-wagholi/",
        siteName: "Pune Property Investors",
        type: "website",
    },
};

export async function generateMetadata(): Promise<Metadata> {
    return resolvePublishedMetadata("/2-bhk-flats-in-wagholi", BASE_METADATA);
}

export default async function TwoBhkFlatsInWagholiPage() {
    const initialSeo = await fetchPublishedSeo("/2-bhk-flats-in-wagholi");
    return (
        <>
            <Suspense fallback={<div className="page-loading-fallback">Loading properties...</div>}>
                <BuyProperties defaultLocation="Wagholi" defaultBhk="2" />
            </Suspense>
            <PublishedSeoRenderer urlPath="/2-bhk-flats-in-wagholi" record={initialSeo} />
        </>
    );
}
