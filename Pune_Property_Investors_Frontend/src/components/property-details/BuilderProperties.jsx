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
    Phone,
    ChevronLeft,
    ChevronRight,
} from "lucide-react";
import { FaWhatsapp } from "react-icons/fa";
import { propertyService } from "../../services/property.service";
import { developerService } from "../../services/developer.service";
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
    if (item?.configuration && String(item.configuration).trim()) {
        return String(item.configuration).trim();
    }
    if (Array.isArray(item?.bhk) && item.bhk.length > 0) {
        const joined = item.bhk.filter(Boolean).join(", ");
        if (!joined) return "";
        return /bhk/i.test(joined) ? joined : `${joined} BHK`;
    }
    if (item?.bhk && String(item.bhk).trim()) {
        const s = String(item.bhk).trim();
        return /bhk/i.test(s) ? s : `${s} BHK`;
    }
    return item?.propertyType || "";
}

function formatArea(val) {
    if (!val) return "";
    const str = String(val).trim();
    if (!str || str === "0") return "";
    if (/sq\.?\s*ft/i.test(str)) return str;
    const num = Number(str.replace(/\D/g, ""));
    return num ? `${num.toLocaleString("en-IN")} sq.ft.` : str;
}

function getBaseAssetPrefix() {
    if (process.env.NEXT_PUBLIC_BASE_PATH) return process.env.NEXT_PUBLIC_BASE_PATH;
    if (typeof window !== "undefined" && window.location.pathname.startsWith("/Pune_Property_Investors_")) {
        return "/Pune_Property_Investors_";
    }
    return "";
}

function isDeliveredStatus(item) {
    return /ready|delivered|completed|immediate/i.test(
        `${item?.status || ""} ${item?.possession || ""}`
    );
}

function isOngoingStatus(item) {
    return /under|construction|ongoing|launch|2026|2027|2028|2029|2030/i.test(
        `${item?.status || ""} ${item?.possession || ""}`
    );
}

const WHATSAPP_NUMBER = "917019707070";

export function resolveBuilderProfile(rawDeveloper, property = {}) {
    const explicitDev = String(
        rawDeveloper || property?.developer || property?.builder || ""
    ).trim();

    const logo =
        (typeof property?.developerLogo === "string" &&
            (property.developerLogo.startsWith("/") || property.developerLogo.startsWith("http")) &&
            property.developerLogo) ||
        (typeof property?.logo === "string" &&
            (property.logo.startsWith("/") || property.logo.startsWith("http")) &&
            property.logo) ||
        "";

    return {
        name: explicitDev || "Developer",
        logo,
        domain: "",
        description: "",
    };
}

