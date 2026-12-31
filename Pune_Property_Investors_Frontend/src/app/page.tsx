import type { Metadata } from "next";
import Home from "../components/pages/Home";
import { resolvePublishedMetadata } from "../lib/seoResolver";

const BASE_HOME_METADATA: Metadata = {
    title: "Properties in Pune | Pune Properties & Verified New Launches — Pune Property Investors",
    description:
        "Explore verified properties in Pune and top Pune properties including luxury apartments, commercial IT spaces, and investment plots across Kharadi, Baner, Wakad, Dhanori, and Hinjewadi with 0% brokerage.",
    keywords: [
        "Properties in Pune",
        "Pune properties",
        "properties",
        "properties Pune",
        "flat for sale",
        "flat sale",
        "flat sale in pune",
        "flats in pune",
        "3 bhk in pune",
        "3 bhk flats in pune",
        "flat",
        "flats",
        "Pune Real Estate",
        "Buy Flat in Pune",
        "Kharadi Properties",
        "Baner Luxury Apartments",
        "Wakad Real Estate",
        "Hinjewadi Homes",
        "New Projects in Pune",
        "Pune Property Investors",
        "PPI Infra"
    ],
    alternates: {
        canonical: "/",
    },
    openGraph: {
        title: "Properties in Pune | Pune Properties — Pune Property Investors",
        description: "Zero brokerage property consultancy for verified Pune properties, flats, villas, and commercial real estate in Pune.",
        url: "https://punepropertyinvestor.com/",
        siteName: "Pune Property Investors",
        locale: "en_IN",
        type: "website",
    },
    twitter: {
        card: "summary_large_image",
        title: "Pune Property Investors | Verified Real Estate",
        description: "Find verified properties with early bird pricing and zero brokerage across Pune.",
    },
};

export async function generateMetadata(): Promise<Metadata> {
    return resolvePublishedMetadata("/", BASE_HOME_METADATA);
}

export default function HomePage() {
    const basePath = process.env.NEXT_PUBLIC_BASE_PATH || "";
    return <>
        <link rel="preload" as="image" type="image/webp" fetchPriority="high"
            href={`${basePath}/images/hero-mobile-poster.webp`} media="(max-width: 768px)" />
        <link rel="preload" as="image" type="image/webp" fetchPriority="high"
            href={`${basePath}/images/hero-poster-1280.webp`} media="(min-width: 769px)" />
        <Home />
    </>;
}
