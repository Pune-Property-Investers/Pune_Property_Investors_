"use client";

import dynamic from "next/dynamic";
import { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { Home, ArrowLeft } from "lucide-react";
import Header from "../components/layouts/Header";
import Footer from "../components/layouts/Footer";
import "./not-found.css";

const PropertyDetails = dynamic(() => import("../components/pages/PropertyDetails"));
const Blog = dynamic(() => import("../components/pages/Blog"));
const BuyProperties = dynamic(() => import("../components/pages/BuyProperties"));

const SEO_LOCALITY_ALIASES: Array<[RegExp, string]> = [
    [/keshav[\s-]*nagar|keshavnagar/i, "Keshav Nagar"],
    [/dhanori/i, "Dhanori"],
    [/wagholi/i, "Wagholi"],
    [/kharadi/i, "Kharadi"],
    [/mundhwa/i, "Mundhwa"],
    [/baner/i, "Baner"],
    [/wakad/i, "Wakad"],
    [/hinjewadi|hinjawadi/i, "Hinjewadi"],
    [/hadapsar/i, "Hadapsar"],
    [/viman[\s-]*nagar/i, "Viman Nagar"],
    [/kalyani[\s-]*nagar/i, "Kalyani Nagar"],
    [/koregaon[\s-]*park/i, "Koregaon Park"],
    [/magarpatta/i, "Magarpatta"],
    [/wadgaon[\s-]*sheri|vadgaon[\s-]*sheri/i, "Wadgaon Sheri"],
    [/undri/i, "Undri"],
    [/kondhwa|kondwa/i, "Kondwa"],
    [/nibm/i, "NIBM"],
    [/wanowrie/i, "Wanowrie"],
    [/handewadi/i, "Handewadi"],
    [/charholi|charoli/i, "Charoli"],
    [/dighi/i, "Dighi"],
    [/lohegaon/i, "Lohegaon"],
    [/tathawade/i, "Tathawade"],
    [/ravet/i, "Ravet"],
    [/punawale/i, "Punawale"],
    [/balewadi/i, "Balewadi"],
    [/aundh/i, "Aundh"],
    [/kothrud/i, "Kothrud"],
    [/bavdhan/i, "Bavdhan"],
    [/narhe/i, "Narhe"],
    [/katraj/i, "Katraj"],
    [/camp/i, "Camp"],
];

function matchSeoKeywordRoute(path: string) {
    const cleaned = path.replace(/^\/+|\/+$/g, "").toLowerCase();
    if (!cleaned || cleaned.includes("/")) return null;

    let location: string | undefined;
    for (const [pattern, label] of SEO_LOCALITY_ALIASES) {
        if (pattern.test(cleaned)) {
            location = label;
            break;
        }
    }
    if (!location) return null;

    const bhkMatch = cleaned.match(/\b([1-5])[\s-]*bhk\b/i);
    const bhk = bhkMatch ? bhkMatch[1] : undefined;
    const propertyType = /\bapartments?\b/i.test(cleaned) ? "Apartment" : undefined;

    return { location, bhk, propertyType };
}

export default function NotFound() {
    // Static hosts serve this page for records created after the last export.
    const [path, setPath] = useState<string | null>(null);
    useEffect(() => {
        const prefix = process.env.NEXT_PUBLIC_BASE_PATH || "";
        const raw = window.location.pathname;
        const route = prefix && raw.startsWith(prefix + "/") ? raw.slice(prefix.length) : raw;
        try { setPath(decodeURIComponent(route).replace(/\/+$/, "")); }
        catch { setPath(""); }
    }, []);
    if (path === null) return <main aria-busy="true" />;
    const property = path.match(/^\/(properties|property)\/([^/]+)$/);
    if (property) return property[1] === "property"
        ? <PropertyDetails propertyId={property[2]} />
        : <PropertyDetails propertySlug={property[2]} />;
    if (path.startsWith("/insights/")) return <Blog articleSlug={path.slice(10)} />;
    const seoMatch = matchSeoKeywordRoute(path);
    if (seoMatch) {
        return (
            <Suspense fallback={<div className="page-loading-fallback">Loading properties...</div>}>
                <BuyProperties
                    defaultLocation={seoMatch.location}
                    defaultBhk={seoMatch.bhk}
                    defaultPropertyType={seoMatch.propertyType}
                />
            </Suspense>
        );
    }
    return (
        <div className="not-found-page">
            <Header />
            <main className="not-found-main">
                <div className="not-found-card">
                    <div className="not-found-icon-wrap">
                        <Home size={36} />
                    </div>
                    <span className="not-found-badge">
                        404 ERROR
                    </span>
                    <h1 className="not-found-title">
                        Page Not Found
                    </h1>
                    <p className="not-found-desc">
                        The page you are looking for doesn't exist, has been moved, or is temporarily unavailable.
                    </p>
                    <div className="not-found-actions">
                        <Link
                            href="/buy"
                            className="primary-button"
                        >
                            <ArrowLeft size={16} />
                            Explore Properties
                        </Link>
                        <Link
                            href="/"
                            className="not-found-home-btn"
                        >
                            Return to Home
                        </Link>
                    </div>
                </div>
            </main>
            <Footer />
        </div>
    );
}
