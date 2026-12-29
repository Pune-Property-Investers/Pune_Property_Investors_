"use client";

import { useEffect, useRef, useState } from "react";
import { Image as ImageIcon, ChevronLeft, ChevronRight } from "lucide-react";
import "./PropertyDetailsHero.css";

export default function PropertyDetailsHero({
    images, selectedBhkItem, selectedBhkIndex, title, galleryOpen, onOpen, onActiveImageChange,
}) {
    return (
        <MobileSlider
            heroImages={images}
            selectedBhkItem={selectedBhkItem}
            selectedBhkIndex={selectedBhkIndex}
            title={title}
            isGalleryModalOpen={galleryOpen}
            onOpen={onOpen}
            onActiveImageChange={onActiveImageChange}
        />
    );
}

function PortraitGallery({ images, primary, plan, title, galleryOpen, onOpen }) {
    const [failed, setFailed] = useState([]);
    const [activeIndex, setActiveIndex] = useState(0);
    const [isPaused, setIsPaused] = useState(false);

    const available = images.filter(src => !failed.includes(src));
    const count = available.length;

    // Sync active slide when selected floor plan or primary image changes
    useEffect(() => {
        if (count === 0) return;
        const preferred = [plan, primary].find(src => available.includes(src));
        if (preferred) {
            const idx = available.indexOf(preferred);
            if (idx >= 0) setActiveIndex(idx);
        } else if (activeIndex >= count) {
            setActiveIndex(0);
        }
    }, [plan, primary, count]);

    // Auto-slide continuously every 2.8s (pauses only when fullscreen gallery is open)
    useEffect(() => {
        if (count <= 1 || galleryOpen) return;
        const timer = setInterval(() => {
            setActiveIndex(prev => (prev + 1) % count);
        }, 2800);
        return () => clearInterval(timer);
    }, [count, galleryOpen]);

    const safeIndex = count > 0 ? activeIndex % count : 0;
    const goPrev = () => count > 1 && setActiveIndex(prev => (prev - 1 + count) % count);
    const goNext = () => count > 1 && setActiveIndex(prev => (prev + 1) % count);

    const cover = available[safeIndex];
    const left = count >= 3 ? available[(safeIndex - 1 + count) % count] : (count === 2 ? available[(safeIndex + 1) % count] : null);
    const right = count >= 3 ? available[(safeIndex + 1) % count] : null;
    const photos = [
        left ? { src: left, role: "left" } : null,
        cover ? { src: cover, role: "cover" } : null,
        right ? { src: right, role: "right" } : null,
    ].filter(Boolean);

    return (
        <div className="property-portraits-wrap">
            <div className="property-portraits" role="group" aria-label="Property photos">
                {photos.length === 0 && <span><ImageIcon aria-hidden="true" /> Photos coming soon</span>}

                {count > 1 && (
                    <button
                        type="button"
                        className="property-portraits__nav property-portraits__nav--prev"
                        onClick={goPrev}
                        aria-label="Previous photo"
                    >
                        <ChevronLeft size={18} strokeWidth={2.2} />
                    </button>
                )}

                {photos.map(({ src, role }) => {
                    const index = images.indexOf(src);
                    const isCover = role === "cover";
                    return (
                        <button
                            type="button"
                            key={`${role}-${src}`}
                            className={isCover ? "property-portraits__cover" : "property-portraits__side"}
                            onClick={() => {
                                if (isCover) {
                                    onOpen(index);
                                } else {
                                    const targetIdx = available.indexOf(src);
                                    if (targetIdx >= 0) setActiveIndex(targetIdx);
                                }
                            }}
                            aria-label={isCover ? `Open ${title} photo ${index + 1} of ${images.length}` : `Show ${title} photo ${index + 1}`}
                        >
                            <img
                                src={src}
                                alt={`${title} - ${src === plan ? "Floor plan" : `Photo ${index + 1}`}`}
                                fetchPriority={isCover ? "high" : "auto"}
                                style={src === plan ? { objectFit: "contain" } : undefined}
                                onError={() => setFailed(previous => [...previous, src])}
                            />
                        </button>
                    );
                })}

                {count > 1 && (
                    <button
                        type="button"
                        className="property-portraits__nav property-portraits__nav--next"
                        onClick={goNext}
                        aria-label="Next photo"
                    >
                        <ChevronRight size={18} strokeWidth={2.2} />
                    </button>
                )}
            </div>

            {count > 1 && (
                <div className="property-portraits__dots" aria-label="Slide indicators">
                    {available.map((src, idx) => (
                        <button
                            key={`dot-${src}-${idx}`}
                            type="button"
                            className={`property-portraits__dot ${idx === safeIndex ? "is-active" : ""}`}
                            onClick={() => setActiveIndex(idx)}
                            aria-label={`Go to photo ${idx + 1}`}
                            aria-current={idx === safeIndex ? "true" : undefined}
                        />
                    ))}
                </div>
            )}
        </div>
    );
}

