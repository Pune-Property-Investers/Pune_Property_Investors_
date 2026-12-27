import type { Metadata } from "next";
import { Suspense } from "react";
import BuyProperties from "../../components/pages/BuyProperties";
import PublishedSeoRenderer from "../../components/seo/PublishedSeoRenderer";
import { fetchPublishedSeo, resolvePublishedMetadata } from "../../lib/seoResolver";

const BASE_METADATA: Metadata = {
    title: "2 BHK Flats in Kharadi, Pune | Verified Apartments & New Projects",
    description:
        "Browse verified 2 BHK flats in Kharadi, Pune. Compare carpet areas, RERA details, amenities, and direct developer pricing with 0% brokerage.",
    keywords: [
        "2 BHK Flats in Kharadi",
        "2 bhk in kharadi",
        "flats in kharadi",
        "properties in kharadi",
        "Pune Property Investors",
    ],
    alternates: { canonical: "/2-bhk-flats-in-kharadi/" },
    openGraph: {
        title: "2 BHK Flats in Kharadi, Pune | Pune Property Investors",
        description: "Explore verified 2 BHK flats and apartments in Kharadi, Pune with 0% brokerage.",
        url: "https://punepropertyinvestor.com/2-bhk-flats-in-kharadi/",
        siteName: "Pune Property Investors",
        type: "website",
    },
};

export async function generateMetadata(): Promise<Metadata> {
    return resolvePublishedMetadata("/2-bhk-flats-in-kharadi", BASE_METADATA);
}

export default async function TwoBhkFlatsInKharadiPage() {
    const initialSeo = await fetchPublishedSeo("/2-bhk-flats-in-kharadi");
    return (
        <>
            <Suspense fallback={<div className="page-loading-fallback">Loading properties...</div>}>
                <BuyProperties defaultLocation="Kharadi" defaultBhk="2" />
            </Suspense>
            <PublishedSeoRenderer urlPath="/2-bhk-flats-in-kharadi" record={initialSeo} />
        </>
    );
}
