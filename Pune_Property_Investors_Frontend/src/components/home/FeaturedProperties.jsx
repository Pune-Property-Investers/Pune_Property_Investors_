"use client";

import { useState, useRef, useEffect } from "react";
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
import { responsiveMedia } from "../../lib/responsiveMedia";
import HomeSectionHeader from "./HomeSectionHeader";
import "./FeaturedProperties.css";

const basePath = process.env.NEXT_PUBLIC_BASE_PATH || "";
const API_ORIGIN = (process.env.NEXT_PUBLIC_API_URL || "https://api.ppiinfra.com/api").replace(/\/api\/?$/, "");

const CUSTOM_VIDEO_THUMBNAILS = {
    "unique-uni-89": "/images/unique-uni-89-video-thumb.jpg",
    "kolte-patil-springshire": "/images/kolte-patil-springshire-video-thumb.jpg",
    "purple-park-eden": "/images/purple-park-eden-video-thumb.jpg",
    "pristine-o2-world": "/images/pristine-o2-world-video-thumb.jpg",
    "pride-world-city": "/images/pride-world-city-video-thumb.jpg",
    "gera-island-of-joy": "/images/gera-island-of-joy-video-thumb.jpg",
    "duville-riverdale-grand": "/images/duville-riverdale-grand-video-thumb.jpg",
    "godrej-aqua-vista": "/images/godrej-aqua-vista-video-thumb.jpg",
    "belmont-skydale": "/images/belmont-skydale-video-thumb.jpg",
};

function resolveCustomVideoThumbnail(project) {
    if (!project) return "";
    const candidates = [project.slug, project.propertySlug, project.name, project.title]
        .filter(Boolean)
        .map((v) =>
            String(v)
                .toLowerCase()
                .replace(/[^a-z0-9]+/g, "-")
                .replace(/^-+|-+$/g, "")
        );

    for (const c of candidates) {
        if (CUSTOM_VIDEO_THUMBNAILS[c]) {
            return `${basePath}${CUSTOM_VIDEO_THUMBNAILS[c]}`;
        }
    }
    const joined = candidates.join(" ");
    for (const [key, path] of Object.entries(CUSTOM_VIDEO_THUMBNAILS)) {
        if (joined.includes(key)) {
            return `${basePath}${path}`;
        }
    }
    return "";
}

function normalizeFeaturedMediaUrl(rawUrl) {
    if (!rawUrl || typeof rawUrl !== "string") return "";
    const trimmed = rawUrl.trim();
    if (!trimmed) return "";
    if (trimmed.startsWith("/media/") || trimmed.startsWith("/uploads/")) {
        return `${API_ORIGIN}${trimmed}`;
    }
    return trimmed;
}
const WHATSAPP_NUMBER = "917019707070";
const youtubeChannelUrl = "https://www.youtube.com/@PunePropertyInvestor";

