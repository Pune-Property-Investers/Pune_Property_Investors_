import type { Metadata } from "next";
import KeywordLandingPage from "../../components/seo/KeywordLandingPage";
import { buildKeywordMetadata } from "../../lib/keywordSeo";
import { resolvePublishedMetadata } from "../../lib/seoResolver";

const BASE_METADATA: Metadata = buildKeywordMetadata({
    path: "/flats-in-wakad",
    title: "Flats in Wakad, Pune | Flat for Sale in Wakad — Pune Property Investors",
    description:
        "Explore verified flats in Wakad, Pune. Browse 2 BHK, 3 BHK & luxury flats for sale in Wakad with transparent pricing and 0% brokerage.",
    keywords: [
        "flats in Wakad",
        "flat for sale in Wakad",
        "properties in Wakad",
        "flats in pune",
        "flat for sale",
        "flat sale in pune",
        "properties in pune",
        "pune properties",
    ],
});

export async function generateMetadata(): Promise<Metadata> {
    return resolvePublishedMetadata("/flats-in-wakad", BASE_METADATA);
}

export default async function FlatsInWakadPage() {
    return <KeywordLandingPage urlPath="/flats-in-wakad" defaultLocation="Wakad" />;
}
