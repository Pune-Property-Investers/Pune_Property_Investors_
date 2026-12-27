import type { Metadata } from "next";
import { Suspense } from "react";
import BuyProperties from "../../components/pages/BuyProperties";
import PublishedSeoRenderer from "../../components/seo/PublishedSeoRenderer";
import { fetchPublishedSeo, resolvePublishedMetadata } from "../../lib/seoResolver";

const BASE_METADATA: Metadata = {
    title: "3 BHK Flats in Mundhwa, Pune | Verified Luxury Apartments",
    description:
        "Browse verified 3 BHK flats in Mundhwa, Pune. Compare carpet areas, RERA details, amenities, and direct developer pricing with 0% brokerage.",
    keywords: [
        "3 BHK Flats in Mundhwa",
        "3 BHK in Mundhwa",
        "Mundhwa properties",
        "Pune Property Investors",
    ],
    alternates: { canonical: "/3-bhk-flats-in-mundhwa/" },
    openGraph: {
        title: "3 BHK Flats in Mundhwa, Pune | Pune Property Investors",
        description: "Explore verified 3 BHK flats and apartments in Mundhwa, Pune with 0% brokerage.",
        url: "https://punepropertyinvestor.com/3-bhk-flats-in-mundhwa/",
        siteName: "Pune Property Investors",
        type: "website",
    },
};

export async function generateMetadata(): Promise<Metadata> {
    return resolvePublishedMetadata("/3-bhk-flats-in-mundhwa", BASE_METADATA);
}

export default async function ThreeBhkFlatsInMundhwaPage() {
    const initialSeo = await fetchPublishedSeo("/3-bhk-flats-in-mundhwa");
    return (
        <>
            <Suspense fallback={<div className="page-loading-fallback">Loading properties...</div>}>
                <BuyProperties defaultLocation="Mundhwa" defaultBhk="3" />
            </Suspense>
            <PublishedSeoRenderer urlPath="/3-bhk-flats-in-mundhwa" record={initialSeo} />
        </>
    );
}
