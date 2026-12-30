import type { Metadata } from "next";
import KeywordLandingPage from "../../components/seo/KeywordLandingPage";
import { buildKeywordMetadata } from "../../lib/keywordSeo";
import { resolvePublishedMetadata } from "../../lib/seoResolver";

const BASE_METADATA: Metadata = buildKeywordMetadata({
    path: "/flats-in-wadgaon-sheri",
    title: "Flats in Wadgaon Sheri, Pune | Flat for Sale in Wadgaon Sheri — Pune Property Investors",
    description:
        "Explore verified flats in Wadgaon Sheri, Pune. Browse 2 BHK, 3 BHK & luxury flats for sale in Wadgaon Sheri with transparent pricing and 0% brokerage.",
    keywords: [
        "flats in Wadgaon Sheri",
        "flat for sale in Wadgaon Sheri",
        "properties in Wadgaon Sheri",
        "flats in pune",
        "flat for sale",
        "flat sale in pune",
        "properties in pune",
        "pune properties",
    ],
});

export async function generateMetadata(): Promise<Metadata> {
    return resolvePublishedMetadata("/flats-in-wadgaon-sheri", BASE_METADATA);
}

export default async function FlatsInWadgaonSheriPage() {
    return <KeywordLandingPage urlPath="/flats-in-wadgaon-sheri" defaultLocation="Wadgaon Sheri" />;
}
