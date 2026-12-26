"use client";

import { useState, useEffect, useMemo, useRef, useCallback } from "react";
import { usePublicData } from "../../hooks/usePublicData";
import Link from "next/link";
import {
    Clapperboard,
    ChevronLeft,
    ChevronRight,
    X,
    MessageCircle,
    Sparkles,
} from "lucide-react";
import HomeSectionHeader from "../home/HomeSectionHeader";
import { propertyShortService } from "../../services/propertyShort.service";
import { contentService } from "../../services/content.service";
import { extractYouTubeId } from "../../lib/youtube";
import { useAudioFocus } from "../../lib/audioCoordinator";
import { normalizeLocationText } from "../../lib/propertyLocation";
import "./PropertyReels.css";

const API_ORIGIN = (process.env.NEXT_PUBLIC_API_URL || "").replace(/\/api\/?$/, "");

function normalizeReelVideoUrl(rawUrl) {
    if (!rawUrl || typeof rawUrl !== "string") return "";
    const trimmed = rawUrl.trim();
    if (!trimmed) return "";
    if (trimmed.startsWith("/media/") || trimmed.startsWith("/uploads/")) {
        return `${API_ORIGIN}${trimmed}`;
    }
    return trimmed;
}

const EMPTY_REELS = [];

function ReelPreview({ children, thumbnail }) {
    const container = useRef(null);
    const [playing, setPlaying] = useState(false);
    const [showThumb, setShowThumb] = useState(true);
    useEffect(() => {
        if (!window.IntersectionObserver) {
            setPlaying(true);
            return;
        }
        const observer = new IntersectionObserver(([entry]) => {
            setPlaying(entry.isIntersecting);
        }, { rootMargin: "120px" });
        observer.observe(container.current);
        return () => observer.disconnect();
    }, []);
    useEffect(() => {
        if (!playing || !thumbnail?.url) {
            setShowThumb(true);
            return;
        }
        setShowThumb(true);
        const timer = setTimeout(() => setShowThumb(false), 1200);
        return () => clearTimeout(timer);
    }, [playing, thumbnail?.url]);
    return <div className="property-reel-item__inner" ref={container}>
        {playing && children}
        {thumbnail?.url && (
            <img
                src={thumbnail.url}
                alt={thumbnail.alt || "Property Reel"}
                loading="lazy"
                style={{
                    position: "absolute",
                    inset: 0,
                    width: "100%",
                    height: "100%",
                    objectFit: "cover",
                    objectPosition: `${thumbnail.posX ?? 50}% ${thumbnail.posY ?? 50}%`,
                    transform: `scale(${(thumbnail.zoom ?? 100) / 100})`,
                    transformOrigin: `${thumbnail.posX ?? 50}% ${thumbnail.posY ?? 50}%`,
                    zIndex: 2,
                    opacity: showThumb ? 1 : 0,
                    transition: "opacity 0.35s ease",
                    pointerEvents: "none",
                }}
            />
        )}
    </div>;
}

