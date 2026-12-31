import type { Metadata } from "next";
import KeywordLandingPage from "../../components/seo/KeywordLandingPage";
import { buildKeywordMetadata } from "../../lib/keywordSeo";
import { resolvePublishedMetadata } from "../../lib/seoResolver";

const BASE_METADATA: Metadata = buildKeywordMetadata({
    path: "/3-bhk-in-mahalunge",
    title: "3 BHK in Mahalunge, Pune | 3 BHK Flats for Sale in Mahalunge — Pune Property Investors",
    description:
        "Discover verified 3 BHK flats in Mahalunge, Pune. Compare spacious 3 BHK apartments, floor plans, and builder pricing in Mahalunge with 0% brokerage.",
    keywords: [
        "3 bhk in Mahalunge",
        "3 bhk flats in Mahalunge",
        "3 bhk flat for sale in Mahalunge",
        "flats in Mahalunge",
        "3 bhk in pune",
        "flats in pune",
        "properties in pune",
        "pune properties",
    ],
});

export async function generateMetadata(): Promise<Metadata> {
    return resolvePublishedMetadata("/3-bhk-in-mahalunge", BASE_METADATA);
}

export default async function ThreeBhkInMahalungePage() {
    return <KeywordLandingPage urlPath="/3-bhk-in-mahalunge" defaultLocation="Mahalunge" />;
}
