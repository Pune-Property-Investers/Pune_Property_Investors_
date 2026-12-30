import type { Metadata } from "next";
import KeywordLandingPage from "../../components/seo/KeywordLandingPage";
import { buildKeywordMetadata } from "../../lib/keywordSeo";
import { resolvePublishedMetadata } from "../../lib/seoResolver";

const BASE_METADATA: Metadata = buildKeywordMetadata({
    path: "/flats-in-hadapsar",
    title: "Flats in Hadapsar, Pune | Flat for Sale in Hadapsar — Pune Property Investors",
    description:
        "Explore verified flats in Hadapsar, Pune. Browse 2 BHK, 3 BHK & luxury flats for sale in Hadapsar with transparent pricing and 0% brokerage.",
    keywords: [
        "flats in Hadapsar",
        "flat for sale in Hadapsar",
        "properties in Hadapsar",
        "flats in pune",
        "flat for sale",
        "flat sale in pune",
        "properties in pune",
        "pune properties",
    ],
});

export async function generateMetadata(): Promise<Metadata> {
    return resolvePublishedMetadata("/flats-in-hadapsar", BASE_METADATA);
}

export default async function FlatsInHadapsarPage() {
    return <KeywordLandingPage urlPath="/flats-in-hadapsar" defaultLocation="Hadapsar" />;
}
