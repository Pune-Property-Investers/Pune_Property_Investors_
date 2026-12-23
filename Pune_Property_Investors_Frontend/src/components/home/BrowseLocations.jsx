"use client";

import { useState, useEffect, useRef, useMemo } from "react";
import Link from "next/link";
import { ArrowRight, Sparkles, Search, X } from "lucide-react";
import { locationService } from "../../services/location.service";
import { propertyService } from "../../services/property.service";
import { matchesLocationFilter } from "../../lib/propertyLocation";
import HomeSectionHeader from "./HomeSectionHeader";
import "./BrowseLocations.css";

const API_ORIGIN = (process.env.NEXT_PUBLIC_API_URL || "https://api.ppiinfra.com/api").replace(/\/api\/?$/, "");

function normalizeLocationImg(rawUrl) {
    if (!rawUrl || typeof rawUrl !== "string") return "";
    const trimmed = rawUrl.trim();
    if (!trimmed) return "";
    if (trimmed.startsWith("/media/") || trimmed.startsWith("/uploads/")) {
        return `${API_ORIGIN}${trimmed}`;
    }
    return trimmed;
}

// Individual Locality Card in the Track or Grid
export function LocalityCard({
    location,
    keyPrefix = "",
    activeType = null, // "top" | "bottom" | null
    onCardClick = null,
    isDesktop = false,
    isLive = false,
    disableLink = false,
}) {
    const slides = useMemo(() => {
        const raw = Array.isArray(location.imageUrls) && location.imageUrls.length > 0
            ? location.imageUrls
            : [location.image];
        const cleaned = raw.map((u) => normalizeLocationImg(u)).filter(Boolean);
        return cleaned.length > 0
            ? cleaned
            : ["https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=900&q=85"];
    }, [location.imageUrls, location.image]);

    const [{ current: slideIdx, prev: prevSlideIdx }, setSlideState] = useState({
        current: 0,
        prev: null,
    });
    useEffect(() => {
        setSlideState({ current: 0, prev: null });
    }, [slides.length, location.id]);

    useEffect(() => {
        if (slides.length <= 1) return;
        const timer = setInterval(() => {
            setSlideState(({ current }) => ({
                current: (current + 1) % slides.length,
                prev: current,
            }));
        }, 3600);
        return () => clearInterval(timer);
    }, [slides.length]);

    const activeSlideIdx = slideIdx % slides.length;
    const prevActiveIdx = prevSlideIdx !== null ? prevSlideIdx % slides.length : null;

    const cardContent = (
        <>
            {/* Top Media Area with Zone Badge & Bottom Text Overlay */}
            <div className="locality-card__media">
                <div className="locality-card__slides">
                    {slides.map((src, idx) => {
                        const isActive = idx === activeSlideIdx;
                        const isPrev = idx === prevActiveIdx && !isActive;
                        const isTransitioning = isActive && prevActiveIdx !== null;
                        return (
                            <img
                                key={`${src}-${idx}`}
                                className={`locality-card__image ${isActive ? "is-active" : ""} ${isTransitioning ? "is-transitioning" : ""} ${isPrev ? "is-prev" : ""}`}
                                src={src}
                                alt={idx === 0 ? `Properties in ${location.name}, Pune` : ""}
                                aria-hidden={idx !== 0}
                                loading="eager"
                                decoding="async"
                            />
                        );
                    })}
                </div>

                <div className="locality-card__overlay" />

                {/* Top-Left Zone Badge (White Pill) */}
                <div className="locality-card__top">
                    <span className="locality-card__zone-badge">
                        {location.zone}
                    </span>

                    <span className="locality-card__arrow-btn" aria-hidden="true">
                        <ArrowRight size={13} />
                    </span>
                </div>

                {/* Bottom of Media Area: Name & Tagline */}
                <div className="locality-card__media-bottom">
                    <h3 className="locality-card__name">
                        {location.name}
                    </h3>
                    <p className="locality-card__sub">
                        {location.description}
                    </p>
                </div>
            </div>

            {/* Bottom White Information Bar */}
            <div className="locality-card__body">
                {/* Left: Average Rate */}
                <div className="locality-card__stat locality-card__stat--rate">
                    <span className="locality-card__stat-label">
                        AVG. RATE
                    </span>
                    <strong className="locality-card__stat-val">
                        {location.avgRate}
                    </strong>
                </div>

                {/* Right: Listings Pill */}
                <div className="locality-card__stat locality-card__stat--listings">
                    <span className="locality-card__stat-label">
                        {isLive ? "PROPERTIES" : "DEMO LISTINGS"}
                    </span>
                    <span className="locality-card__listing-pill">
                        {location.listingsCount || "Verified"}
                    </span>
                </div>
            </div>
        </>
    );

    // Desktop uses direct Next.js Link (or static div in Admin live preview)
    if (isDesktop) {
        if (disableLink) {
            return (
                <div
                    className={`locality-card ${location.isFeatured ? "locality-card--featured" : ""}`}
                    key={`${keyPrefix}${location.id}`}
                    style={{ width: "100%", cursor: "default" }}
                >
                    {cardContent}
                </div>
            );
        }
        return (
            <Link
                href={`/buy?location=${encodeURIComponent(location.searchLocation || location.name || "")}`}
                className={`locality-card ${location.isFeatured ? "locality-card--featured" : ""}`}
                key={`${keyPrefix}${location.id}`}
                aria-label={`Explore properties in ${location.name}, ${location.zone}`}
            >
                {cardContent}
            </Link>
        );
    }

    // Mobile uses interactive card with live boundary touch detection
    const activeClass =
        activeType === "top"
            ? "locality-card--active-top"
            : activeType === "bottom"
                ? "locality-card--active-bottom"
                : "";

    return (
        <div
            onClick={onCardClick}
            data-location-id={location.id}
            className={`locality-card ${location.isFeatured ? "locality-card--featured" : ""} ${activeClass}`}
            key={`${keyPrefix}${location.id}`}
            role="button"
            tabIndex={0}
            aria-label={`Select ${location.name}, ${location.zone}`}
        >
            {cardContent}
        </div>
    );
}

