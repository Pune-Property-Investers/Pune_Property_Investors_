"use client";

import { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { Star, Crown, ArrowUpRight } from "lucide-react";
import { resolveDeveloperLogoUrl } from "../../lib/developerLogos";
import "./PropertyCard.css";

const FALLBACK_IMAGE =
    "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=1000&q=85";

function PropertyCard({ property, disableLink = false }) {
    const [slideIdx, setSlideIdx] = useState(0);
    const [isHovered, setIsHovered] = useState(false);
    const [failedUrls, setFailedUrls] = useState({});
    const [isStarred, setIsStarred] = useState(false);
    const [logoFailed, setLogoFailed] = useState(false);

    const slides = useMemo(() => {
        if (!property) return [FALLBACK_IMAGE];
        const rawList = Array.isArray(property.imageUrls)
            ? property.imageUrls
            : Array.isArray(property.images)
                ? property.images
                : [];
        const combined = [...rawList, property.image]
            .map((u) => (typeof u === "string" ? u.trim() : ""))
            .filter(Boolean);
        const unique = Array.from(new Set(combined));
        return unique.length > 0 ? unique : [FALLBACK_IMAGE];
    }, [property]);

    useEffect(() => {
        setSlideIdx(0);
    }, [slides.length, property?.id]);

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

    const activeRawImg = slides[slideIdx % slides.length] || FALLBACK_IMAGE;
    const imgSrc = failedUrls[activeRawImg] ? FALLBACK_IMAGE : activeRawImg;

    const propertyUrl = property.slug
        ? `/properties/${property.slug}`
        : (property.id ? `/property/${property.id}` : "/buy");
    const badgeText = property.badge || "Featured";

    const configText =
        property.configuration ||
        (property.bedrooms
            ? `${property.bedrooms} BHK Apartment`
            : property.propertyType || "Residential");

    const developerName = property.developer || property.brandName || "Prime Realty";

    /* ── Price: split into amount line + "Cr" line ── */
    let priceAmount = "Price on Request";
    let priceUnit = "";
    if (typeof property.price === "string") {
        const priceMatch = property.price.match(/^(₹\s*[\d.,]+\s*-\s*[\d.,]+)\s*(Cr|Lac|L)?$/i);
        priceAmount = priceMatch ? priceMatch[1] : property.price;
        priceUnit = priceMatch ? priceMatch[2] || "" : "";
    } else if (typeof property.price === "number" && property.price > 0) {
        if (property.price >= 10000000) {
            priceAmount = `₹ ${(property.price / 10000000).toFixed(2)}`;
            priceUnit = "Cr";
        } else if (property.price >= 100000) {
            priceAmount = `₹ ${(property.price / 100000).toFixed(2)}`;
            priceUnit = "Lakh";
        } else {
            priceAmount = `₹ ${property.price.toLocaleString("en-IN")}`;
        }
    }

    /* ── Possession / Status pill ── */
    const possessionRaw = property.possession || property.status || "Under Construction";
    const isReady = /ready/i.test(possessionRaw);
    const possessionLabel = isReady
        ? "Ready to Move"
        : (/\b202\d\b/i.test(possessionRaw) || /construction/i.test(possessionRaw)
            ? "Under Construction"
            : `Possession ${possessionRaw}`);

    /* ── RERA: show the actual RERA ID when available ── */
    const reraDisplay =
        property.reraId && property.reraId !== "RERA Approved"
            ? property.reraId
            : property.rera || "RERA Approved";

    const rawLogo = property.logo || property.logoUrl;
    const developerDomain = property.domain || "parasbuildtech.com";
    const logoSrc =
        resolveDeveloperLogoUrl(rawLogo, developerName) ||
        `https://www.google.com/s2/favicons?domain=${developerDomain}&sz=128`;

    const toggleStar = (e) => {
        e.preventDefault();
        e.stopPropagation();
        setIsStarred((prev) => !prev);
    };

    const cardInner = (
        <>
            {/* TOP MEDIA AREA WITH BUILDING SITE IMAGE SLIDESHOW */}
            <div className="property-card__media">
                <img
                    src={imgSrc}
                    alt={`${property.name} site view ${slideIdx + 1}`}
                    className="property-card__img"
                    loading="lazy"
                    draggable={false}
                    onError={() =>
                        setFailedUrls((prev) => ({ ...prev, [activeRawImg]: true }))
                    }
                />

                {/* Featured Tag (Magenta Pill) */}
                <span className="property-card__badge">
                    {badgeText}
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
                                        loading="lazy"
                                        onError={() => setLogoFailed(true)}
                                    />
                                </div>
                            ) : (
                                <div className="property-card__logo-fallback">
                                    <Crown size={14} className="property-card__crown-icon" />
                                    <span className="property-card__logo-top">
                                        {property.logoBrand || developerName.split(" ")[0] || "PARAS"}
                                    </span>
                                    <span className="property-card__logo-mid">
                                        {property.name?.split(" ")[1]?.toUpperCase() || "EMPEROR"}
                                    </span>
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Inner card text body */}
                    <div className="property-card__body">
                        {/* Project Title */}
                        <h3 className="property-card__title">
                            {property.name}
                        </h3>

                        {/* Configuration & Locality Subtitle (truncated with ellipsis) */}
                        <p className="property-card__sub">
                            {configText},…
                        </p>

                        {/* Price & Status Row */}
                        <div className="property-card__price-row">
                            <strong className="property-card__price">
                                <span className="property-card__price-amount">{priceAmount}</span>
                                {priceUnit && (
                                    <span className="property-card__price-unit">{priceUnit}</span>
                                )}
                            </strong>

                            <span
                                className={`property-card__status ${isReady
                                    ? "property-card__status--ready"
                                    : "property-card__status--possession"
                                    }`}
                            >
                                {possessionLabel}
                            </span>
                        </div>

                        {/* Footer Row: RERA ID & View Project CTA */}
                        <div className="property-card__footer">
                            <span className="property-card__rera">
                                {reraDisplay}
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