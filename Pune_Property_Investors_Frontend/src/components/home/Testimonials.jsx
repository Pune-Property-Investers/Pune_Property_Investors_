"use client";

import { useEffect, useRef, useState, useMemo, useCallback } from "react";
import { createPortal } from "react-dom";
import { Star, Quote, ChevronLeft, ChevronRight, X } from "lucide-react";
import { testimonialService } from "../../services/testimonial.service";
import { contentService } from "../../services/content.service";
import HomeSectionHeader from "./HomeSectionHeader";
import "./Testimonials.css";

function normalizeTestimonial(t) {
    return {
        ...t,
        text: t?.text || t?.quote || t?.comment || "",
        role: t?.role || t?.designation || "Homebuyer",
        avatarUrl: t?.avatarUrl || t?.avatar_url || t?.photo || null,
    };
}

export default function Testimonials({ previewData, customTestimonials }) {
    const [cmsTestimonials, setCmsTestimonials] = useState([]);
    const [dbTestimonials, setDbTestimonials] = useState([]);
    const [isVisible, setIsVisible] = useState(false);
    const [selectedTestimonial, setSelectedTestimonial] = useState(null);
    const [canScrollLeft, setCanScrollLeft] = useState(false);
    const [canScrollRight, setCanScrollRight] = useState(false);
    const sectionRef = useRef(null);
    const trackRef = useRef(null);

    // Fetch live testimonials from Admin CMS (/content/testimonials) and MySQL testimonials table
    useEffect(() => {
        let isMounted = true;
        const fetchTestimonials = async () => {
            try {
                const cmsRes = await contentService.listTestimonials();
                const cmsList = Array.isArray(cmsRes) ? cmsRes : cmsRes?.data;
                if (isMounted && Array.isArray(cmsList) && cmsList.length > 0) {
                    setCmsTestimonials(cmsList);
                    return;
                }
            } catch (err) {
                console.error("Failed to load CMS testimonials:", err);
            }

            try {
                const res = await testimonialService.list();
                const list = Array.isArray(res) ? res : res?.data;
                if (isMounted && Array.isArray(list) && list.length > 0) {
                    setDbTestimonials(list);
                }
            } catch (err) {
                console.error("Failed to load testimonials from database:", err);
            }
        };

        fetchTestimonials();
        return () => {
            isMounted = false;
        };
    }, []);

    // Priority: customTestimonials (published CMS) > cmsTestimonials (/content/testimonials) > previewData.items > dbTestimonials (/testimonials)
    const items = useMemo(() => {
        if (Array.isArray(customTestimonials) && customTestimonials.length > 0) {
            const visible = customTestimonials
                .filter((t) => t.visible !== false)
                .map(normalizeTestimonial)
                .filter((t) => t.name || t.text);
            if (visible.length > 0) return visible;
        }
        if (cmsTestimonials.length > 0) {
            const visible = cmsTestimonials
                .filter((t) => t.visible !== false)
                .map(normalizeTestimonial)
                .filter((t) => t.name || t.text);
            if (visible.length > 0) return visible;
        }
        if (Array.isArray(previewData?.items) && previewData.items.length > 0) {
            const normalized = previewData.items
                .filter((t) => t.visible !== false)
                .map(normalizeTestimonial)
                .filter((t) => t.name || t.text);
            if (normalized.length > 0) return normalized;
        }
        if (dbTestimonials.length > 0) {
            const active = dbTestimonials
                .filter((t) => t.isActive !== false)
                .map(normalizeTestimonial)
                .filter((t) => t.name || t.text);
            if (active.length > 0) return active;
        }
        return [];
    }, [previewData?.items, customTestimonials, cmsTestimonials, dbTestimonials]);

    useEffect(() => {
        const section = sectionRef.current;
        if (!section) return;

        const rect = section.getBoundingClientRect();
        if (rect.top < window.innerHeight) {
            setIsVisible(true);
            return;
        }

        if (typeof IntersectionObserver === "undefined") {
            setIsVisible(true);
            return;
        }

        const observer = new IntersectionObserver(
            ([entry]) => {
                if (entry.isIntersecting) {
                    setIsVisible(true);
                    observer.disconnect();
                }
            },
            {
                threshold: 0,
            }
        );

        observer.observe(section);
        return () => {
            observer.disconnect();
        };
    }, [items.length]);

    const updateScrollButtons = useCallback(() => {
        const track = trackRef.current;
        if (!track) return;
        setCanScrollLeft(track.scrollLeft > 4);
        setCanScrollRight(track.scrollLeft + track.clientWidth < track.scrollWidth - 4);
    }, []);

    useEffect(() => {
        updateScrollButtons();
        window.addEventListener("resize", updateScrollButtons);
        return () => window.removeEventListener("resize", updateScrollButtons);
    }, [items.length, updateScrollButtons]);

    useEffect(() => {
        if (!selectedTestimonial) return undefined;
        const handleKeyDown = (e) => {
            if (e.key === "Escape") setSelectedTestimonial(null);
        };
        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, [selectedTestimonial]);

    const slideTrack = (direction) => {
        const track = trackRef.current;
        if (!track) return;
        const firstCard = track.querySelector(".testimonial-card");
        const step = firstCard ? firstCard.offsetWidth + 20 : track.clientWidth * 0.8;
        track.scrollBy({
            left: direction * step,
            behavior: "smooth",
        });
    };

    return (
        <section
            className={`testimonials ${isVisible ? "testimonials--visible" : ""}`}
            id="testimonials"
            ref={sectionRef}
        >
            <div className="testimonials__container">
                {/* SECTION HEADING (Matches Curated Showcase Style) */}
                <HomeSectionHeader
                    eyebrow={previewData?.eyebrow ?? "CLIENT EXPERIENCES"}
                    heading={previewData?.heading ?? "What Our Customers Say"}
                    subtitle={
                        previewData?.subtitle ??
                        "Every property journey is different. Hear from verified homebuyers and investors about their experiences with Pune Property Investors."
                    }
                />

                {/* TESTIMONIAL SINGLE-LINE SLIDER */}
                <div className="testimonials__slider-wrap">
                    {canScrollLeft && (
                        <button
                            type="button"
                            className="testimonials__nav-btn testimonials__nav-btn--prev"
                            onClick={() => slideTrack(-1)}
                            aria-label="Previous reviews"
                        >
                            <ChevronLeft size={20} />
                        </button>
                    )}

                    <div
                        className="testimonials__grid"
                        ref={trackRef}
                        onScroll={updateScrollButtons}
                    >
                        {items.map((testimonial, index) => {
                            const isLong = (testimonial.text || "").length > 160;
                            return (
                                <article
                                    className="testimonial-card testimonials-animate"
                                    key={testimonial.id || index}
                                    style={{ "--card-index": Math.min(index + 1, 6) }}
                                >
                                    <Quote
                                        className="testimonial-card__quote"
                                        size={32}
                                        aria-hidden="true"
                                    />

                                    {/* STAR RATING */}
                                    <div
                                        className="testimonial-card__rating"
                                        aria-label={`${testimonial.rating || 5} out of 5 stars`}
                                        role="img"
                                    >
                                        {Array.from(
                                            { length: Number(testimonial.rating || 5) },
                                            (_, starIndex) => (
                                                <Star
                                                    key={starIndex}
                                                    size={17}
                                                    fill="currentColor"
                                                    aria-hidden="true"
                                                />
                                            )
                                        )}
                                    </div>

                                    {/* TESTIMONIAL TEXT */}
                                    <p className="testimonial-card__text">
                                        &ldquo;{testimonial.text}&rdquo;
                                    </p>

                                    {isLong && (
                                        <button
                                            type="button"
                                            className="testimonial-card__more-btn"
                                            onClick={() => setSelectedTestimonial(testimonial)}
                                        >
                                            Show more
                                        </button>
                                    )}

                                    {/* CUSTOMER DETAILS */}
                                    <div className="testimonial-card__author">
                                        {testimonial.avatarUrl ? (
                                            <img
                                                src={testimonial.avatarUrl}
                                                alt={testimonial.name}
                                                className="testimonial-card__avatar-img"
                                                style={{
                                                    width: 44,
                                                    height: 44,
                                                    borderRadius: "50%",
                                                    objectFit: "cover",
                                                }}
                                                onError={(e) => {
                                                    e.currentTarget.style.display = "none";
                                                }}
                                            />
                                        ) : (
                                            <div
                                                className="testimonial-card__avatar"
                                                aria-hidden="true"
                                            >
                                                {testimonial.name
                                                    ?.charAt(0)
                                                    ?.toUpperCase() || "C"}
                                            </div>
                                        )}

                                        <div>
                                            <h3>{testimonial.name}</h3>

                                            <span>
                                                {testimonial.role}
                                                {testimonial.location ? `, ${testimonial.location}` : ""}
                                            </span>
                                        </div>
                                    </div>
                                </article>
                            );
                        })}
                    </div>

                    {canScrollRight && (
                        <button
                            type="button"
                            className="testimonials__nav-btn testimonials__nav-btn--next"
                            onClick={() => slideTrack(1)}
                            aria-label="Next reviews"
                        >
                            <ChevronRight size={20} />
                        </button>
                    )}
                </div>
            </div>

            {/* FULL REVIEW POPUP MODAL */}
            {selectedTestimonial &&
                typeof document !== "undefined" &&
                createPortal(
                    <div
                        className="testimonial-modal-backdrop"
                        onClick={() => setSelectedTestimonial(null)}
                        role="dialog"
                        aria-modal="true"
                        aria-label={`Review by ${selectedTestimonial.name}`}
                    >
                        <div
                            className="testimonial-modal"
                            onClick={(e) => e.stopPropagation()}
                        >
                            <button
                                type="button"
                                className="testimonial-modal__close"
                                onClick={() => setSelectedTestimonial(null)}
                                aria-label="Close review popup"
                            >
                                <X size={20} />
                            </button>

                            <Quote
                                className="testimonial-card__quote"
                                size={34}
                                aria-hidden="true"
                            />

                            <div
                                className="testimonial-card__rating"
                                aria-label={`${selectedTestimonial.rating || 5} out of 5 stars`}
                                role="img"
                            >
                                {Array.from(
                                    { length: Number(selectedTestimonial.rating || 5) },
                                    (_, starIndex) => (
                                        <Star
                                            key={starIndex}
                                            size={18}
                                            fill="currentColor"
                                            aria-hidden="true"
                                        />
                                    )
                                )}
                            </div>

                            <p className="testimonial-modal__text">
                                &ldquo;{selectedTestimonial.text}&rdquo;
                            </p>

                            <div className="testimonial-card__author">
                                {selectedTestimonial.avatarUrl ? (
                                    <img
                                        src={selectedTestimonial.avatarUrl}
                                        alt={selectedTestimonial.name}
                                        className="testimonial-card__avatar-img"
                                        style={{
                                            width: 44,
                                            height: 44,
                                            borderRadius: "50%",
                                            objectFit: "cover",
                                        }}
                                        onError={(e) => {
                                            e.currentTarget.style.display = "none";
                                        }}
                                    />
                                ) : (
                                    <div
                                        className="testimonial-card__avatar"
                                        aria-hidden="true"
                                    >
                                        {selectedTestimonial.name
                                            ?.charAt(0)
                                            ?.toUpperCase() || "C"}
                                    </div>
                                )}

                                <div>
                                    <h3>{selectedTestimonial.name}</h3>
                                    <span>
                                        {selectedTestimonial.role}
                                        {selectedTestimonial.location
                                            ? `, ${selectedTestimonial.location}`
                                            : ""}
                                    </span>
                                </div>
                            </div>
                        </div>
                    </div>,
                    document.body
                )}
        </section>
    );
}
