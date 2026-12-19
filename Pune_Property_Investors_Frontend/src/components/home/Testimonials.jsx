"use client";

import { useEffect, useRef, useState, useMemo } from "react";
import { Star, Quote } from "lucide-react";
import { testimonialService } from "../../services/testimonial.service";
import HomeSectionHeader from "./HomeSectionHeader";
import "./Testimonials.css";

const DEFAULT_TESTIMONIALS = [
    {
        id: "default-1",
        name: "Vikram Malhotra",
        role: "First-time Homebuyer",
        location: "Kharadi, Pune",
        rating: 5,
        text: "PPI helped us secure our dream 3 BHK in Kharadi with zero brokerage and guided us through transparent builder negotiations. Truly exceptional service.",
        avatarUrl: "https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?w=150&auto=format&fit=crop&q=80",
    },
    {
        id: "default-2",
        name: "Dr. Ananya Deshmukh",
        role: "Luxury Villa Buyer",
        location: "Baner, Pune",
        rating: 5,
        text: "Their in-depth knowledge of Baner-Balewadi developments and swift loan coordination made the whole buying journey completely stress-free.",
        avatarUrl: "https://images.unsplash.com/photo-1534528741775-53994a69daeb?w=150&auto=format&fit=crop&q=80",
    },
    {
        id: "default-3",
        name: "Rajesh & Sunita Kulkarni",
        role: "NRI Property Investor",
        location: "Hinjewadi, Pune",
        rating: 5,
        text: "Investing from Dubai was seamless. The PPI team arranged live video walkthroughs, verified RERA documentation, and provided accurate rental yield projections.",
        avatarUrl: "https://images.unsplash.com/photo-1500648767791-00dcc994a43e?w=150&auto=format&fit=crop&q=80",
    },
    {
        id: "default-4",
        name: "Amitesh Sengupta",
        role: "Tech Entrepreneur",
        location: "Wakad, Pune",
        rating: 5,
        text: "Honest advisory without sales pressure. Got pre-launch pricing and complete assistance right up to registration day.",
        avatarUrl: "https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?w=150&auto=format&fit=crop&q=80",
    },
];

function normalizeTestimonial(t) {
    return {
        ...t,
        text: t?.text || t?.quote || t?.comment || "",
        role: t?.role || t?.designation || "Homebuyer",
        avatarUrl: t?.avatarUrl || t?.avatar_url || t?.photo || null,
    };
}

export default function Testimonials({ previewData, customTestimonials }) {
    const [dbTestimonials, setDbTestimonials] = useState([]);
    const [isVisible, setIsVisible] = useState(false);
    const sectionRef = useRef(null);

    // Fetch live testimonials from MySQL database
    useEffect(() => {
        let isMounted = true;
        const fetchTestimonials = async () => {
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

    // Priority: previewData.items > customTestimonials > dbTestimonials > DEFAULT_TESTIMONIALS
    const items = useMemo(() => {
        if (Array.isArray(previewData?.items) && previewData.items.length > 0) {
            const normalized = previewData.items.map(normalizeTestimonial).filter((t) => t.name || t.text);
            if (normalized.length > 0) return normalized;
        }
        if (Array.isArray(customTestimonials) && customTestimonials.length > 0) {
            const visible = customTestimonials
                .filter((t) => t.visible !== false)
                .map(normalizeTestimonial)
                .filter((t) => t.name || t.text);
            if (visible.length > 0) return visible;
        }
        if (dbTestimonials.length > 0) {
            const active = dbTestimonials
                .filter((t) => t.isActive !== false)
                .map(normalizeTestimonial)
                .filter((t) => t.name || t.text);
            if (active.length > 0) return active;
        }
        return DEFAULT_TESTIMONIALS;
    }, [previewData?.items, customTestimonials, dbTestimonials]);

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

                {/* TESTIMONIAL CARDS */}
                <div className="testimonials__grid">
                    {items.map((testimonial, index) => (
                        <article
                            className="testimonial-card testimonials-animate"
                            key={testimonial.id || index}
                            style={{ "--card-index": index + 3 }}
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
                                "{testimonial.text}"
                            </p>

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
                    ))}
                </div>
            </div>
        </section>
    );
}
