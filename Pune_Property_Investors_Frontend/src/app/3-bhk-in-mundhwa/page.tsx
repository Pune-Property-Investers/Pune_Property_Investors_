import type { Metadata } from "next";
import { Suspense } from "react";
import BuyProperties from "../../components/pages/BuyProperties";
import PublishedSeoRenderer from "../../components/seo/PublishedSeoRenderer";
import { fetchPublishedSeo, resolvePublishedMetadata } from "../../lib/seoResolver";

const BASE_METADATA: Metadata = {
    title: "3 BHK in Mundhwa, Pune | Luxury 3 BHK Homes & New Launches",
    description:
        "Find spacious 3 BHK in Mundhwa, Pune. Explore verified residential projects, floor plans, pricing, and 0% brokerage deals with Pune Property Investors.",
    keywords: [
        "3 BHK in Mundhwa",
        "3 BHK Flats in Mundhwa",
        "Mundhwa properties",
        "Pune Property Investors",
    ],
    alternates: { canonical: "/3-bhk-in-mundhwa/" },
    openGraph: {
        title: "3 BHK in Mundhwa, Pune | Pune Property Investors",
        description: "Explore verified 3 BHK flats and new residential projects in Mundhwa, Pune with 0% brokerage.",
        url: "https://punepropertyinvestor.com/3-bhk-in-mundhwa/",
        siteName: "Pune Property Investors",
        type: "website",
    },
};

export async function generateMetadata(): Promise<Metadata> {
    return resolvePublishedMetadata("/3-bhk-in-mundhwa", BASE_METADATA);
}

export default async function ThreeBhkInMundhwaPage() {
    const initialSeo = await fetchPublishedSeo("/3-bhk-in-mundhwa");
    return (
        <>
            <Suspense fallback={<div className="page-loading-fallback">Loading properties...</div>}>
                <BuyProperties defaultLocation="Mundhwa" defaultBhk="3" />
            </Suspense>
            <PublishedSeoRenderer urlPath="/3-bhk-in-mundhwa" record={initialSeo} />
        </>
    );
}
