import type { Metadata } from "next";
import KeywordLandingPage from "../../components/seo/KeywordLandingPage";
import { buildKeywordMetadata } from "../../lib/keywordSeo";
import { resolvePublishedMetadata } from "../../lib/seoResolver";

const BASE_METADATA: Metadata = buildKeywordMetadata({
    path: "/flats-in-hinjewadi",
    title: "Flats in Hinjewadi, Pune | Flat for Sale in Hinjewadi — Pune Property Investors",
    description:
        "Explore verified flats in Hinjewadi, Pune. Browse 2 BHK, 3 BHK & luxury flats for sale in Hinjewadi with transparent pricing and 0% brokerage.",
    keywords: [
        "flats in Hinjewadi",
        "flat for sale in Hinjewadi",
        "properties in Hinjewadi",
        "flats in pune",
        "flat for sale",
        "flat sale in pune",
        "properties in pune",
        "pune properties",
    ],
});

export async function generateMetadata(): Promise<Metadata> {
    return resolvePublishedMetadata("/flats-in-hinjewadi", BASE_METADATA);
}

export default async function FlatsInHinjewadiPage() {
    return <KeywordLandingPage urlPath="/flats-in-hinjewadi" defaultLocation="Hinjewadi" />;
}
