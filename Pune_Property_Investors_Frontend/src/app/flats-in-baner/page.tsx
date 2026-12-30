import type { Metadata } from "next";
import KeywordLandingPage from "../../components/seo/KeywordLandingPage";
import { buildKeywordMetadata } from "../../lib/keywordSeo";
import { resolvePublishedMetadata } from "../../lib/seoResolver";

const BASE_METADATA: Metadata = buildKeywordMetadata({
    path: "/flats-in-baner",
    title: "Flats in Baner, Pune | Flat for Sale in Baner — Pune Property Investors",
    description:
        "Explore verified flats in Baner, Pune. Browse 2 BHK, 3 BHK & luxury flats for sale in Baner with transparent pricing and 0% brokerage.",
    keywords: [
        "flats in Baner",
        "flat for sale in Baner",
        "properties in Baner",
        "flats in pune",
        "flat for sale",
        "flat sale in pune",
        "properties in pune",
        "pune properties",
    ],
});

export async function generateMetadata(): Promise<Metadata> {
    return resolvePublishedMetadata("/flats-in-baner", BASE_METADATA);
}

export default async function FlatsInBanerPage() {
    return <KeywordLandingPage urlPath="/flats-in-baner" defaultLocation="Baner" />;
}
