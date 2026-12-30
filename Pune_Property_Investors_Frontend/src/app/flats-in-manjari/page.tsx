import type { Metadata } from "next";
import KeywordLandingPage from "../../components/seo/KeywordLandingPage";
import { buildKeywordMetadata } from "../../lib/keywordSeo";
import { resolvePublishedMetadata } from "../../lib/seoResolver";

const BASE_METADATA: Metadata = buildKeywordMetadata({
    path: "/flats-in-manjari",
    title: "Flats in Manjari, Pune | Flat for Sale in Manjari — Pune Property Investors",
    description:
        "Explore verified flats in Manjari, Pune. Browse 2 BHK, 3 BHK & luxury flats for sale in Manjari with transparent pricing and 0% brokerage.",
    keywords: [
        "flats in Manjari",
        "flat for sale in Manjari",
        "properties in Manjari",
        "flats in pune",
        "flat for sale",
        "flat sale in pune",
        "properties in pune",
        "pune properties",
    ],
});

export async function generateMetadata(): Promise<Metadata> {
    return resolvePublishedMetadata("/flats-in-manjari", BASE_METADATA);
}

export default async function FlatsInManjariPage() {
    return <KeywordLandingPage urlPath="/flats-in-manjari" defaultLocation="Manjari" />;
}
