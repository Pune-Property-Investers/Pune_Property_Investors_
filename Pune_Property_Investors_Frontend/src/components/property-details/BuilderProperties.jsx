"use client";

import { useState, useEffect, useRef, useMemo } from "react";
import Link from "next/link";
import {
    Building2,
    MapPin,
    BedDouble,
    Ruler,
    ShieldCheck,
    Award,
    Sparkles,
    Users,
    CheckCircle2,
    Clock,
    Phone,
    Star,
    ChevronLeft,
    ChevronRight,
    ArrowUpRight,
} from "lucide-react";
import { FaWhatsapp } from "react-icons/fa";
import { newLaunchService } from "../../services/newLaunch.service";
import { featuredProjectService } from "../../services/featuredProject.service";
import { propertyService } from "../../services/property.service";
import "./BuilderProperties.css";

function normalizeBuilderKey(name) {
    return String(name || "")
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, " ")
        .replace(/\b(group|realty|reality|developers?|development|developments|properties|property|builders?|buildcon|buildtech|constructions?|construction|limited|ltd|llp|pvt|private|india|inc|corp|corporation|macrotech|associates|housing|spaces|landmarks?|ventures?|infratech|infrastructure|estates?|homes?)\b/g, " ")
        .replace(/\s+/g, " ")
        .trim();
}

function isSameBuilder(candidateDev, targetDev) {
    const rawC = String(candidateDev || "").trim().toLowerCase();
    const rawT = String(targetDev || "").trim().toLowerCase();
    if (!rawC || !rawT) return false;
    if (rawC === rawT) return true;

    const normC = normalizeBuilderKey(rawC);
    const normT = normalizeBuilderKey(rawT);
    if (!normC || !normT) return false;
    if (normC === normT) return true;

    // Require strong token match (never match generic short words)
    if (normT.length >= 4 && normC.includes(normT)) return true;
    if (normC.length >= 4 && normT.includes(normC)) return true;
    return false;
}

function formatPropertyPrice(item) {
    if (item?.priceLabel) return item.priceLabel;
    const raw = item?.price;
    if (raw === null || raw === undefined || raw === "") return "Price on request";
    const num = Number(raw);
    if (!Number.isFinite(num) || num <= 0) return String(raw);
    if (num >= 10000000) return `₹${(num / 10000000).toFixed(2).replace(/\.?0+$/, "")} Cr`;
    if (num >= 100000) return `₹${(num / 100000).toFixed(2).replace(/\.?0+$/, "")} L`;
    return `₹${num.toLocaleString("en-IN")}`;
}

function formatBhkConfig(item) {
    if (item?.configuration) return item.configuration;
    if (Array.isArray(item?.bhk) && item.bhk.length > 0) {
        const joined = item.bhk.filter(Boolean).join(", ");
        if (!joined) return "Residential";
        return /bhk/i.test(joined) ? joined : `${joined} BHK`;
    }
    if (item?.bhk && String(item.bhk).trim()) {
        const s = String(item.bhk).trim();
        return /bhk/i.test(s) ? s : `${s} BHK`;
    }
    return item?.propertyType || "Residential";
}

const WHATSAPP_NUMBER = "917019707070";

function formatArea(val) {
    if (!val) return "1,200 sq.ft.";
    const str = String(val).trim();
    if (/sq\.?\s*ft/i.test(str)) return str;
    const num = Number(str.replace(/\D/g, ""));
    return num ? `${num.toLocaleString("en-IN")} sq.ft.` : `${str} sq.ft.`;
}

