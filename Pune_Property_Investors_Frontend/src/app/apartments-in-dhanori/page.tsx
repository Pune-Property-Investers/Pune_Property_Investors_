import type { Metadata } from "next";
import { Suspense } from "react";
import BuyProperties from "../../components/pages/BuyProperties";
import PublishedSeoRenderer from "../../components/seo/PublishedSeoRenderer";
import { fetchPublishedSeo, resolvePublishedMetadata } from "../../lib/seoResolver";

const BASE_METADATA: Metadata = {
    title: "Apartments in Dhanori, Pune | Verified Residential Projects",
    description:
        "Browse modern apartments in Dhanori, Pune. View RERA-verified 2 & 3 BHK residences, floor plans, and direct developer pricing.",
    keywords: [
        "apartments in dhanori",
        "flats in dhanori",
        "2 bhk in dhanori pune",
        "3 bhk in dhanori",
        "Dhanori properties",
    ],
    alternates: { canonical: "/apartments-in-dhanori/" },
    openGraph: {
        title: "Apartments in Dhanori, Pune | Pune Property Investors",
        description: "Explore verified apartments and residential communities in Dhanori, Pune with 0% brokerage.",
        url: "https://punepropertyinvestor.com/apartments-in-dhanori/",
        siteName: "Pune Property Investors",
        type: "website",
    },
};

export async function generateMetadata(): Promise<Metadata> {
    return resolvePublishedMetadata("/apartments-in-dhanori", BASE_METADATA);
}

export default async function ApartmentsInDhanoriPage() {
    const initialSeo = await fetchPublishedSeo("/apartments-in-dhanori");
    return (
        <>
            <Suspense fallback={<div className="page-loading-fallback">Loading properties...</div>}>
                <BuyProperties defaultLocation="Dhanori" defaultPropertyType="Apartment" />
            </Suspense>
            <PublishedSeoRenderer urlPath="/apartments-in-dhanori" record={initialSeo} />
        </>
    );
}
