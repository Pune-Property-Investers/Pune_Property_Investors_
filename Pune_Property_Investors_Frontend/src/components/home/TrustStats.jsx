"use client";

import { useEffect, useRef, useState, useMemo } from "react";
import {
    Users,
    UserRoundCheck,
    CarFront,
    Building2,
    CirclePercent,
    Sparkles,
    ShieldCheck,
} from "lucide-react";
import { trustStatService } from "../../services/trustStat.service";
import HomeSectionHeader from "./HomeSectionHeader";
import "./TrustStats.css";

const ICON_MAP = {
    Users,
    UserRoundCheck,
    CarFront,
    Building2,
    CirclePercent,
    Sparkles,
    ShieldCheck,
};

import { usePublicData } from "../../hooks/usePublicData";

function AnimatedNumber({ target, suffix, started }) {
    const [count, setCount] = useState(0);

    useEffect(() => {
        if (!started) return;

        const duration = 2000;
        let frameId;
        let startTime;

        const animate = (timestamp) => {
            if (startTime === undefined) startTime = timestamp;

            const progress = Math.min((timestamp - startTime) / duration, 1);
            // Ease out cubic for satisfying counter effect
            const eased = 1 - Math.pow(1 - progress, 3);
            const value = Math.round(target * eased);

            setCount(value);

            if (progress < 1) {
                frameId = requestAnimationFrame(animate);
            } else {
                setCount(target);
            }
        };

        frameId = requestAnimationFrame(animate);

        return () => cancelAnimationFrame(frameId);
    }, [started, target]);

    return (
        <>
            {count.toLocaleString("en-IN")}
            {suffix}
        </>
    );
}

function SpeedometerDottedRing({ active = false, id = 0 }) {
    const maskId = `speedo-dots-mask-${id}`;
    return (
        <svg
            className="trust-stats__speedo-dots"
            viewBox="0 0 100 100"
            aria-hidden="true"
        >
            <defs>
                <mask id={maskId}>
                    <circle
                        cx="50"
                        cy="50"
                        r="42"
                        fill="none"
                        stroke="#ffffff"
                        strokeWidth="8"
                        strokeLinecap="round"
                        strokeDasharray="264"
                        className={`trust-stats__speedo-sweep ${active ? "is-active" : ""}`}
                    />
                </mask>
            </defs>

            {/* Base faint gold dotted ring */}
            <circle
                cx="50"
                cy="50"
                r="42"
                fill="none"
                stroke="#efe8dc"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeDasharray="0.1 5.5"
            />

            {/* Active gold dots that sweep in like a speedometer accelerating */}
            <circle
                cx="50"
                cy="50"
                r="42"
                fill="none"
                stroke="#C9A961"
                strokeWidth="2.5"
                strokeLinecap="round"
                strokeDasharray="0.1 5.5"
                mask={`url(#${maskId})`}
                className="trust-stats__speedo-active-dots"
            />
        </svg>
    );
}

export default function TrustStats({ previewData }) {
    const fetchedStats = usePublicData(trustStatService.list, Array.isArray(previewData?.stats) ? null : "", "trust-stats").data ?? [];
    const sectionRef = useRef(null);
    const [started, setStarted] = useState(false);
    const activeStats = useMemo(() => {
        const rawList = previewData?.stats ?? fetchedStats;

        return rawList.filter(s => s.isActive !== false && String(s.targetValue ?? s.target ?? "").trim()
            && Number.isFinite(Number(s.targetValue ?? s.target))).map((s) => {
            const iconName = s.iconName || s.icon_name || (typeof s.icon === "string" ? s.icon : null);
            const ResolvedIcon =
                (iconName && ICON_MAP[iconName]) ||
                (typeof s.icon === "function" ? s.icon : null) ||
                Users;

            return {
                ...s,
                target: Number(s.targetValue ?? s.target),
                suffix: s.suffix ?? "",
                icon: ResolvedIcon,
            };
        });
    }, [previewData?.stats, fetchedStats]);

    useEffect(() => {
        const section = sectionRef.current;
        if (!section || started) return;

        const triggerAnimation = () => {
            if (section) {
                const rect = section.getBoundingClientRect();
                if (rect.top < window.innerHeight && rect.bottom > 0) {
                    setStarted(true);
                }
            }
        };

        // Check immediately on mount in case section is already in or near viewport
        triggerAnimation();

        const observer = new IntersectionObserver(
            ([entry]) => {
                if (entry.isIntersecting) {
                    setStarted(true);
                    observer.disconnect();
                }
            },
            { threshold: 0.02, rootMargin: "60px 0px" }
        );

        observer.observe(section);
        window.addEventListener("scroll", triggerAnimation, { passive: true });

        return () => {
            observer.disconnect();
            window.removeEventListener("scroll", triggerAnimation);
        };
    }, [started, activeStats.length]);

    if (!activeStats.length) return null;

    return (
        <section
            ref={sectionRef}
            className={`trust-stats ${started ? "trust-stats--visible" : ""}`}
            aria-label="Our achievements"
        >
            <div className="trust-stats__inner">
                <HomeSectionHeader
                    eyebrow={previewData?.eyebrow || "OUR ACHIEVEMENTS"}
                    heading={previewData?.heading || "Numbers That Define Our Commitment"}
                />

                <div className="trust-stats__grid">
                    {activeStats.map((stat, index) => {
                        const Icon = stat.icon;

                        return (
                            <article
                                className="trust-stats__card"
                                key={stat.id || stat.statKey || stat.label || index}
                                style={{ "--stat-index": index }}
                            >
                                <div className="trust-stats__icon-ring">
                                    <SpeedometerDottedRing active={started} id={index} />
                                    <div className="trust-stats__icon">
                                        <Icon
                                            size={26}
                                            strokeWidth={1.8}
                                            aria-hidden="true"
                                        />
                                    </div>
                                    <span className="trust-stats__number-badge">
                                        {String(index + 1).padStart(2, "0")}
                                    </span>
                                </div>

                                <h3 className="trust-stats__value">
                                    <AnimatedNumber
                                        target={stat.target}
                                        suffix={stat.suffix}
                                        started={started}
                                    />
                                </h3>

                                <p className="trust-stats__label">
                                    {stat.label}
                                </p>

                                <span className="trust-stats__accent" />
                            </article>
                        );
                    })}
                </div>
            </div>
        </section>
    );
}
