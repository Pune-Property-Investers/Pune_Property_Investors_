"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import Link from "next/link";
import HomeSectionHeader from "./HomeSectionHeader";
import {
    ChevronLeft,
    ChevronRight,
    ArrowRight,
    Maximize2,
    Play,
    Pause,
    Sparkles,
    MapPin,
} from "lucide-react";
import { newLaunchService } from "../../services/newLaunch.service";
import { developerService } from "../../services/developer.service";
import { propertyService } from "../../services/property.service";
import { resolvePropertyDetailsHref } from "../../lib/propertyUtils";
import { responsiveMedia } from "../../lib/responsiveMedia";
import "./NewLaunchProjects.css";

const API_ORIGIN = (process.env.NEXT_PUBLIC_API_URL || "https://api.ppiinfra.com/api").replace(/\/api\/?$/, "");

function normalizeNewLaunchUrl(rawUrl) {
    if (!rawUrl || typeof rawUrl !== "string") return "";
    const trimmed = rawUrl.trim();
    if (!trimmed) return "";
    if (trimmed.startsWith("/media/") || trimmed.startsWith("/uploads/")) {
        return `${API_ORIGIN}${trimmed}`;
    }
    return trimmed;
}

function renderPriceWithSuffix(rawPrice) {
    if (!rawPrice || typeof rawPrice !== "string") return rawPrice;
    const match = rawPrice.match(/^(.*?)(\bonwards?\b.*)$/i);
    if (!match) return rawPrice;
    return (
        <>
            {match[1]}
            <span className="nl-card-price-suffix">{match[2]}</span>
        </>
    );
}