export const featuredPuneProjects = [
    {
        id: 1,
        name: "Mantra Magnus",
        brandName: "MANTRA",
        location: "Mundhwa, Pune",
        localityName: "Mundhwa",
        youtubeId: "v1KcS0G22EQ",
        startSeconds: 0,
        youtubeUrl: "https://www.youtube.com/watch?v=v1KcS0G22EQ",
        title: "Mantra Magnus Mundhwa Project Details | 2, 2.5, 3.5 BHK | Vridhi Bhava Concept",
        tagline: "Iconic Vridhi Bhava architectural design concept delivering optimal privacy, 360-degree cross ventilation, and scenic views.",
        completion: "Under Construction",
        completionSub: "MahaRERA",
        configurations: "2, 2.5 & 3.5 BHK",
        configSub: "5 Towers // 22 Storeys",
        carpet: "420 M²",
        carpetSub: "1,420 - 2,150 SQ.FT",
        price: "₹ 1.55 Cr*",
        priceSub: "Direct Price",
        badge: "SAMPLE FLAT TOUR",
        propertySlug: "mantra-magnus",
        thumbnail: `${basePath}/images/mantra-magnus-shorts-thumb.jpg`,
        siteImages: [
            { url: `${basePath}/images/mantra-magnus-site-elevation.jpg`, label: "Site Elevation & Towers" },
            { url: "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=800&q=80", label: "Sample Flat Living Room" },
            { url: "https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=800&q=80", label: "Grand Entrance & Reflecting Pool" },
            { url: "https://images.unsplash.com/photo-1600566753376-12c8ab7fb75b?auto=format&fit=crop&w=800&q=80", label: "Landscaped Courtyards" },
            { url: "https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=800&q=80", label: "Master Suite & Private Deck" }
        ],
    },
    {
        id: 2,
        name: "Godrej Elements",
        brandName: "GODREJ",
        location: "Hinjewadi, Pune",
        localityName: "Hinjewadi",
        youtubeId: "M1sDYNUJQrY",
        startSeconds: 203,
        youtubeUrl: "https://www.youtube.com/watch?v=M1sDYNUJQrY&t=203s",
        title: "Godrej Elements Hinjewadi Project Details | 2 & 3 BHK Eco-Luxury Residences",
        tagline: "Eco-architectural high-rises centered on active wellness, smart automation, and panoramic Hinjewadi skyline views.",
        completion: "Under Construction",
        completionSub: "MahaRERA",
        configurations: "2 & 3 BHK",
        configSub: "6 Towers // 28 Storeys",
        carpet: "380 M²",
        carpetSub: "980 - 1,420 SQ.FT",
        price: "₹ 1.30 Cr*",
        priceSub: "Direct Price",
        badge: "SAMPLE FLAT TOUR",
        propertySlug: "godrej-elements",
        thumbnail: "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=800&q=80",
        siteImages: [
            { url: "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?auto=format&fit=crop&w=800&q=80", label: "Tower Elevation & Skyline" },
            { url: "https://images.unsplash.com/photo-1600566752355-35792bedcfea?auto=format&fit=crop&w=800&q=80", label: "Living & Dining Room" },
            { url: "https://images.unsplash.com/photo-1582268611958-ebfd161ef9cf?auto=format&fit=crop&w=800&q=80", label: "Rooftop Infinity Pool" },
            { url: "https://images.unsplash.com/photo-1616486338812-3dadae4b4ace?auto=format&fit=crop&w=800&q=80", label: "Wellness Club & Gym" }
        ],
    },
    {
        id: 3,
        name: "VTP HiLife",
        brandName: "VTP REALTY",
        location: "Kharadi, Pune",
        localityName: "Kharadi",
        youtubeId: "FbWb8gl35BE",
        startSeconds: 0,
        youtubeUrl: "https://www.youtube.com/watch?v=FbWb8gl35BE",
        title: "VTP HiLife Kharadi Project Details | 2 & 3 BHK Riverfront Luxury",
        tagline: "Riverfront promenade lifestyle with Maximum Livable Area (MLA) architectural design in prime New Kharadi.",
        completion: "Under Construction",
        completionSub: "MahaRERA",
        configurations: "2 & 3 BHK",
        configSub: "8 Towers // 24 Storeys",
        carpet: "360 M²",
        carpetSub: "890 - 1,320 SQ.FT",
        price: "₹ 1.05 Cr*",
        priceSub: "Direct Price",
        badge: "SAMPLE FLAT TOUR",
        propertySlug: "vtp-hilife",
        thumbnail: "https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=800&q=80",
        siteImages: [
            { url: "https://images.unsplash.com/photo-1580587771525-78b9dba3b914?auto=format&fit=crop&w=800&q=80", label: "Riverfront Facade" },
            { url: "https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=800&q=80", label: "Designer Show Flat" },
            { url: "https://images.unsplash.com/photo-1576013551627-0cc20b96c2a7?auto=format&fit=crop&w=800&q=80", label: "Olympic-Length Pool" },
            { url: "https://images.unsplash.com/photo-1600585154526-990dced4db0d?auto=format&fit=crop&w=800&q=80", label: "Sky Deck Lounge" }
        ],
    },
    {
        id: 4,
        name: "Kumar Primus",
        brandName: "KUMAR",
        location: "Kalyani Nagar, Pune",
        localityName: "Kalyani Nagar",
        youtubeId: "v1KcS0G22EQ",
        startSeconds: 0,
        youtubeUrl: "https://www.youtube.com/watch?v=v1KcS0G22EQ",
        title: "Kumar Primus Kalyani Nagar | 3 & 4 BHK Bespoke High-Rise Residences",
        tagline: "Bespoke high-rises commanding sweeping views of Koregaon Park skyline with private sundecks and plunge pools.",
        completion: "Ready to Move",
        completionSub: "MahaRERA",
        configurations: "3 & 4 BHK",
        configSub: "3 Towers // 26 Storeys",
        carpet: "540 M²",
        carpetSub: "1,750 - 2,450 SQ.FT",
        price: "₹ 1.85 Cr*",
        priceSub: "Direct Price",
        badge: "SAMPLE FLAT TOUR",
        propertySlug: "kumar-primus",
        thumbnail: "https://images.unsplash.com/photo-1600596542815-ffad4c1539a9?auto=format&fit=crop&w=800&q=80",
        siteImages: [
            { url: "https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=800&q=80", label: "Grand Tower Elevation" },
            { url: "https://images.unsplash.com/photo-1600573472592-401b489a3cdc?auto=format&fit=crop&w=800&q=80", label: "Ultra Luxury Suite" },
            { url: "https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=800&q=80", label: "Private Sundeck" }
        ],
    },
    {
        id: 5,
        name: "The Ark Voyage",
        brandName: "TRIBECA",
        location: "Wakad, Pune",
        localityName: "Wakad",
        youtubeId: "M1sDYNUJQrY",
        startSeconds: 203,
        youtubeUrl: "https://www.youtube.com/watch?v=M1sDYNUJQrY&t=203s",
        title: "The Ark Voyage Wakad | 3 & 4 BHK Cruise-Inspired Architecture",
        tagline: "Cruise-inspired towers surrounded by protected green reserves, rooftop sky-bridge, and Trump Tower design pedigree.",
        completion: "Under Construction",
        completionSub: "MahaRERA",
        configurations: "3 & 4 BHK",
        configSub: "4 Towers // 30 Storeys",
        carpet: "610 M²",
        carpetSub: "1,920 - 2,680 SQ.FT",
        price: "₹ 2.10 Cr*",
        priceSub: "Direct Price",
        badge: "SAMPLE FLAT TOUR",
        propertySlug: "the-ark-voyage",
        thumbnail: "https://images.unsplash.com/photo-1600566753086-00f18fb6b3ea?auto=format&fit=crop&w=800&q=80",
        siteImages: [
            { url: "https://images.unsplash.com/photo-1513694203232-719a280e022f?auto=format&fit=crop&w=800&q=80", label: "The Ark Facade" },
            { url: "https://images.unsplash.com/photo-1618221195710-dd6b41faaea6?auto=format&fit=crop&w=800&q=80", label: "Duplex Penthouse" },
            { url: "https://images.unsplash.com/photo-1600585152220-90363fe7e115?auto=format&fit=crop&w=800&q=80", label: "Sky Promenade" }
        ],
    },
    {
        id: 6,
        name: "Kohinoor Kaleido",
        brandName: "KOHINOOR",
        location: "Wagholi, Pune",
        localityName: "Wagholi",
        youtubeId: "FbWb8gl35BE",
        startSeconds: 0,
        youtubeUrl: "https://www.youtube.com/watch?v=FbWb8gl35BE",
        title: "Kohinoor Kaleido Wagholi | 3 & 4 BHK Urban Forest Residences",
        tagline: "An urban masterpiece celebrating natural sunlight, forested landscape, and innovative residential design in East Pune.",
        completion: "Under Construction",
        completionSub: "MahaRERA",
        configurations: "3 & 4 BHK",
        configSub: "5 Towers // 22 Storeys",
        carpet: "480 M²",
        carpetSub: "1,450 - 2,200 SQ.FT",
        price: "₹ 1.45 Cr*",
        priceSub: "Direct Price",
        badge: "SAMPLE FLAT TOUR",
        propertySlug: "kohinoor-kaleido",
        thumbnail: "https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?auto=format&fit=crop&w=800&q=80",
        siteImages: [
            { url: "https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?auto=format&fit=crop&w=800&q=80", label: "Urban Forest Facade" },
            { url: "https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?auto=format&fit=crop&w=800&q=80", label: "Bespoke Salon" },
            { url: "https://images.unsplash.com/photo-1600585152220-90363fe7e115?auto=format&fit=crop&w=800&q=80", label: "Panoramic Deck" }
        ],
    },
];