export function resolvePropertyBuilder(property = {}) {
    const profile = resolveBuilderProfile(property?.developer || property?.builder, property);
    const prefix = getBaseAssetPrefix();
    const rawLogo = profile.logo || "";
    const logoSrc = rawLogo
        ? rawLogo.startsWith("/")
            ? `${prefix}${rawLogo}`
            : rawLogo
        : "";

    const initials = (profile.name || "D")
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

    const rawDeveloperName = String(property.developer || property.builder || "").trim();
    const [activeTab, setActiveTab] = useState("All");
    const [logoFailed, setLogoFailed] = useState(false);
    const [apiProperties, setApiProperties] = useState([]);
    const [apiDevelopers, setApiDevelopers] = useState([]);
    const [loadingProjects, setLoadingProjects] = useState(true);
    const trackRef = useRef(null);

    useEffect(() => {
        let isMounted = true;
        Promise.all([
            propertyService.list().catch(() => []),
            developerService.list().catch(() => []),
        ])
            .then(([props, devs]) => {
                if (!isMounted) return;
                setApiProperties(Array.isArray(props) ? props : props?.data || []);
                setApiDevelopers(Array.isArray(devs) ? devs : devs?.data || []);
            })
            .finally(() => {
                if (isMounted) setLoadingProjects(false);
            });
        return () => {
            isMounted = false;
        };
    }, []);

    const dbDeveloper = useMemo(() => {
        if (!rawDeveloperName) return null;
        return (
            apiDevelopers.find(
                (d) =>
                    String(d?.name || "").trim().toLowerCase() === rawDeveloperName.toLowerCase()
            ) ||
            apiDevelopers.find((d) => isSameBuilder(d?.name, rawDeveloperName)) ||
            null
        );
    }, [apiDevelopers, rawDeveloperName]);

    const builderName = dbDeveloper?.name || rawDeveloperName;

    const prefix = getBaseAssetPrefix();
    const rawLogo =
        (typeof property.developerLogo === "string" &&
            (property.developerLogo.startsWith("/") || property.developerLogo.startsWith("http")) &&
            property.developerLogo) ||
        (typeof property.logo === "string" &&
            (property.logo.startsWith("/") || property.logo.startsWith("http")) &&
            property.logo) ||
        dbDeveloper?.logoUrl ||
        "";

    const logoSrc = rawLogo
        ? rawLogo.startsWith("/")
            ? `${prefix}${rawLogo}`
            : rawLogo
        : "";

    const initials = builderName
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map((w) => w[0].toUpperCase())
        .join("");

    const currentId = String(property.id || "");
    const currentSlug = String(property.slug || "").toLowerCase();

    // All live visible properties from the `properties` database table belonging to this builder
    const allBuilderProperties = useMemo(() => {
        if (!builderName) return [];
        return apiProperties.filter((item) => {
            if (item.isVisible === false || item.is_visible === 0) return false;
            return isSameBuilder(item.developer || item.builder || "", builderName);
        });
    }, [apiProperties, builderName]);

    // Other properties by the same builder (excluding the currently viewed property)
    const matched = useMemo(() => {
        const seenIds = new Set();
        const result = [];

        allBuilderProperties.forEach((item) => {
            const itemId = String(item.id || "");
            const itemSlug = String(item.slug || "").toLowerCase();
            if (currentId && itemId === currentId) return;
            if (currentSlug && itemSlug && itemSlug === currentSlug) return;
            if (seenIds.has(itemId)) return;
            seenIds.add(itemId);

            result.push({
                id: item.id,
                title: item.title || item.name,
                location: item.location || item.locality || "Pune",
                configuration: formatBhkConfig(item),
                price: formatPropertyPrice(item),
                area: formatArea(item.area),
                possession: item.possession || "",
                status: item.status || item.possession || "",
                rera: item.rera || item.reraNumber || item.reraId || "",
                image: item.image || (Array.isArray(item.images) && item.images[0]) || "",
                href: `/properties/${item.slug || item.id}`,
            });
        });

        return result;
    }, [allBuilderProperties, currentId, currentSlug]);

    const filteredProjects = useMemo(() => {
        if (activeTab === "All") return matched;
        if (activeTab === "Ongoing") return matched.filter(isOngoingStatus);
        if (activeTab === "Delivered") return matched.filter(isDeliveredStatus);
        return matched;
    }, [matched, activeTab]);

    const ongoingCount = useMemo(
        () => allBuilderProperties.filter(isOngoingStatus).length,
        [allBuilderProperties]
    );
    const deliveredCount = useMemo(
        () => allBuilderProperties.filter(isDeliveredStatus).length,
        [allBuilderProperties]
    );

    const handleScroll = (direction) => {
        if (!trackRef.current) return;
        const offset = direction === "left" ? -320 : 320;
        trackRef.current.scrollBy({ left: offset, behavior: "smooth" });
    };

    const handleConnectClick = () => {
        if (typeof onEnquire === "function") {
            onEnquire();
        } else {
            const msg = `Hello Pune Property Investors, I would like to connect regarding *${builderName}* and *${property.title || property.name}*.`;
            window.open(
                `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(msg)}`,
                "_blank"
            );
        }
    };

    if (!builderName) return null;

    const devPhone = dbDeveloper?.phone || "";
    const telHref = devPhone ? `tel:${devPhone.replace(/[^+\d]/g, "")}` : "";
    const hasStats =
        allBuilderProperties.length > 0 ||
        (dbDeveloper?.totalProjects > 0) ||
        (dbDeveloper?.experienceYears > 0);

    return (
        <section
            className="builder-properties-section"
            id="builder-legacy"
            aria-label="Builder Details and Properties"
        >
            {/* Main Section Header */}
            <div className="builder-properties__header">
                <div className="builder-properties__header-text">
                    <span className="builder-properties__eyebrow">
                        <Award size={13} />
                        DEVELOPER PROFILE
                    </span>
                    <h2 className="builder-properties__title">
                        <span className="builder-properties__title-prefix">About </span>
                        {builderName}
                    </h2>
                </div>
            </div>

            {/* BUILDER DOSSIER CARD — Strictly Database Values */}
            <div className="builder-legacy-dossier">
                <div className="builder-dossier__header">
                    <div className="builder-dossier__brand">
                        <div className="builder-dossier__logo-wrapper">
                            {logoSrc && !logoFailed ? (
                                <img
                                    src={logoSrc}
                                    alt={`${builderName} logo`}
                                    className="builder-dossier__logo"
                                    onError={() => setLogoFailed(true)}
                                />
                            ) : (
                                <div className="builder-dossier__logo-fallback">
                                    {initials || <Building2 size={26} />}
                                </div>
                            )}
                        </div>

                        <div className="builder-dossier__brand-info">
                            <div className="builder-dossier__title-row">
                                <h3 className="builder-dossier__name">
                                    {builderName}
                                </h3>
                                {dbDeveloper && (
                                    <span className="builder-dossier__verified-badge">
                                        <ShieldCheck size={12} />
                                        Verified Developer
                                    </span>
                                )}
                            </div>
                            {dbDeveloper?.website && (
                                <p className="builder-dossier__tagline">
                                    {dbDeveloper.website.replace(/^https?:\/\//i, "")}
                                </p>
                            )}
                        </div>
                    </div>

                    <div className="builder-dossier__cta-group">
                        {telHref && (
                            <a
                                href={telHref}
                                className="builder-dossier__call-btn"
                                title={`Call ${builderName} Desk`}
                            >
                                <Phone size={14} />
                                <span>Call Builder</span>
                            </a>
                        )}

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

                {/* Live Database Stats Only */}
                {hasStats && (
                    <div className="builder-dossier__stats-strip">
                        {allBuilderProperties.length > 0 && (
                            <div className="builder-stat-item">
                                <span className="builder-stat-item__count">
                                    {allBuilderProperties.length}
                                </span>
                                <span className="builder-stat-item__header">
                                    Listed Properties
                                </span>
                            </div>
                        )}

                        {dbDeveloper?.totalProjects > 0 && (
                            <div className="builder-stat-item">
                                <span className="builder-stat-item__count">
                                    {dbDeveloper.totalProjects}
                                </span>
                                <span className="builder-stat-item__header">
                                    Total Projects
                                </span>
                            </div>
                        )}

                        {dbDeveloper?.experienceYears > 0 && (
                            <div className="builder-stat-item">
                                <span className="builder-stat-item__count">
                                    {dbDeveloper.experienceYears}+ Yrs
                                </span>
                                <span className="builder-stat-item__header">
                                    Experience
                                </span>
                            </div>
                        )}

                        {ongoingCount > 0 && (
                            <div className="builder-stat-item">
                                <span className="builder-stat-item__count">
                                    {ongoingCount}
                                </span>
                                <span className="builder-stat-item__header">
                                    Ongoing Listed
                                </span>
                            </div>
                        )}

                        {deliveredCount > 0 && (
                            <div className="builder-stat-item">
                                <span className="builder-stat-item__count">
                                    {deliveredCount}
                                </span>
                                <span className="builder-stat-item__header">
                                    Ready to Move
                                </span>
                            </div>
                        )}
                    </div>
                )}

                {dbDeveloper?.description && (
                    <div className="builder-dossier__body">
                        <p className="builder-dossier__desc">
                            {dbDeveloper.description}
                        </p>
                    </div>
                )}
            </div>

            {/* PROJECTS BY BUILDER — Only shown when other live database properties exist */}
            {!loadingProjects && matched.length > 0 && (
                <div className="builder-properties__projects-block">
                    <div className="builder-projects__header">
                        <div>
                            <h3 className="builder-projects__title">
                                Projects by {builderName}
                            </h3>
                            <p className="builder-projects__subtitle">
                                Available properties from {builderName}
                            </p>
                        </div>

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

                    {filteredProjects.length === 0 ? (
                        <p style={{ padding: "18px 0", color: "#64748b", fontSize: 14 }}>
                            No {activeTab.toLowerCase()} properties listed for {builderName}.
                        </p>
                    ) : (
                        <div
                            className="builder-properties__track"
                            ref={trackRef}
                            tabIndex={0}
                            role="region"
                            aria-label={`Projects by ${builderName}`}
                        >
                            {filteredProjects.map((item) => (
                                <article className="builder-card" key={item.id}>
                                    <Link href={item.href} className="builder-card__link">
                                        {item.image && (
                                            <img
                                                src={item.image}
                                                alt={item.title}
                                                className="builder-card__image"
                                                loading="lazy"
                                            />
                                        )}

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

                                                {(item.configuration || item.area) && (
                                                    <div className="builder-card__specs">
                                                        {item.configuration && (
                                                            <div className="builder-spec">
                                                                <BedDouble size={14} />
                                                                <span>{item.configuration}</span>
                                                            </div>
                                                        )}
                                                        {item.configuration && item.area && (
                                                            <span className="builder-spec__dot">•</span>
                                                        )}
                                                        {item.area && (
                                                            <div className="builder-spec">
                                                                <Ruler size={14} />
                                                                <span>{item.area}</span>
                                                            </div>
                                                        )}
                                                    </div>
                                                )}
                                            </div>
                                        </div>
                                    </Link>
                                </article>
                            ))}
                        </div>
                    )}
                </div>
            )}
        </section>
    );
}
