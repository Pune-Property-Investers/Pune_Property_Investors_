import type { Metadata } from "next";
import { Suspense } from "react";
import BuyProperties from "../../components/pages/BuyProperties";
import PublishedSeoRenderer from "../../components/seo/PublishedSeoRenderer";
import { fetchPublishedSeo, resolvePublishedMetadata } from "../../lib/seoResolver";

const BASE_METADATA: Metadata = {
    title: "Flats in Dhanori, Pune | 2 & 3 BHK Properties & New Projects",
    description:
        "Discover verified flats in Dhanori, Pune. Explore 2 BHK, 3 BHK apartments, ready-to-move homes, and new launches with 0% brokerage.",
    keywords: [
        "flats in dhanori",
        "2 BHK Flats in Dhanori",
        "3 BHK Flats in Dhanori",
        "apartments in dhanori",
        "flats for sale in dhanori",
        "Dhanori properties",
    ],
    alternates: { canonical: "/flats-in-dhanori/" },
    openGraph: {
        title: "Flats in Dhanori, Pune | Pune Property Investors",
        description: "Explore verified flats and residential projects in Dhanori, Pune with 0% brokerage.",
        url: "https://punepropertyinvestor.com/flats-in-dhanori/",
        siteName: "Pune Property Investors",
        type: "website",
    },
};

export async function generateMetadata(): Promise<Metadata> {
    return resolvePublishedMetadata("/flats-in-dhanori", BASE_METADATA);
}

export default async function FlatsInDhanoriPage() {
    const initialSeo = await fetchPublishedSeo("/flats-in-dhanori");
    return (
        <>
            <Suspense fallback={<div className="page-loading-fallback">Loading properties...</div>}>
                <BuyProperties defaultLocation="Dhanori" />
            </Suspense>
            <PublishedSeoRenderer urlPath="/flats-in-dhanori" record={initialSeo} />
        </>
    );
}
