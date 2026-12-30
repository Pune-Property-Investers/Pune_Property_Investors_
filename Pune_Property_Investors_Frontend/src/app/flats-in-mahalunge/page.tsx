import type { Metadata } from "next";
import KeywordLandingPage from "../../components/seo/KeywordLandingPage";
import { buildKeywordMetadata } from "../../lib/keywordSeo";
import { resolvePublishedMetadata } from "../../lib/seoResolver";

const BASE_METADATA: Metadata = buildKeywordMetadata({
    path: "/flats-in-mahalunge",
    title: "Flats in Mahalunge, Pune | Flat for Sale in Mahalunge — Pune Property Investors",
    description:
        "Explore verified flats in Mahalunge, Pune. Browse 2 BHK, 3 BHK & luxury flats for sale in Mahalunge with transparent pricing and 0% brokerage.",
    keywords: [
        "flats in Mahalunge",
        "flat for sale in Mahalunge",
        "properties in Mahalunge",
        "flats in pune",
        "flat for sale",
        "flat sale in pune",
        "properties in pune",
        "pune properties",
    ],
});

export async function generateMetadata(): Promise<Metadata> {
    return resolvePublishedMetadata("/flats-in-mahalunge", BASE_METADATA);
}

export default async function FlatsInMahalungePage() {
    return <KeywordLandingPage urlPath="/flats-in-mahalunge" defaultLocation="Mahalunge" />;
}