export function NewLaunchProjectCard({
    project,
    pIdx = 0,
    imgIdx = 0,
    developerLogo = "",
    developerLogoSize,
    onPrev,
    onNext,
    disableLink = false,
    detailsHref,
}) {
    if (!project) return null;
    const rawList =
        Array.isArray(project.images) && project.images.length > 0
            ? project.images
            : (Array.isArray(project.gallery) && project.gallery.length > 0
                ? project.gallery
                : [project.image || "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1200&q=85"]);
    const projectImages = rawList
        .map((u) => normalizeNewLaunchUrl(u))
        .filter(Boolean);
    const safeImages = projectImages.length > 0
        ? projectImages
        : ["https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1200&q=85"];
    const candidateLogo = project.developerLogo || developerLogo || project.logo || "";
    const isImageLogo =
        typeof candidateLogo === "string" &&
        (candidateLogo.startsWith("/") || candidateLogo.startsWith("http") || candidateLogo.startsWith("data:"));
    const resolvedDevLogo = isImageLogo
        ? normalizeNewLaunchUrl(candidateLogo)
        : normalizeNewLaunchUrl(developerLogo);
    const rawLogoSize = Number(developerLogoSize ?? project.developerLogoSize ?? 125);
    const safeLogoPct = Number.isFinite(rawLogoSize)
        ?Math.min(250, Math.max(50, rawLogoSize))
        : 125;
    const logoScale = safeLogoPct / 100;

    return (
        <div className="new-launch-slide-wrapper">
            <article
                className="new-launch-project-card"
                aria-label={`${project.title || project.name} (${project.propertyType || project.type || "Residential"})`}
            >
                {/* Full-Bleed Background Image with Crossfade */}
                <div className="new-launch-project-card__bg">
                    {safeImages.map((imgUrl, iIdx) => (
                        <img
                            key={iIdx}
                            src={imgUrl}
                            {...responsiveMedia(imgUrl, "auto, (max-width: 800px) 100vw, 65vw")}
                            alt={`${project.title || project.name} photo ${iIdx + 1}`}
                            className={`new-launch-project-card__img ${iIdx === (imgIdx % safeImages.length)
                                ? "new-launch-project-card__img--active"
                                : ""
                                }`}
                            loading="lazy"
                            decoding="async"
                        />
                    ))}
                    <div className="new-launch-project-card__scrim" />
                </div>

                {/* Top Badges & Action Buttons */}
                <div className="new-launch-project-card__topbar">
                    <div className="new-launch-project-card__badges">
                        {(project.isFeatured || project.featured) && (
                            <span className="nl-badge-featured">
                                <Sparkles size={11} /> FEATURED
                            </span>
                        )}
                        <span className="nl-badge-type">
                            {project.typeBadge || project.badge || "New Launch"}
                        </span>
                    </div>

                    <div className="new-launch-project-card__actions">
                        {resolvedDevLogo ? (
                            <div
                                className="nl-dev-logo-badge"
                                title={project.developer || "Developer"}
                            >
                                <img
                                    src={resolvedDevLogo}
                                    alt={project.developer || "Developer logo"}
                                    style={{ transform: `scale(${logoScale})` }}
                                    loading="lazy"
                                    decoding="async"
                                />
                            </div>
                        ) : project.developer ? (
                            <div
                                className="nl-dev-logo-badge nl-dev-logo-badge--text"
                                title={project.developer}
                            >
                                <span style={{ transform: `scale(${logoScale})`, display: "inline-block" }}>
                                    {project.developer
                                        .split(/\s+/)
                                        .filter(Boolean)
                                        .slice(0, 2)
                                        .map((w) => w[0]?.toUpperCase())
                                        .join("")}
                                </span>
                            </div>
                        ) : null}
                    </div>
                </div>

                {/* Left & Right Slide Chevrons (< and >) */}
                <button
                    type="button"
                    className="nl-slide-nav nl-slide-nav--prev"
                    onClick={(e) => {
                        e.stopPropagation();
                        onPrev?.();
                    }}
                    aria-label="Previous project"
                >
                    <ChevronLeft size={20} />
                </button>
                <button
                    type="button"
                    className="nl-slide-nav nl-slide-nav--next"
                    onClick={(e) => {
                        e.stopPropagation();
                        onNext?.();
                    }}
                    aria-label="Next project"
                >
                    <ChevronRight size={20} />
                </button>

                {/* Bottom Overlay Content */}
                <div className="new-launch-project-card__bottom">
                    <h3 className="nl-card-title">
                        {disableLink ? (
                            <span>{project.title || project.name}</span>
                        ) : (
                            <Link href={project.link || `/properties/${project.slug || project.id}`}>
                                {project.title || project.name}
                            </Link>
                        )}
                    </h3>

                    <div className="nl-card-price-row">
                        <span className="nl-card-price">{renderPriceWithSuffix(project.price)}</span>
                    </div>

                    <div className="nl-card-type">{project.propertyType || project.type}</div>

                    <div className="nl-card-meta-row">
                        <div className="nl-card-specs">
                            <span className="nl-card-spec-item">
                                <Maximize2 size={13} /> {project.area}
                            </span>
                            <span className="nl-card-spec-dot">•</span>
                            <span className="nl-card-spec-item">
                                <MapPin size={13} /> {project.location}
                            </span>
                        </div>

                        {disableLink ? (
                            <span className="nl-card-view-details-btn" style={{ cursor: "default" }}>
                                <span>View Details</span>
                                <ArrowRight size={13} />
                            </span>
                        ) : (
                            <Link
                                href={detailsHref || project.link || `/properties/${project.slug || project.id}`}
                                className="nl-card-view-details-btn"
                            >
                                <span>View Details</span>
                                <ArrowRight size={13} />
                            </Link>
                        )}
                    </div>
                </div>
            </article>
        </div>
    );
}

