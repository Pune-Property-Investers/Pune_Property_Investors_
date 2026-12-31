import type { Metadata } from "next";
import KeywordLandingPage from "../../components/seo/KeywordLandingPage";
import { buildKeywordMetadata } from "../../lib/keywordSeo";
import { resolvePublishedMetadata } from "../../lib/seoResolver";

const BASE_METADATA: Metadata = buildKeywordMetadata({
    path: "/3-bhk-in-nibm-road",
    title: "3 BHK in NIBM Road, Pune | 3 BHK Flats for Sale in NIBM Road — Pune Property Investors",
    description:
        "Discover verified 3 BHK flats in NIBM Road, Pune. Compare spacious 3 BHK apartments, floor plans, and builder pricing in NIBM Road with 0% brokerage.",
    keywords: [
        "3 bhk in NIBM Road",
        "3 bhk flats in NIBM Road",
        "3 bhk flat for sale in NIBM Road",
        "flats in NIBM Road",
        "3 bhk in pune",
        "flats in pune",
        "properties in pune",
        "pune properties",
    ],
});

export async function generateMetadata(): Promise<Metadata> {
    return resolvePublishedMetadata("/3-bhk-in-nibm-road", BASE_METADATA);
}

export default async function ThreeBhkInNibmRoadPage() {
    return <KeywordLandingPage urlPath="/3-bhk-in-nibm-road" defaultLocation="NIBM Road" />;
}
