import type { Metadata } from "next";
import { Suspense } from "react";
import BuyProperties from "../../components/pages/BuyProperties";
import PublishedSeoRenderer from "../../components/seo/PublishedSeoRenderer";
import { fetchPublishedSeo, resolvePublishedMetadata } from "../../lib/seoResolver";

const BASE_METADATA: Metadata = {
    title: "Wagholi Flat for Sale | Verified 2 & 3 BHK Homes in Pune",
    description:
        "Find a verified Wagholi flat for sale in Pune. Compare 2 BHK & 3 BHK apartments, pricing, and possession dates with 0% brokerage.",
    keywords: [
        "wagholi flat for sale",
        "buy flat in wagholi",
        "Flats in Wagholi",
        "2 BHK Flats in Wagholi",
        "Pune Property Investors",
    ],
    alternates: { canonical: "/wagholi-flat-for-sale/" },
    openGraph: {
        title: "Wagholi Flat for Sale | Pune Property Investors",
        description: "Explore verified flats for sale in Wagholi, Pune with 0% brokerage.",
        url: "https://punepropertyinvestor.com/wagholi-flat-for-sale/",
        siteName: "Pune Property Investors",
        type: "website",
    },
};

export async function generateMetadata(): Promise<Metadata> {
    return resolvePublishedMetadata("/wagholi-flat-for-sale", BASE_METADATA);
}

export default async function WagholiFlatForSalePage() {
    const initialSeo = await fetchPublishedSeo("/wagholi-flat-for-sale");
    return (
        <>
            <Suspense fallback={<div className="page-loading-fallback">Loading properties...</div>}>
                <BuyProperties defaultLocation="Wagholi" />
            </Suspense>
            <PublishedSeoRenderer urlPath="/wagholi-flat-for-sale" record={initialSeo} />
        </>
    );
}
