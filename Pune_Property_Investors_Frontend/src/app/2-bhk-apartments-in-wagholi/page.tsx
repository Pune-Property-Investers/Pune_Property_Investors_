import type { Metadata } from "next";
import { Suspense } from "react";
import BuyProperties from "../../components/pages/BuyProperties";
import PublishedSeoRenderer from "../../components/seo/PublishedSeoRenderer";
import { fetchPublishedSeo, resolvePublishedMetadata } from "../../lib/seoResolver";

const BASE_METADATA: Metadata = {
    title: "2 BHK Apartments in Wagholi, Pune | Verified Residential Projects",
    description:
        "Browse modern 2 BHK apartments in Wagholi, Pune. View RERA-verified floor plans, amenities, and direct developer pricing with 0% brokerage.",
    keywords: [
        "2 bhk apartments in wagholi",
        "2 BHK Flats in Wagholi",
        "2 bhk in wagholi",
        "Flats in Wagholi",
        "Pune Property Investors",
    ],
    alternates: { canonical: "/2-bhk-apartments-in-wagholi/" },
    openGraph: {
        title: "2 BHK Apartments in Wagholi, Pune | Pune Property Investors",
        description: "Explore verified 2 BHK apartments in Wagholi, Pune with 0% brokerage.",
        url: "https://punepropertyinvestor.com/2-bhk-apartments-in-wagholi/",
        siteName: "Pune Property Investors",
        type: "website",
    },
};

export async function generateMetadata(): Promise<Metadata> {
    return resolvePublishedMetadata("/2-bhk-apartments-in-wagholi", BASE_METADATA);
}

export default async function TwoBhkApartmentsInWagholiPage() {
    const initialSeo = await fetchPublishedSeo("/2-bhk-apartments-in-wagholi");
    return (
        <>
            <Suspense fallback={<div className="page-loading-fallback">Loading properties...</div>}>
                <BuyProperties defaultLocation="Wagholi" defaultBhk="2" defaultPropertyType="Apartment" />
            </Suspense>
            <PublishedSeoRenderer urlPath="/2-bhk-apartments-in-wagholi" record={initialSeo} />
        </>
    );
}
