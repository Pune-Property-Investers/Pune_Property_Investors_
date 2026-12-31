import type { Metadata } from "next";
import KeywordLandingPage from "../../components/seo/KeywordLandingPage";
import { buildKeywordMetadata } from "../../lib/keywordSeo";
import { resolvePublishedMetadata } from "../../lib/seoResolver";

const BASE_METADATA: Metadata = buildKeywordMetadata({
    path: "/3-bhk-in-magarpatta",
    title: "3 BHK in Magarpatta, Pune | 3 BHK Flats for Sale in Magarpatta — Pune Property Investors",
    description:
        "Discover verified 3 BHK flats in Magarpatta, Pune. Compare spacious 3 BHK apartments, floor plans, and builder pricing in Magarpatta with 0% brokerage.",
    keywords: [
        "3 bhk in Magarpatta",
        "3 bhk flats in Magarpatta",
        "3 bhk flat for sale in Magarpatta",
        "flats in Magarpatta",
        "3 bhk in pune",
        "flats in pune",
        "properties in pune",
        "pune properties",
    ],
});

export async function generateMetadata(): Promise<Metadata> {
    return resolvePublishedMetadata("/3-bhk-in-magarpatta", BASE_METADATA);
}

export default async function ThreeBhkInMagarpattaPage() {
    return <KeywordLandingPage urlPath="/3-bhk-in-magarpatta" defaultLocation="Magarpatta" />;
}
