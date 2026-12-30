import type { Metadata } from "next";
import KeywordLandingPage from "../../components/seo/KeywordLandingPage";
import { buildKeywordMetadata } from "../../lib/keywordSeo";
import { resolvePublishedMetadata } from "../../lib/seoResolver";

const BASE_METADATA: Metadata = buildKeywordMetadata({
    path: "/flats-in-charoli",
    title: "Flats in Charoli, Pune | Flat for Sale in Charoli — Pune Property Investors",
    description:
        "Explore verified flats in Charoli, Pune. Browse 2 BHK, 3 BHK & luxury flats for sale in Charoli with transparent pricing and 0% brokerage.",
    keywords: [
        "flats in Charoli",
        "flat for sale in Charoli",
        "properties in Charoli",
        "flats in pune",
        "flat for sale",
        "flat sale in pune",
        "properties in pune",
        "pune properties",
    ],
});

export async function generateMetadata(): Promise<Metadata> {
    return resolvePublishedMetadata("/flats-in-charoli", BASE_METADATA);
}

export default async function FlatsInCharoliPage() {
    return <KeywordLandingPage urlPath="/flats-in-charoli" defaultLocation="Charoli" />;
}
