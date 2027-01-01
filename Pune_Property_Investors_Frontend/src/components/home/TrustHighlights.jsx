"use client";

import { useState, useEffect, useMemo, useRef, useCallback } from "react";
import { ShieldCheck, CirclePercent, Sparkles } from "lucide-react";
import { trustHighlightService } from "../../services/trustHighlight.service";
import { usePublicData } from "../../hooks/usePublicData";
import "./TrustHighlights.css";

const ICON_MAP = {
    ShieldCheck,
    CirclePercent,
    Sparkles,
};

const SLIDE_INTERVAL_MS = 3200;

function getAccentKey(id) {
    if (id === "trust" || id === "brokerage" || id === "price") return id;
    return "default";
}

export default function TrustHighlights({ previewData }) {
    const fetchedItems =
        usePublicData(
            trustHighlightService.list,
            Array.isArray(previewData?.items) ? null : "",
            "trust-highlights"
        ).data ?? [];

    const resolvedItems = useMemo(() => {
        const rawList = previewData?.items ?? fetchedItems;
        if (!Array.isArray(rawList)) return [];

        return rawList.map((item, idx) => {
            const iconName =
                item.iconName ||
                item.icon_name ||
                (typeof item.icon === "string" ? item.icon : null);
            const IconComponent =
                (iconName && ICON_MAP[iconName]) ||
                (typeof item.icon === "function" ? item.icon : null) ||
                ShieldCheck;

            const baseKey =
                item.highlightKey || item.highlight_key || item.id || `highlight-${idx}`;
            const fullTitle =
                item.title ||
                [item.line1, item.line2].filter(Boolean).join(" ") ||
                "";

            return {
                ...item,
                id: baseKey,
                accent: getAccentKey(baseKey),
                titleText: fullTitle,
                icon: IconComponent,
                desc: item.description || item.desc || "",
            };
        });
    }, [previewData?.items, fetchedItems]);

    const count = resolvedItems.length;
    const canLoop = count > 1;

    // Clone the first slide at the bottom for a seamless infinite vertical loop: 1 -> 2 -> 3 -> 1 -> 2 -> 3...
    const slides = useMemo(() => {
        if (!canLoop) return resolvedItems;
        return [...resolvedItems, { ...resolvedItems[0], __isClone: true, id: `${resolvedItems[0].id}-clone` }];
    }, [resolvedItems, canLoop]);

    const [activeIndex, setActiveIndex] = useState(0);
    const [isTransitioning, setIsTransitioning] = useState(true);
    const [isPaused, setIsPaused] = useState(false);
    const prefersReducedMotionRef = useRef(false);

    useEffect(() => {
        if (typeof window === "undefined" || !window.matchMedia) return;
        const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
        prefersReducedMotionRef.current = mq.matches;
        const onChange = (e) => {
            prefersReducedMotionRef.current = e.matches;
        };
        mq.addEventListener?.("change", onChange);
        return () => mq.removeEventListener?.("change", onChange);
    }, []);

    // Keep index in bounds when item count changes
    useEffect(() => {
        setIsTransitioning(false);
        setActiveIndex(0);
    }, [count]);

    // Re-enable CSS transition right after an instant clone-to-zero reset
    useEffect(() => {
        if (isTransitioning) return undefined;
        let raf1 = 0;
        let raf2 = 0;
        raf1 = requestAnimationFrame(() => {
            raf2 = requestAnimationFrame(() => {
                setIsTransitioning(true);
            });
        });
        return () => {
            cancelAnimationFrame(raf1);
            cancelAnimationFrame(raf2);
        };
    }, [isTransitioning]);

    // Auto-advance one item at a time in an infinite loop
    useEffect(() => {
        if (!canLoop || isPaused || prefersReducedMotionRef.current) return undefined;

        const timer = setInterval(() => {
            if (document.hidden) return;
            setIsTransitioning(true);
            setActiveIndex((prev) => (prev >= count ? 0 : prev + 1));
        }, SLIDE_INTERVAL_MS);

        return () => clearInterval(timer);
    }, [canLoop, isPaused, count]);

    const handleTransitionEnd = useCallback((e) => {
        if (!canLoop || e.target !== e.currentTarget || e.propertyName !== "transform") return;
        if (activeIndex >= count) {
            setIsTransitioning(false);
            setActiveIndex(0);
        }
    }, [canLoop, activeIndex, count]);

    if (count === 0) return null;

    const visualIndex = canLoop ? activeIndex % count : 0;
    const currentAccent = resolvedItems[visualIndex]?.accent || "default";

    return (
        <section
            className="trust-highlights"
            aria-label="Trust and Benefits"
            onMouseEnter={() => setIsPaused(true)}
            onMouseLeave={() => setIsPaused(false)}
            onTouchStart={() => setIsPaused(true)}
            onTouchEnd={() => setIsPaused(false)}
        >
            <div className={`trust-highlights__card trust-highlights__card--${currentAccent}`}>
                <div className="trust-highlights__viewport">
                    <div
                        className={`trust-highlights__track ${isTransitioning ? "is-animating" : ""}`}
                        style={{ transform: `translate3d(0, -${activeIndex * 100}%, 0)` }}
                        onTransitionEnd={handleTransitionEnd}
                    >
                        {slides.map((item, idx) => {
                            const IconComponent = item.icon;
                            const isHiddenClone = Boolean(item.__isClone);
                            return (
                                <div
                                    key={`${item.id}-${idx}`}
                                    className="trust-highlights__slide"
                                    aria-hidden={isHiddenClone}
                                >
                                    <div className="trust-highlights__content">
                                        <div className="trust-highlights__header">
                                            <span
                                                className={`trust-highlights__icon-box trust-highlights__icon-box--${item.accent}`}
                                            >
                                                <IconComponent size={20} strokeWidth={2.5} />
                                            </span>
                                            <h3
                                                className={`trust-highlights__title trust-highlights__title--${item.accent}`}
                                            >
                                                {item.titleText}
                                            </h3>
                                        </div>

                                        {item.desc && (
                                            <>
                                                <span
                                                    className="trust-highlights__separator"
                                                    aria-hidden="true"
                                                >
                                                    •
                                                </span>
                                                <p className="trust-highlights__desc">{item.desc}</p>
                                            </>
                                        )}
                                    </div>
                                </div>
                            );
                        })}
                    </div>
                </div>
            </div>
        </section>
    );
}
