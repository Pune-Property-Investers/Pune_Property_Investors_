import type { Metadata } from "next";
import KeywordLandingPage from "../../components/seo/KeywordLandingPage";
import { buildKeywordMetadata } from "../../lib/keywordSeo";
import { resolvePublishedMetadata } from "../../lib/seoResolver";

const BASE_METADATA: Metadata = buildKeywordMetadata({
    path: "/3-bhk-in-hadapsar",
    title: "3 BHK in Hadapsar, Pune | 3 BHK Flats for Sale in Hadapsar — Pune Property Investors",
    description:
        "Discover verified 3 BHK flats in Hadapsar, Pune. Compare spacious 3 BHK apartments, floor plans, and builder pricing in Hadapsar with 0% brokerage.",
    keywords: [
        "3 bhk in Hadapsar",
        "3 bhk flats in Hadapsar",
        "3 bhk flat for sale in Hadapsar",
        "flats in Hadapsar",
        "3 bhk in pune",
        "flats in pune",
        "properties in pune",
        "pune properties",
    ],
});

export async function generateMetadata(): Promise<Metadata> {
    return resolvePublishedMetadata("/3-bhk-in-hadapsar", BASE_METADATA);
}

export default async function ThreeBhkInHadapsarPage() {
    return <KeywordLandingPage urlPath="/3-bhk-in-hadapsar" defaultLocation="Hadapsar" />;
}
