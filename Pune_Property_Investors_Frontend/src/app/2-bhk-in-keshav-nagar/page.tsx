import type { Metadata } from "next";
import { Suspense } from "react";
import BuyProperties from "../../components/pages/BuyProperties";
import PublishedSeoRenderer from "../../components/seo/PublishedSeoRenderer";
import { fetchPublishedSeo, resolvePublishedMetadata } from "../../lib/seoResolver";

const BASE_METADATA: Metadata = {
    title: "2 BHK in Keshav Nagar, Pune | Verified Flats & New Launches",
    description:
        "Explore verified 2 BHK in Keshav Nagar, Pune. Check floor plans, pricing, possession dates, and zero-brokerage deals with Pune Property Investors.",
    keywords: [
        "2 bhk in keshav nagar",
        "2 BHK flats in Keshav Nagar",
        "flats in keshav nagar",
        "Keshav Nagar properties",
        "Pune Property Investors",
    ],
    alternates: { canonical: "/2-bhk-in-keshav-nagar/" },
    openGraph: {
        title: "2 BHK in Keshav Nagar, Pune | Pune Property Investors",
        description: "Explore verified 2 BHK flats and new residential projects in Keshav Nagar, Pune with 0% brokerage.",
        url: "https://punepropertyinvestor.com/2-bhk-in-keshav-nagar/",
        siteName: "Pune Property Investors",
        type: "website",
    },
};

export async function generateMetadata(): Promise<Metadata> {
    return resolvePublishedMetadata("/2-bhk-in-keshav-nagar", BASE_METADATA);
}

export default async function TwoBhkInKeshavNagarPage() {
    const initialSeo = await fetchPublishedSeo("/2-bhk-in-keshav-nagar");
    return (
        <>
            <Suspense fallback={<div className="page-loading-fallback">Loading properties...</div>}>
                <BuyProperties defaultLocation="Keshav Nagar" defaultBhk="2" />
            </Suspense>
            <PublishedSeoRenderer urlPath="/2-bhk-in-keshav-nagar" record={initialSeo} />
        </>
    );
}
