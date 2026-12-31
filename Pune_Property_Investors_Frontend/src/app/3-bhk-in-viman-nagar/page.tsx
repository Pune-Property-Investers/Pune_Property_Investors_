import type { Metadata } from "next";
import KeywordLandingPage from "../../components/seo/KeywordLandingPage";
import { buildKeywordMetadata } from "../../lib/keywordSeo";
import { resolvePublishedMetadata } from "../../lib/seoResolver";

const BASE_METADATA: Metadata = buildKeywordMetadata({
    path: "/3-bhk-in-viman-nagar",
    title: "3 BHK in Viman Nagar, Pune | 3 BHK Flats for Sale in Viman Nagar — Pune Property Investors",
    description:
        "Discover verified 3 BHK flats in Viman Nagar, Pune. Compare spacious 3 BHK apartments, floor plans, and builder pricing in Viman Nagar with 0% brokerage.",
    keywords: [
        "3 bhk in Viman Nagar",
        "3 bhk flats in Viman Nagar",
        "3 bhk flat for sale in Viman Nagar",
        "flats in Viman Nagar",
        "3 bhk in pune",
        "flats in pune",
        "properties in pune",
        "pune properties",
    ],
});

export async function generateMetadata(): Promise<Metadata> {
    return resolvePublishedMetadata("/3-bhk-in-viman-nagar", BASE_METADATA);
}

export default async function ThreeBhkInVimanNagarPage() {
    return <KeywordLandingPage urlPath="/3-bhk-in-viman-nagar" defaultLocation="Viman Nagar" />;
}