// Full-Size Spotlight Container (Top & Bottom) with Full-Size Image & Transparent Content
function LocalitySpotlightCard({ location, position = "top", isLive = false }) {
    if (!location) return null;

    const isTop = position === "top";

    return (
        <div className={`locality-spotlight-card locality-spotlight-card--${position}`}>
            {/* Keyed inner wrapper: Triggers smooth cinematic crossfade on every location switch */}
            <div key={location.id} className="locality-spotlight-card__transition-wrapper">
                {/* Full-Size Background Image spanning 100% of the container */}
                <img
                    className="locality-spotlight-card__bg-image"
                    src={location.image}
                    alt={`${location.name}, Pune`}
                    loading="lazy"
                />
                <div className="locality-spotlight-card__overlay" />

                {/* Top Badge Row */}
                <div className="locality-spotlight-card__top">
                    <span className="locality-spotlight-card__zone-badge">
                        {location.zone}
                    </span>

                    <span className="locality-spotlight-card__stream-badge">
                        {isTop ? "▲ Upward Scroll Spotlight" : "▼ Downward Scroll Spotlight"}
                    </span>
                </div>

                {/* Middle Main Content Overlay */}
                <div className="locality-spotlight-card__content">
                    <span className="locality-spotlight-card__eyebrow">
                        <Sparkles size={11} className="text-gold" />
                        <span>{isTop ? "West & Core Corridor" : "East & Scenic Valley"}</span>
                    </span>
                    <h3 className="locality-spotlight-card__name">
                        {location.name}
                    </h3>
                    <p className="locality-spotlight-card__sub">
                        {location.subtitle || location.description}
                    </p>
                </div>

                {/* Bottom Transparent / Glassmorphic Information Bar */}
                <div className="locality-spotlight-card__body">
                    <div className="locality-spotlight-card__stat">
                        <span className="locality-spotlight-card__label">AVG. RATE</span>
                        <strong className="locality-spotlight-card__val">{location.avgRate}</strong>
                    </div>

                    <div className="locality-spotlight-card__stat">
                        <span className="locality-spotlight-card__label">
                            {isLive ? "PROPERTIES" : "DEMO LISTINGS"}
                        </span>
                        <span className="locality-spotlight-card__pill">{location.listingsCount || "Verified"}</span>
                    </div>

                    <Link
                        href={`/buy?location=${encodeURIComponent(location.searchLocation)}`}
                        className="locality-spotlight-card__cta"
                        aria-label={`Explore properties in ${location.name}`}
                    >
                        <span>Explore</span>
                        <ArrowRight size={13} />
                    </Link>
                </div>
            </div>
        </div>
    );
}

