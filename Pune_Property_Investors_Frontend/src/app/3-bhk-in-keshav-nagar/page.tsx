import type { Metadata } from "next";
import { Suspense } from "react";
import BuyProperties from "../../components/pages/BuyProperties";
import PublishedSeoRenderer from "../../components/seo/PublishedSeoRenderer";
import { fetchPublishedSeo, resolvePublishedMetadata } from "../../lib/seoResolver";

const BASE_METADATA: Metadata = {
    title: "3 BHK in Keshav Nagar, Pune | Luxury 3 BHK Flats & Apartments",
    description:
        "Find spacious 3 BHK in Keshav Nagar, Pune. Explore verified residential projects, floor plans, pricing, and 0% brokerage deals with Pune Property Investors.",
    keywords: [
        "3 bhk in keshav nagar",
        "3 bhk flats in keshav nagar",
        "flats in keshav nagar",
        "Keshav Nagar properties",
        "Pune Property Investors",
    ],
    alternates: { canonical: "/3-bhk-in-keshav-nagar/" },
    openGraph: {
        title: "3 BHK in Keshav Nagar, Pune | Pune Property Investors",
        description: "Explore verified 3 BHK flats and new residential projects in Keshav Nagar, Pune with 0% brokerage.",
        url: "https://punepropertyinvestor.com/3-bhk-in-keshav-nagar/",
        siteName: "Pune Property Investors",
        type: "website",
    },
};

export async function generateMetadata(): Promise<Metadata> {
    return resolvePublishedMetadata("/3-bhk-in-keshav-nagar", BASE_METADATA);
}

export default async function ThreeBhkInKeshavNagarPage() {
    const initialSeo = await fetchPublishedSeo("/3-bhk-in-keshav-nagar");
    return (
        <>
            <Suspense fallback={<div className="page-loading-fallback">Loading properties...</div>}>
                <BuyProperties defaultLocation="Keshav Nagar" defaultBhk="3" />
            </Suspense>
            <PublishedSeoRenderer urlPath="/3-bhk-in-keshav-nagar" record={initialSeo} />
        </>
    );
}
