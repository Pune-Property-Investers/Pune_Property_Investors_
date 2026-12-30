import type { Metadata } from "next";
import KeywordLandingPage from "../../components/seo/KeywordLandingPage";
import { buildKeywordMetadata } from "../../lib/keywordSeo";
import { resolvePublishedMetadata } from "../../lib/seoResolver";

const BASE_METADATA: Metadata = buildKeywordMetadata({
    path: "/flats-in-kalyani-nagar",
    title: "Flats in Kalyani Nagar, Pune | Flat for Sale in Kalyani Nagar — Pune Property Investors",
    description:
        "Explore verified flats in Kalyani Nagar, Pune. Browse 2 BHK, 3 BHK & luxury flats for sale in Kalyani Nagar with transparent pricing and 0% brokerage.",
    keywords: [
        "flats in Kalyani Nagar",
        "flat for sale in Kalyani Nagar",
        "properties in Kalyani Nagar",
        "flats in pune",
        "flat for sale",
        "flat sale in pune",
        "properties in pune",
        "pune properties",
    ],
});

export async function generateMetadata(): Promise<Metadata> {
    return resolvePublishedMetadata("/flats-in-kalyani-nagar", BASE_METADATA);
}

export default async function FlatsInKalyaniNagarPage() {
    return <KeywordLandingPage urlPath="/flats-in-kalyani-nagar" defaultLocation="Kalyani Nagar" />;
}
