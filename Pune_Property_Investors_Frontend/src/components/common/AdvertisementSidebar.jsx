"use client";

import { useState, useEffect, useMemo, useId } from "react";
import Link from "next/link";
import {
    ArrowUpRight,
    MapPin,
    MessageCircle,
    Play,
    Volume2,
    VolumeX,
    ExternalLink,
    Phone,
} from "lucide-react";

import { usePublishedCms } from "../../services/liveContent";
import { advertisementService } from "../../services/advertisement.service";
import { extractYouTubeVideoId } from "../../lib/youtube";
import { useAudioFocus } from "../../lib/audioCoordinator";
import "./AdvertisementSidebar.css";

const WHATSAPP_NUMBER = "917019707070";

function getYouTubeVideoId(ad) {
    return extractYouTubeVideoId(ad?.videoUrl) || extractYouTubeVideoId(ad?.videoId) || "";
}

function AdvertisementVideo({ ad, videoId }) {
    const playerId = useId();
    const [isMuted, setIsMuted] = useState(true);
    const [hasStarted, setHasStarted] = useState(false);

    useAudioFocus(`ad-sidebar-${playerId}`, isMuted, () => setIsMuted(true));

    const videoTitle = ad.title || "Pune Property Investor Showcase";

    const videoSrc = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(
        videoId
    )}?autoplay=1&mute=${isMuted ? 1 : 0}&controls=1&playsinline=1&loop=1&playlist=${encodeURIComponent(
        videoId
    )}&rel=0&enablejsapi=1`;

    const toggleMute = () => {
        setIsMuted((current) => !current);
    };

    return (
        <div className="partner-spotlight-video">
            {hasStarted ? (
                <>
                    <iframe
                        key={`${videoId}-${isMuted ? "muted" : "unmuted"}`}
                        className="partner-spotlight-video__player"
                        src={videoSrc}
                        title={videoTitle}
                        allow="autoplay; encrypted-media; picture-in-picture; fullscreen"
                        referrerPolicy="strict-origin-when-cross-origin"
                        loading="lazy"
                        allowFullScreen
                    />

                    <button
                        type="button"
                        className="partner-spotlight-video__mute"
                        onClick={toggleMute}
                        aria-label={isMuted ? "Unmute video" : "Mute video"}
                        title={isMuted ? "Unmute video" : "Mute video"}
                    >
                        {isMuted ? <VolumeX size={17} /> : <Volume2 size={17} />}
                        <span>{isMuted ? "Unmute" : "Mute"}</span>
                    </button>
                </>
            ) : (
                <button
                    type="button"
                    className="partner-spotlight-video__play"
                    onClick={() => setHasStarted(true)}
                    aria-label={`Play ${videoTitle}`}
                >
                    <img
                        src={`https://img.youtube.com/vi/${encodeURIComponent(videoId)}/hqdefault.jpg`}
                        alt=""
                        aria-hidden="true"
                        className="partner-spotlight-video__poster"
                        loading="lazy"
                        decoding="async"
                        width="480"
                        height="360"
                    />
                    <span className="partner-spotlight-video__play-icon">
                        <Play size={25} fill="currentColor" />
                    </span>
                    <span>Play Showcase</span>
                </button>
            )}
        </div>
    );
}

