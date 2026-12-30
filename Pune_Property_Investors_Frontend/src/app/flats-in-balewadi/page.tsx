import type { Metadata } from "next";
import KeywordLandingPage from "../../components/seo/KeywordLandingPage";
import { buildKeywordMetadata } from "../../lib/keywordSeo";
import { resolvePublishedMetadata } from "../../lib/seoResolver";

const BASE_METADATA: Metadata = buildKeywordMetadata({
    path: "/flats-in-balewadi",
    title: "Flats in Balewadi, Pune | Flat for Sale in Balewadi — Pune Property Investors",
    description:
        "Explore verified flats in Balewadi, Pune. Browse 2 BHK, 3 BHK & luxury flats for sale in Balewadi with transparent pricing and 0% brokerage.",
    keywords: [
        "flats in Balewadi",
        "flat for sale in Balewadi",
        "properties in Balewadi",
        "flats in pune",
        "flat for sale",
        "flat sale in pune",
        "properties in pune",
        "pune properties",
    ],
});

export async function generateMetadata(): Promise<Metadata> {
    return resolvePublishedMetadata("/flats-in-balewadi", BASE_METADATA);
}

export default async function FlatsInBalewadiPage() {
    return <KeywordLandingPage urlPath="/flats-in-balewadi" defaultLocation="Balewadi" />;
}
