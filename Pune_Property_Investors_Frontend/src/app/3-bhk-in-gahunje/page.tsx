import type { Metadata } from "next";
import KeywordLandingPage from "../../components/seo/KeywordLandingPage";
import { buildKeywordMetadata } from "../../lib/keywordSeo";
import { resolvePublishedMetadata } from "../../lib/seoResolver";

const BASE_METADATA: Metadata = buildKeywordMetadata({
    path: "/3-bhk-in-gahunje",
    title: "3 BHK in Gahunje, Pune | 3 BHK Flats for Sale in Gahunje — Pune Property Investors",
    description:
        "Discover verified 3 BHK flats in Gahunje, Pune. Compare spacious 3 BHK apartments, floor plans, and builder pricing in Gahunje with 0% brokerage.",
    keywords: [
        "3 bhk in Gahunje",
        "3 bhk flats in Gahunje",
        "3 bhk flat for sale in Gahunje",
        "flats in Gahunje",
        "3 bhk in pune",
        "flats in pune",
        "properties in pune",
        "pune properties",
    ],
});

export async function generateMetadata(): Promise<Metadata> {
    return resolvePublishedMetadata("/3-bhk-in-gahunje", BASE_METADATA);
}

export default async function ThreeBhkInGahunjePage() {
    return <KeywordLandingPage urlPath="/3-bhk-in-gahunje" defaultLocation="Gahunje" />;
}
