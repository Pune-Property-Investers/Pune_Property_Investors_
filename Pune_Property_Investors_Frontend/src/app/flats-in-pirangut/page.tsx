import type { Metadata } from "next";
import KeywordLandingPage from "../../components/seo/KeywordLandingPage";
import { buildKeywordMetadata } from "../../lib/keywordSeo";
import { resolvePublishedMetadata } from "../../lib/seoResolver";

const BASE_METADATA: Metadata = buildKeywordMetadata({
    path: "/flats-in-pirangut",
    title: "Flats in Pirangut, Pune | Flat for Sale in Pirangut — Pune Property Investors",
    description:
        "Explore verified flats in Pirangut, Pune. Browse 2 BHK, 3 BHK & luxury flats for sale in Pirangut with transparent pricing and 0% brokerage.",
    keywords: [
        "flats in Pirangut",
        "flat for sale in Pirangut",
        "properties in Pirangut",
        "flats in pune",
        "flat for sale",
        "flat sale in pune",
        "properties in pune",
        "pune properties",
    ],
});

export async function generateMetadata(): Promise<Metadata> {
    return resolvePublishedMetadata("/flats-in-pirangut", BASE_METADATA);
}

export default async function FlatsInPirangutPage() {
    return <KeywordLandingPage urlPath="/flats-in-pirangut" defaultLocation="Pirangut" />;
}
