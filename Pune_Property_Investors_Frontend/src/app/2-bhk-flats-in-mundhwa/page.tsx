import type { Metadata } from "next";
import { Suspense } from "react";
import BuyProperties from "../../components/pages/BuyProperties";
import PublishedSeoRenderer from "../../components/seo/PublishedSeoRenderer";
import { fetchPublishedSeo, resolvePublishedMetadata } from "../../lib/seoResolver";

const BASE_METADATA: Metadata = {
    title: "2 BHK Flats in Mundhwa, Pune | Verified Apartments & New Projects",
    description:
        "Browse verified 2 BHK flats in Mundhwa, Pune. Compare carpet areas, RERA details, amenities, and direct developer pricing with 0% brokerage.",
    keywords: [
        "2 BHK Flats in Mundhwa",
        "2 BHK in Mundhwa",
        "flats in mundhwa",
        "Mundhwa properties",
        "Pune Property Investors",
    ],
    alternates: { canonical: "/2-bhk-flats-in-mundhwa/" },
    openGraph: {
        title: "2 BHK Flats in Mundhwa, Pune | Pune Property Investors",
        description: "Explore verified 2 BHK flats and apartments in Mundhwa, Pune with 0% brokerage.",
        url: "https://punepropertyinvestor.com/2-bhk-flats-in-mundhwa/",
        siteName: "Pune Property Investors",
        type: "website",
    },
};

export async function generateMetadata(): Promise<Metadata> {
    return resolvePublishedMetadata("/2-bhk-flats-in-mundhwa", BASE_METADATA);
}

export default async function TwoBhkFlatsInMundhwaPage() {
    const initialSeo = await fetchPublishedSeo("/2-bhk-flats-in-mundhwa");
    return (
        <>
            <Suspense fallback={<div className="page-loading-fallback">Loading properties...</div>}>
                <BuyProperties defaultLocation="Mundhwa" defaultBhk="2" />
            </Suspense>
            <PublishedSeoRenderer urlPath="/2-bhk-flats-in-mundhwa" record={initialSeo} />
        </>
    );
}
