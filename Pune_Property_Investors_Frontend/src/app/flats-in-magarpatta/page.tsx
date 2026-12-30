import type { Metadata } from "next";
import KeywordLandingPage from "../../components/seo/KeywordLandingPage";
import { buildKeywordMetadata } from "../../lib/keywordSeo";
import { resolvePublishedMetadata } from "../../lib/seoResolver";

const BASE_METADATA: Metadata = buildKeywordMetadata({
    path: "/flats-in-magarpatta",
    title: "Flats in Magarpatta, Pune | Flat for Sale in Magarpatta — Pune Property Investors",
    description:
        "Explore verified flats in Magarpatta, Pune. Browse 2 BHK, 3 BHK & luxury flats for sale in Magarpatta with transparent pricing and 0% brokerage.",
    keywords: [
        "flats in Magarpatta",
        "flat for sale in Magarpatta",
        "properties in Magarpatta",
        "flats in pune",
        "flat for sale",
        "flat sale in pune",
        "properties in pune",
        "pune properties",
    ],
});

export async function generateMetadata(): Promise<Metadata> {
    return resolvePublishedMetadata("/flats-in-magarpatta", BASE_METADATA);
}

export default async function FlatsInMagarpattaPage() {
    return <KeywordLandingPage urlPath="/flats-in-magarpatta" defaultLocation="Magarpatta" />;
}
