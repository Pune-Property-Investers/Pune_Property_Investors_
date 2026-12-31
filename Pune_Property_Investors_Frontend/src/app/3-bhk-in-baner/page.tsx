import type { Metadata } from "next";
import KeywordLandingPage from "../../components/seo/KeywordLandingPage";
import { buildKeywordMetadata } from "../../lib/keywordSeo";
import { resolvePublishedMetadata } from "../../lib/seoResolver";

const BASE_METADATA: Metadata = buildKeywordMetadata({
    path: "/3-bhk-in-baner",
    title: "3 BHK in Baner, Pune | 3 BHK Flats for Sale in Baner — Pune Property Investors",
    description:
        "Discover verified 3 BHK flats in Baner, Pune. Compare spacious 3 BHK apartments, floor plans, and builder pricing in Baner with 0% brokerage.",
    keywords: [
        "3 bhk in Baner",
        "3 bhk flats in Baner",
        "3 bhk flat for sale in Baner",
        "flats in Baner",
        "3 bhk in pune",
        "flats in pune",
        "properties in pune",
        "pune properties",
    ],
});

export async function generateMetadata(): Promise<Metadata> {
    return resolvePublishedMetadata("/3-bhk-in-baner", BASE_METADATA);
}

export default async function ThreeBhkInBanerPage() {
    return <KeywordLandingPage urlPath="/3-bhk-in-baner" defaultLocation="Baner" />;
}
