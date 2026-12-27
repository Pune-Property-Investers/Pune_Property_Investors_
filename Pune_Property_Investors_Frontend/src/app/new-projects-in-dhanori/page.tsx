import type { Metadata } from "next";
import { Suspense } from "react";
import BuyProperties from "../../components/pages/BuyProperties";
import PublishedSeoRenderer from "../../components/seo/PublishedSeoRenderer";
import { fetchPublishedSeo, resolvePublishedMetadata } from "../../lib/seoResolver";

const BASE_METADATA: Metadata = {
    title: "New Projects in Dhanori, Pune | Upcoming & Under-Construction Flats",
    description:
        "Discover new projects in Dhanori, Pune. View RERA-approved 2 & 3 BHK residential launches, floor plans, and direct developer pricing.",
    keywords: [
        "new projects in dhanori",
        "Dhanori properties",
        "2 BHK Flats in Dhanori",
        "3 BHK Flats in Dhanori",
        "apartments in dhanori",
    ],
    alternates: { canonical: "/new-projects-in-dhanori/" },
    openGraph: {
        title: "New Projects in Dhanori, Pune | Pune Property Investors",
        description: "Explore new residential projects and launches in Dhanori, Pune with 0% brokerage.",
        url: "https://punepropertyinvestor.com/new-projects-in-dhanori/",
        siteName: "Pune Property Investors",
        type: "website",
    },
};

export async function generateMetadata(): Promise<Metadata> {
    return resolvePublishedMetadata("/new-projects-in-dhanori", BASE_METADATA);
}

export default async function NewProjectsInDhanoriPage() {
    const initialSeo = await fetchPublishedSeo("/new-projects-in-dhanori");
    return (
        <>
            <Suspense fallback={<div className="page-loading-fallback">Loading properties...</div>}>
                <BuyProperties defaultLocation="Dhanori" />
            </Suspense>
            <PublishedSeoRenderer urlPath="/new-projects-in-dhanori" record={initialSeo} />
        </>
    );
}
