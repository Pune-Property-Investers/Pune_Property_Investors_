import type { Metadata } from "next";
import KeywordLandingPage from "../../components/seo/KeywordLandingPage";
import { buildKeywordMetadata } from "../../lib/keywordSeo";
import { resolvePublishedMetadata } from "../../lib/seoResolver";

const BASE_METADATA: Metadata = buildKeywordMetadata({
    path: "/3-bhk-in-wagholi",
    title: "3 BHK in Wagholi, Pune | 3 BHK Flats for Sale in Wagholi — Pune Property Investors",
    description:
        "Discover verified 3 BHK flats in Wagholi, Pune. Compare spacious 3 BHK apartments, floor plans, and builder pricing in Wagholi with 0% brokerage.",
    keywords: [
        "3 bhk in Wagholi",
        "3 bhk flats in Wagholi",
        "3 bhk flat for sale in Wagholi",
        "flats in Wagholi",
        "3 bhk in pune",
        "flats in pune",
        "properties in pune",
        "pune properties",
    ],
});

export async function generateMetadata(): Promise<Metadata> {
    return resolvePublishedMetadata("/3-bhk-in-wagholi", BASE_METADATA);
}

export default async function ThreeBhkInWagholiPage() {
    return <KeywordLandingPage urlPath="/3-bhk-in-wagholi" defaultLocation="Wagholi" />;
}