export default function BrowseLocations({ customLocations, previewData }) {
    const [isPaused, setIsPaused] = useState(false);
    const [fetchedLocations, setFetchedLocations] = useState(null);
    const [allProperties, setAllProperties] = useState([]);
    const [propertiesLoaded, setPropertiesLoaded] = useState(false);
    const [isLive, setIsLive] = useState(false);

    useEffect(() => {
        let isCancelled = false;
        Promise.allSettled([locationService.list(), propertyService.list()]).then(
            ([locRes, propRes]) => {
                if (isCancelled) return;
                if (locRes.status === "fulfilled" && Array.isArray(locRes.value) && locRes.value.length > 0) {
                    setFetchedLocations(locRes.value);
                    setIsLive(true);
                }
                if (propRes.status === "fulfilled") {
                    const propList = Array.isArray(propRes.value)
                        ? propRes.value
                        : propRes.value?.data;
                    if (Array.isArray(propList)) {
                        setAllProperties(propList);
                        setPropertiesLoaded(true);
                    }
                }
            }
        );
        return () => {
            isCancelled = true;
        };
    }, []);

    // Prioritize live MySQL database records as single source of truth, and compute
    // actual property counts dynamically so card numbers match the filtered listings.
    const activeLocations = useMemo(() => {
        const baseLocations =
            Array.isArray(fetchedLocations) && fetchedLocations.length > 0
                ? fetchedLocations
                : (Array.isArray(previewData?.items) && previewData.items.length > 0
                    ? previewData.items
                    : (Array.isArray(customLocations) && customLocations.length > 0
                        ? customLocations
                        : []));

        if (!propertiesLoaded) return baseLocations;

        return baseLocations.map((loc) => {
            const target = loc.searchLocation || loc.name || "";
            const count = target
                ? allProperties.filter((p) => matchesLocationFilter(p, target)).length
                : 0;
            return {
                ...loc,
                listingsCount: count === 1 ? "1 Property" : `${count} Properties`,
            };
        });
    }, [fetchedLocations, previewData?.items, customLocations, allProperties, propertiesLoaded]);

    // Live search filter query
    const [searchQuery, setSearchQuery] = useState("");

    const filteredLocations = useMemo(() => {
        if (!searchQuery.trim()) return activeLocations;
        const q = searchQuery.toLowerCase().trim();
        return activeLocations.filter(
            (loc) =>
                loc.name?.toLowerCase().includes(q) ||
                loc.zone?.toLowerCase().includes(q) ||
                loc.description?.toLowerCase().includes(q) ||
                loc.searchLocation?.toLowerCase().includes(q)
        );
    }, [activeLocations, searchQuery]);

    // Split locations into Left Column (even index) & Right Column (odd index)
    const leftColumn = filteredLocations.filter((_, idx) => idx % 2 === 0);
    const rightColumn = filteredLocations.filter((_, idx) => idx % 2 === 1);

    // Duplicate arrays for seamless infinite marquee loop
    const leftColDouble = leftColumn.length > 0 ? [...leftColumn, ...leftColumn] : [];
    const rightColDouble =
        rightColumn.length > 0
            ? [...rightColumn, ...rightColumn]
            : leftColumn.length > 0
                ? [...leftColumn, ...leftColumn]
                : [];

    // Refs for real-time boundary touch detection
    const wrapperRef = useRef(null);
    const leftTrackRef = useRef(null);
    const rightTrackRef = useRef(null);
    const topIdRef = useRef(null);
    const bottomIdRef = useRef(null);

    // Active location objects for Top & Bottom Spotlight panels
    const [activeLeftLocation, setActiveLeftLocation] = useState(leftColumn[0]);
    const [activeRightLocation, setActiveRightLocation] = useState(rightColumn[0]);

    useEffect(() => {
        if (leftColumn.length > 0) {
            const currentId = activeLeftLocation?.id;
            const matched = leftColumn.find((l) => String(l.id) === String(currentId));
            setActiveLeftLocation(matched || leftColumn[0]);
        }
        if (rightColumn.length > 0) {
            const currentId = activeRightLocation?.id;
            const matched = rightColumn.find((l) => String(l.id) === String(currentId));
            setActiveRightLocation(matched || rightColumn[0]);
        }
    }, [filteredLocations]);

    // Boundary Touch Detection:
    // Top Panel updates strictly when a left scrolling card touches the TOP edge.
    // Bottom Panel updates strictly when a right scrolling card touches the BOTTOM edge.
    // The middle cards do NOT trigger the panel.
    useEffect(() => {
        const wrapper = wrapperRef.current;
        if (!wrapper) return undefined;

        const checkBoundaries = () => {
            if (document.hidden) return;
            const wrapperRect = wrapper.getBoundingClientRect();
            // Inactive / hidden on desktop view
            if (wrapperRect.width === 0 || wrapperRect.height === 0) return;

            // 1. LEFT TRACK: Find the card touching the TOP edge
            if (leftTrackRef.current) {
                const leftCards = leftTrackRef.current.children;
                let topCardId = null;
                let minTopDiff = Infinity;

                for (let i = 0; i < leftCards.length; i++) {
                    const card = leftCards[i];
                    const rect = card.getBoundingClientRect();
                    // Distance between the card's top edge and the scrolling window's top boundary
                    const diff = Math.abs(rect.top - wrapperRect.top);
                    if (diff < minTopDiff) {
                        minTopDiff = diff;
                        topCardId = card.getAttribute("data-location-id");
                    }
                }

                if (topCardId && topCardId !== topIdRef.current) {
                    topIdRef.current = topCardId;
                    const matched = leftColumn.find((loc) => String(loc.id) === String(topCardId));
                    if (matched) {
                        setActiveLeftLocation(matched);
                    }
                }
            }

            // 2. RIGHT TRACK: Find the card touching the BOTTOM edge
            if (rightTrackRef.current) {
                const rightCards = rightTrackRef.current.children;
                let bottomCardId = null;
                let minBottomDiff = Infinity;

                for (let i = 0; i < rightCards.length; i++) {
                    const card = rightCards[i];
                    const rect = card.getBoundingClientRect();
                    // Distance between the card's bottom edge and the scrolling window's bottom boundary
                    const diff = Math.abs(rect.bottom - wrapperRect.bottom);
                    if (diff < minBottomDiff) {
                        minBottomDiff = diff;
                        bottomCardId = card.getAttribute("data-location-id");
                    }
                }

                if (bottomCardId && bottomCardId !== bottomIdRef.current) {
                    bottomIdRef.current = bottomCardId;
                    const matched = rightColumn.find((loc) => String(loc.id) === String(bottomCardId));
                    if (matched) {
                        setActiveRightLocation(matched);
                    }
                }
            }
        };

        let intervalId;
        const observer = new IntersectionObserver(([entry]) => {
            clearInterval(intervalId);
            if (entry.isIntersecting) {
                checkBoundaries();
                intervalId = setInterval(checkBoundaries, 100);
            }
        });
        observer.observe(wrapper);
        return () => {
            observer.disconnect();
            clearInterval(intervalId);
        };
    }, [leftColumn, rightColumn]);

    // Active indices for count indicators (01 / 05)
    const activeLeftIdx = Math.max(
        0,
        leftColumn.findIndex((l) => l.id === activeLeftLocation?.id)
    );
    const activeRightIdx = Math.max(
        0,
        rightColumn.findIndex((l) => l.id === activeRightLocation?.id)
    );

    return (
        <section className="browse-locations" id="browse-locations" aria-label="Explore Properties by Locality">
            <div className="browse-locations__container">
                {/* Section Heading matching Curated Showcase style */}
                <HomeSectionHeader
                    eyebrow={previewData?.eyebrow || "EXPLORE PUNE"}
                    heading={previewData?.heading || "Prime Localities"}
                    subtitle={previewData?.subtitle || "Live market rates and curated inventory across East & West Pune."}
                >

                    {/* Centered Search Bar in Middle */}
                    <div className="browse-locations__search-wrap">
                        <div className="browse-locations__search-bar">
                            <Search size={16} className="browse-locations__search-icon" />
                            <input
                                type="text"
                                className="browse-locations__search-input"
                                placeholder="Search localities (e.g. Kharadi, Baner, Wakad...)"
                                value={searchQuery}
                                onChange={(e) => setSearchQuery(e.target.value)}
                                aria-label="Search localities in Pune"
                            />
                            {searchQuery ? (
                                <button
                                    type="button"
                                    className="browse-locations__search-clear"
                                    onClick={() => setSearchQuery("")}
                                    aria-label="Clear locality search"
                                >
                                    <X size={14} />
                                </button>
                            ) : (
                                <span className="browse-locations__search-count">
                                    {filteredLocations.length} Localities
                                </span>
                            )}
                        </div>

                        <div className="browse-locations__search-meta">
                            <Link
                                href="/buy"
                                className="browse-locations__explore-link"
                            >
                                <span>Explore all {activeLocations.length} localities</span>
                                <ArrowRight size={14} className="browse-locations__explore-arrow" />
                            </Link>
                        </div>
                    </div>
                </HomeSectionHeader>

                {/* Empty State when Search has no matches */}
                {filteredLocations.length === 0 ? (
                    <div className="browse-locations__empty">
                        <p>No localities found matching &ldquo;{searchQuery}&rdquo;</p>
                        <button
                            type="button"
                            className="browse-locations__empty-btn"
                            onClick={() => setSearchQuery("")}
                        >
                            Reset Search
                        </button>
                    </div>
                ) : (
                    <>
                        {/* Desktop Grid (Standard multi-column) */}
                        <div className="browse-locations__grid browse-locations__grid--desktop">
                            {filteredLocations.map((location) => (
                                <LocalityCard
                                    key={location.id}
                                    location={location}
                                    keyPrefix="desktop-"
                                    isDesktop={true}
                                    isLive={isLive}
                                />
                            ))}
                        </div>

                        {/* Mobile & Tablet Interactive Showcase: Top Container + Dual Tracks + Bottom Container */}
                        <div className="browse-locations__mobile-showcase">
                            {/* 1. ABOVE FULL SIZE CONTAINER (Updates when Left Column card touches TOP) */}
                            <div className="browse-locations__spotlight-wrap browse-locations__spotlight-wrap--top">
                                <div className="browse-locations__spotlight-header">
                                    <span className="browse-locations__spotlight-indicator">
                                        <span className="browse-locations__pulse-dot browse-locations__pulse-dot--up" />
                                        <span>UPWARD STREAM SPOTLIGHT</span>
                                    </span>
                                    <span className="browse-locations__spotlight-count">
                                        {String(activeLeftIdx + 1).padStart(2, "0")} / {String(leftColumn.length).padStart(2, "0")}
                                    </span>
                                </div>
                                <LocalitySpotlightCard location={activeLeftLocation} position="top" isLive={isLive} />
                            </div>

                            {/* 2. MIDDLE COUNTER-SCROLLING MARQUEE (Left UP, Right DOWN) */}
                            <div
                                ref={wrapperRef}
                                className={`browse-locations__marquee-wrapper ${isPaused ? "is-paused" : ""}`}
                                onTouchStart={() => setIsPaused(true)}
                                onTouchEnd={() => setIsPaused(false)}
                                onMouseEnter={() => setIsPaused(true)}
                                onMouseLeave={() => setIsPaused(false)}
                                aria-label="Localities counter-scrolling tracks"
                            >
                                {/* Column 1 (Left): Moves UPWARDS */}
                                <div className="browse-locations__column">
                                    <div ref={leftTrackRef} className="browse-locations__track browse-locations__track--up">
                                        {leftColDouble.map((location, idx) => (
                                            <LocalityCard
                                                key={`left-${location.id}-${idx}`}
                                                location={location}
                                                keyPrefix={`left-${idx}-`}
                                                activeType={location.id === activeLeftLocation?.id ? "top" : null}
                                                onCardClick={() => setActiveLeftLocation(location)}
                                                isLive={isLive}
                                            />
                                        ))}
                                    </div>
                                </div>

                                {/* Column 2 (Right): Moves DOWNWARDS */}
                                <div className="browse-locations__column">
                                    <div ref={rightTrackRef} className="browse-locations__track browse-locations__track--down">
                                        {rightColDouble.map((location, idx) => (
                                            <LocalityCard
                                                key={`right-${location.id}-${idx}`}
                                                location={location}
                                                keyPrefix={`right-${idx}-`}
                                                activeType={location.id === activeRightLocation?.id ? "bottom" : null}
                                                onCardClick={() => setActiveRightLocation(location)}
                                                isLive={isLive}
                                            />
                                        ))}
                                    </div>
                                </div>
                            </div>

                            {/* 3. BELOW FULL SIZE CONTAINER (Updates when Right Column card touches BOTTOM) */}
                            <div className="browse-locations__spotlight-wrap browse-locations__spotlight-wrap--bottom">
                                <div className="browse-locations__spotlight-header">
                                    <span className="browse-locations__spotlight-indicator">
                                        <span className="browse-locations__pulse-dot browse-locations__pulse-dot--down" />
                                        <span>DOWNWARD STREAM SPOTLIGHT</span>
                                    </span>
                                    <span className="browse-locations__spotlight-count">
                                        {String(activeRightIdx + 1).padStart(2, "0")} / {String(rightColumn.length).padStart(2, "0")}
                                    </span>
                                </div>
                                <LocalitySpotlightCard location={activeRightLocation} position="bottom" isLive={isLive} />
                            </div>
                        </div>
                    </>
                )}
            </div>
        </section>
    );
}
