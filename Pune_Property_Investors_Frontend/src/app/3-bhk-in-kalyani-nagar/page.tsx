import type { Metadata } from "next";
import KeywordLandingPage from "../../components/seo/KeywordLandingPage";
import { buildKeywordMetadata } from "../../lib/keywordSeo";
import { resolvePublishedMetadata } from "../../lib/seoResolver";

const BASE_METADATA: Metadata = buildKeywordMetadata({
    path: "/3-bhk-in-kalyani-nagar",
    title: "3 BHK in Kalyani Nagar, Pune | 3 BHK Flats for Sale in Kalyani Nagar — Pune Property Investors",
    description:
        "Discover verified 3 BHK flats in Kalyani Nagar, Pune. Compare spacious 3 BHK apartments, floor plans, and builder pricing in Kalyani Nagar with 0% brokerage.",
    keywords: [
        "3 bhk in Kalyani Nagar",
        "3 bhk flats in Kalyani Nagar",
        "3 bhk flat for sale in Kalyani Nagar",
        "flats in Kalyani Nagar",
        "3 bhk in pune",
        "flats in pune",
        "properties in pune",
        "pune properties",
    ],
});

export async function generateMetadata(): Promise<Metadata> {
    return resolvePublishedMetadata("/3-bhk-in-kalyani-nagar", BASE_METADATA);
}

export default async function ThreeBhkInKalyaniNagarPage() {
    return <KeywordLandingPage urlPath="/3-bhk-in-kalyani-nagar" defaultLocation="Kalyani Nagar" />;
}
