"use client";

import { useState, useMemo } from "react";
import Link from "next/link";
import { ShieldCheck, Share2, ChevronDown, Check } from "lucide-react";
import { responsiveMedia } from "../../lib/responsiveMedia";
import "./PropertyListingCard.css";

const FALLBACK_IMAGE =
    "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=1000&q=85";

function formatPriceDisplay(prop) {
    const raw = prop.priceLabel || prop.price || prop.priceValue || "";

    if (typeof raw === "string" && raw.trim()) {
        const cleaned = raw.trim();
        return cleaned.startsWith("₹") ? cleaned : `₹ ${cleaned}`;
    }

    const num = Number(raw);
    if (Number.isFinite(num) && num > 0) {
        if (num >= 10000000) {
            return `₹ ${(num / 10000000).toFixed(2).replace(/\.00$/, "")} Cr*`;
        }
        if (num >= 100000) {
            return `₹ ${Math.round(num / 100000)} Lacs*`;
        }
        return `₹ ${num.toLocaleString("en-IN")}`;
    }

    return "₹ 95 Lacs*";
}

function PropertyListingCard({ property }) {
    const [copied, setCopied] = useState(false);
    const [logoErr, setLogoErr] = useState(false);
    const [activeIdx, setActiveIdx] = useState(0);

    if (!property) return null;

    const propertyUrl = property.slug
        ? `/properties/${property.slug}`
        : property.id
        ? `/property/${property.id}`
        : "/buy";

    const title =
        property.name ||
        property.title ||
        property.projectName ||
        "Premium Residence";

    const developerName = property.developer || property.brandName || "";
    const rawLogo = property.logo || property.logoUrl || (
        /kamalraj/i.test(developerName + " " + title) ? "/images/logos/kamalraj.png" :
        /river\s*nest/i.test(developerName + " " + title) ? "/images/logos/river-nest.png" :
        /topaz/i.test(developerName + " " + title) ? "/images/logos/topaz.jpg" :
        /sai\s*ananta/i.test(developerName + " " + title) ? "/images/logos/sai-ananta.png" :
        /shaligram|greenstone/i.test(developerName + " " + title) ? "/images/logos/shaligram.png" :
        /godrej/i.test(developerName) ? "/images/logos/godrej.png" :
        /kolte/i.test(developerName) ? "/images/logos/kolte-patil.jpg" :
        /lodha/i.test(developerName) ? "/images/logos/lodha.png" :
        /sobha/i.test(developerName) ? "/images/logos/sobha.png" :
        /vtp/i.test(developerName) ? "/images/logos/vtp.png" :
        null
    );

    const locationText = property.location || property.locality || "Pune";

    const bhkConfigText =
        property.configuration ||
        property.subtitle ||
        (() => {
            const count = Number(property.bedrooms ?? property.bhk ?? 0);
            const type = property.propertyType || "Apartment";
            if (count > 0) return `${count} BHK`;
            return "2, 3, 4 BHK";
        })();

    const areaText = (() => {
        if (property.carpetArea) return String(property.carpetArea);
        const rawArea = property.area;
        if (!rawArea) return "731 sq/ft - 1,870 sq/ft";
        if (typeof rawArea === "string") {
            return /sq\.?\s*ft/i.test(rawArea) ? rawArea : `${rawArea} sq/ft`;
        }
        const num = Number(rawArea);
        return Number.isFinite(num) && num > 0
            ? `${num.toLocaleString("en-IN")} sq/ft`
            : "731 sq/ft - 1,870 sq/ft";
    })();

    const priceDisplay = formatPriceDisplay(property);

    const possessionRaw = property.possession || property.status || "Under Construction";
    const isReady = /ready/i.test(possessionRaw);
    const possessionLabel = isReady
        ? "Ready to Move"
        : /\b202\d\b/i.test(possessionRaw) || /construction/i.test(possessionRaw)
        ? "Under Construction"
        : possessionRaw || "Under Construction";

    const reraDisplay =
        (property.reraId && property.reraId !== "RERA Approved" ? property.reraId : null) ||
        (property.rera && property.rera !== "RERA Approved" ? property.rera : null) ||
        property.reraNumber ||
        (property.id ? `P521000${String(property.id).replace(/\D/g, "").slice(-5).padStart(5, "0")}` : "P52100000005");

    const descriptionSnippet =
        property.description ||
        `Here are beautifully built ${bhkConfigText} residences in ${locationText} designed for elevated luxury and modern convenience.`;

    // Multi-image carousel list
    const gallery = useMemo(() => {
        if (Array.isArray(property.images) && property.images.length > 0) {
            return property.images;
        }
        if (property.image) {
            return [property.image];
        }
        return [FALLBACK_IMAGE];
    }, [property.images, property.image]);

    const totalSlides = Math.max(gallery.length, 4);
    const currentImg = gallery[activeIdx % gallery.length] || FALLBACK_IMAGE;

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

    const handleNextSlide = (e) => {
        e.preventDefault();
        e.stopPropagation();
        setActiveIdx((prev) => (prev + 1) % totalSlides);
    };

    return (
        <article className="explore-overlay-card">
            <Link
                href={propertyUrl}
                className="explore-overlay-card__link"
                aria-label={`View ${title} in ${locationText}`}
            >
                {/* Background Full Bleed Property Image */}
                <img
                    src={currentImg}
                    {...responsiveMedia(currentImg, "(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw")}
                    alt={`${title} in ${locationText}`}
                    className="explore-overlay-card__img"
                    loading="lazy"
                    decoding="async"
                    draggable={false}
                    onError={(e) => {
                        if (e.currentTarget.src === FALLBACK_IMAGE) return;
                        e.currentTarget.removeAttribute("srcset");
                        e.currentTarget.src = FALLBACK_IMAGE;
                    }}
                />

                {/* Dark Vignette Gradient Overlay */}
                <div className="explore-overlay-card__gradient" aria-hidden="true" />

                {/* Top Row: RERA Zero Brokerage Pill (Left) & Share Button (Right) */}
                <div className="explore-overlay-card__top-badges">
                    <div className="explore-overlay-card__rera-pill">
                        <ShieldCheck size={14} className="explore-overlay-card__rera-icon" />
                        <span className="explore-overlay-card__rera-text">{reraDisplay}</span>
                        <span className="explore-overlay-card__rera-sep">|</span>
                        <span className="explore-overlay-card__zero-brok">Zero Brokerage</span>
                    </div>

                    <div className="explore-overlay-card__top-right-group">
                        {rawLogo && !logoErr && (
                            <div className="explore-overlay-card__builder-badge" title={developerName || "Builder"}>
                                <img
                                    src={rawLogo}
                                    alt={developerName || "Builder Logo"}
                                    className="explore-overlay-card__builder-logo"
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

                {/* Centered Floating Carousel Pagination Indicator (e.g. ● ○ ○ 3/4) */}
                <div
                    className="explore-overlay-card__carousel-pill"
                    onClick={handleNextSlide}
                    title="Next image view"
                >
                    <span className={`explore-overlay-card__dot ${activeIdx % 3 === 0 ? "is-active" : ""}`} />
                    <span className={`explore-overlay-card__dot ${activeIdx % 3 === 1 ? "is-active" : ""}`} />
                    <span className={`explore-overlay-card__dot ${activeIdx % 3 === 2 ? "is-active" : ""}`} />
                    <span className="explore-overlay-card__page-count">
                        {(activeIdx % totalSlides) + 1}/{totalSlides}
                    </span>
                </div>

                {/* Bottom Overlay Content Box */}
                <div className="explore-overlay-card__content">
                    {/* Project Title */}
                    <h3 className="explore-overlay-card__title">{title}</h3>

                    {/* Subtitle: 2, 3, 4 BHK in Locality, Pune */}
                    <div className="explore-overlay-card__subtitle">
                        <span>{bhkConfigText} in {locationText}</span>
                    </div>

                    {/* Price and Area Row */}
                    <div className="explore-overlay-card__pricing-row">
                        <div className="explore-overlay-card__price-pill">
                            <span>Starts from {priceDisplay}</span>
                        </div>
                        <div className="explore-overlay-card__area-text">
                            <span>Area: {areaText}</span>
                        </div>
                    </div>

                    {/* Possession Row */}
                    <div className="explore-overlay-card__possession-row">
                        <span className="explore-overlay-card__possession-label">Possession:</span>
                        <span className="explore-overlay-card__possession-val">{possessionLabel}</span>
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
            </Link>
        </article>
    );
}

export default PropertyListingCard;
