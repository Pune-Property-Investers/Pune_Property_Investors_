import type { Metadata } from "next";
import { Suspense } from "react";
import BuyProperties from "../../components/pages/BuyProperties";
import PublishedSeoRenderer from "../../components/seo/PublishedSeoRenderer";
import { fetchPublishedSeo, resolvePublishedMetadata } from "../../lib/seoResolver";

const BASE_METADATA: Metadata = {
    title: "3 BHK Flats in Dhanori, Pune | Verified Properties & New Launches",
    description:
        "Explore verified 3 BHK flats in Dhanori, Pune. Check carpet area, RERA details, pricing, and direct developer offers with 0% brokerage.",
    keywords: [
        "3 BHK Flats in Dhanori",
        "3 bhk in dhanori",
        "apartments in dhanori",
        "Dhanori Flats for Sale",
        "Pune Property Investors",
    ],
    alternates: { canonical: "/3-bhk-flats-in-dhanori/" },
    openGraph: {
        title: "3 BHK Flats in Dhanori, Pune | Pune Property Investors",
        description: "Explore verified 3 BHK flats and new residential projects in Dhanori, Pune with 0% brokerage.",
        url: "https://punepropertyinvestor.com/3-bhk-flats-in-dhanori/",
        siteName: "Pune Property Investors",
        type: "website",
    },
};

export async function generateMetadata(): Promise<Metadata> {
    return resolvePublishedMetadata("/3-bhk-flats-in-dhanori", BASE_METADATA);
}

export default async function ThreeBhkFlatsInDhanoriPage() {
    const initialSeo = await fetchPublishedSeo("/3-bhk-flats-in-dhanori");
    return (
        <>
            <Suspense fallback={<div className="page-loading-fallback">Loading properties...</div>}>
                <BuyProperties defaultLocation="Dhanori" defaultBhk="3" />
            </Suspense>
            <PublishedSeoRenderer urlPath="/3-bhk-flats-in-dhanori" record={initialSeo} />
        </>
    );
}
