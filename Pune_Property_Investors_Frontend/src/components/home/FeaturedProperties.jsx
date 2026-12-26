"use client";

import { useState, useRef, useEffect, useMemo } from "react";
import Link from "next/link";
import {
    ChevronLeft,
    ChevronRight,
    ArrowUpRight,
    Calendar,
    Layers,
    Home,
    Tag,
    Clock,
    Volume2,
    VolumeX,
    Maximize2,
    ExternalLink,
    Sparkles,
    Film,
    ThumbsUp,
    Share2,
    Play,
} from "lucide-react";
import { FaYoutube, FaWhatsapp } from "react-icons/fa";
import { featuredPropertyService } from "../../services/featuredProperty.service";
import { propertyService } from "../../services/property.service";
import { resolvePropertyDetailsHref } from "../../lib/propertyUtils";
import { responsiveMedia } from "../../lib/responsiveMedia";
import HomeSectionHeader from "./HomeSectionHeader";
import "./FeaturedProperties.css";

const basePath = process.env.NEXT_PUBLIC_BASE_PATH || "";
const SANTA_SCARF_IMAGE = `${basePath}/images/santa-scarf.png`;
const API_ORIGIN = (process.env.NEXT_PUBLIC_API_URL || "").replace(/\/api\/?$/, "");

import { usePublicData } from "../../hooks/usePublicData";
function normalizeFeaturedMediaUrl(rawUrl) {
    if (!rawUrl || typeof rawUrl !== "string") return "";
    const trimmed = rawUrl.trim();
    if (!trimmed) return "";
    if (trimmed.startsWith("/media/") || trimmed.startsWith("/uploads/")) {
        return `${API_ORIGIN}${trimmed}`;
    }
    return trimmed;
}
const WHATSAPP_NUMBER = "917398174444";
const youtubeChannelUrl = "https://www.youtube.com/@PunePropertyInvestor";


/* --------------------------------------------------------------------------
   Mini Gallery Slideshow (Left box in the bottom bar - with smooth slide transition)
   -------------------------------------------------------------------------- */
