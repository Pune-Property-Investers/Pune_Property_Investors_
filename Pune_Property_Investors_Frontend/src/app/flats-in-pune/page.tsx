import type { Metadata } from "next";
import KeywordLandingPage from "../../components/seo/KeywordLandingPage";
import { buildKeywordMetadata } from "../../lib/keywordSeo";
import { resolvePublishedMetadata } from "../../lib/seoResolver";

const BASE_METADATA: Metadata = buildKeywordMetadata({
    path: "/flats-in-pune",
    title: "Flats in Pune | Verified 2 BHK & 3 BHK Flats for Sale — Pune Property Investors",
    description:
        "Discover verified flats in Pune across 22 prime locations. Explore 2 BHK, 3 BHK & luxury apartments in Kharadi, Baner, Wakad, Dhanori, Wagholi, and Hinjewadi with 0% brokerage.",
    keywords: ["flats in pune", "flat for sale", "flat sale in pune", "properties in pune", "pune properties", "flat", "flats"],
});

export async function generateMetadata(): Promise<Metadata> {
    return resolvePublishedMetadata("/flats-in-pune", BASE_METADATA);
}

export default async function FlatsInPunePage() {
    return <KeywordLandingPage urlPath="/flats-in-pune" />;
}
