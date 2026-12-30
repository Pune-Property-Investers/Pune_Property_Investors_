import type { Metadata } from "next";
import KeywordLandingPage from "../../components/seo/KeywordLandingPage";
import { buildKeywordMetadata } from "../../lib/keywordSeo";
import { resolvePublishedMetadata } from "../../lib/seoResolver";

const BASE_METADATA: Metadata = buildKeywordMetadata({
    path: "/flats-in-mundhwa",
    title: "Flats in Mundhwa, Pune | Flat for Sale in Mundhwa — Pune Property Investors",
    description:
        "Explore verified flats in Mundhwa, Pune. Browse 2 BHK, 3 BHK & luxury flats for sale in Mundhwa with transparent pricing and 0% brokerage.",
    keywords: [
        "flats in Mundhwa",
        "flat for sale in Mundhwa",
        "properties in Mundhwa",
        "flats in pune",
        "flat for sale",
        "flat sale in pune",
        "properties in pune",
        "pune properties",
    ],
});

export async function generateMetadata(): Promise<Metadata> {
    return resolvePublishedMetadata("/flats-in-mundhwa", BASE_METADATA);
}

export default async function FlatsInMundhwaPage() {
    return <KeywordLandingPage urlPath="/flats-in-mundhwa" defaultLocation="Mundhwa" />;
}