/* --------------------------------------------------------------------------
   Mini Gallery Slideshow (Left box in the bottom bar - with smooth slide transition)
   -------------------------------------------------------------------------- */
function SiteImageSlideshow({ images = [], projectName = "Project" }) {
    const safeImages = Array.isArray(images) && images.length > 0
        ? images
        : [{ url: "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=800&q=80", label: "Site Elevation & Towers" }];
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
            : [{ url: project.thumbnail || project.thumbnailUrl || "/images/mantra-magnus-site-elevation.jpg", label: project.name }];

    const posterUrl =
        resolveCustomVideoThumbnail(project) ||
        normalizeFeaturedMediaUrl(project.thumbnail || project.thumbnailUrl) ||
        `${basePath}/images/mantra-magnus-shorts-thumb.jpg`;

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

function resolvePropertyDetailsHref(project, allProperties) {
    const rawSlug = String(project?.propertySlug || project?.slug || "").trim();
    const rawName = String(project?.name || project?.title || "").trim();
    const norm = (s) =>
        String(s || "")
            .toLowerCase()
            .replace(/['’]s\b/g, "")
            .replace(/['’]/g, "")
            .replace(/[^a-z0-9]+/g, " ")
            .trim();

    if (Array.isArray(allProperties) && allProperties.length > 0) {
        let matched = null;
        if (rawSlug) {
            matched = allProperties.find(
                (p) => p?.slug && String(p.slug).trim().toLowerCase() === rawSlug.toLowerCase()
            );
        }
        if (!matched && rawName) {
            const lowerName = rawName.toLowerCase();
            matched = allProperties.find((p) =>
                [p?.name, p?.title, p?.projectName].some(
                    (v) => v && String(v).trim().toLowerCase() === lowerName
                )
            );
        }
        if (!matched && (rawName || rawSlug)) {
            const targetNorm = norm(rawName || rawSlug);
            if (targetNorm) {
                matched = allProperties.find((p) => {
                    const candidates = [p?.title, p?.name, p?.projectName].map(norm).filter(Boolean);
                    return candidates.some(
                        (c) => c === targetNorm || c.includes(targetNorm) || targetNorm.includes(c)
                    );
                });
            }
        }
        if (matched) {
            if (matched.slug) return `/properties/${encodeURIComponent(matched.slug)}`;
            if (matched.id) return `/property/${encodeURIComponent(matched.id)}`;
        }
    }

    if (rawSlug) return `/properties/${encodeURIComponent(rawSlug)}`;
    return `/properties?project=${encodeURIComponent(rawName)}`;
}

export default function FeaturedProperties({ previewData }) {
    const [fetchedProperties, setFetchedProperties] = useState([]);
    const [allProperties, setAllProperties] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [loadError, setLoadError] = useState(null);

    useEffect(() => {
        let isMounted = true;
        const loadProperties = async () => {
            try {
                setIsLoading(true);
                setLoadError(null);
                const [featuredRes, propsRes] = await Promise.allSettled([
                    featuredPropertyService.list(),
                    propertyService.list(),
                ]);
                if (!isMounted) return;
                if (featuredRes.status === "fulfilled") {
                    const list = Array.isArray(featuredRes.value)
                        ? featuredRes.value
                        : featuredRes.value?.data;
                    setFetchedProperties(Array.isArray(list) ? list : []);
                } else {
                    throw featuredRes.reason;
                }
                if (propsRes.status === "fulfilled") {
                    const propList = Array.isArray(propsRes.value)
                        ? propsRes.value
                        : propsRes.value?.data;
                    setAllProperties(Array.isArray(propList) ? propList : []);
                }
            } catch (err) {
                console.error("Failed to load featured properties from DB:", err);
                if (isMounted) {
                    setLoadError(err?.message || "Failed to load featured properties");
                }
            } finally {
                if (isMounted) {
                    setIsLoading(false);
                }
            }
        };
        loadProperties();
        return () => {
            isMounted = false;
        };
    }, []);

    const activeProjects =
        fetchedProperties.length > 0
            ? fetchedProperties
            : Array.isArray(previewData?.items) && previewData.items.length > 0
                ? previewData.items
                : [];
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
                                detailsHref={resolvePropertyDetailsHref(project, allProperties)}
                            />
                        ))}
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
