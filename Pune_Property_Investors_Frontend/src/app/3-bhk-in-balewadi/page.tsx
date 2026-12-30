import type { Metadata } from "next";
import KeywordLandingPage from "../../components/seo/KeywordLandingPage";
import { buildKeywordMetadata } from "../../lib/keywordSeo";
import { resolvePublishedMetadata } from "../../lib/seoResolver";

const BASE_METADATA: Metadata = buildKeywordMetadata({
    path: "/3-bhk-in-balewadi",
    title: "3 BHK in Balewadi, Pune | 3 BHK Flats for Sale in Balewadi — Pune Property Investors",
    description:
        "Discover verified 3 BHK flats in Balewadi, Pune. Compare spacious 3 BHK apartments, floor plans, and builder pricing in Balewadi with 0% brokerage.",
    keywords: [
        "3 bhk in Balewadi",
        "3 bhk flats in Balewadi",
        "3 bhk flat for sale in Balewadi",
        "flats in Balewadi",
        "3 bhk in pune",
        "flats in pune",
        "properties in pune",
        "pune properties",
    ],
});

export async function generateMetadata(): Promise<Metadata> {
    return resolvePublishedMetadata("/3-bhk-in-balewadi", BASE_METADATA);
}

export default async function ThreeBhkInBalewadiPage() {
    return <KeywordLandingPage urlPath="/3-bhk-in-balewadi" defaultLocation="Balewadi" />;
}
