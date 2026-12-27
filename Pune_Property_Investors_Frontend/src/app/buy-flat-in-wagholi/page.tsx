import type { Metadata } from "next";
import { Suspense } from "react";
import BuyProperties from "../../components/pages/BuyProperties";
import PublishedSeoRenderer from "../../components/seo/PublishedSeoRenderer";
import { fetchPublishedSeo, resolvePublishedMetadata } from "../../lib/seoResolver";

const BASE_METADATA: Metadata = {
    title: "Buy Flat in Wagholi, Pune | Zero-Brokerage Verified Homes",
    description:
        "Looking to buy flat in Wagholi, Pune? Explore verified 2 & 3 BHK residences, ready-to-move apartments, and new projects with 0% brokerage.",
    keywords: [
        "buy flat in wagholi",
        "wagholi flat for sale",
        "Flats in Wagholi",
        "2 bhk in wagholi",
        "new projects in wagholi",
    ],
    alternates: { canonical: "/buy-flat-in-wagholi/" },
    openGraph: {
        title: "Buy Flat in Wagholi, Pune | Pune Property Investors",
        description: "Buy verified flats in Wagholi, Pune with 0% brokerage.",
        url: "https://punepropertyinvestor.com/buy-flat-in-wagholi/",
        siteName: "Pune Property Investors",
        type: "website",
    },
};

export async function generateMetadata(): Promise<Metadata> {
    return resolvePublishedMetadata("/buy-flat-in-wagholi", BASE_METADATA);
}

export default async function BuyFlatInWagholiPage() {
    const initialSeo = await fetchPublishedSeo("/buy-flat-in-wagholi");
    return (
        <>
            <Suspense fallback={<div className="page-loading-fallback">Loading properties...</div>}>
                <BuyProperties defaultLocation="Wagholi" />
            </Suspense>
            <PublishedSeoRenderer urlPath="/buy-flat-in-wagholi" record={initialSeo} />
        </>
    );
}
