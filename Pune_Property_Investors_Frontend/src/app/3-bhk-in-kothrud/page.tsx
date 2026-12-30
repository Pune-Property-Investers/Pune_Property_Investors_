import type { Metadata } from "next";
import KeywordLandingPage from "../../components/seo/KeywordLandingPage";
import { buildKeywordMetadata } from "../../lib/keywordSeo";
import { resolvePublishedMetadata } from "../../lib/seoResolver";

const BASE_METADATA: Metadata = buildKeywordMetadata({
    path: "/3-bhk-in-kothrud",
    title: "3 BHK in Kothrud, Pune | 3 BHK Flats for Sale in Kothrud — Pune Property Investors",
    description:
        "Discover verified 3 BHK flats in Kothrud, Pune. Compare spacious 3 BHK apartments, floor plans, and builder pricing in Kothrud with 0% brokerage.",
    keywords: [
        "3 bhk in Kothrud",
        "3 bhk flats in Kothrud",
        "3 bhk flat for sale in Kothrud",
        "flats in Kothrud",
        "3 bhk in pune",
        "flats in pune",
        "properties in pune",
        "pune properties",
    ],
});

export async function generateMetadata(): Promise<Metadata> {
    return resolvePublishedMetadata("/3-bhk-in-kothrud", BASE_METADATA);
}

export default async function ThreeBhkInKothrudPage() {
    return <KeywordLandingPage urlPath="/3-bhk-in-kothrud" defaultLocation="Kothrud" />;
}
