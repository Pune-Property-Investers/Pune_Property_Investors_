import type { Metadata } from "next";
import { Suspense } from "react";
import BuyProperties from "../../components/pages/BuyProperties";
import PublishedSeoRenderer from "../../components/seo/PublishedSeoRenderer";
import { fetchPublishedSeo, resolvePublishedMetadata } from "../../lib/seoResolver";

const BASE_METADATA: Metadata = {
    title: "Dhanori Flats for Sale | Verified 2 & 3 BHK Homes in Pune",
    description:
        "Explore Dhanori flats for sale in Pune. Compare verified 2 BHK and 3 BHK apartments, pricing, and possession dates with 0% brokerage.",
    keywords: [
        "Dhanori Flats for Sale",
        "flats for sale in dhanori",
        "flats in dhanori",
        "2 BHK Flats in Dhanori",
        "3 BHK Flats in Dhanori",
    ],
    alternates: { canonical: "/dhanori-flats-for-sale/" },
    openGraph: {
        title: "Dhanori Flats for Sale | Pune Property Investors",
        description: "Explore verified flats for sale in Dhanori, Pune with 0% brokerage.",
        url: "https://punepropertyinvestor.com/dhanori-flats-for-sale/",
        siteName: "Pune Property Investors",
        type: "website",
    },
};

export async function generateMetadata(): Promise<Metadata> {
    return resolvePublishedMetadata("/dhanori-flats-for-sale", BASE_METADATA);
}

export default async function DhanoriFlatsForSalePage() {
    const initialSeo = await fetchPublishedSeo("/dhanori-flats-for-sale");
    return (
        <>
            <Suspense fallback={<div className="page-loading-fallback">Loading properties...</div>}>
                <BuyProperties defaultLocation="Dhanori" />
            </Suspense>
            <PublishedSeoRenderer urlPath="/dhanori-flats-for-sale" record={initialSeo} />
        </>
    );
}