function SiteImageSlideshow({ images = [], projectName = "Project" }) {
    const safeImages = images.filter(Boolean);
    const [currentIdx, setCurrentIdx] = useState(0);
    const [isPaused, setIsPaused] = useState(false);
    const [touchStartX, setTouchStartX] = useState(0);
    const [touchEndX, setTouchEndX] = useState(0);
    const total = safeImages.length;

    useEffect(() => {
        setCurrentIdx(0);
    }, [projectName]);

    // Automatic slideshow effect (runs smoothly on both mobile and laptop)
    useEffect(() => {
        if (total <= 1 || isPaused) return;
        const timer = setInterval(() => {
            setCurrentIdx((prev) => (prev + 1) % total);
        }, 3400);
        return () => clearInterval(timer);
    }, [total, isPaused]);

    const handlePrev = (e) => {
        if (e && e.stopPropagation) e.stopPropagation();
        setCurrentIdx((prev) => (prev - 1 + total) % total);
    };

    const handleNext = (e) => {
        if (e && e.stopPropagation) e.stopPropagation();
        setCurrentIdx((prev) => (prev + 1) % total);
    };

    const handleMouseEnter = () => {
        if (typeof window !== "undefined" && window.matchMedia("(hover: hover)").matches) {
            setIsPaused(true);
        }
    };

    const handleMouseLeave = () => {
        setIsPaused(false);
    };

    const handleTouchStart = (e) => {
        e.stopPropagation();
        setTouchStartX(e.targetTouches[0].clientX);
    };

    const handleTouchMove = (e) => {
        e.stopPropagation();
        setTouchEndX(e.targetTouches[0].clientX);
    };

    const handleTouchEnd = (e) => {
        e.stopPropagation();
        if (!touchStartX || !touchEndX) return;
        const diff = touchStartX - touchEndX;
        if (diff > 30) {
            handleNext(e);
        } else if (diff < -30) {
            handlePrev(e);
        }
        setTouchStartX(0);
        setTouchEndX(0);
    };

    if (!total) return null;
    const currentImg = safeImages[currentIdx] || safeImages[0] || {};
    const imgLabel = typeof currentImg === "object" && currentImg.label ? currentImg.label : "Site Elevation & Towers";

    return (
        <div
            className="pune-gallery-card"
            aria-label={`${projectName} gallery`}
            onMouseEnter={handleMouseEnter}
            onMouseLeave={handleMouseLeave}
            onTouchStart={handleTouchStart}
            onTouchMove={handleTouchMove}
            onTouchEnd={handleTouchEnd}
        >
            {/* Sliding Image Track (Slideshow Effect) */}
            <div
                className="pune-gallery-card__track"
                style={{ transform: `translateX(-${currentIdx * 100}%)` }}
            >
                {safeImages.map((img, idx) => {
                    const url = normalizeFeaturedMediaUrl(typeof img === "string" ? img : img.url);
                    const label = typeof img === "object" && img.label ? img.label : `Photo ${idx + 1}`;
                    return (
                        <img
                            key={idx}
                            src={url}
                            {...responsiveMedia(url, "auto, (max-width: 480px) clamp(160px, 44vw, 188px), (max-width: 768px) 178px, clamp(145px, 26vw, 280px)")}
                            alt={`${projectName} - ${label}`}
                            className="pune-gallery-slide-img"
                            loading="lazy"
                            decoding="async"
                        />
                    );
                })}
            </div>
            <div className="pune-gallery-card__overlay" />

            {/* Top Bar: • GALLERY badge + 01/05 Counter */}
            <div className="pune-gallery-card__top">
                <span className="pune-gallery-card__badge">
                    <span className="pune-gallery-card__badge-dot" />
                    <span>GALLERY</span>
                </span>
                <span className="pune-gallery-card__counter">
                    {String(currentIdx + 1).padStart(2, "0")}/{String(total).padStart(2, "0")}
                </span>
            </div>

            {/* Bottom Content: Title + Sub-row with (< > buttons) and (Pagination dots) */}
            <div className="pune-gallery-card__bottom">
                <h4 className="pune-gallery-card__title" title={imgLabel}>
                    {imgLabel}
                </h4>

                <div className="pune-gallery-card__footer-row">
                    {/* Mini Arrow buttons < > */}
                    <div className="pune-gallery-card__arrows">
                        <button
                            type="button"
                            onClick={handlePrev}
                            className="pune-gallery-card__arrow-btn"
                            aria-label="Previous gallery image"
                        >
                            <ChevronLeft size={13} strokeWidth={2.4} />
                        </button>
                        <button
                            type="button"
                            onClick={handleNext}
                            className="pune-gallery-card__arrow-btn"
                            aria-label="Next gallery image"
                        >
                            <ChevronRight size={13} strokeWidth={2.4} />
                        </button>
                    </div>

                    {/* Active Gold Pill + Grey Dots Indicator */}
                    <div className="pune-gallery-card__dots" aria-label="Gallery slide indicators">
                        {safeImages.map((_, idx) => (
                            <button
                                key={idx}
                                type="button"
                                onClick={(e) => {
                                    e.stopPropagation();
                                    setCurrentIdx(idx);
                                }}
                                className={`pune-gallery-card__dot ${idx === currentIdx ? "pune-gallery-card__dot--active" : ""
                                    }`}
                                aria-label={`Go to photo ${idx + 1}`}
                            />
                        ))}
                    </div>
                </div>
            </div>
        </div>
    );
}

/* --------------------------------------------------------------------------
   Main FeaturedProperties Component - Multi-Container Sideways Project Slideshow
   -------------------------------------------------------------------------- */
function extractYtId(url, fallbackId) {
    if (url) {
        const m = String(url).match(/(?:v=|\/embed\/|youtu\.be\/|\/shorts\/)([a-zA-Z0-9_-]{11})/);
        if (m) return m[1];
    }
    return fallbackId || "";
}

