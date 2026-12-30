import type { Metadata } from "next";
import KeywordLandingPage from "../../components/seo/KeywordLandingPage";
import { buildKeywordMetadata } from "../../lib/keywordSeo";
import { resolvePublishedMetadata } from "../../lib/seoResolver";

const BASE_METADATA: Metadata = buildKeywordMetadata({
    path: "/flats-in-viman-nagar",
    title: "Flats in Viman Nagar, Pune | Flat for Sale in Viman Nagar — Pune Property Investors",
    description:
        "Explore verified flats in Viman Nagar, Pune. Browse 2 BHK, 3 BHK & luxury flats for sale in Viman Nagar with transparent pricing and 0% brokerage.",
    keywords: [
        "flats in Viman Nagar",
        "flat for sale in Viman Nagar",
        "properties in Viman Nagar",
        "flats in pune",
        "flat for sale",
        "flat sale in pune",
        "properties in pune",
        "pune properties",
    ],
});

export async function generateMetadata(): Promise<Metadata> {
    return resolvePublishedMetadata("/flats-in-viman-nagar", BASE_METADATA);
}

export default async function FlatsInVimanNagarPage() {
    return <KeywordLandingPage urlPath="/flats-in-viman-nagar" defaultLocation="Viman Nagar" />;
}
