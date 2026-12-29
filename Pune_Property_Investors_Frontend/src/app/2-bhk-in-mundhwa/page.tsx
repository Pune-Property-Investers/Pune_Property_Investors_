import type { Metadata } from "next";
import { Suspense } from "react";
import BuyProperties from "../../components/pages/BuyProperties";
import PublishedSeoRenderer from "../../components/seo/PublishedSeoRenderer";
import { fetchPublishedSeo, resolvePublishedMetadata } from "../../lib/seoResolver";

const BASE_METADATA: Metadata = {
    title: "2 BHK in Mundhwa, Pune | Ready & New Launch 2 BHK Homes",
    description:
        "Explore verified 2 BHK in Mundhwa, Pune. Check floor plans, pricing, possession dates, and zero-brokerage deals with Pune Property Investors.",
    keywords: [
        "2 BHK in Mundhwa",
        "2 BHK Flats in Mundhwa",
        "Mundhwa properties",
        "Pune Property Investors",
    ],
    alternates: { canonical: "/2-bhk-in-mundhwa/" },
    openGraph: {
        title: "2 BHK in Mundhwa, Pune | Pune Property Investors",
        description: "Explore verified 2 BHK flats and new residential projects in Mundhwa, Pune with 0% brokerage.",
        url: "https://punepropertyinvestor.com/2-bhk-in-mundhwa/",
        siteName: "Pune Property Investors",
        type: "website",
    },
};

export async function generateMetadata(): Promise<Metadata> {
    return resolvePublishedMetadata("/2-bhk-in-mundhwa", BASE_METADATA);
}

export default async function TwoBhkInMundhwaPage() {
    const initialSeo = await fetchPublishedSeo("/2-bhk-in-mundhwa");
    return (
        <>
            <Suspense fallback={<div className="page-loading-fallback">Loading properties...</div>}>
                <BuyProperties defaultLocation="Mundhwa" defaultBhk="2" />
            </Suspense>
            <PublishedSeoRenderer urlPath="/2-bhk-in-mundhwa" record={initialSeo} />
        </>
    );
}
