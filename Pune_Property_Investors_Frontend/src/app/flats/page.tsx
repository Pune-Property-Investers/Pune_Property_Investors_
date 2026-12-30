import type { Metadata } from "next";
import KeywordLandingPage from "../../components/seo/KeywordLandingPage";
import { buildKeywordMetadata } from "../../lib/keywordSeo";
import { resolvePublishedMetadata } from "../../lib/seoResolver";

const BASE_METADATA: Metadata = buildKeywordMetadata({
    path: "/flats",
    title: "Flats in Pune | Verified Flats for Sale Across 22 Pune Locations",
    description:
        "Browse verified flats in Pune for sale across Kharadi, Baner, Wakad, Dhanori, Wagholi, Hinjewadi, Hadapsar, and more with 0% brokerage.",
    keywords: ["flats", "flat", "flats in pune", "flat for sale", "flat sale in pune", "properties in pune", "pune properties"],
});

export async function generateMetadata(): Promise<Metadata> {
    return resolvePublishedMetadata("/flats", BASE_METADATA);
}

export default async function FlatsPage() {
    return <KeywordLandingPage urlPath="/flats" />;
}
