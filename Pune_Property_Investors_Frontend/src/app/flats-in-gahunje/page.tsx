import type { Metadata } from "next";
import KeywordLandingPage from "../../components/seo/KeywordLandingPage";
import { buildKeywordMetadata } from "../../lib/keywordSeo";
import { resolvePublishedMetadata } from "../../lib/seoResolver";

const BASE_METADATA: Metadata = buildKeywordMetadata({
    path: "/flats-in-gahunje",
    title: "Flats in Gahunje, Pune | Flat for Sale in Gahunje — Pune Property Investors",
    description:
        "Explore verified flats in Gahunje, Pune. Browse 2 BHK, 3 BHK & luxury flats for sale in Gahunje with transparent pricing and 0% brokerage.",
    keywords: [
        "flats in Gahunje",
        "flat for sale in Gahunje",
        "properties in Gahunje",
        "flats in pune",
        "flat for sale",
        "flat sale in pune",
        "properties in pune",
        "pune properties",
    ],
});

export async function generateMetadata(): Promise<Metadata> {
    return resolvePublishedMetadata("/flats-in-gahunje", BASE_METADATA);
}

export default async function FlatsInGahunjePage() {
    return <KeywordLandingPage urlPath="/flats-in-gahunje" defaultLocation="Gahunje" />;
}
