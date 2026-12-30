import type { Metadata } from "next";
import KeywordLandingPage from "../../components/seo/KeywordLandingPage";
import { buildKeywordMetadata } from "../../lib/keywordSeo";
import { resolvePublishedMetadata } from "../../lib/seoResolver";

const BASE_METADATA: Metadata = buildKeywordMetadata({
    path: "/flat-sale-in-pune",
    title: "Flat Sale in Pune | Verified Flats for Sale in Pune — Pune Property Investors",
    description:
        "Browse the best flat sale in Pune across 22 prime localities including Kharadi, Dhanori, Wagholi, Baner, Wakad, and Hinjewadi with 0% brokerage.",
    keywords: ["flat sale in pune", "flat for sale", "flat sale", "flats in pune", "properties in pune", "pune properties", "flat", "flats"],
});

export async function generateMetadata(): Promise<Metadata> {
    return resolvePublishedMetadata("/flat-sale-in-pune", BASE_METADATA);
}

export default async function FlatSaleInPunePage() {
    return <KeywordLandingPage urlPath="/flat-sale-in-pune" />;
}
