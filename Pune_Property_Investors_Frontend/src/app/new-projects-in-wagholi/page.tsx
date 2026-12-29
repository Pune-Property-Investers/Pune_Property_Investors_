import type { Metadata } from "next";
import { Suspense } from "react";
import BuyProperties from "../../components/pages/BuyProperties";
import PublishedSeoRenderer from "../../components/seo/PublishedSeoRenderer";
import { fetchPublishedSeo, resolvePublishedMetadata } from "../../lib/seoResolver";

const BASE_METADATA: Metadata = {
    title: "New Projects in Wagholi, Pune | Upcoming & Under-Construction Flats",
    description:
        "Explore new projects in Wagholi, Pune. View RERA-approved 2 & 3 BHK residential launches, floor plans, and direct developer pricing.",
    keywords: [
        "new projects in wagholi",
        "Flats in Wagholi",
        "2 BHK Flats in Wagholi",
        "wagholi flat for sale",
        "Pune Property Investors",
    ],
    alternates: { canonical: "/new-projects-in-wagholi/" },
    openGraph: {
        title: "New Projects in Wagholi, Pune | Pune Property Investors",
        description: "Explore new residential projects and launches in Wagholi, Pune with 0% brokerage.",
        url: "https://punepropertyinvestor.com/new-projects-in-wagholi/",
        siteName: "Pune Property Investors",
        type: "website",
    },
};

export async function generateMetadata(): Promise<Metadata> {
    return resolvePublishedMetadata("/new-projects-in-wagholi", BASE_METADATA);
}

export default async function NewProjectsInWagholiPage() {
    const initialSeo = await fetchPublishedSeo("/new-projects-in-wagholi");
    return (
        <>
            <Suspense fallback={<div className="page-loading-fallback">Loading properties...</div>}>
                <BuyProperties defaultLocation="Wagholi" />
            </Suspense>
            <PublishedSeoRenderer urlPath="/new-projects-in-wagholi" record={initialSeo} />
        </>
    );
}
