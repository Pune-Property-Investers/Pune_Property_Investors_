import type { Metadata } from "next";
import KeywordLandingPage from "../../components/seo/KeywordLandingPage";
import { buildKeywordMetadata } from "../../lib/keywordSeo";
import { resolvePublishedMetadata } from "../../lib/seoResolver";

const BASE_METADATA: Metadata = buildKeywordMetadata({
    path: "/flats-in-nibm-road",
    title: "Flats in NIBM Road, Pune | Flat for Sale in NIBM Road — Pune Property Investors",
    description:
        "Explore verified flats in NIBM Road, Pune. Browse 2 BHK, 3 BHK & luxury flats for sale in NIBM Road with transparent pricing and 0% brokerage.",
    keywords: [
        "flats in NIBM Road",
        "flat for sale in NIBM Road",
        "properties in NIBM Road",
        "flats in pune",
        "flat for sale",
        "flat sale in pune",
        "properties in pune",
        "pune properties",
    ],
});

export async function generateMetadata(): Promise<Metadata> {
    return resolvePublishedMetadata("/flats-in-nibm-road", BASE_METADATA);
}

export default async function FlatsInNibmRoadPage() {
    return <KeywordLandingPage urlPath="/flats-in-nibm-road" defaultLocation="NIBM Road" />;
}