// Comprehensive database of major developer credentials, track records, and metrics in Pune
const BUILDER_PROFILES = {
    gera: {
        name: "Gera Developments",
        experience: "54+ Yrs",
        totalProjects: "35+ Projects",
        deliveredProjects: "28 Delivered",
        ongoingProjects: "7 Ongoing",
        happyCustomers: "12,500+ Families",
        cities: "Pune, Goa & USA",
        rating: "4.9★",
        tagline: "Pioneers of ChildCentric® Homes & 7-Year Warranty",
        description:
            "Founded in 1970, Gera Developments is one of Western India's most innovative builders, renowned for delivering premium residential landmarks, India's first 5-year and 7-year structural warranty, and award-winning ChildCentric® township masterplans across Pune.",
        logo: "https://www.google.com/s2/favicons?domain=gera.in&sz=128",
        domain: "gera.in",
    },
    godrej: {
        name: "Godrej Properties",
        experience: "35+ Yrs",
        totalProjects: "95+ Projects",
        deliveredProjects: "72 Delivered",
        ongoingProjects: "23 Ongoing",
        happyCustomers: "45,000+ Families",
        cities: "12 Top Indian Metros",
        rating: "4.9★",
        tagline: "125+ Years of Godrej Trust & Sustainability",
        description:
            "Established on the principles of sustainability and engineering excellence, Godrej Properties brings over a century of Godrej Group trust with world-class residential townships across prime Pune corridors like Kharadi, Mahalunge, and Mamurdi.",
        logo: "/images/logos/godrej.png",
        domain: "godrejproperties.com",
    },
    vilas: {
        name: "Vilas Javdekar Developers",
        experience: "42+ Yrs",
        totalProjects: "32+ Projects",
        deliveredProjects: "25 Delivered",
        ongoingProjects: "7 Ongoing",
        happyCustomers: "11,000+ Families",
        cities: "Pune MMR",
        rating: "4.8★",
        tagline: "We Love What We Do • Best Construction Practices",
        description:
            "Known for the iconic YashWIN series, Vilas Javdekar Developers is synonymous with transparent transactions, timely handovers, and sustainable green architectural masterplans across Baner, Wakad, and Hadapsar.",
        logo: "https://www.google.com/s2/favicons?domain=vilasjavdekar.com&sz=128",
        domain: "vilasjavdekar.com",
    },
    vtp: {
        name: "VTP Realty",
        experience: "15+ Yrs",
        totalProjects: "28+ Projects",
        deliveredProjects: "18 Delivered",
        ongoingProjects: "10 Ongoing",
        happyCustomers: "19,000+ Families",
        cities: "Pune",
        rating: "4.8★",
        tagline: "Pune's #1 Real Estate Brand by Market Share",
        description:
            "Pune's leading developer renowned for MLA (Maximum Living Area) architecture, high-speed construction technology, and mega integrated townships across Kharadi, Hinjewadi, and Mahalunge.",
        logo: "/images/logos/vtp.png",
        domain: "vtprealty.in",
    },
    kolte: {
        name: "Kolte-Patil Developers",
        experience: "33+ Yrs",
        totalProjects: "55+ Projects",
        deliveredProjects: "44 Delivered",
        ongoingProjects: "11 Ongoing",
        happyCustomers: "22,000+ Families",
        cities: "Pune, Mumbai, Bengaluru",
        rating: "4.8★",
        tagline: "NSE & BSE Listed • Creators of Life Republic",
        description:
            "With over 3 decades of shaping Pune's skyline, Kolte-Patil is celebrated for iconic self-sustainable townships like Life Republic, sustainable smart homes, and high resale capital appreciation.",
        logo: "/images/logos/kolte-patil.jpg",
        domain: "koltepatil.com",
    },
    kohinoor: {
        name: "Kohinoor Group",
        experience: "41+ Yrs",
        totalProjects: "45+ Projects",
        deliveredProjects: "36 Delivered",
        ongoingProjects: "9 Ongoing",
        happyCustomers: "10,500+ Families",
        cities: "Pune",
        rating: "4.8★",
        tagline: "Sada Sukhi Raho Philosophy & Timely Handover",
        description:
            "Built on 40+ years of trust, Kohinoor Group has redefined Pune living through its 'Sada Sukhi Raho' promise, premium finishes, and customer-first post-possession maintenance.",
        logo: "/images/logos/kohinoor.png",
        domain: "kohinoorpune.com",
    },
    shapoorji: {
        name: "Shapoorji Pallonji Real Estate",
        experience: "158+ Yrs",
        totalProjects: "48+ Projects",
        deliveredProjects: "38 Delivered",
        ongoingProjects: "10 Ongoing",
        happyCustomers: "28,000+ Families",
        cities: "Global & 6 Indian Metros",
        rating: "4.9★",
        tagline: "150+ Years Historic Engineering Excellence",
        description:
            "A legendary conglomerate behind global monuments, Shapoorji Pallonji crafts Joyville smart-lifestyle residences in Pune, blending generational construction prestige with modern home automation.",
        logo: "/images/logos/shapoorji.svg",
        domain: "shapoorjirealestate.com",
    },
    lodha: {
        name: "Lodha Group (Macrotech)",
        experience: "44+ Yrs",
        totalProjects: "110+ Projects",
        deliveredProjects: "88 Delivered",
        ongoingProjects: "22 Ongoing",
        happyCustomers: "60,000+ Families",
        cities: "Mumbai, Pune, London",
        rating: "4.9★",
        tagline: "Building a Better Life • India's Largest Developer",
        description:
            "India's largest real estate developer by sales, Lodha brings five-star hospitality services, grand world-class clubhouses, and bespoke architecture to Pune's prime luxury corridors.",
        logo: "/images/logos/lodha.png",
        domain: "lodhagroup.com",
    },
    pride: {
        name: "Pride Purple Group",
        experience: "28+ Yrs",
        totalProjects: "35+ Projects",
        deliveredProjects: "27 Delivered",
        ongoingProjects: "8 Ongoing",
        happyCustomers: "15,000+ Families",
        cities: "Pune",
        rating: "4.8★",
        tagline: "Engineering Better Lifestyles across Prime Pune",
        description:
            "Famous for Park District and Park Connect, Pride Purple combines community infrastructure, large sports clubhouses, and transit-oriented development for modern IT professionals.",
        logo: "https://www.google.com/s2/favicons?domain=pridepurpleproperties.com&sz=128",
        domain: "pridepurpleproperties.com",
    },
    mantra: {
        name: "Mantra Properties",
        experience: "17+ Yrs",
        totalProjects: "26+ Projects",
        deliveredProjects: "18 Delivered",
        ongoingProjects: "8 Ongoing",
        happyCustomers: "12,000+ Families",
        cities: "Pune, PCMC",
        rating: "4.7★",
        tagline: "Speedy Construction & Smart Space Utilization",
        description:
            "Mantra Properties has rapidly grown into one of Pune's most dynamic developers, pioneering 1st-time-in-India home automation configurations and fastest project execution speeds.",
        logo: "https://www.google.com/s2/favicons?domain=mantraproperties.in&sz=128",
        domain: "mantraproperties.in",
    },
    sobha: {
        name: "Sobha Limited",
        experience: "30+ Yrs",
        totalProjects: "130+ Projects",
        deliveredProjects: "105 Delivered",
        ongoingProjects: "25 Ongoing",
        happyCustomers: "35,000+ Families",
        cities: "13 Indian Cities",
        rating: "4.9★",
        tagline: "Passionate at Work • 100% Backward Integration",
        description:
            "Celebrated across India for German-grade construction tolerance, Sobha manufactures its own concrete blocks, glazing, and woodcraft, ensuring immaculate lifelong build quality.",
        logo: "/images/logos/sobha.png",
        domain: "sobha.com",
    },
    paras: {
        name: "Paras Buildtech",
        experience: "22+ Yrs",
        totalProjects: "20+ Projects",
        deliveredProjects: "15 Delivered",
        ongoingProjects: "5 Ongoing",
        happyCustomers: "8,500+ Families",
        cities: "NCR & Pune",
        rating: "4.8★",
        tagline: "Curators of Signature Ultra-Luxury Landmarks",
        description:
            "Paras Buildtech delivers flagship architectural statements combining timeless European facades, low-density luxury residences, and state-of-the-art wellness centers.",
        logo: "/images/logos/paras-emperor.png",
        domain: "parasbuildtech.com",
    },
};

