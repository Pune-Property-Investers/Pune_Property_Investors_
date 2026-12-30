import type { Metadata } from "next";
import KeywordLandingPage from "../../components/seo/KeywordLandingPage";
import { buildKeywordMetadata } from "../../lib/keywordSeo";
import { resolvePublishedMetadata } from "../../lib/seoResolver";

const BASE_METADATA: Metadata = buildKeywordMetadata({
    path: "/flat-for-sale",
    title: "Flat for Sale in Pune | Verified 2 BHK & 3 BHK Flats — Pune Property Investors",
    description:
        "Find your ideal flat for sale in Pune. Browse RERA-verified 2 BHK, 3 BHK & 4 BHK flats for sale across Kharadi, Baner, Wakad, Dhanori, Wagholi, and Hinjewadi with 0% brokerage.",
    keywords: ["flat for sale", "flat sale", "flat sale in pune", "flats in pune", "properties in pune", "pune properties", "flat", "flats"],
});

export async function generateMetadata(): Promise<Metadata> {
    return resolvePublishedMetadata("/flat-for-sale", BASE_METADATA);
}

export default async function FlatForSalePage() {
    return <KeywordLandingPage urlPath="/flat-for-sale" />;
}
