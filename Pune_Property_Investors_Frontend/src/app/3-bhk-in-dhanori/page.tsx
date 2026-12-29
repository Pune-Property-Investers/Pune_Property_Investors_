import type { Metadata } from "next";
import { Suspense } from "react";
import BuyProperties from "../../components/pages/BuyProperties";
import PublishedSeoRenderer from "../../components/seo/PublishedSeoRenderer";
import { fetchPublishedSeo, resolvePublishedMetadata } from "../../lib/seoResolver";

const BASE_METADATA: Metadata = {
    title: "3 BHK in Dhanori, Pune | Luxury 3 BHK Flats & New Projects",
    description:
        "Find spacious 3 BHK flats in Dhanori, Pune. Explore verified residential projects, floor plans, pricing, and 0% brokerage deals with Pune Property Investors.",
    keywords: [
        "3 bhk in dhanori",
        "3 BHK flats in Dhanori",
        "3 BHK apartments in Dhanori Pune",
        "Dhanori properties",
        "flats in dhanori",
        "Pune Property Investors",
    ],
    alternates: { canonical: "/3-bhk-in-dhanori/" },
    openGraph: {
        title: "3 BHK in Dhanori, Pune | Pune Property Investors",
        description: "Explore verified 3 BHK flats and new residential projects in Dhanori, Pune with 0% brokerage.",
        url: "https://punepropertyinvestor.com/3-bhk-in-dhanori/",
        siteName: "Pune Property Investors",
        type: "website",
    },
};

export async function generateMetadata(): Promise<Metadata> {
    return resolvePublishedMetadata("/3-bhk-in-dhanori", BASE_METADATA);
}

export default async function ThreeBhkInDhanoriPage() {
    const initialSeo = await fetchPublishedSeo("/3-bhk-in-dhanori");
    return (
        <>
            <Suspense fallback={<div className="page-loading-fallback">Loading properties...</div>}>
                <BuyProperties defaultLocation="Dhanori" defaultBhk="3" />
            </Suspense>
            <PublishedSeoRenderer urlPath="/3-bhk-in-dhanori" record={initialSeo} />
        </>
    );
}
