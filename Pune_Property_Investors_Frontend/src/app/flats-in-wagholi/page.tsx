import type { Metadata } from "next";
import { Suspense } from "react";
import BuyProperties from "../../components/pages/BuyProperties";
import PublishedSeoRenderer from "../../components/seo/PublishedSeoRenderer";
import { fetchPublishedSeo, resolvePublishedMetadata } from "../../lib/seoResolver";

const BASE_METADATA: Metadata = {
    title: "Flats in Wagholi, Pune | 2 & 3 BHK Properties & New Projects",
    description:
        "Discover verified flats in Wagholi, Pune. Explore 2 BHK, 3 BHK apartments, ready-to-move homes, and new residential launches with 0% brokerage.",
    keywords: [
        "Flats in Wagholi",
        "2 BHK Flats in Wagholi",
        "wagholi flat for sale",
        "buy flat in wagholi",
        "new projects in wagholi",
    ],
    alternates: { canonical: "/flats-in-wagholi/" },
    openGraph: {
        title: "Flats in Wagholi, Pune | Pune Property Investors",
        description: "Explore verified flats and residential projects in Wagholi, Pune with 0% brokerage.",
        url: "https://punepropertyinvestor.com/flats-in-wagholi/",
        siteName: "Pune Property Investors",
        type: "website",
    },
};

export async function generateMetadata(): Promise<Metadata> {
    return resolvePublishedMetadata("/flats-in-wagholi", BASE_METADATA);
}

export default async function FlatsInWagholiPage() {
    const initialSeo = await fetchPublishedSeo("/flats-in-wagholi");
    return (
        <>
            <Suspense fallback={<div className="page-loading-fallback">Loading properties...</div>}>
                <BuyProperties defaultLocation="Wagholi" />
            </Suspense>
            <PublishedSeoRenderer urlPath="/flats-in-wagholi" record={initialSeo} />
        </>
    );
}