export default function PropertyReels({ property = null, previewData = null }) {
    const { data } = usePublicData(propertyShortService.list, "", "property-shorts");
    const { data: universalThumbData } = usePublicData(contentService.getUniversalReelThumbnail, "", "universal-reel-thumbnail");
    const fetchedReels = Array.isArray(data) ? data : EMPTY_REELS;
    const [selectedReel, setSelectedReel] = useState(null);

    useAudioFocus("property-reel-modal", !selectedReel, () => setSelectedReel(null));

    const trackRef = useRef(null);
    const [canScrollLeft, setCanScrollLeft] = useState(false);
    const [canScrollRight, setCanScrollRight] = useState(true);
    const [activeReelIndex, setActiveReelIndex] = useState(0);

    const isDraggingRef = useRef(false);
    const startXRef = useRef(0);
    const scrollLeftRef = useRef(0);
    const hasMovedRef = useRef(false);

    // Derive locality name from property if provided
    const locality = useMemo(() => {
        if (!property) return "Pune";
        const loc = property.location || property.locality || property.city || "";
        const parts = loc.split(",").map((p) => p.trim()).filter(Boolean);
        return parts[0] || "Pune";
    }, [property]);

    // Build the scrollable reels list from property_shorts, prioritizing:
    // 1) That particular property's video/reels, 2) That builder's reels, 3) That location's reels
    const displayReels = useMemo(() => {
        const allReels = fetchedReels.length > 0 ? [...fetchedReels] : [];

        if (!property) {
            return allReels;
        }

        const propId = property.id !== undefined ? String(property.id) : "";
        const propSlug = String(property.slug || "").trim().toLowerCase();
        const propTitle = String(property.title || property.name || "").trim().toLowerCase();
        const propBuilder = String(property.developer || property.brandName || property.builder || "").trim().toLowerCase();
        const propLocTokens = [property.locality, property.location, locality]
            .map((v) => normalizeLocationText(v))
            .filter((v) => v && v !== "pune");

        const scoreReel = (reel) => {
            let score = 0;
            const rPropId = reel.propertyId !== undefined && reel.propertyId !== null ? String(reel.propertyId) : "";
            const rSlug = String(reel.slug || "").trim().toLowerCase();
            const rTitle = String(reel.title || reel.displayTitle || "").trim().toLowerCase();
            const rDev = String(reel.developer || "").trim().toLowerCase();
            const rLoc = normalizeLocationText(reel.location || "");

            if ((propId && rPropId && rPropId === propId) || (propSlug && rSlug && rSlug === propSlug)) {
                score += 100;
            } else if (propTitle && rTitle && (rTitle.includes(propTitle) || propTitle.includes(rTitle))) {
                score += 90;
            }

            if (propBuilder && rDev && (rDev.includes(propBuilder) || propBuilder.includes(rDev))) {
                score += 50;
            }

            if (rLoc && propLocTokens.some((tok) => rLoc.includes(tok) || tok.includes(rLoc))) {
                score += 30;
            }

            return score;
        };

        const scored = allReels.map((reel) => ({ reel, score: scoreReel(reel) }));
        const matched = scored
            .filter((entry) => entry.score > 0)
            .sort((a, b) => b.score - a.score)
            .map((entry) => entry.reel);

        const ownVideoUrl = property.youtubeUrl || property.videoUrl || "";
        const hasOwnInMatched = ownVideoUrl && matched.some((r) => (r.youtubeUrl || r.videoUrl) === ownVideoUrl);

        if (ownVideoUrl && !hasOwnInMatched) {
            const ownTitle = property.title || property.name || "Property Walkthrough";
            matched.unshift({
                id: `prop-reel-${propId || "current"}`,
                title: ownTitle,
                displayTitle: ownTitle.length > 16 ? `${ownTitle.slice(0, 14)}...` : ownTitle,
                location: property.location ?? property.locality ?? "",
                developer: property.developer ?? property.builder ?? "",
                thumbnail: property.image ?? property.featuredImage,
                youtubeUrl: ownVideoUrl,
            });
        }

        return matched;
    }, [fetchedReels, property, locality]);

    // Check scroll boundaries for arrows & calculate active reel index for slide indicators
    const checkScroll = useCallback(() => {
        const el = trackRef.current;
        if (!el) return;
        setCanScrollLeft(el.scrollLeft > 10);
        setCanScrollRight(el.scrollLeft < el.scrollWidth - el.clientWidth - 10);

        const firstCard = el.querySelector(".property-reel-item");
        if (firstCard) {
            const cardWidth = firstCard.getBoundingClientRect().width + 14;
            const currentIdx = Math.round(el.scrollLeft / cardWidth);
            setActiveReelIndex(Math.max(0, Math.min(currentIdx, displayReels.length - 1)));
        }
    }, [displayReels.length]);

    useEffect(() => {
        const el = trackRef.current;
        if (!el) return;
        checkScroll();
        el.addEventListener("scroll", checkScroll, { passive: true });
        window.addEventListener("resize", checkScroll);
        return () => {
            el.removeEventListener("scroll", checkScroll);
            window.removeEventListener("resize", checkScroll);
        };
    }, [checkScroll]);

    // Shifting slide scroll handler: slides by exactly ONE card stride for clean reel-by-reel viewing
    const handleScroll = (direction) => {
        const el = trackRef.current;
        if (!el) return;
        const firstCard = el.querySelector(".property-reel-item");
        const gap = 14;
        const cardWidth = firstCard ? firstCard.getBoundingClientRect().width : 230;
        const stride = cardWidth + gap;
        el.scrollBy({
            left: direction === "left" ? -stride : stride,
            behavior: "smooth",
        });
    };

    // Auto slideshow: smooth shift by one reel container to the left
    useEffect(() => {
        if (selectedReel) return;
        const timer = setInterval(() => {
            const el = trackRef.current;
            if (!el || isDraggingRef.current) return;
            const firstCard = el.querySelector(".property-reel-item");
            const gap = 14;
            const cardWidth = firstCard ? firstCard.getBoundingClientRect().width : 230;
            const stride = cardWidth + gap;

            if (el.scrollLeft >= el.scrollWidth - el.clientWidth - 15) {
                el.scrollTo({ left: 0, behavior: "smooth" });
            } else {
                el.scrollBy({ left: stride, behavior: "smooth" });
            }
        }, 4000);

        return () => clearInterval(timer);
    }, [selectedReel]);

    const scrollToReelIndex = (idx) => {
        const el = trackRef.current;
        if (!el) return;
        const firstCard = el.querySelector(".property-reel-item");
        const cardWidth = firstCard ? firstCard.getBoundingClientRect().width + 14 : 240;
        el.scrollTo({
            left: idx * cardWidth,
            behavior: "smooth",
        });
    };

    // Mouse drag to scroll handlers for desktop convenience
    const handleMouseDown = (e) => {
        const el = trackRef.current;
        if (!el) return;
        isDraggingRef.current = true;
        hasMovedRef.current = false;
        startXRef.current = e.pageX - el.offsetLeft;
        scrollLeftRef.current = el.scrollLeft;
    };

    const handleMouseMove = (e) => {
        if (!isDraggingRef.current) return;
        const el = trackRef.current;
        if (!el) return;
        const x = e.pageX - el.offsetLeft;
        const walk = (x - startXRef.current) * 1.4;
        if (Math.abs(walk) > 6) {
            hasMovedRef.current = true;
        }
        el.scrollLeft = scrollLeftRef.current - walk;
    };

    const handleMouseUp = () => {
        isDraggingRef.current = false;
    };

    // Close modal on ESC key
    useEffect(() => {
        const onKeyDown = (e) => {
            if (e.key === "Escape") setSelectedReel(null);
        };
        if (selectedReel) {
            window.addEventListener("keydown", onKeyDown);
            document.body.style.overflow = "hidden";
        }
        return () => {
            window.removeEventListener("keydown", onKeyDown);
            document.body.style.overflow = "";
        };
    }, [selectedReel]);
    if (!displayReels.length) return null;
    const titleText = previewData?.heading || (property ? `Explore ${locality} Projects Through Reels` : "Explore Pune Projects Through Reels");
    const subtitleText = previewData?.subtitle || "Streets • Amenities • Lifestyle • Walkthroughs";

    return (
        <section className="property-reels-card-section" aria-label="Explore Projects Through Reels">
            {/* Centered Curated Showcase Editorial Heading matching other Home Page Sections */}
            <HomeSectionHeader
                eyebrow={previewData?.eyebrow || "PROPERTY SHORTS"}
                heading={titleText}
                subtitle={subtitleText}
            >
                <div className="property-reels-header-actions">
                    {/* Shifting Slide Navigation Controls */}
                    <div className="property-reels-nav-controls" aria-label="Scroll controls">
                        <button
                            type="button"
                            className="property-reels-nav-btn property-reels-nav-btn--prev"
                            onClick={() => handleScroll("left")}
                            disabled={!canScrollLeft}
                            aria-label="Scroll reels left"
                            title="Previous reels"
                        >
                            <ChevronLeft size={16} strokeWidth={2.4} />
                        </button>
                        <button
                            type="button"
                            className="property-reels-nav-btn property-reels-nav-btn--next"
                            onClick={() => handleScroll("right")}
                            disabled={!canScrollRight}
                            aria-label="Scroll reels right"
                            title="Next reels"
                        >
                            <ChevronRight size={16} strokeWidth={2.4} />
                        </button>
                    </div>

                    <Link href="/shorts" className="property-reels-header__link">
                        <span>Watch All Reels</span>
                        <ChevronRight size={14} strokeWidth={2.2} />
                    </Link>
                </div>
            </HomeSectionHeader>

            {/* Reel Cards Container with Smooth Scroll Effect & Continuous Video In Play */}
            <div className="property-reels-scroll-wrapper">
                <div
                    ref={trackRef}
                    className="property-reels-grid property-reels-grid--scrollable"
                    onMouseDown={handleMouseDown}
                    onMouseMove={handleMouseMove}
                    onMouseUp={handleMouseUp}
                    onMouseLeave={handleMouseUp}
                >
                    {displayReels.map((reel) => {
                        return (
                            <div
                                key={reel.id}
                                className="property-reel-item"
                                onClick={() => {
                                    if (!hasMovedRef.current) {
                                        setSelectedReel(reel);
                                    }
                                }}
                                role="button"
                                tabIndex={0}
                                onKeyDown={(e) => {
                                    if (e.key === "Enter" || e.key === " ") {
                                        e.preventDefault();
                                        setSelectedReel(reel);
                                    }
                                }}
                                aria-label={`Watch reel: ${reel.title}`}
                            >
                                <ReelPreview
                                    thumbnail={(() => {
                                        const customThumb = (reel.thumbnailUrl || "").trim();
                                        const univThumb = (universalThumbData?.thumbnail || "").trim();
                                        const rawThumb = customThumb || univThumb;
                                        if (!rawThumb) return null;
                                        const url = (rawThumb.startsWith("/media/") || rawThumb.startsWith("/uploads/")) && API_ORIGIN
                                            ? `${API_ORIGIN}${rawThumb}`
                                            : rawThumb;
                                        const adj = customThumb
                                            ? (universalThumbData?.reelAdjustments?.[reel.id] || { zoom: 100, posX: 50, posY: 50 })
                                            : (universalThumbData?.imageAdjustment || { zoom: 100, posX: 50, posY: 50 });
                                        return {
                                            url,
                                            alt: reel.title || "Property Reel",
                                            zoom: adj.zoom ?? 100,
                                            posX: adj.posX ?? 50,
                                            posY: adj.posY ?? 50,
                                        };
                                    })()}
                                >
                                    {(() => {
                                        const rawVideoUrl = reel.youtubeUrl || reel.videoUrl || "";
                                        const ytId = extractYouTubeId(rawVideoUrl);
                                        if (ytId) {
                                            return (
                                                <iframe
                                                    src={`https://www.youtube-nocookie.com/embed/${ytId}?autoplay=1&mute=1&loop=1&playlist=${ytId}&controls=0&playsinline=1&rel=0&modestbranding=1`}
                                                    title={reel.title}
                                                    className="property-reel-item__iframe"
                                                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                                    loading="lazy"
                                                />
                                            );
                                        }
                                        const videoSrc = normalizeReelVideoUrl(rawVideoUrl);
                                        if (videoSrc) {
                                            return (
                                                <video
                                                    src={videoSrc}
                                                    autoPlay
                                                    muted
                                                    loop
                                                    playsInline
                                                    preload="metadata"
                                                    className="property-reel-item__video"
                                                />
                                            );
                                        }
                                        return null;
                                    })()}
                                    {/* Soft Gradient Overlay */}
                                    <div className="property-reel-item__gradient" />

                            {reel.duration && <div className="property-reel-item__duration"><span>{reel.duration}</span></div>}

                                    {/* Bottom Project Name Pill */}
                                    <div className="property-reel-item__pill">
                                        <span>{reel.displayTitle || reel.title}</span>
                                    </div>
                                </ReelPreview>
                            </div>
                        );
                    })}
                </div>
            </div>

            {/* Shifting Slide Indicator Dots */}
            {displayReels.length > 1 && (
                <div className="property-reels-pagination" aria-label="Reel slide pagination">
                    {displayReels.slice(0, Math.min(displayReels.length, 8)).map((_, idx) => (
                        <button
                            key={idx}
                            type="button"
                            className={`property-reels-dot ${idx === activeReelIndex ? "property-reels-dot--active" : ""}`}
                            onClick={() => scrollToReelIndex(idx)}
                            aria-label={`Go to slide ${idx + 1}`}
                            title={`Slide ${idx + 1}`}
                        />
                    ))}
                </div>
            )}

            {/* Video Player Modal (Full screen view with audio and WhatsApp Enquiry) */}
            {selectedReel && (
                <div
                    className="property-reel-modal-backdrop"
                    onClick={() => setSelectedReel(null)}
                    role="dialog"
                    aria-modal="true"
                    aria-label={`Playing ${selectedReel.title}`}
                >
                    <div
                        className="property-reel-modal-container"
                        onClick={(e) => e.stopPropagation()}
                    >
                        {/* Close button */}
                        <button
                            type="button"
                            onClick={() => setSelectedReel(null)}
                            className="property-reel-modal__close"
                            aria-label="Close reel viewer"
                        >
                            <X size={20} />
                        </button>

                        {/* 9:16 Video Wrapper with Audio */}
                        <div className="property-reel-modal__video-wrap">
                            {(() => {
                                const ytId = extractYouTubeId(selectedReel.youtubeUrl);
                                if (ytId) {
                                    return (
                                        <iframe
                                            src={`https://www.youtube-nocookie.com/embed/${ytId}?autoplay=1&playsinline=1&rel=0&modestbranding=1`}
                                            title={selectedReel.title}
                                            className="property-reel-modal__iframe"
                                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                            allowFullScreen
                                        />
                                    );
                                }
                                return (
                                    <video
                                        src={normalizeReelVideoUrl(selectedReel.youtubeUrl || selectedReel.videoUrl)}
                                        controls
                                        autoPlay
                                        playsInline
                                        className="property-reel-modal__video"
                                    />
                                );
                            })()}
                        </div>

                        {/* Modal Footer Info */}
                        <div className="property-reel-modal__footer">
                            <div className="property-reel-modal__footer-text">
                                <h3>{selectedReel.title}</h3>
                                <p>{selectedReel.location} &bull; {selectedReel.developer}</p>
                            </div>
                            <a
                                href={`https://wa.me/917398174444?text=${encodeURIComponent(
                                    `Hi Pune Property Investors, I watched the reel for ${selectedReel.title} and would like to know more details!`
                                )}`}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="property-reel-modal__cta-btn"
                            >
                                <MessageCircle size={16} />
                                <span>Enquire</span>
                            </a>
                        </div>
                    </div>
                </div>
            )}
        </section>
    );
}