export function FeaturedPropertyCard({
    project,
    pIdx = 0,
    totalSlides = 1,
    isCurrent = true,
    isPlaying = true,
    isMuted = true,
    isFullSize = true,
    onPlay,
    onToggleSound,
    onPrevProject,
    onNextProject,
    onWhatsApp,
    disableLink = false,
    detailsHref,
}) {
    const [videoLoaded, setVideoLoaded] = useState(false);
    const rawVideoUrl = project?.youtubeUrl || project?.videoUrl || "";
    const resolvedYtId = extractYtId(rawVideoUrl, project?.youtubeId);
    const directVideoUrl = !resolvedYtId ? normalizeFeaturedMediaUrl(rawVideoUrl) : "";

    useEffect(() => {
        setVideoLoaded(false);
    }, [project?.id, resolvedYtId, directVideoUrl, isPlaying, isCurrent]);

    if (!project) return null;
    const displayPropertyName = project.name || project.title || "Featured Property";
    const galleryImages =
        Array.isArray(project.siteImages) && project.siteImages.length > 0
            ? project.siteImages
            : [project.thumbnail ?? project.thumbnailUrl].filter(Boolean);
    const posterUrl = normalizeFeaturedMediaUrl(project.thumbnail ?? project.thumbnailUrl)
        || (resolvedYtId ? "https://i.ytimg.com/vi/" + resolvedYtId + "/hqdefault.jpg" : undefined);

    return (
        <div className="pune-project-slide">
            <div className="pune-project-card">
                {/* TOP HALF: Video / Media Stage */}
                <div className={`pune-project-stage ${isFullSize ? "pune-project-stage--fill" : ""}`}>
                    <button
                        type="button"
                        onClick={onToggleSound}
                        className="pune-stage-pill-btn pune-stage-top-right-mute"
                        title={isMuted ? "Turn Sound On" : "Turn Sound Off"}
                        aria-label={isMuted ? "Unmute audio" : "Mute audio"}
                    >
                        {isMuted ? <VolumeX size={14} /> : <Volume2 size={14} />}
                        <span>{isMuted ? "Sound Off" : "Sound On"}</span>
                    </button>

                    <div className="pune-project-stage__video-frame">
                        {isCurrent && isPlaying && resolvedYtId ? (
                            <>
                                <iframe
                                    src={`https://www.youtube-nocookie.com/embed/${resolvedYtId}?autoplay=1&mute=${isMuted ? 1 : 0}&loop=1&playlist=${resolvedYtId}&controls=1&modestbranding=1&rel=0&playsinline=1${project.startSeconds ? `&start=${project.startSeconds}` : ""}`}
                                    title={displayPropertyName}
                                    className="pune-project-stage__iframe"
                                    allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                                    allowFullScreen
                                    loading="lazy"
                                    onLoad={() => setVideoLoaded(true)}
                                />
                                {!videoLoaded && (
                                    <div className="pune-project-stage__loading-cover" aria-hidden="true" style={{ padding: 0, overflow: "hidden" }}>
                                        <img
                                            src={posterUrl}
                                            alt={displayPropertyName}
                                            className="pune-project-stage__poster-img"
                                            style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
                                        />
                                    </div>
                                )}
                            </>
                        ) : isCurrent && isPlaying && directVideoUrl ? (
                            <>
                                <video
                                    key={directVideoUrl}
                                    src={directVideoUrl}
                                    poster={posterUrl}
                                    autoPlay
                                    muted={isMuted}
                                    loop
                                    playsInline
                                    preload="metadata"
                                    onLoadedData={() => setVideoLoaded(true)}
                                    onCanPlay={() => setVideoLoaded(true)}
                                    className="pune-project-stage__iframe"
                                    style={{ width: "100%", height: "100%", objectFit: "cover" }}
                                />
                                {!videoLoaded && (
                                    <div className="pune-project-stage__loading-cover" aria-hidden="true" style={{ padding: 0, overflow: "hidden" }}>
                                        <img
                                            src={posterUrl}
                                            alt={displayPropertyName}
                                            className="pune-project-stage__poster-img"
                                            style={{ width: "100%", height: "100%", objectFit: "cover", display: "block" }}
                                        />
                                    </div>
                                )}
                            </>
                        ) : (
                            <button
                                type="button"
                                className="pune-project-stage__poster"
                                onClick={onPlay}
                                aria-label={`Play walkthrough for ${project.name}`}
                            >
                                <img
                                    src={posterUrl}
                                    alt={displayPropertyName}
                                    className="pune-project-stage__poster-img"
                                    loading="lazy"
                                    onLoad={(e) => {
                                        if (
                                            resolvedYtId &&
                                            e.currentTarget.naturalWidth <= 120 &&
                                            e.currentTarget.naturalHeight <= 90 &&
                                            !e.currentTarget.dataset.ytFallback
                                        ) {
                                            e.currentTarget.dataset.ytFallback = "hq";
                                            e.currentTarget.src = `https://i.ytimg.com/vi/${resolvedYtId}/hqdefault.jpg`;
                                        }
                                    }}
                                    onError={(e) => {
                                        if (resolvedYtId && !e.currentTarget.dataset.ytFallback) {
                                            e.currentTarget.dataset.ytFallback = "hq";
                                            e.currentTarget.src = `https://i.ytimg.com/vi/${resolvedYtId}/hqdefault.jpg`;
                                        }
                                    }}
                                />
                                <div className="pune-project-stage__poster-overlay">
                                    <div className="pune-project-stage__poster-play">
                                        <Play size={28} fill="#ffffff" color="#ffffff" />
                                    </div>
                                </div>
                            </button>
                        )}
                    </div>

                    <div className="pune-project-stage__bottom-info">
                        <div className="pune-project-stage__text">
                            <h3 className="pune-project-stage__title">{project.title}</h3>
                            <p className="pune-project-stage__desc">{project.tagline}</p>
                        </div>
                    </div>
                </div>

                {/* BOTTOM HALF: White Bar (Gallery Preview + 4 Specs + Actions) */}
                <div className="pune-project-bottom-bar">
                    <div className="pune-project-bottom-bar__left">
                        <SiteImageSlideshow images={galleryImages} projectName={project.name} />
                    </div>

                    <div className="pune-project-bottom-bar__right">
                        <div className="pune-project-specs-grid">
                            <div className="pune-spec-card">
                                <div className="pune-spec-card__header">
                                    <Calendar size={14} className="pune-spec-card__icon" />
                                    <span className="pune-spec-card__label">COMPLETION</span>
                                </div>
                                <strong className="pune-spec-card__val">{project.completion}</strong>
                                <span className="pune-spec-card__sub">{project.completionSub}</span>
                            </div>

                            <div className="pune-spec-card">
                                <div className="pune-spec-card__header">
                                    <Layers size={14} className="pune-spec-card__icon" />
                                    <span className="pune-spec-card__label">CONFIG</span>
                                </div>
                                <strong className="pune-spec-card__val">{project.configurations}</strong>
                                <span className="pune-spec-card__sub">{project.configSub}</span>
                            </div>

                            <div className="pune-spec-card">
                                <div className="pune-spec-card__header">
                                    <Home size={14} className="pune-spec-card__icon" />
                                    <span className="pune-spec-card__label">CARPET</span>
                                </div>
                                <strong className="pune-spec-card__val">{project.carpet}</strong>
                                <span className="pune-spec-card__sub">{project.carpetSub}</span>
                            </div>

                            <div className="pune-spec-card">
                                <div className="pune-spec-card__header">
                                    <Tag size={14} className="pune-spec-card__icon" />
                                    <span className="pune-spec-card__label">PRICE</span>
                                </div>
                                <strong className="pune-spec-card__val">{project.price}</strong>
                                <span className="pune-spec-card__sub">{project.priceSub}</span>
                            </div>
                        </div>

                        <div className="pune-project-action-row">
                            <div className="pune-project-action-row__left">
                                <div className="pune-action-nav-btns">
                                    <button
                                        type="button"
                                        onClick={onPrevProject}
                                        onMouseDown={(e) => e.stopPropagation()}
                                        className="pune-action-nav-btn"
                                        aria-label="Previous project"
                                    >
                                        <ChevronLeft size={15} />
                                    </button>
                                    <button
                                        type="button"
                                        onClick={onNextProject}
                                        onMouseDown={(e) => e.stopPropagation()}
                                        className="pune-action-nav-btn"
                                        aria-label="Next project"
                                    >
                                        <ChevronRight size={15} />
                                    </button>
                                </div>

                                <span className="pune-action-counter">
                                    <strong>{String(pIdx + 1).padStart(2, "0")}</strong>
                                    <span className="pune-action-counter__sep">/</span>
                                    <span>{String(totalSlides).padStart(2, "0")}</span>
                                </span>

                                <span className="pune-action-project-name">
                                    {project.name} • {project.localityName || project.location}
                                </span>
                            </div>

                            <div className="pune-project-action-row__right">
                                <button
                                    type="button"
                                    onClick={(e) => onWhatsApp?.(project, e)}
                                    className="pune-action-whatsapp-btn"
                                    aria-label="Connect on WhatsApp"
                                    title="Connect on WhatsApp"
                                >
                                    <FaWhatsapp size={15} />
                                </button>

                                {disableLink ? (
                                    <span className="pune-action-details-link" style={{ cursor: "default" }}>
                                        <span>View Details</span>
                                        <span className="pune-action-details-arrow">→</span>
                                    </span>
                                ) : (
                                    <Link
                                        href={
                                            detailsHref ||
                                            (project?.propertySlug || project?.slug
                                                ? `/properties/${encodeURIComponent(project.propertySlug || project.slug)}`
                                                : `/properties?project=${encodeURIComponent(project.name || project.title || "")}`)
                                        }
                                        className="pune-action-details-link"
                                    >
                                        <span>View Details</span>
                                        <span className="pune-action-details-arrow">→</span>
                                    </Link>
                                )}
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}

export default function FeaturedProperties({ previewData }) {
    const configured = previewData?.items;
    const { data, loading: isLoading, error: loadError } = usePublicData(
        featuredPropertyService.list, Array.isArray(configured) ? null : "", "featured-properties");
    const properties = usePublicData(propertyService.links, "", "properties");
    const allProperties = properties.data ?? [];
    const propertiesLoaded = Boolean(properties.data);
    const activeProjects = useMemo(() => (configured ?? data ?? []).filter(item => item?.isActive !== false), [configured, data]);
    const showAllStacked = Boolean(previewData?.showAllStacked);
    const [activeIndex, setActiveIndex] = useState(0);
    const [isMuted, setIsMuted] = useState(true);
    const [playingProjectId, setPlayingProjectId] = useState(null);
    const [isFullSize, setIsFullSize] = useState(true);
    const [likedProjects, setLikedProjects] = useState({});
    const [touchStartX, setTouchStartX] = useState(0);
    const [touchEndX, setTouchEndX] = useState(0);
    const [isDragging, setIsDragging] = useState(false);
    const stageContainerRef = useRef(null);

    const totalSlides = activeProjects.length;

    // Safety guard if slide count changes
    useEffect(() => {
        if (totalSlides > 0 && activeIndex >= totalSlides) {
            setActiveIndex(0);
        }
    }, [totalSlides, activeIndex]);

    // Autoplay the active project video immediately on load and when switching slides
    useEffect(() => {
        const currentProj = activeProjects[activeIndex];
        if (currentProj?.id !== undefined) {
            setPlayingProjectId(currentProj.id);
        }
    }, [activeIndex, activeProjects]);

    const handlePrevProject = (e) => {
        if (e && e.stopPropagation) e.stopPropagation();
        setActiveIndex((prev) => (prev - 1 + totalSlides) % totalSlides);
    };

    const handleNextProject = (e) => {
        if (e && e.stopPropagation) e.stopPropagation();
        setActiveIndex((prev) => (prev + 1) % totalSlides);
    };

    const toggleSound = () => {
        setIsMuted((prev) => !prev);
    };

    const toggleFullscreen = () => {
        if (!stageContainerRef.current) return;
        if (!document.fullscreenElement) {
            stageContainerRef.current.requestFullscreen().catch(() => { });
        } else {
            document.exitFullscreen().catch(() => { });
        }
    };

    const toggleLike = (projectId) => {
        setLikedProjects((prev) => ({ ...prev, [projectId]: !prev[projectId] }));
    };

    const handleShare = (project, e) => {
        e.stopPropagation();
        if (typeof navigator !== "undefined" && navigator.share) {
            navigator.share({
                title: project.name,
                text: `${project.title} - Pune Property Investor`,
                url: window.location.href,
            }).catch(() => { });
        } else if (typeof navigator !== "undefined" && navigator.clipboard) {
            navigator.clipboard.writeText(window.location.href);
            alert("Property link copied to clipboard!");
        }
    };

    const handleWhatsApp = (project, e) => {
        e.stopPropagation();
        const waDigits = String(project.whatsappNumber || WHATSAPP_NUMBER).replace(/[^0-9]/g, "") || WHATSAPP_NUMBER;
        const msg = `Hello Pune Property Investor, I am interested in ${project.name} (${project.location}) starting at ${project.price}. Please share project details, brochure, and sample flat visit appointment.`;
        const url = `https://wa.me/${waDigits}?text=${encodeURIComponent(msg)}`;
        window.open(url, "_blank", "noopener,noreferrer");
    };

    // Keyboard Arrow Left/Right controls
    useEffect(() => {
        const handleKeyDown = (e) => {
            if (e.key === "ArrowLeft") handlePrevProject(e);
            else if (e.key === "ArrowRight") handleNextProject(e);
        };
        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, [totalSlides]);

    // Trackpad horizontal swipe
    useEffect(() => {
        const wrapper = stageContainerRef.current;
        if (!wrapper) return;
        let lastWheelTime = 0;
        const handleWheel = (e) => {
            if (Math.abs(e.deltaX) > 35 && Math.abs(e.deltaX) > Math.abs(e.deltaY)) {
                const now = Date.now();
                if (now - lastWheelTime > 400) {
                    lastWheelTime = now;
                    if (e.deltaX > 0) handleNextProject();
                    else handlePrevProject();
                }
            }
        };
        wrapper.addEventListener("wheel", handleWheel, { passive: true });
        return () => wrapper.removeEventListener("wheel", handleWheel);
    }, [totalSlides]);

    // Touch Swipe Handlers for mobile & tablet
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
            handleNextProject();
        } else if (diff < -45) {
            handlePrevProject();
        }
        setTouchStartX(0);
        setTouchEndX(0);
    };

    // Robust Window-Level Mouse Drag for laptop / desktop
    const handleMouseDown = (e) => {
        // Skip drag if user is clicking on interactive elements
        if (e.target.closest("button, a, input, select, textarea, iframe, .pune-gallery-card")) return;
        setIsDragging(true);
        const startX = e.clientX;

        const onMouseUp = (upEvent) => {
            window.removeEventListener("mouseup", onMouseUp);
            setIsDragging(false);
            const diff = startX - upEvent.clientX;
            if (diff > 45) {
                handleNextProject();
            } else if (diff < -45) {
                handlePrevProject();
            }
        };

        window.addEventListener("mouseup", onMouseUp);
    };

    if (totalSlides === 0) {
        return (
            <section className="pune-projects-showcase-section" id="featured-properties" aria-label="Projects in Pune Showcase">
                <div className="pune-projects-showcase-container">
                    <HomeSectionHeader
                        eyebrow={previewData?.eyebrow || "CURATED ASSET CLASSES"}
                        heading={previewData?.heading || "Properties in Pune"}
                        subtitle={
                            previewData?.subtitle ||
                            "From high-rise riverfront apartments to private gated villas and high-yield commercial spaces across Pune."
                        }
                    />
                    <div style={{ textAlign: "center", padding: "32px 16px", color: "#64748b", fontSize: "14px" }}>
                        {isLoading
                            ? "Loading featured properties..."
                            : loadError
                                ? "Featured properties are temporarily unavailable. Please try again shortly."
                                : "No featured properties available right now."}
                    </div>
                </div>
            </section>
        );
    }

    return (
        <section
            className="pune-projects-showcase-section"
            id="featured-properties"
            aria-label="Projects in Pune Showcase"
        >
            <div className="pune-projects-showcase-container">
                {/* Section Header (Curated Asset Classes Style) */}
                <HomeSectionHeader
                    eyebrow={previewData?.eyebrow || "CURATED ASSET CLASSES"}
                    heading={previewData?.heading || "Properties in Pune"}
                    subtitle={
                        previewData?.subtitle ||
                        "From high-rise riverfront apartments to private gated villas and high-yield commercial spaces across Pune."
                    }
                />

                {/* Slideshow Viewport: Each Project has its Own Distinct Slide Container */}
                <div className="pune-projects-santa-wrapper">
                    <img
                        src={SANTA_SCARF_IMAGE}
                        alt=""
                        className="pune-projects-santa-scarf"
                        aria-hidden="true"
                    />
                    <div
                        className="pune-projects-slider-wrapper"
                        ref={stageContainerRef}
                        onTouchStart={handleTouchStart}
                        onTouchMove={handleTouchMove}
                        onTouchEnd={handleTouchEnd}
                        onMouseDown={handleMouseDown}
                    >
                        {/* Floating Side Navigation Arrows for Desktop */}
                        {!showAllStacked && totalSlides > 1 && (
                            <>
                                <button
                                    type="button"
                                    onClick={handlePrevProject}
                                    onMouseDown={(e) => e.stopPropagation()}
                                    className="pune-slider-floating-arrow pune-slider-floating-arrow--prev"
                                    aria-label="Previous project"
                                    title="Previous project (Left arrow)"
                                >
                                    <ChevronLeft size={24} strokeWidth={2.4} />
                                </button>
                                <button
                                    type="button"
                                    onClick={handleNextProject}
                                    onMouseDown={(e) => e.stopPropagation()}
                                    className="pune-slider-floating-arrow pune-slider-floating-arrow--next"
                                    aria-label="Next project"
                                    title="Next project (Right arrow)"
                                >
                                    <ChevronRight size={24} strokeWidth={2.4} />
                                </button>
                            </>
                        )}

                        <div
                            className="pune-projects-slider-track"
                            style={
                                showAllStacked
                                    ? { display: "flex", flexDirection: "column", gap: 28, transform: "none" }
                                    : { transform: `translateX(-${activeIndex * 100}%)` }
                            }
                        >
                            {activeProjects.map((project, pIdx) => (
                                <FeaturedPropertyCard
                                    key={project.id}
                                    project={project}
                                    pIdx={pIdx}
                                    totalSlides={totalSlides}
                                    isCurrent={showAllStacked ? true : pIdx === activeIndex}
                                    isPlaying={playingProjectId === project.id}
                                    isMuted={isMuted}
                                    isFullSize={isFullSize}
                                    onPlay={() => setPlayingProjectId(project.id)}
                                    onToggleSound={toggleSound}
                                    onPrevProject={handlePrevProject}
                                    onNextProject={handleNextProject}
                                    onWhatsApp={handleWhatsApp}
                                    detailsHref={resolvePropertyDetailsHref(project, allProperties, propertiesLoaded)}
                                />
                            ))}
                        </div>
                    </div>
                </div>

                {/* Bottom Pagination Dots (Active Gold Pill + Grey Dots for the 6 projects) */}
                {!showAllStacked && (
                    <div className="pune-showcase-pagination" aria-label="Slide indicators">
                        {activeProjects.map((_, idx) => (
                            <button
                                key={idx}
                                type="button"
                                onClick={() => setActiveIndex(idx)}
                                className={`pune-showcase-dot ${idx === activeIndex ? "pune-showcase-dot--active" : ""
                                    }`}
                                aria-label={`Jump to slide ${idx + 1}`}
                            />
                        ))}
                    </div>
                )}
            </div>
        </section>
    );
}
