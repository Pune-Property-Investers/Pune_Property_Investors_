import type { Metadata } from "next";
import { Suspense } from "react";
import BuyProperties from "../../components/pages/BuyProperties";
import PublishedSeoRenderer from "../../components/seo/PublishedSeoRenderer";
import { fetchPublishedSeo, resolvePublishedMetadata } from "../../lib/seoResolver";

const BASE_METADATA: Metadata = {
    title: "2 BHK in Dhanori Pune | Verified 2 BHK Flats & Apartments",
    description:
        "Browse verified 2 BHK in Dhanori Pune. Compare floor plans, amenities, possession timelines, and zero-brokerage pricing with Pune Property Investors.",
    keywords: [
        "2 bhk in dhanori pune",
        "2 BHK Flats in Dhanori",
        "flats in dhanori",
        "Dhanori properties",
        "Pune Property Investors",
    ],
    alternates: { canonical: "/2-bhk-in-dhanori-pune/" },
    openGraph: {
        title: "2 BHK in Dhanori Pune | Pune Property Investors",
        description: "Explore verified 2 BHK flats and new residential projects in Dhanori, Pune with 0% brokerage.",
        url: "https://punepropertyinvestor.com/2-bhk-in-dhanori-pune/",
        siteName: "Pune Property Investors",
        type: "website",
    },
};

export async function generateMetadata(): Promise<Metadata> {
    return resolvePublishedMetadata("/2-bhk-in-dhanori-pune", BASE_METADATA);
}

export default async function TwoBhkInDhanoriPunePage() {
    const initialSeo = await fetchPublishedSeo("/2-bhk-in-dhanori-pune");
    return (
        <>
            <Suspense fallback={<div className="page-loading-fallback">Loading properties...</div>}>
                <BuyProperties defaultLocation="Dhanori" defaultBhk="2" />
            </Suspense>
            <PublishedSeoRenderer urlPath="/2-bhk-in-dhanori-pune" record={initialSeo} />
        </>
    );
}