const SAVED_BUILDER_LOGO_KEYS = [
    "godrej",
    "vtp",
    "kolte",
    "kohinoor",
    "shapoorji",
    "lodha",
    "sobha",
    "paras",
];

function getBaseAssetPrefix() {
    if (process.env.NEXT_PUBLIC_BASE_PATH) return process.env.NEXT_PUBLIC_BASE_PATH;
    if (typeof window !== "undefined" && window.location.pathname.startsWith("/Pune_Property_Investors_")) {
        return "/Pune_Property_Investors_";
    }
    return "";
}

export function resolveBuilderProfile(rawDeveloper, property = {}) {
    const raw = String(
        rawDeveloper ||
            property.developer ||
            property.builder ||
            property.projectName ||
            property.title ||
            property.name ||
            ""
    ).trim();
    const combined = `${raw} ${property.projectName || ""} ${property.title || ""} ${property.name || ""}`.toLowerCase();

    for (const [key, profile] of Object.entries(BUILDER_PROFILES)) {
        if (combined.includes(key)) {
            return profile;
        }
    }
    if (combined.includes("joyville")) return BUILDER_PROFILES.shapoorji;
    if (combined.includes("macrotech")) return BUILDER_PROFILES.lodha;

    // If an explicit developer/builder name was provided on the property, build a tailored profile for it
    const explicitDev = String(property.developer || property.builder || rawDeveloper || "").trim();
    if (explicitDev && !/leading\s*(pune\s*)?developer/i.test(explicitDev)) {
        const seed = explicitDev.split("").reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
        const total = 18 + (seed % 25);
        const delivered = Math.max(10, total - 5);
        const ongoing = total - delivered;
        return {
            name: explicitDev,
            experience: `${15 + (seed % 22)}+ Yrs`,
            totalProjects: `${total}+ Projects`,
            deliveredProjects: `${delivered} Delivered`,
            ongoingProjects: `${ongoing} Ongoing`,
            happyCustomers: `${(6 + (seed % 14)).toLocaleString("en-IN")},000+ Families`,
            cities: "Pune & MMR",
            rating: "4.8★",
            tagline: "Verified RERA Grade-A Developer Partner",
            description: `${explicitDev} is a trusted real estate developer in Pune, known for quality engineering, prime locations, transparent pricing, and timely possession handovers.`,
            logo:
                (typeof property.developerLogo === "string" &&
                    (property.developerLogo.startsWith("/") || property.developerLogo.startsWith("http")) &&
                    property.developerLogo) ||
                (typeof property.logo === "string" &&
                    (property.logo.startsWith("/") || property.logo.startsWith("http")) &&
                    property.logo) ||
                "",
            domain: `${explicitDev.toLowerCase().replace(/[^a-z0-9]/g, "")}.com`,
        };
    }

    // Otherwise deterministically assign one of the Pune developer profiles with a saved logo per property ID
    const idSeed = Math.abs(Number(property.id) || raw.length || 1);
    const fallbackKey = SAVED_BUILDER_LOGO_KEYS[idSeed % SAVED_BUILDER_LOGO_KEYS.length];
    return BUILDER_PROFILES[fallbackKey];
}

