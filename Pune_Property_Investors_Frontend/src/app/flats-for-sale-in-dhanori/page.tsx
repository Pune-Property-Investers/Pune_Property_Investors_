import type { Metadata } from "next";
import { Suspense } from "react";
import BuyProperties from "../../components/pages/BuyProperties";
import PublishedSeoRenderer from "../../components/seo/PublishedSeoRenderer";
import { fetchPublishedSeo, resolvePublishedMetadata } from "../../lib/seoResolver";

const BASE_METADATA: Metadata = {
    title: "Flats for Sale in Dhanori, Pune | Ready & New Launch Homes",
    description:
        "Find verified flats for sale in Dhanori, Pune. Explore 2 BHK & 3 BHK apartments, carpet area details, and zero-brokerage deals.",
    keywords: [
        "flats for sale in dhanori",
        "Dhanori Flats for Sale",
        "flats in dhanori",
        "apartments in dhanori",
        "new projects in dhanori",
    ],
    alternates: { canonical: "/flats-for-sale-in-dhanori/" },
    openGraph: {
        title: "Flats for Sale in Dhanori, Pune | Pune Property Investors",
        description: "Explore verified flats for sale in Dhanori, Pune with 0% brokerage.",
        url: "https://punepropertyinvestor.com/flats-for-sale-in-dhanori/",
        siteName: "Pune Property Investors",
        type: "website",
    },
};

export async function generateMetadata(): Promise<Metadata> {
    return resolvePublishedMetadata("/flats-for-sale-in-dhanori", BASE_METADATA);
}

export default async function FlatsForSaleInDhanoriPage() {
    const initialSeo = await fetchPublishedSeo("/flats-for-sale-in-dhanori");
    return (
        <>
            <Suspense fallback={<div className="page-loading-fallback">Loading properties...</div>}>
                <BuyProperties defaultLocation="Dhanori" />
            </Suspense>
            <PublishedSeoRenderer urlPath="/flats-for-sale-in-dhanori" record={initialSeo} />
        </>
    );
}
