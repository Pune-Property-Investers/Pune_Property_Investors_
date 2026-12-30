import type { Metadata } from "next";
import KeywordLandingPage from "../../components/seo/KeywordLandingPage";
import { buildKeywordMetadata } from "../../lib/keywordSeo";
import { resolvePublishedMetadata } from "../../lib/seoResolver";

const BASE_METADATA: Metadata = buildKeywordMetadata({
    path: "/3-bhk-in-pirangut",
    title: "3 BHK in Pirangut, Pune | 3 BHK Flats for Sale in Pirangut — Pune Property Investors",
    description:
        "Discover verified 3 BHK flats in Pirangut, Pune. Compare spacious 3 BHK apartments, floor plans, and builder pricing in Pirangut with 0% brokerage.",
    keywords: [
        "3 bhk in Pirangut",
        "3 bhk flats in Pirangut",
        "3 bhk flat for sale in Pirangut",
        "flats in Pirangut",
        "3 bhk in pune",
        "flats in pune",
        "properties in pune",
        "pune properties",
    ],
});

export async function generateMetadata(): Promise<Metadata> {
    return resolvePublishedMetadata("/3-bhk-in-pirangut", BASE_METADATA);
}

export default async function ThreeBhkInPirangutPage() {
    return <KeywordLandingPage urlPath="/3-bhk-in-pirangut" defaultLocation="Pirangut" />;
}
