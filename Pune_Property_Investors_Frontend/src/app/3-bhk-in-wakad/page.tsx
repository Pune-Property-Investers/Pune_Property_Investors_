import type { Metadata } from "next";
import KeywordLandingPage from "../../components/seo/KeywordLandingPage";
import { buildKeywordMetadata } from "../../lib/keywordSeo";
import { resolvePublishedMetadata } from "../../lib/seoResolver";

const BASE_METADATA: Metadata = buildKeywordMetadata({
    path: "/3-bhk-in-wakad",
    title: "3 BHK in Wakad, Pune | 3 BHK Flats for Sale in Wakad — Pune Property Investors",
    description:
        "Discover verified 3 BHK flats in Wakad, Pune. Compare spacious 3 BHK apartments, floor plans, and builder pricing in Wakad with 0% brokerage.",
    keywords: [
        "3 bhk in Wakad",
        "3 bhk flats in Wakad",
        "3 bhk flat for sale in Wakad",
        "flats in Wakad",
        "3 bhk in pune",
        "flats in pune",
        "properties in pune",
        "pune properties",
    ],
});

export async function generateMetadata(): Promise<Metadata> {
    return resolvePublishedMetadata("/3-bhk-in-wakad", BASE_METADATA);
}

export default async function ThreeBhkInWakadPage() {
    return <KeywordLandingPage urlPath="/3-bhk-in-wakad" defaultLocation="Wakad" />;
}
