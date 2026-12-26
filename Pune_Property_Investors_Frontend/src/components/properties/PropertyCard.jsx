"use client";

import { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { Star, Crown, ArrowUpRight, Sparkles } from "lucide-react";
import { configurationText, priceText, reraText } from "../../lib/propertyDisplay";
import "./PropertyCard.css";


const API_ORIGIN = (process.env.NEXT_PUBLIC_API_URL || "").replace(/\/api\/?$/, "");

function normalizeSlideUrl(rawUrl) {
    if (!rawUrl || typeof rawUrl !== "string") return "";
    const trimmed = rawUrl.trim();
    if (!trimmed) return "";
    if (trimmed.startsWith("/media/") || trimmed.startsWith("/uploads/")) {
        return `${API_ORIGIN}${trimmed}`;
    }
    return trimmed;
}

function PropertyCard({ property, disableLink = false }) {
    const [slideIdx, setSlideIdx] = useState(0);
    const [isHovered, setIsHovered] = useState(false);
    const [failedUrls, setFailedUrls] = useState({});
    const [isStarred, setIsStarred] = useState(false);
    const [logoFailed, setLogoFailed] = useState(false);

    const slides = useMemo(() => {
        if (!property) return [];
        const rawList = Array.isArray(property.imageUrls)
            ? property.imageUrls
            : Array.isArray(property.images)
                ? property.images
                : [];
        const combined = [...rawList, property.image]
            .map((u) => normalizeSlideUrl(u))
            .filter(Boolean);
        const unique = Array.from(new Set(combined));
        return unique;
    }, [property]);

    useEffect(() => {
        setSlideIdx(0);
        setFailedUrls({});
    }, [slides, property?.id]);

    useEffect(() => {
        setLogoFailed(false);
    }, [property?.logo, property?.logoUrl, property?.developer]);

    useEffect(() => {
        if (slides.length <= 1 || isHovered) return;
        const timer = setInterval(() => {
            setSlideIdx((prev) => (prev + 1) % slides.length);
        }, 3200);
        return () => clearInterval(timer);
    }, [slides.length, isHovered]);

    if (!property) return null;

    const activeRawImg = slides[slideIdx % slides.length];
    const imgSrc = failedUrls[activeRawImg] ? null : activeRawImg;

    const developerName = property.developer ?? property.brandName ?? "";
    const propertyUrl = developerName
        ? `/buy?developer=${encodeURIComponent(developerName)}`
        : (property.slug
            ? `/properties/${property.slug}`
            : (property.id ? `/property/${property.id}` : "/buy"));
    const badgeText = property.badge;
    const configText = configurationText(property);
    const priceAmount = priceText(property);
    const logoSrc = normalizeSlideUrl(property.developerLogo ?? property.logo ?? property.logoUrl);

    const toggleStar = (e) => {
        e.preventDefault();
        e.stopPropagation();
        setIsStarred((prev) => !prev);
    };

    const cardInner = (
        <>
            {/* TOP MEDIA AREA WITH BUILDING SITE IMAGE SLIDESHOW */}
            <div className="property-card__media">
                    {imgSrc && <img
                    src={imgSrc}
                    alt={`${property.name} site view ${slideIdx + 1}`}
                    className="property-card__img"
                    loading="lazy"
                    draggable={false}
                    onError={() =>
                        setFailedUrls((prev) => ({ ...prev, [activeRawImg]: true }))
                    }
                    />}

                {/* Featured Tag (Golden Pill) */}
                <span className="property-card__badge">
                    <Sparkles size={11} /> {badgeText}
                </span>

                {/* Star Favorite Button */}
                <button
                    type="button"
                    className={`property-card__star-btn ${isStarred ? "property-card__star-btn--active" : ""
                        }`}
                    onClick={toggleStar}
                    aria-label={
                        isStarred ? "Remove from favorites" : "Add to favorites"
                    }
                >
                    <Star
                        size={16}
                        fill={isStarred ? "#fbbf24" : "none"}
                        color={isStarred ? "#fbbf24" : "#ffffff"}
                        strokeWidth={2}
                    />
                </button>

                {/* Multi-image Slideshow Dots */}
                {slides.length > 1 && (
                    <div className="property-card__slide-dots" aria-label="Property image slides">
                        {slides.map((_, idx) => (
                            <button
                                key={idx}
                                type="button"
                                className={`property-card__slide-dot ${idx === slideIdx ? "property-card__slide-dot--active" : ""}`}
                                aria-label={`Show image ${idx + 1}`}
                                onClick={(e) => {
                                    e.preventDefault();
                                    e.stopPropagation();
                                    setSlideIdx(idx);
                                }}
                            />
                        ))}
                    </div>
                )}
            </div>

                {/* ── INNER CARD (smaller, sits inside the outer card's bottom) ── */}
                <div className="property-card__inner">
                    {/* Animated running border line effect */}
                    <div className="property-card__border-runner" aria-hidden="true" />

                    {/* Overlapping Circular Company Logo with RGB Effect */}
                    <div className="property-card__logo-wrap">
                        <div className="property-card__logo-badge">
                            {!logoFailed && logoSrc ? (
                                <div className="property-card__brand-logo-box">
                                    <img
                                        src={logoSrc}
                                        alt={`${developerName} official logo`}
                                        className="property-card__org-logo"
                                        style={{
                                            transform: `scale(${(Number(property.logoSize) || 100) / 100})`,
                                            transition: "transform 0.15s ease",
                                        }}
                                        loading="lazy"
                                        onError={() => setLogoFailed(true)}
                                    />
                                </div>
                            ) : (
                                <div className="property-card__logo-fallback">
                                    <Crown size={14} className="property-card__crown-icon" />
                                    <span className="property-card__logo-top">
                                    {property.logoBrand || developerName}
                                    </span>
                                    <span className="property-card__logo-mid">
                                    {property.logoSub}
                                    </span>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Inner card text body */}
                    <div className="property-card__body">
                        {/* Project Title */}
                        <h3 className="property-card__title">
                    {property.name ?? property.title}
                        </h3>

                        {/* Configuration & Locality Subtitle (truncated with ellipsis) */}
                        <p className="property-card__sub">
                    {configText}
                        </p>

                        {/* Price Row */}
                        <div className="property-card__price-row">
                            <strong className="property-card__price">
                                <span className="property-card__price-amount">{priceAmount}</span>
                            </strong>
                        </div>

                        <div className="property-card__footer">
                            <span className="property-card__rera">
                        {reraText(property)}
                            </span>

                            <span className="property-card__cta">
                                <span>View Project</span>
                                <ArrowUpRight size={14} className="property-card__cta-arrow" />
                            </span>
                        </div>
                    </div>
                </div>
        </>
    );

    return (
        <article
            className="property-card"
            onMouseEnter={() => setIsHovered(true)}
            onMouseLeave={() => setIsHovered(false)}
        >
            {disableLink ? (
                <div className="property-card__link">{cardInner}</div>
            ) : (
                <Link
                    href={propertyUrl}
                    className="property-card__link"
                    aria-label={`View ${property.name} in ${property.location}`}
                >
                    {cardInner}
                </Link>
            )}
        </article>
    );
}

export default PropertyCard;