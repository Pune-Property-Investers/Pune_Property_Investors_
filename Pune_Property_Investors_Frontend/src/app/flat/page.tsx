import type { Metadata } from "next";
import KeywordLandingPage from "../../components/seo/KeywordLandingPage";
import { buildKeywordMetadata } from "../../lib/keywordSeo";
import { resolvePublishedMetadata } from "../../lib/seoResolver";

const BASE_METADATA: Metadata = buildKeywordMetadata({
    path: "/flat",
    title: "Flat for Sale in Pune | Verified Residential Flats — Pune Property Investors",
    description:
        "Find your dream flat in Pune. Explore verified 2 BHK and 3 BHK flats for sale across 22 prime Pune localities with 0% brokerage.",
    keywords: ["flat", "flats", "flat for sale", "flat sale", "flat sale in pune", "flats in pune", "properties in pune"],
});

export async function generateMetadata(): Promise<Metadata> {
    return resolvePublishedMetadata("/flat", BASE_METADATA);
}

export default async function FlatPage() {
    return <KeywordLandingPage urlPath="/flat" />;
}
