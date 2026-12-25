"use client";

import { useState, useMemo, useEffect } from "react";
import Link from "next/link";
import { ShieldCheck, Share2, ChevronDown, Check } from "lucide-react";
import { responsiveMedia } from "../../lib/responsiveMedia";
import { resolveDeveloperLogoUrl } from "../../lib/developerLogos";
import { useFestival } from "../festival/FestivalProvider";
import "./PropertyListingCard.css";

import { priceText, configurationText, possessionText as getPossession, areaText as formatArea, reraText } from "../../lib/propertyDisplay";

const API_ORIGIN = (process.env.NEXT_PUBLIC_API_URL || "").replace(/\/api\/?$/, "");

function normalizeListingAssetUrl(rawUrl) {
    if (!rawUrl || typeof rawUrl !== "string") return "";
    const trimmed = rawUrl.trim();
    if (!trimmed) return "";
    if (trimmed.startsWith("/media/") || trimmed.startsWith("/uploads/")) {
        return `${API_ORIGIN}${trimmed}`;
    }
    return trimmed;
}

function PropertyListingCard({ property, disableLink = false }) {
    const { isActive: isFestivalActive } = useFestival();
    const [copied, setCopied] = useState(false);
    const [logoErr, setLogoErr] = useState(false);
    const [{ current: activeIdx, prev: prevActiveIdx }, setSlideState] = useState({
        current: 0,
        prev: null,
    });

    if (!property) return null;

    const propertyUrl = property.slug
        ? `/properties/${property.slug}`
        : property.id
            ? `/property/${property.id}`
            : "/buy";

    const title = property.title ?? property.name ?? property.projectName ?? "";

    const developerName = property.developer || property.brandName || "";
    const resolvedLogo = property.developerLogo ?? property.logo ?? property.logoUrl;
    const rawLogo = resolvedLogo ? normalizeListingAssetUrl(resolvedLogo) : null;
    const rawLogoSize = Number(property.developerLogoSize ?? property.logoSize ?? 100);
    const logoScale = (Number.isFinite(rawLogoSize) ? Math.min(250, Math.max(50, rawLogoSize)) : 100) / 100;

    const locationText = property.location ?? property.locality ?? "";

    const isCommercial =
        String(property.purpose || "").toLowerCase() === "commercial" ||
        String(property.propertyType || property.type || "").toLowerCase() === "commercial";

    const bhkConfigText = configurationText(property);
    const areaText = formatArea(property.carpetArea ?? property.area, property.areaUnit);
    const priceDisplay = priceText(property);
    const possessionLabel = getPossession(property);
    const reraDisplay = reraText(property);
    const descriptionSnippet = property.description;

    // Multi-image carousel list for outer card (uses separate cardImages when provided)
    const gallery = useMemo(() => {
        if (Array.isArray(property.cardImages) && property.cardImages.length > 0) {
            return property.cardImages;
        }
        if (property.image) {
            return Array.isArray(property.images) && property.images.length > 0
                ? Array.from(new Set([property.image, ...property.images]))
                : [property.image];
        }
        if (Array.isArray(property.images) && property.images.length > 0) {
            return property.images;
        }
        return [];
    }, [property.cardImages, property.images, property.image]);

    const currentSlideIdx = gallery.length ? activeIdx % gallery.length : 0;
    const prevSlideIdx = gallery.length && prevActiveIdx !== null ? prevActiveIdx % gallery.length : null;
    const activeAdjustment = Array.isArray(property.cardImageAdjustments)
        ? property.cardImageAdjustments[currentSlideIdx]
        : null;
    const imgZoom = Math.min(200, Math.max(50, Number(activeAdjustment?.zoom) || 100)) / 100;
    const imgPosX = activeAdjustment?.posX !== undefined ? Number(activeAdjustment.posX) : 50;
    const imgPosY = activeAdjustment?.posY !== undefined ? Number(activeAdjustment.posY) : 50;

    useEffect(() => {
        setSlideState({ current: 0, prev: null });
    }, [gallery.length, property.id]);

    useEffect(() => {
        if (gallery.length <= 1) return;
        const timer = setInterval(() => {
            setSlideState(({ current }) => ({
                current: (current + 1) % gallery.length,
                prev: current,
            }));
        }, 3600);
        return () => clearInterval(timer);
    }, [gallery.length]);

    const handleShare = (e) => {
        e.preventDefault();
        e.stopPropagation();
        const fullUrl = typeof window !== "undefined" ? window.location.origin + propertyUrl : propertyUrl;

        if (typeof navigator !== "undefined" && navigator.share) {
            navigator.share({
                title: `${title} - Pune Property Investors`,
                text: `${title} in ${locationText} starting from ${priceDisplay}`,
                url: fullUrl,
            }).catch(() => {
                // Ignore user dismissal
            });
        } else if (typeof navigator !== "undefined" && navigator.clipboard) {
            navigator.clipboard.writeText(fullUrl);
            setCopied(true);
            setTimeout(() => setCopied(false), 2200);
        }
    };

    const cardInner = (
        <>
            {/* Background Full Bleed Property Image */}
            <div className="explore-overlay-card__slides">
                {gallery.map((rawSlide, idx) => {
                    const slideUrl = normalizeListingAssetUrl(rawSlide);
                    if (!slideUrl) return null;
                    const adj = Array.isArray(property.cardImageAdjustments)
                        ? property.cardImageAdjustments[idx]
                        : null;
                    const sZoom = Math.min(200, Math.max(50, Number(adj?.zoom) || 100)) / 100;
                    const sPosX = adj?.posX !== undefined ? Number(adj.posX) : 50;
                    const sPosY = adj?.posY !== undefined ? Number(adj.posY) : 50;
                    const isActive = idx === currentSlideIdx;
                    const isPrev = idx === prevSlideIdx && !isActive;
                    const isTransitioning = isActive && prevSlideIdx !== null;

                    return (
                        <div
                            key={`${slideUrl}-${idx}`}
                            className={`explore-overlay-card__slide ${isActive ? "is-active" : ""} ${isTransitioning ? "is-transitioning" : ""} ${isPrev ? "is-prev" : ""}`}
                        >
                            {sZoom < 1 && (
                                <img
                                    src={slideUrl}
                                    {...responsiveMedia(slideUrl, "(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw")}
                                    alt=""
                                    aria-hidden="true"
                                    className="explore-overlay-card__img"
                                    style={{
                                        objectFit: "cover",
                                        objectPosition: `${sPosX}% ${sPosY}%`,
                                        filter: "blur(18px) brightness(0.75)",
                                        transform: "scale(1.15)",
                                        pointerEvents: "none",
                                    }}
                                    loading="eager"
                                    decoding="async"
                                    draggable={false}
                                />
                            )}
                            <img
                                src={slideUrl}
                                {...responsiveMedia(slideUrl, "(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw")}
                                alt={idx === 0 ? `${title} in ${locationText}` : ""}
                                aria-hidden={idx !== 0}
                                className="explore-overlay-card__img"
                                style={{
                                    objectFit: sZoom < 1 ? "contain" : "cover",
                                    objectPosition: `${sPosX}% ${sPosY}%`,
                                    transform: sZoom !== 1 ? `scale(${sZoom})` : undefined,
                                    transformOrigin: `${sPosX}% ${sPosY}%`,
                                }}
                            loading="lazy"
                                decoding="async"
                                draggable={false}
                                onError={(e) => {
                                e.currentTarget.hidden = true;
                                }}
                            />
                        </div>
                    );
                })}
            </div>

            {/* Dark Vignette Gradient Overlay */}
            <div className="explore-overlay-card__gradient" aria-hidden="true" />

            {isFestivalActive && (
                <img
                    src={`${process.env.NEXT_PUBLIC_BASE_PATH || ""}/images/logos/bow.png`}
                    alt=""
                    aria-hidden="true"
                    className="explore-overlay-card__festival-bow"
                    loading="lazy"
                    decoding="async"
                    draggable={false}
                />
            )}

            {/* Top Row: RERA Zero Brokerage Pill (Left) & Share Button (Right) */}
            <div className="explore-overlay-card__top-badges">
                <div className="explore-overlay-card__rera-pill">
                            {reraDisplay && <>
                    <ShieldCheck size={11} className="explore-overlay-card__rera-icon" />
                    <span className="explore-overlay-card__rera-text">{reraDisplay}</span>
                    <span className="explore-overlay-card__rera-sep">|</span>
                            </>}
                    <span className="explore-overlay-card__zero-brok-box">
                        <span className="explore-overlay-card__zero-brok-track">
                            <span className="explore-overlay-card__zero-brok">0% Brokerage</span>
                            <span className="explore-overlay-card__zero-brok" aria-hidden="true">Best Deal Assurance</span>
                            <span className="explore-overlay-card__zero-brok" aria-hidden="true">Complete Transparency</span>
                            <span className="explore-overlay-card__zero-brok" aria-hidden="true">0% Brokerage</span>
                        </span>
                    </span>
                </div>

                <div className="explore-overlay-card__top-right-group">
                    {rawLogo && !logoErr && (
                        <div className="explore-overlay-card__builder-badge" title={developerName || "Builder"}>
                            <img
                                src={rawLogo}
                                alt={developerName || "Builder Logo"}
                                className="explore-overlay-card__builder-logo"
                                style={{ transform: `scale(${logoScale})` }}
                                onError={() => setLogoErr(true)}
                            />
                        </div>
                    )}

                    <button
                        type="button"
                        className="explore-overlay-card__share-btn"
                        onClick={handleShare}
                        aria-label="Share property link"
                        title={copied ? "Link Copied!" : "Share Property"}
                    >
                        {copied ? <Check size={16} color="#10b981" /> : <Share2 size={16} />}
                    </button>
                </div>
            </div>

            {/* Bottom Overlay Content Box */}
            <div className="explore-overlay-card__content">
                {/* Project Title */}
                <h3 className="explore-overlay-card__title">{title}</h3>

                {/* Subtitle: Location only for Commercial, or BHK in Locality, Pune */}
                <div className="explore-overlay-card__subtitle">
                    <span>{isCommercial ? locationText : [bhkConfigText, locationText].filter(Boolean).join(" in ")}</span>
                </div>

                {/* Price Row */}
                <div className="explore-overlay-card__pricing-row">
                    <div className="explore-overlay-card__price-pill">
                        <span>{priceDisplay || "Price unavailable"}</span>
                    </div>
                </div>

                {/* Possession Row */}
                <div className="explore-overlay-card__possession-row">
                    <span className="explore-overlay-card__possession-label">Possession:</span>
                    <span className="explore-overlay-card__possession-val">{possessionLabel || "—"}</span>
                </div>

                {/* Area Row */}
                <div className="explore-overlay-card__area-row">
                    <span className="explore-overlay-card__area-label">Carpet Area:</span>
                    <span className="explore-overlay-card__area-text">{areaText || "—"}</span>
                </div>

                {/* Description Snippet with Expand Chevron */}
                <div className="explore-overlay-card__snippet-row">
                    <p className="explore-overlay-card__snippet">
                        {descriptionSnippet}
                    </p>
                    <span className="explore-overlay-card__snippet-chevron" aria-hidden="true">
                        <ChevronDown size={17} />
                    </span>
                </div>
            </div>
        </>
    );

    return (
        <article className="explore-overlay-card">
            {disableLink ? (
                <div className="explore-overlay-card__link" style={{ cursor: "default" }}>
                    {cardInner}
                </div>
            ) : (
                <Link
                    href={propertyUrl}
                    className="explore-overlay-card__link"
                    aria-label={`View ${title} in ${locationText}`}
                >
                    {cardInner}
                </Link>
            )}
        </article>
    );
}

export default PropertyListingCard;
