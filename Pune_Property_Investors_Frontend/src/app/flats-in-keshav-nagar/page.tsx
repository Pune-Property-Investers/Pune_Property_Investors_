import type { Metadata } from "next";
import { Suspense } from "react";
import BuyProperties from "../../components/pages/BuyProperties";
import PublishedSeoRenderer from "../../components/seo/PublishedSeoRenderer";
import { fetchPublishedSeo, resolvePublishedMetadata } from "../../lib/seoResolver";

const BASE_METADATA: Metadata = {
    title: "Flats in Keshav Nagar, Pune | 2 & 3 BHK Properties & New Projects",
    description:
        "Discover verified flats in Keshav Nagar, Pune. Explore 2 BHK, 3 BHK apartments, ready-to-move homes, and new residential launches with 0% brokerage.",
    keywords: [
        "flats in keshav nagar",
        "2 bhk in keshav nagar",
        "3 bhk in keshav nagar",
        "3 bhk flats in keshav nagar",
        "Keshav Nagar properties",
    ],
    alternates: { canonical: "/flats-in-keshav-nagar/" },
    openGraph: {
        title: "Flats in Keshav Nagar, Pune | Pune Property Investors",
        description: "Explore verified flats and residential projects in Keshav Nagar, Pune with 0% brokerage.",
        url: "https://punepropertyinvestor.com/flats-in-keshav-nagar/",
        siteName: "Pune Property Investors",
        type: "website",
    },
};

export async function generateMetadata(): Promise<Metadata> {
    return resolvePublishedMetadata("/flats-in-keshav-nagar", BASE_METADATA);
}

export default async function FlatsInKeshavNagarPage() {
    const initialSeo = await fetchPublishedSeo("/flats-in-keshav-nagar");
    return (
        <>
            <Suspense fallback={<div className="page-loading-fallback">Loading properties...</div>}>
                <BuyProperties defaultLocation="Keshav Nagar" />
            </Suspense>
            <PublishedSeoRenderer urlPath="/flats-in-keshav-nagar" record={initialSeo} />
        </>
    );
}