function ImageAdvertisement({ ad }) {
    return (
        <article className="partner-spotlight-card partner-spotlight-card--image">
            <div className="partner-spotlight-card__image">
                {ad.image ? (
                    <img
                        src={ad.image}
                        alt={ad.imageAlt || ad.title || "Property showcase"}
                        loading="lazy"
                    />
                ) : (
                    <div className="partner-spotlight-card__image-placeholder">
                        <MapPin size={30} />
                        <span>Explore Properties in Pune</span>
                    </div>
                )}

                {ad.eyebrow && (
                    <span className="partner-spotlight-card__eyebrow">{ad.eyebrow}</span>
                )}
            </div>

            <div className="partner-spotlight-card__content">
                {ad.eyebrow && (
                    <span className="partner-spotlight-card__content-eyebrow">
                        {ad.eyebrow}
                    </span>
                )}

                <h3>{ad.title || "Discover Your Next Property"}</h3>

                {ad.description && <p>{ad.description}</p>}

                {(ad.link || ad.buttonUrl) && (
                    <Link href={ad.link || ad.buttonUrl} className="partner-spotlight-card__button">
                        {ad.buttonText || "Explore Property"}
                        <ArrowUpRight size={17} />
                    </Link>
                )}

                {!(ad.link || ad.buttonUrl) && ad.externalUrl && (
                    <a
                        href={ad.externalUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="partner-spotlight-card__button"
                    >
                        {ad.buttonText || "Learn More"}
                        <ExternalLink size={16} />
                    </a>
                )}
            </div>
        </article>
    );
}

function VideoAdvertisement({ ad }) {
    const videoId = getYouTubeVideoId(ad);

    if (!videoId) {
        return <ImageAdvertisement ad={ad} />;
    }

    return (
        <article className="partner-spotlight-card partner-spotlight-card--video">
            <div className="partner-spotlight-card__video-heading">
                <span className="partner-spotlight-card__video-label">
                    <Play size={12} fill="currentColor" />
                    PROJECT SHOWCASE
                </span>
            </div>

            <AdvertisementVideo ad={ad} videoId={videoId} />

            <div className="partner-spotlight-card__content">
                <h3>{ad.title || "Discover Properties in Pune"}</h3>

                {ad.description && <p>{ad.description}</p>}
            </div>

            <div className="partner-spotlight-card__video-footer">
                <span>Featured Showcase</span>

                <a
                    href={`https://www.youtube.com/watch?v=${encodeURIComponent(videoId)}`}
                    target="_blank"
                    rel="noopener noreferrer"
                >
                    Watch on YouTube
                    <ExternalLink size={13} />
                </a>
            </div>
        </article>
    );
}

function ContactAdvertisement() {
    const whatsappMessage = encodeURIComponent(
        "Hello Pune Property Investor, I would like to know more about your property listings and services in Pune."
    );

    return (
        <section className="partner-spotlight-contact">
            <div className="partner-spotlight-contact__icon">
                <MessageCircle size={24} />
            </div>

            <p className="partner-spotlight-contact__eyebrow">
                YOUR PROPERTY PARTNER
            </p>

            <h3>Looking for the Right Property in Pune?</h3>

            <p className="partner-spotlight-contact__description">
                Let our team help you explore property options that match your needs
                and budget.
            </p>

            <a
                href={`https://wa.me/${WHATSAPP_NUMBER}?text=${whatsappMessage}`}
                target="_blank"
                rel="noopener noreferrer"
                className="partner-spotlight-contact__button"
            >
                <span>Chat with Our Team</span>
                <ArrowUpRight size={18} />
            </a>

            <Link href="/#home-contact" className="partner-spotlight-contact__secondary">
                <Phone size={15} />
                Contact Us
            </Link>

            <div className="partner-spotlight-contact__footer">
                <MapPin size={14} />
                <span>Helping you find properties across Pune</span>
            </div>
        </section>
    );
}

export default function AdvertisementSidebar({ customAds }) {
    const published = usePublishedCms("homepage");
    const [fetchedAds, setFetchedAds] = useState([]);

    useEffect(() => {
        let isMounted = true;
        const loadAds = async () => {
            try {
                const res = await advertisementService.list();
                const list = Array.isArray(res) ? res : res?.data;
                if (isMounted && Array.isArray(list) && list.length > 0) {
                    setFetchedAds(list);
                }
            } catch (err) {
                console.error("Failed to load advertisements from DB:", err);
            }
        };
        loadAds();
        return () => {
            isMounted = false;
        };
    }, []);

    const resolvedAds = useMemo(() => {
        if (Array.isArray(customAds) && customAds.length > 0) return customAds;
        if (fetchedAds.length > 0) return fetchedAds;
        if (Array.isArray(published?.advertisements) && published.advertisements.length > 0) return published.advertisements;
        return [];
    }, [customAds, fetchedAds, published?.advertisements]);

    const visibleAds = useMemo(() => {
        return resolvedAds.filter(
            (ad) => ad.type !== "sell" && ad.visible !== false && ad.isActive !== false
        );
    }, [resolvedAds]);

    return (
        <aside className="partner-spotlight-sidebar">
            <div className="partner-spotlight-sidebar__heading">
                <span className="partner-spotlight-sidebar__eyebrow">
                    DISCOVER MORE
                </span>
                <h2>Featured Properties</h2>
                <p>Explore property opportunities in Pune.</p>
            </div>

            <div className="partner-spotlight-sidebar__cards">
                {visibleAds.map((ad, index) => {
                    const key = ad.id ?? `${ad.type || "ad"}-${index}`;

                    if (ad.type === "video" || getYouTubeVideoId(ad)) {
                        return <VideoAdvertisement key={key} ad={ad} />;
                    }

                    return <ImageAdvertisement key={key} ad={ad} />;
                })}
            </div>

            <ContactAdvertisement />
        </aside>
    );
}
