import type { Metadata } from "next";
import KeywordLandingPage from "../../components/seo/KeywordLandingPage";
import { buildKeywordMetadata } from "../../lib/keywordSeo";
import { resolvePublishedMetadata } from "../../lib/seoResolver";

const BASE_METADATA: Metadata = buildKeywordMetadata({
    path: "/flats-in-bavdhan",
    title: "Flats in Bavdhan, Pune | Flat for Sale in Bavdhan — Pune Property Investors",
    description:
        "Explore verified flats in Bavdhan, Pune. Browse 2 BHK, 3 BHK & luxury flats for sale in Bavdhan with transparent pricing and 0% brokerage.",
    keywords: [
        "flats in Bavdhan",
        "flat for sale in Bavdhan",
        "properties in Bavdhan",
        "flats in pune",
        "flat for sale",
        "flat sale in pune",
        "properties in pune",
        "pune properties",
    ],
});

export async function generateMetadata(): Promise<Metadata> {
    return resolvePublishedMetadata("/flats-in-bavdhan", BASE_METADATA);
}

export default async function FlatsInBavdhanPage() {
    return <KeywordLandingPage urlPath="/flats-in-bavdhan" defaultLocation="Bavdhan" />;
}
