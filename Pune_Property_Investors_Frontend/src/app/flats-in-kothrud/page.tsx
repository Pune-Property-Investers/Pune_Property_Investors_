import type { Metadata } from "next";
import KeywordLandingPage from "../../components/seo/KeywordLandingPage";
import { buildKeywordMetadata } from "../../lib/keywordSeo";
import { resolvePublishedMetadata } from "../../lib/seoResolver";

const BASE_METADATA: Metadata = buildKeywordMetadata({
    path: "/flats-in-kothrud",
    title: "Flats in Kothrud, Pune | Flat for Sale in Kothrud — Pune Property Investors",
    description:
        "Explore verified flats in Kothrud, Pune. Browse 2 BHK, 3 BHK & luxury flats for sale in Kothrud with transparent pricing and 0% brokerage.",
    keywords: [
        "flats in Kothrud",
        "flat for sale in Kothrud",
        "properties in Kothrud",
        "flats in pune",
        "flat for sale",
        "flat sale in pune",
        "properties in pune",
        "pune properties",
    ],
});

export async function generateMetadata(): Promise<Metadata> {
    return resolvePublishedMetadata("/flats-in-kothrud", BASE_METADATA);
}

export default async function FlatsInKothrudPage() {
    return <KeywordLandingPage urlPath="/flats-in-kothrud" defaultLocation="Kothrud" />;
}
