import type { Metadata } from "next";
import { Suspense } from "react";
import BuyProperties from "../../components/pages/BuyProperties";

export const metadata: Metadata = {
    title: "Properties in Pune | Pune Properties Catalogue — Verified Listings",
    description:
        "Explore verified properties in Pune and Pune properties across flats, apartments, villas, commercial spaces, and plots with verified titles, floor plans, and 0% brokerage.",
    keywords: [
        "Properties in Pune",
        "Pune properties",
        "properties",
        "properties Pune",
        "Pune real estate listings",
        "verified flats Pune",
        "buy residential property Pune",
        "flats Kharadi",
        "apartments Baner",
        "homes Wakad",
        "plots Hinjewadi"
    ],
    alternates: {
        canonical: "/properties",
    },
    openGraph: {
        title: "Complete Property Catalogue in Pune | Pune Property Investors",
        description: "Verified property listings with real-time pricing and zero brokerage advisory.",
        url: "https://punepropertyinvestor.com/properties",
        siteName: "Pune Property Investors",
        type: "website",
    },
};

export default function PropertiesPage() {
    return (
        <Suspense fallback={<div className="page-loading-fallback">Loading properties...</div>}>
            <BuyProperties />
        </Suspense>
    );
}
