import type { Metadata } from "next";
import KeywordLandingPage from "../../components/seo/KeywordLandingPage";
import { buildKeywordMetadata } from "../../lib/keywordSeo";
import { resolvePublishedMetadata } from "../../lib/seoResolver";

const BASE_METADATA: Metadata = buildKeywordMetadata({
    path: "/3-bhk-in-hinjewadi",
    title: "3 BHK in Hinjewadi, Pune | 3 BHK Flats for Sale in Hinjewadi — Pune Property Investors",
    description:
        "Discover verified 3 BHK flats in Hinjewadi, Pune. Compare spacious 3 BHK apartments, floor plans, and builder pricing in Hinjewadi with 0% brokerage.",
    keywords: [
        "3 bhk in Hinjewadi",
        "3 bhk flats in Hinjewadi",
        "3 bhk flat for sale in Hinjewadi",
        "flats in Hinjewadi",
        "3 bhk in pune",
        "flats in pune",
        "properties in pune",
        "pune properties",
    ],
});

export async function generateMetadata(): Promise<Metadata> {
    return resolvePublishedMetadata("/3-bhk-in-hinjewadi", BASE_METADATA);
}

export default async function ThreeBhkInHinjewadiPage() {
    return <KeywordLandingPage urlPath="/3-bhk-in-hinjewadi" defaultLocation="Hinjewadi" />;
}
