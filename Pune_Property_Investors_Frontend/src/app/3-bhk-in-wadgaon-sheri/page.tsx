import type { Metadata } from "next";
import KeywordLandingPage from "../../components/seo/KeywordLandingPage";
import { buildKeywordMetadata } from "../../lib/keywordSeo";
import { resolvePublishedMetadata } from "../../lib/seoResolver";

const BASE_METADATA: Metadata = buildKeywordMetadata({
    path: "/3-bhk-in-wadgaon-sheri",
    title: "3 BHK in Wadgaon Sheri, Pune | 3 BHK Flats for Sale in Wadgaon Sheri — Pune Property Investors",
    description:
        "Discover verified 3 BHK flats in Wadgaon Sheri, Pune. Compare spacious 3 BHK apartments, floor plans, and builder pricing in Wadgaon Sheri with 0% brokerage.",
    keywords: [
        "3 bhk in Wadgaon Sheri",
        "3 bhk flats in Wadgaon Sheri",
        "3 bhk flat for sale in Wadgaon Sheri",
        "flats in Wadgaon Sheri",
        "3 bhk in pune",
        "flats in pune",
        "properties in pune",
        "pune properties",
    ],
});

export async function generateMetadata(): Promise<Metadata> {
    return resolvePublishedMetadata("/3-bhk-in-wadgaon-sheri", BASE_METADATA);
}

export default async function ThreeBhkInWadgaonSheriPage() {
    return <KeywordLandingPage urlPath="/3-bhk-in-wadgaon-sheri" defaultLocation="Wadgaon Sheri" />;
}
