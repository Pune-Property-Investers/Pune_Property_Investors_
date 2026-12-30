import type { Metadata } from "next";
import KeywordLandingPage from "../../components/seo/KeywordLandingPage";
import { buildKeywordMetadata } from "../../lib/keywordSeo";
import { resolvePublishedMetadata } from "../../lib/seoResolver";

const BASE_METADATA: Metadata = buildKeywordMetadata({
    path: "/3-bhk-in-charoli",
    title: "3 BHK in Charoli, Pune | 3 BHK Flats for Sale in Charoli — Pune Property Investors",
    description:
        "Discover verified 3 BHK flats in Charoli, Pune. Compare spacious 3 BHK apartments, floor plans, and builder pricing in Charoli with 0% brokerage.",
    keywords: [
        "3 bhk in Charoli",
        "3 bhk flats in Charoli",
        "3 bhk flat for sale in Charoli",
        "flats in Charoli",
        "3 bhk in pune",
        "flats in pune",
        "properties in pune",
        "pune properties",
    ],
});

export async function generateMetadata(): Promise<Metadata> {
    return resolvePublishedMetadata("/3-bhk-in-charoli", BASE_METADATA);
}

export default async function ThreeBhkInCharoliPage() {
    return <KeywordLandingPage urlPath="/3-bhk-in-charoli" defaultLocation="Charoli" />;
}