/* 8 Distinct New Launch Projects with full photography and specifications */
export const newLaunchProjects = [
    {
        id: 901,
        slug: "gated-villa-na-plot-hinjewadi",
        title: "Gated Villa NA Plot with Clubhouse Access",
        propertyType: "Plot",
        typeBadge: "NA Plot",
        price: "₹1.35 Cr",
        rate: "₹5,625/sq.ft",
        area: "2,400 sq.ft",
        location: "Phase 3, Megapolis Circle, Hinjewadi",
        images: [
            "https://images.unsplash.com/photo-1500382017468-9049fed747ef?auto=format&fit=crop&w=1400&q=85",
            "https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=1400&q=85",
        ],
        isFeatured: true,
        link: "/properties/gated-villa-na-plot-hinjewadi",
    },
    {
        id: 902,
        slug: "mantra-magnus-riverside-residences",
        title: "Mantra Magnus Riverside Residences",
        propertyType: "Apartment",
        typeBadge: "Luxury Suite",
        price: "₹1.25 Cr",
        rate: "₹7,200/sq.ft",
        area: "1,712 sq.ft",
        location: "Mundhwa-Kharadi Bridge, Pune",
        images: [
            "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1400&q=85",
            "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1400&q=85",
        ],
        isFeatured: true,
        link: "/properties/mantra-magnus-riverside-residences",
    },
    {
        id: 903,
        slug: "godrej-elements-botanical-condos",
        title: "Godrej Elements Botanical Smart Condos",
        propertyType: "Condo",
        typeBadge: "Eco Luxury",
        price: "₹1.30 Cr",
        rate: "₹8,965/sq.ft",
        area: "1,450 sq.ft",
        location: "Hinjewadi Phase 1, Pune",
        images: [
            "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1400&q=85",
            "https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=1400&q=85",
        ],
        isFeatured: true,
        link: "/properties/godrej-elements-botanical-condos",
    },
    {
        id: 904,
        slug: "the-aurelia-high-street-mansions",
        title: "The Aurelia High-Street Mansions",
        propertyType: "Sky Villa",
        typeBadge: "Sky Villa",
        price: "₹1.85 Cr",
        rate: "₹7,550/sq.ft",
        area: "2,450 sq.ft",
        location: "Baner-Balewadi High Street, Pune",
        images: [
            "https://images.unsplash.com/photo-1600585154526-990dced4db0d?auto=format&fit=crop&w=1400&q=85",
            "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1400&q=85",
        ],
        isFeatured: true,
        link: "/properties/the-aurelia-high-street-mansions",
    },
    {
        id: 905,
        slug: "vtp-hilife-smart-towers",
        title: "VTP HiLife Smart Towers",
        propertyType: "Apartment",
        typeBadge: "Smart Homes",
        price: "₹98 Lacs",
        rate: "₹7,650/sq.ft",
        area: "1,280 sq.ft",
        location: "EON IT Park, Kharadi, Pune",
        images: [
            "https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?auto=format&fit=crop&w=1400&q=85",
            "https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?auto=format&fit=crop&w=1400&q=85",
        ],
        isFeatured: true,
        link: "/properties/vtp-hilife-smart-towers",
    },
    {
        id: 906,
        slug: "tribeca-highstreet-sky-mansions",
        title: "Tribeca Highstreet Sky Mansions",
        propertyType: "Penthouse",
        typeBadge: "Penthouse",
        price: "₹2.10 Cr",
        rate: "₹8,930/sq.ft",
        area: "2,350 sq.ft",
        location: "Baner Prime, Pune",
        images: [
            "https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=1400&q=85",
            "https://images.unsplash.com/photo-1600566753086-00f18fb6b3ea?auto=format&fit=crop&w=1400&q=85",
        ],
        isFeatured: true,
        link: "/properties/tribeca-highstreet-sky-mansions",
    },
    {
        id: 907,
        slug: "kumar-primus-river-residences",
        title: "Kumar Primus River Residences",
        propertyType: "Condo",
        typeBadge: "River View",
        price: "₹1.95 Cr",
        rate: "₹9,285/sq.ft",
        area: "2,100 sq.ft",
        location: "Kalyani Nagar, Pune",
        images: [
            "https://images.unsplash.com/photo-1600566753086-00f18fb6b3ea?auto=format&fit=crop&w=1400&q=85",
            "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1400&q=85",
        ],
        isFeatured: true,
        link: "/properties/kumar-primus-river-residences",
    },
    {
        id: 908,
        slug: "the-ark-voyage-skyline-suites",
        title: "The Ark Voyage Skyline Suites",
        propertyType: "Apartment",
        typeBadge: "Skyline Suite",
        price: "₹85 Lacs",
        rate: "₹7,390/sq.ft",
        area: "1,150 sq.ft",
        location: "Wakad Expressway, Pune",
        images: [
            "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=1400&q=85",
            "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=1400&q=85",
        ],
        isFeatured: true,
        link: "/properties/the-ark-voyage-skyline-suites",
    },
];