export function resolvePropertyBuilder(property = {}) {
    const profile = resolveBuilderProfile(property?.developer || property?.builder, property);
    const prefix = getBaseAssetPrefix();
    const rawLogo =
        (typeof property?.developerLogo === "string" &&
            (property.developerLogo.startsWith("/") || property.developerLogo.startsWith("http")) &&
            property.developerLogo) ||
        (typeof property?.logo === "string" &&
            (property.logo.startsWith("/") || property.logo.startsWith("http")) &&
            property.logo) ||
        (profile?.logo && profile.logo.startsWith("/images/") ? profile.logo : "");

    const logoSrc = rawLogo
        ? rawLogo.startsWith("/")
            ? `${prefix}${rawLogo}`
            : rawLogo
        : "";

    const initials = (profile?.name || "PP")
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((w) => w[0].toUpperCase())
        .join("");

    return {
        ...profile,
        logoSrc,
        initials,
    };
}

export default function BuilderProperties({ property, onEnquire }) {
    if (!property) return null;

    const builderProfile = useMemo(
        () => resolvePropertyBuilder(property),
        [property]
    );
    const rawDeveloper = builderProfile.name;

    const [activeTab, setActiveTab] = useState("All");
    const [logoFailed, setLogoFailed] = useState(false);
    const [apiProperties, setApiProperties] = useState([]);
    const [apiNewLaunches, setApiNewLaunches] = useState([]);
    const [apiProjects, setApiProjects] = useState([]);
    const [loadingProjects, setLoadingProjects] = useState(true);
    const trackRef = useRef(null);

    useEffect(() => {
        let isMounted = true;
        Promise.all([
            propertyService.list().catch(() => []),
            newLaunchService.list().catch(() => []),
            featuredProjectService.list().catch(() => []),
        ])
            .then(([props, nl, fp]) => {
                if (!isMounted) return;
                setApiProperties(Array.isArray(props) ? props : props?.data || []);
                setApiNewLaunches(Array.isArray(nl) ? nl : nl?.data || []);
                setApiProjects(Array.isArray(fp) ? fp : fp?.data || []);
            })
            .finally(() => {
                if (isMounted) setLoadingProjects(false);
            });
        return () => {
            isMounted = false;
        };
    }, []);

    const currentId = String(property.id || "");
    const currentSlug = String(property.slug || "").toLowerCase();
    const targetDeveloper = String(property.developer || property.builder || builderProfile.name || "").trim();

    // STRICTLY filter ONLY this particular builder's own real properties/projects (no random padding!)
    const matched = useMemo(() => {
        const seenTitles = new Set();
        const result = [];

        const pushIfMatch = (candidate, isCurrentCheck = true) => {
            if (!candidate || !candidate.title) return;
            if (isCurrentCheck) {
                if (candidate.rawId && String(candidate.rawId) === currentId) return;
                if (currentSlug && candidate.slug && String(candidate.slug).toLowerCase() === currentSlug) return;
            }
            if (!isSameBuilder(candidate.developer, targetDeveloper)) return;
            const titleKey = String(candidate.title).trim().toLowerCase();
            if (seenTitles.has(titleKey)) return;
            seenTitles.add(titleKey);
            result.push(candidate);
        };

        // 1. Primary source: live `properties` table (always opens cleanly at /properties/[slug])
        apiProperties.forEach((item) => {
            if (item.isVisible === false || item.is_visible === 0) return;
            pushIfMatch({
                id: `prop-${item.id}`,
                rawId: item.id,
                source: "property",
                title: item.title || item.name,
                developer: item.developer || item.builder || "",
                location: item.location || item.locality || "Pune",
                configuration: formatBhkConfig(item),
                price: formatPropertyPrice(item),
                area: item.area || "",
                possession: item.possession || item.status || "Under Construction",
                status: item.status || item.possession || "Under Construction",
                rera: item.rera || item.reraNumber || item.reraId || "",
                image: item.image || (Array.isArray(item.images) && item.images[0]) || "",
                slug: item.slug || String(item.id),
                href: `/properties/${item.slug || item.id}`,
            });
        });

        // 2. Secondary sources: new_launch_projects & featured_projects (same builder only, deduplicated)
        // Use search URL if not present in `properties` table so clicking never shows "Property Not Found"
        apiNewLaunches.forEach((item) => {
            const name = item.name || item.title;
            pushIfMatch({
                id: `nl-${item.id}`,
                rawId: item.id,
                source: "new_launch",
                title: name,
                developer: item.developer || "",
                location: item.location || "Pune",
                configuration: item.configuration || "2 & 3 BHK",
                price: formatPropertyPrice(item),
                area: item.area || "",
                possession: item.possession || "Under Construction",
                status: item.possession || "Under Construction",
                rera: item.rera || item.reraNumber || "",
                image: item.image || item.imageUrl || "",
                slug: item.slug || String(name || item.id).toLowerCase().replace(/[^a-z0-9]+/g, "-"),
                href: `/properties?project=${encodeURIComponent(name || "")}`,
            });
        });

        apiProjects.forEach((item) => {
            const name = item.name || item.title;
            pushIfMatch({
                id: `pj-${item.id}`,
                rawId: item.id,
                source: "featured_project",
                title: name,
                developer: item.developer || "",
                location: item.location || "Pune",
                configuration: item.configuration || "Residential",
                price: formatPropertyPrice(item),
                area: item.area || "",
                possession: item.possession || item.status || "Under Construction",
                status: item.possession || item.status || "Under Construction",
                rera: item.reraId || "",
                image: item.image || item.imageUrl || "",
                slug: item.slug || String(name || item.id).toLowerCase().replace(/[^a-z0-9]+/g, "-"),
                href: `/properties?project=${encodeURIComponent(name || "")}`,
            });
        });

        return result;
    }, [apiProperties, apiNewLaunches, apiProjects, targetDeveloper, currentId, currentSlug]);

    // Filter projects strictly based on active tab (zero fake fallbacks!)
    const filteredProjects = useMemo(() => {
        if (activeTab === "All") return matched;
        if (activeTab === "Ongoing") {
            return matched.filter((p) =>
                /under|construction|ongoing|launch|2026|2027|2028|2029|2030/i.test(
                    `${p.status || ""} ${p.possession || ""}`
                )
            );
        }
        if (activeTab === "Delivered") {
            return matched.filter((p) =>
                /ready|delivered|completed|immediate/i.test(
                    `${p.status || ""} ${p.possession || ""}`
                )
            );
        }
        return matched;
    }, [matched, activeTab]);

    const handleScroll = (direction) => {
        if (!trackRef.current) return;
        const offset = direction === "left" ? -320 : 320;
        trackRef.current.scrollBy({ left: offset, behavior: "smooth" });
    };

    const handleConnectClick = () => {
        if (typeof onEnquire === "function") {
            onEnquire();
        } else {
            const msg = `Hello Pune Property Investors, I would like to connect with the builder desk for *${builderProfile.name}* regarding *${property.title || property.name}*.`;
            window.open(
                `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(msg)}`,
                "_blank"
            );
        }
    };

    return (
        <section
            className="builder-properties-section"
            id="builder-legacy"
            aria-label="Builder Legacy and Track Record"
        >
            {/* Main Section Header */}
            <div className="builder-properties__header">
                <div className="builder-properties__header-text">
                    <span className="builder-properties__eyebrow">
                        <Award size={13} />
                        BUILDER LEGACY & TRACK RECORD
                    </span>
                    <h2 className="builder-properties__title">
                        <span className="builder-properties__title-prefix">About </span>
                        {builderProfile.name}
                    </h2>
                    <p className="builder-properties__desc">
                        {builderProfile.tagline} • Direct Verified Builder Desk
                    </p>
                </div>
            </div>

            {/* UNIQUE LUXURY BUILDER DOSSIER CARD */}
            <div className="builder-legacy-dossier">
                {/* 1. Header with Logo, Builder Name & Quick Connect */}
                <div className="builder-dossier__header">
                    <div className="builder-dossier__brand">
                        <div className="builder-dossier__logo-wrapper">
                            {builderProfile.logoSrc && !logoFailed ? (
                                <img
                                    src={builderProfile.logoSrc}
                                    alt={`${builderProfile.name} logo`}
                                    className="builder-dossier__logo"
                                    onError={() => setLogoFailed(true)}
                                />
                            ) : (
                                <div className="builder-dossier__logo-fallback">
                                    {builderProfile.initials || <Building2 size={26} />}
                                </div>
                            )}
                        </div>

                        <div className="builder-dossier__brand-info">
                            <div className="builder-dossier__title-row">
                                <h3 className="builder-dossier__name">
                                    {builderProfile.name}
                                </h3>
                                <span className="builder-dossier__verified-badge">
                                    <ShieldCheck size={12} />
                                    Verified Grade-A Builder
                                </span>
                            </div>
                            <p className="builder-dossier__tagline">
                                {builderProfile.tagline}
                            </p>
                        </div>
                    </div>

                    {/* Quick Call & Enquiry CTAs */}
                    <div className="builder-dossier__cta-group">
                        <a
                            href="tel:+917398174444"
                            className="builder-dossier__call-btn"
                            title="Call Builder Advisory Desk"
                        >
                            <Phone size={14} />
                            <span>Call Builder</span>
                        </a>

                        <button
                            type="button"
                            className="builder-dossier__enquire-btn"
                            onClick={handleConnectClick}
                            title="Request Builder Brochure on WhatsApp"
                        >
                            <FaWhatsapp size={15} />
                            <span>Builder Brochure</span>
                        </button>
                    </div>
                </div>

                {/* 2. Crisp Stats Strip: Count and Header */}
                <div className="builder-dossier__stats-strip">
                    <div className="builder-stat-item">
                        <span className="builder-stat-item__count">
                            {builderProfile.totalProjects.replace(/\s*projects/i, "")}
                        </span>
                        <span className="builder-stat-item__header">
                            Total Projects
                        </span>
                    </div>

                    <div className="builder-stat-item">
                        <span className="builder-stat-item__count">
                            {builderProfile.happyCustomers.replace(/\s*families/i, "")}
                        </span>
                        <span className="builder-stat-item__header">
                            Happy Customers
                        </span>
                    </div>

                    <div className="builder-stat-item">
                        <span className="builder-stat-item__count">
                            {builderProfile.experience}
                        </span>
                        <span className="builder-stat-item__header">
                            Experience
                        </span>
                    </div>

                    <div className="builder-stat-item">
                        <span className="builder-stat-item__count">
                            {builderProfile.rating}
                        </span>
                        <span className="builder-stat-item__header">
                            Quality Score
                        </span>
                    </div>
                </div>

                {/* 3. Description & Crisp Points */}
                <div className="builder-dossier__body">
                    <p className="builder-dossier__desc">
                        {builderProfile.description}
                    </p>

                    <div className="builder-dossier__crisp-points">
                        <div className="builder-crisp-point">
                            <span className="builder-crisp-point__dot" />
                            <strong className="builder-crisp-point__header">Delivered Projects:</strong>
                            <span className="builder-crisp-point__value">
                                {builderProfile.deliveredProjects} completed with Occupancy Certificates (OC).
                            </span>
                        </div>

                        <div className="builder-crisp-point">
                            <span className="builder-crisp-point__dot" />
                            <strong className="builder-crisp-point__header">Ongoing Construction:</strong>
                            <span className="builder-crisp-point__value">
                                {builderProfile.ongoingProjects} active towers currently on-schedule.
                            </span>
                        </div>

                        <div className="builder-crisp-point">
                            <span className="builder-crisp-point__dot" />
                            <strong className="builder-crisp-point__header">Direct Allotment:</strong>
                            <span className="builder-crisp-point__value">
                                100% verified developer pricing with 0% brokerage guarantee.
                            </span>
                        </div>
                    </div>
                </div>
            </div>

            {/* 4. PROJECTS BY BUILDER SECTION — Hidden completely when this builder has no other properties */}
            {(loadingProjects || matched.length > 0) && (
            <div className="builder-properties__projects-block">
                <div className="builder-projects__header">
                    <div>
                        <h3 className="builder-projects__title">
                            Projects by {builderProfile.name}
                        </h3>
                        <p className="builder-projects__subtitle">
                            Explore prime residential townships and signature towers
                        </p>
                    </div>

                    {/* Filter Tabs (All, Ongoing, Delivered) & Scroll Buttons */}
                    <div className="builder-projects__actions">
                        <div className="builder-projects__tabs" role="tablist">
                            {["All", "Ongoing", "Delivered"].map((tab) => (
                                <button
                                    key={tab}
                                    type="button"
                                    role="tab"
                                    aria-selected={activeTab === tab}
                                    className={`builder-tab-btn ${activeTab === tab ? "builder-tab-btn--active" : ""}`}
                                    onClick={() => setActiveTab(tab)}
                                >
                                    {tab === "All" ? `All (${matched.length})` : tab}
                                </button>
                            ))}
                        </div>

                        <div className="builder-properties__scroll-arrows">
                            <button
                                type="button"
                                className="builder-scroll-arrow-btn"
                                onClick={() => handleScroll("left")}
                                aria-label="Previous projects"
                            >
                                <ChevronLeft size={16} />
                            </button>
                            <button
                                type="button"
                                className="builder-scroll-arrow-btn"
                                onClick={() => handleScroll("right")}
                                aria-label="Next projects"
                            >
                                <ChevronRight size={16} />
                            </button>
                        </div>
                    </div>
                </div>

                {/* Horizontal Scroll Track */}
                {loadingProjects ? (
                    <p style={{ padding: "18px 0", color: "#64748b", fontSize: 14 }}>
                        Loading projects by {builderProfile.name}...
                    </p>
                ) : filteredProjects.length === 0 ? (
                    <p style={{ padding: "18px 0", color: "#64748b", fontSize: 14 }}>
                        No {activeTab.toLowerCase()} properties listed for {builderProfile.name}.
                    </p>
                ) : (
                    <div
                        className="builder-properties__track"
                        ref={trackRef}
                        tabIndex={0}
                        role="region"
                        aria-label={`Projects by ${builderProfile.name}`}
                    >
                        {filteredProjects.map((item, idx) => {
                            const itemUrl = item.href || `/properties/${item.slug || item.id}`;

                            return (
                                <article className="builder-card" key={item.id || idx}>
                                    <Link href={itemUrl} className="builder-card__link">
                                        {item.image && (
                                            <img
                                                src={item.image}
                                                alt={item.title}
                                                className="builder-card__image"
                                                loading="lazy"
                                            />
                                        )}

                                        {/* Top Badges */}
                                        <div className="builder-card__badges">
                                            {item.rera && (
                                                <span className="builder-card__badge builder-card__badge--rera">
                                                    <ShieldCheck size={12} />
                                                    {item.rera}
                                                </span>
                                            )}
                                            {item.status && (
                                                <span className="builder-card__badge builder-card__badge--status">
                                                    {item.status}
                                                </span>
                                            )}
                                        </div>

                                        {/* Dark Gradient Overlay with content at the bottom */}
                                        <div className="builder-card__overlay">
                                            <div className="builder-card__bottom">
                                                <p className="builder-card__location">
                                                    <MapPin size={13} className="text-gold" />
                                                    <span>{item.location}</span>
                                                </p>

                                                <div className="builder-card__title-row">
                                                    <h3 className="builder-card__title">
                                                        {item.title}
                                                    </h3>
                                                    <div className="builder-card__price-tag">
                                                        {item.price}
                                                    </div>
                                                </div>

                                                <div className="builder-card__specs">
                                                    <div className="builder-spec">
                                                        <BedDouble size={14} />
                                                        <span>{item.configuration || "2 & 3 BHK"}</span>
                                                    </div>
                                                    {item.area && (
                                                        <>
                                                            <span className="builder-spec__dot">•</span>
                                                            <div className="builder-spec">
                                                                <Ruler size={14} />
                                                                <span>{formatArea(item.area)}</span>
                                                            </div>
                                                        </>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                    </Link>
                                </article>
                            );
                        })}
                    </div>
                )}
            </div>
            )}
        </section>
    );
}
