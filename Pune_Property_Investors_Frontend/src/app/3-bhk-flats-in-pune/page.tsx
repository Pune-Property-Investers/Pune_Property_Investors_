import type { Metadata } from "next";
import KeywordLandingPage from "../../components/seo/KeywordLandingPage";
import { buildKeywordMetadata } from "../../lib/keywordSeo";
import { resolvePublishedMetadata } from "../../lib/seoResolver";

const BASE_METADATA: Metadata = buildKeywordMetadata({
    path: "/3-bhk-flats-in-pune",
    title: "3 BHK Flats in Pune | Verified 3 BHK Apartments — Pune Property Investors",
    description:
        "Explore spacious 3 BHK flats in Pune across 22 prime localities including Kharadi, Baner, Wakad, Dhanori, Wagholi, and Hinjewadi with 0% brokerage.",
    keywords: [
        "3 bhk in pune",
        "3 bhk flats in pune",
        "3 bhk flat for sale in pune",
        "3 bhk apartments in pune",
        "flats in pune",
        "properties in pune",
        "pune properties",
    ],
});

export async function generateMetadata(): Promise<Metadata> {
    return resolvePublishedMetadata("/3-bhk-flats-in-pune", BASE_METADATA);
}

export default async function ThreeBhkFlatsInPunePage() {
    return <KeywordLandingPage urlPath="/3-bhk-flats-in-pune" />;
}