export default function NewLaunchProjects({ previewData }) {
    const [fetchedProjects, setFetchedProjects] = useState(null);
    const [developers, setDevelopers] = useState([]);
    const [allProperties, setAllProperties] = useState([]);
    const [propertiesLoaded, setPropertiesLoaded] = useState(false);

    useEffect(() => {
        let isCancelled = false;
        Promise.all([
            newLaunchService.list().catch(() => null),
            developerService.list().catch(() => []),
            propertyService.list().catch(() => null),
        ]).then(([data, devList, propsRes]) => {
            if (!isCancelled) {
                if (Array.isArray(data) && data.length > 0) {
                    setFetchedProjects(data);
                }
                if (Array.isArray(devList)) {
                    setDevelopers(devList);
                }
                if (propsRes) {
                    const propList = Array.isArray(propsRes) ? propsRes : propsRes?.data;
                    setAllProperties(Array.isArray(propList) ? propList : []);
                    setPropertiesLoaded(true);
                }
            }
        });
        return () => {
            isCancelled = true;
        };
    }, []);

    const developerLogoMap = developers.reduce((acc, d) => {
        const key = (d?.name || "").trim().toLowerCase();
        const logo = d?.logo || d?.logoUrl || d?.image || "";
        if (key && logo) acc[key] = logo;
        return acc;
    }, {});

    // Prioritize live MySQL database records as single source of truth!
    const activeProjects =
        Array.isArray(fetchedProjects) && fetchedProjects.length > 0
            ? fetchedProjects
            : (Array.isArray(previewData?.items) && previewData.items.length > 0
                ? previewData.items
                : []);
    const [activeIndex, setActiveIndex] = useState(0);
    const [isPaused, setIsPaused] = useState(false);
    const [imgIndices, setImgIndices] = useState({});
    const [comparedItems, setComparedItems] = useState({});
    const [favoriteItems, setFavoriteItems] = useState({ 1: true });
    const [touchStartX, setTouchStartX] = useState(0);
    const [touchEndX, setTouchEndX] = useState(0);

    const totalProjects = activeProjects.length;

    const handlePrev = useCallback(() => {
        if (totalProjects <= 0) return;
        setActiveIndex((prev) => (prev - 1 + totalProjects) % totalProjects);
    }, [totalProjects]);

    const handleNext = useCallback(() => {
        if (totalProjects <= 0) return;
        setActiveIndex((prev) => (prev + 1) % totalProjects);
    }, [totalProjects]);

    // 2-second photo slideshow per container; after all photos in the active container
    // finish, advance to the next container and start from its first photo.
    useEffect(() => {
        if (isPaused || totalProjects <= 0) return;

        const currentProject = activeProjects[activeIndex];
        if (!currentProject) return;

        const imgs =
            Array.isArray(currentProject.images) && currentProject.images.length > 0
                ? currentProject.images
                : (Array.isArray(currentProject.gallery) && currentProject.gallery.length > 0
                    ? currentProject.gallery
                    : [currentProject.image].filter(Boolean));
        const totalImgs = Math.max(1, imgs.length);
        const currentImgIdx = imgIndices[currentProject.id] || 0;

        const timer = setTimeout(() => {
            if (currentImgIdx + 1 < totalImgs) {
                setImgIndices((prev) => ({
                    ...prev,
                    [currentProject.id]: currentImgIdx + 1,
                }));
            } else {
                const nextIndex = (activeIndex + 1) % totalProjects;
                const nextProject = activeProjects[nextIndex];
                setImgIndices((prev) => ({
                    ...prev,
                    [currentProject.id]: 0,
                    ...(nextProject ? { [nextProject.id]: 0 } : {}),
                }));
                setActiveIndex(nextIndex);
            }
        }, 2000);

        return () => clearTimeout(timer);
    }, [activeIndex, activeProjects, imgIndices, isPaused, totalProjects]);

    // Keyboard Arrow Left/Right controls
    useEffect(() => {
        const handleKeyDown = (e) => {
            if (e.key === "ArrowLeft") handlePrev();
            else if (e.key === "ArrowRight") handleNext();
        };

        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, [handlePrev, handleNext]);

    // Touch Swipe Handlers for mobile
    const handleTouchStart = (e) => {
        setTouchStartX(e.targetTouches[0].clientX);
    };

    const handleTouchMove = (e) => {
        setTouchEndX(e.targetTouches[0].clientX);
    };

    const handleTouchEnd = () => {
        if (!touchStartX || !touchEndX) return;
        const diff = touchStartX - touchEndX;
        if (diff > 45) {
            handleNext();
        } else if (diff < -45) {
            handlePrev();
        }
        setTouchStartX(0);
        setTouchEndX(0);
    };

    const switchProjectImage = (projectId, totalImages) => {
        setImgIndices((prev) => ({
            ...prev,
            [projectId]: ((prev[projectId] || 0) + 1) % totalImages,
        }));
    };

    const toggleFavorite = (projectId) => {
        setFavoriteItems((prev) => ({
            ...prev,
            [projectId]: !prev[projectId],
        }));
    };

    const toggleCompare = (projectId) => {
        setComparedItems((prev) => ({
            ...prev,
            [projectId]: !prev[projectId],
        }));
    };

    if (!activeProjects || activeProjects.length === 0) {
        return null;
    }

    return (
        <section
            className="new-launch"
            id="new-launch-projects"
            onMouseEnter={() => setIsPaused(true)}
            onMouseLeave={() => setIsPaused(false)}
            onTouchStart={() => setIsPaused(true)}
            onTouchEnd={() => setIsPaused(false)}
        >
            <div className="new-launch__container">
                {/* Section Header (Matches Curated Showcase Style) */}
                <HomeSectionHeader
                    eyebrow={previewData?.eyebrow || "FRESH INVENTORY"}
                    heading={previewData?.heading || "New Launch Projects"}
                    subtitle={
                        previewData?.subtitle ||
                        "Early-bird allocations and inaugural builder pricing across Pune corridors."
                    }
                >

                    <div className="new-launch__header-actions">
                        <Link href="/new-launches" className="new-launch__view-all">
                            <span>Explore all new launches</span>
                            <ArrowRight size={14} />
                        </Link>
                    </div>
                </HomeSectionHeader>

                {/* DISTINCT PROJECT CONTAINER SLIDESHOW */}
                <div
                    className="new-launch-slideshow-viewport"
                    onTouchStart={handleTouchStart}
                    onTouchMove={handleTouchMove}
                    onTouchEnd={handleTouchEnd}
                    role="region"
                    aria-label="New launch projects slideshow"
                >
                    <div
                        className="new-launch-slideshow-track"
                        style={{ transform: `translateX(-${activeIndex * 100}%)` }}
                    >
                        {activeProjects.map((project, pIdx) => {
                            const devKey = (project.developer || "").trim().toLowerCase();
                            const devLogo = developerLogoMap[devKey] || "";
                            return (
                                <NewLaunchProjectCard
                                    key={project.id}
                                    project={project}
                                    pIdx={pIdx}
                                    imgIdx={imgIndices[project.id] || 0}
                                    developerLogo={devLogo}
                                    developerLogoSize={project.developerLogoSize}
                                    onPrev={handlePrev}
                                    onNext={handleNext}
                                    detailsHref={resolvePropertyDetailsHref(project, allProperties, propertiesLoaded)}
                                />
                            );
                        })}
                    </div>
                </div>

                {/* External 8 Pagination Dots & Slide Counter below Container */}
                <div className="new-launch-bottom-controls">
                    <div className="new-launch-dots" role="tablist" aria-label="New launch project pagination">
                        {activeProjects.map((_, index) => index).slice(
                            Math.min(Math.max(activeIndex - 3, 0), Math.max(totalProjects - 8, 0)),
                            Math.min(Math.max(activeIndex - 3, 0), Math.max(totalProjects - 8, 0)) + 8
                        ).map((dotIdx) => (
                            <button
                                key={dotIdx}
                                type="button"
                                className={`new-launch-dot ${dotIdx === activeIndex ? "new-launch-dot--active" : ""}`}
                                onClick={() => setActiveIndex(dotIdx)}
                                aria-label={`Go to slide ${dotIdx + 1}`}
                                role="tab"
                                aria-selected={dotIdx === activeIndex}
                            />
                        ))}
                    </div>

                    <div className="new-launch-counter">
                        <span>{String(activeIndex + 1).padStart(2, "0")}</span>
                        <span className="new-launch-counter__sep">/</span>
                        <span>{String(totalProjects).padStart(2, "0")}</span>
                    </div>
                </div>

                {/* Section Bottom Banner Link */}
                <div className="new-launch__bottom">
                    <p>
                        Looking for the right investment opportunity?
                        <span> Let&apos;s find the right fit for you.</span>
                    </p>

                    <Link href="/new-launches" className="new-launch__bottom-link">
                        Explore all new launches
                        <ArrowRight size={17} />
                    </Link>
                </div>
            </div>
        </section>
    );
}
