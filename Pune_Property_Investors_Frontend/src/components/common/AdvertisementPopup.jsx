"use client";
import { usePublicData } from "../../hooks/usePublicData";

import { useState, useEffect, useMemo } from "react";
import Link from "next/link";
import { X, Volume2, VolumeX, Maximize2 } from "lucide-react";

import { propertyShortService } from "../../services/propertyShort.service.js";
import { contentService } from "../../services/content.service";
import { advertisementPopupService } from "../../services/advertisementPopup.service.js";
import { extractYouTubeId } from "../../lib/youtube";
import { useAudioFocus } from "../../lib/audioCoordinator";
import "./AdvertisementPopup.css";

function resolveVideoId(item) {
    if (!item) return "";
    return (
        extractYouTubeId(item.youtubeUrl) ||
        extractYouTubeId(item.videoUrl) ||
        extractYouTubeId(item.videoId) ||
        ""
    );
}

function AdvertisementPopup({ customAds }) {
    const [isVisible, setIsVisible] = useState(false);
    const [isDismissed, setIsDismissed] = useState(false);
    const [isMuted, setIsMuted] = useState(true);
    useAudioFocus("ad-shorts-popup", isMuted, () => setIsMuted(true));
    const [hasStayedDelay, setHasStayedDelay] = useState(false);
    const [hasScrolledBelowHero, setHasScrolledBelowHero] = useState(false);

    const popupConfig = usePublicData(advertisementPopupService.getSettings,
        hasScrolledBelowHero ? "" : null, "advertisement-popup-settings").data;
    const active = popupConfig?.isEnabled === true;
    const dbShorts = usePublicData(propertyShortService.list, active ? "" : null, "property-shorts").data ?? [];
    const dbAds = usePublicData(contentService.listAds, active && !customAds ? "" : null, "content,advertisements").data ?? [];
    useEffect(() => {
        if (popupConfig) setIsMuted(popupConfig.autoMute ?? true);
    }, [popupConfig]);

    const shortsList = useMemo(() => {
        if (!popupConfig?.isEnabled) return [];
        const list = [];

        // 1. Pinned Video if set in MySQL settings
        if (popupConfig?.pinnedVideoId) {
            list.push({
                id: "pinned-popup",
                title: popupConfig.pinnedTitle || "Featured Property Reel",
                videoId: resolveVideoId({ videoId: popupConfig.pinnedVideoId }),
                link: popupConfig.pinnedLink || "/shorts",
            });
        }

        // 2. Database Property Shorts
        const sourceShorts = dbShorts;
        if (Array.isArray(sourceShorts) && sourceShorts.length > 0) {
            sourceShorts.forEach((short) => {
                const vid = resolveVideoId(short);
                if (vid && !list.some((item) => item.videoId === vid)) {
                    list.push({
                        id: short.id,
                        title: short.title,
                        videoId: vid,
                        link: "/shorts",
                    });
                }
            });
        }

        // 3. Database Advertisements (or customAds)
        const sourceAds = (customAds ?? dbAds).filter(ad => ad.visible !== false && ad.isActive !== false);

        sourceAds.forEach((ad) => {
            const vid = resolveVideoId(ad);
            if (vid && !list.some((item) => item.videoId === vid)) {
                list.push({
                    id: ad.id || vid,
                    title: ad.title || "Featured Property",
                    videoId: vid,
                    link: ad.link || ad.buttonUrl || "/properties",
                });
            }
        });

        return list;
    }, [popupConfig, dbShorts, dbAds, customAds]);

    useEffect(() => {
        if (!hasScrolledBelowHero) return undefined;
        if (popupConfig && popupConfig.isEnabled === false) return;
        if (isDismissed || shortsList.length === 0) return undefined;

        const configuredDelay = Number(popupConfig?.delaySeconds);
        const delayMs = Math.max(0, Number.isFinite(configuredDelay) ? configuredDelay : 3) * 1000;
        const timer = setTimeout(() => {
            setHasStayedDelay(true);
        }, delayMs);

        return () => clearTimeout(timer);
    }, [hasScrolledBelowHero, isDismissed, shortsList.length, popupConfig]);

    useEffect(() => {
        if (typeof window === "undefined") return undefined;

        const checkScroll = () => {
            const isHome = window.location.pathname === "/" || window.location.pathname === "";
            if (!isHome) {
                setHasScrolledBelowHero(true);
                return;
            }
            const heroEl = document.querySelector(".hero-section, .hero-oyo, .hero-oyo-section");
            if (heroEl) {
                setHasScrolledBelowHero(heroEl.getBoundingClientRect().bottom <= 80);
            } else {
                const heroThreshold = Math.max(420, Math.round(window.innerHeight * 0.7));
                setHasScrolledBelowHero(window.scrollY >= heroThreshold);
            }
        };

        checkScroll();
        window.addEventListener("scroll", checkScroll, { passive: true });
        window.addEventListener("resize", checkScroll, { passive: true });
        return () => {
            window.removeEventListener("scroll", checkScroll);
            window.removeEventListener("resize", checkScroll);
        };
    }, []);

    useEffect(() => {
        if (isDismissed || shortsList.length === 0 || (popupConfig && popupConfig.isEnabled === false)) {
            setIsVisible(false);
            return;
        }
        setIsVisible(Boolean(hasStayedDelay && hasScrolledBelowHero));
    }, [hasStayedDelay, hasScrolledBelowHero, isDismissed, shortsList.length, popupConfig]);

    if (isDismissed || !isVisible || shortsList.length === 0) {
        return null;
    }

    const currentShort = shortsList[0];
    const videoId = currentShort.videoId;

    // Shorts embed URL configured for continuous looping, muted autoplay, and full-bleed play
    const videoSrc = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(
        videoId
    )}?autoplay=1&mute=${isMuted ? 1 : 0}&controls=0&playsinline=1&loop=1&playlist=${encodeURIComponent(
        videoId
    )}&rel=0&modestbranding=1&iv_load_policy=3&disablekb=1&fs=0`;

    const handleClose = (e) => {
        e.preventDefault();
        e.stopPropagation();
        setIsVisible(false);
        setIsDismissed(true);
    };

    const toggleMute = (e) => {
        e.preventDefault();
        e.stopPropagation();
        setIsMuted((prev) => !prev);
    };

    return (
        <aside
            className="ad-shorts-popup"
            role="dialog"
            aria-label="Property Video Reel"
        >
            {/* Full-Bleed Video Background */}
            <div className="ad-shorts-popup__video-wrap">
                <iframe
                    key={`${videoId}-${isMuted ? "muted" : "unmuted"}`}
                    className="ad-shorts-popup__iframe"
                    src={videoSrc}
                    title={currentShort.title || "Property Short Reel"}
                    allow="autoplay; encrypted-media; picture-in-picture"
                    referrerPolicy="strict-origin-when-cross-origin"
                />
            </div>

            {/* Floating Top Controls */}
            <div className="ad-shorts-popup__controls">
                <button
                    type="button"
                    className="ad-shorts-popup__btn"
                    onClick={toggleMute}
                    aria-label={isMuted ? "Unmute video" : "Mute video"}
                    title={isMuted ? "Unmute" : "Mute"}
                >
                    {isMuted ? <VolumeX size={13} /> : <Volume2 size={13} />}
                </button>

                <button
                    type="button"
                    className="ad-shorts-popup__btn ad-shorts-popup__btn--close"
                    onClick={handleClose}
                    aria-label="Close video"
                    title="Close"
                >
                    <X size={14} />
                </button>
            </div>
        </aside>
    );
}

export default AdvertisementPopup;
