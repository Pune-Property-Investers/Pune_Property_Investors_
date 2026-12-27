import type { Metadata } from "next";
import { Suspense } from "react";
import BuyProperties from "../../components/pages/BuyProperties";
import PublishedSeoRenderer from "../../components/seo/PublishedSeoRenderer";
import { fetchPublishedSeo, resolvePublishedMetadata } from "../../lib/seoResolver";

const BASE_METADATA: Metadata = {
    title: "3 BHK Flats in Keshav Nagar, Pune | Verified Properties & New Launches",
    description:
        "Browse verified 3 BHK flats in Keshav Nagar, Pune. Compare carpet areas, RERA details, amenities, and direct developer pricing with 0% brokerage.",
    keywords: [
        "3 bhk flats in keshav nagar",
        "3 bhk in keshav nagar",
        "flats in keshav nagar",
        "Keshav Nagar properties",
        "Pune Property Investors",
    ],
    alternates: { canonical: "/3-bhk-flats-in-keshav-nagar/" },
    openGraph: {
        title: "3 BHK Flats in Keshav Nagar, Pune | Pune Property Investors",
        description: "Explore verified 3 BHK flats and apartments in Keshav Nagar, Pune with 0% brokerage.",
        url: "https://punepropertyinvestor.com/3-bhk-flats-in-keshav-nagar/",
        siteName: "Pune Property Investors",
        type: "website",
    },
};

export async function generateMetadata(): Promise<Metadata> {
    return resolvePublishedMetadata("/3-bhk-flats-in-keshav-nagar", BASE_METADATA);
}

export default async function ThreeBhkFlatsInKeshavNagarPage() {
    const initialSeo = await fetchPublishedSeo("/3-bhk-flats-in-keshav-nagar");
    return (
        <>
            <Suspense fallback={<div className="page-loading-fallback">Loading properties...</div>}>
                <BuyProperties defaultLocation="Keshav Nagar" defaultBhk="3" />
            </Suspense>
            <PublishedSeoRenderer urlPath="/3-bhk-flats-in-keshav-nagar" record={initialSeo} />
        </>
    );
}
