import type { Metadata } from "next";
import KeywordLandingPage from "../../components/seo/KeywordLandingPage";
import { buildKeywordMetadata } from "../../lib/keywordSeo";
import { resolvePublishedMetadata } from "../../lib/seoResolver";

const BASE_METADATA: Metadata = buildKeywordMetadata({
    path: "/flat-sale",
    title: "Flat Sale in Pune | Ready & New Launch Flats — Pune Property Investors",
    description:
        "Explore verified flat sale offers in Pune. Compare 2 BHK and 3 BHK flats, floor plans, and builder prices across 22 prime Pune locations with 0% brokerage.",
    keywords: ["flat sale", "flat for sale", "flat sale in pune", "flats in pune", "properties in pune", "pune properties", "flat", "flats"],
});

export async function generateMetadata(): Promise<Metadata> {
    return resolvePublishedMetadata("/flat-sale", BASE_METADATA);
}

export default async function FlatSalePage() {
    return <KeywordLandingPage urlPath="/flat-sale" />;
}