function MobileSlider({ heroImages, selectedBhkItem, selectedBhkIndex, title, isGalleryModalOpen, onOpen, onActiveImageChange }) {
    const [heroSlideIndex, setHeroSlideIndex] = useState(0);
    const [isHeroInstant, setIsHeroInstant] = useState(false);
    const [isHeroPaused, setIsHeroPaused] = useState(false);
    const heroTouchStartX = useRef(null);

    useEffect(() => {
        if (selectedBhkIndex >= 0 && heroImages.length > 0) {
            const targetIdx = selectedBhkItem?.image
                ? heroImages.indexOf(selectedBhkItem.image)
                : selectedBhkIndex % heroImages.length;
            setHeroSlideIndex(targetIdx >= 0 ? targetIdx : 0);
        }
    }, [selectedBhkIndex, selectedBhkItem, heroImages]);

    useEffect(() => {
        if (heroImages.length <= 1 || isHeroPaused || isGalleryModalOpen) return;
        const timer = setInterval(() => {
            setIsHeroInstant(false);
            setHeroSlideIndex((prev) => (prev >= heroImages.length ? 1 : prev + 1));
        }, 2800);
        return () => clearInterval(timer);
    }, [heroImages.length, isHeroPaused, isGalleryModalOpen]);

    const safeHeroIndex = heroImages.length > 0 ? heroSlideIndex % heroImages.length : 0;
    const activeHeroSrc = heroImages[safeHeroIndex] || "";
    const trackImages = heroImages.length > 1 ? [...heroImages, heroImages[0]] : heroImages;

    useEffect(() => {
        if (typeof onActiveImageChange === "function" && activeHeroSrc) {
            onActiveImageChange(activeHeroSrc);
        }
    }, [activeHeroSrc, onActiveImageChange]);

    return (
        <div
            className="vtp-hero-viewport"
            onMouseEnter={() => setIsHeroPaused(true)}
            onMouseLeave={() => setIsHeroPaused(false)}
            onTouchStart={(e) => {
                heroTouchStartX.current = e.touches?.[0]?.clientX ?? null;
                setIsHeroPaused(true);
            }}
            onTouchEnd={(e) => {
                const startX = heroTouchStartX.current;
                const endX = e.changedTouches?.[0]?.clientX ?? null;
                if (startX !== null && endX !== null && heroImages.length > 1) {
                    const diff = startX - endX;
                    if (Math.abs(diff) > 35) {
                        setIsHeroInstant(false);
                        setHeroSlideIndex((prev) => {
                            const current = prev % heroImages.length;
                            return diff > 0
                                ? current + 1
                                : (current - 1 + heroImages.length) % heroImages.length;
                        });
                    }
                }
                heroTouchStartX.current = null;
                setIsHeroPaused(false);
            }}
        >
            <div
                className={`vtp-hero-slider-track ${isHeroInstant ? "vtp-hero-slider-track--instant" : ""}`}
                style={{ transform: `translate3d(-${heroSlideIndex * 100}%, 0, 0)` }}
                onTransitionEnd={() => {
                    if (heroImages.length > 1 && heroSlideIndex >= heroImages.length) {
                        setIsHeroInstant(true);
                        setHeroSlideIndex(0);
                        requestAnimationFrame(() => {
                            requestAnimationFrame(() => setIsHeroInstant(false));
                        });
                    }
                }}
            >
                {trackImages.map((imgSrc, imgIdx) => {
                    const targetIdx = imgIdx % heroImages.length;
                    return (
                        <div
                            className="vtp-hero-slide"
                            key={`${imgSrc}-${imgIdx}`}
                            role="button"
                            tabIndex={0}
                            aria-label={`Open ${title} photo ${targetIdx + 1} in gallery`}
                            onClick={() => onOpen(targetIdx)}
                            onKeyDown={(e) => {
                                if (e.key === "Enter" || e.key === " ") {
                                    e.preventDefault();
                                    onOpen(targetIdx);
                                }
                            }}
                        >
                            <img
                                src={imgSrc}
                                alt={`${title} - Photo ${targetIdx + 1}`}
                                className="vtp-hero-img"
                            />
                        </div>
                    );
                })}
            </div>

            {/* Small Photo Thumbnails Strip at Corner Count Position */}
            <div className="vtp-hero-thumbs-bar" aria-label="Property photos">
                {heroImages.map((imgSrc, imgIdx) => {
                    const isActiveThumb = imgIdx === safeHeroIndex;
                    return (
                        <button
                            key={`thumb-${imgSrc}-${imgIdx}`}
                            type="button"
                            className={`vtp-hero-thumb-btn ${isActiveThumb ? "vtp-hero-thumb-btn--active" : ""}`}
                            onClick={(e) => {
                                e.stopPropagation();
                                setHeroSlideIndex(imgIdx);
                            }}
                            aria-label={`Show photo ${imgIdx + 1}`}
                            aria-current={isActiveThumb ? "true" : undefined}
                        >
                            <img
                                src={imgSrc}
                                alt={`${title} thumbnail ${imgIdx + 1}`}
                                className="vtp-hero-thumb-img"
                            />
                        </button>
                    );
                })}
                <button
                    type="button"
                    className="vtp-hero-thumb-expand"
                    onClick={(e) => {
                        e.stopPropagation();
                        onOpen(safeHeroIndex);
                    }}
                    title="Open full gallery"
                    aria-label="Open full photo gallery"
                >
                    <ImageIcon size={13} />
                </button>
            </div>
        </div>
    );
}
