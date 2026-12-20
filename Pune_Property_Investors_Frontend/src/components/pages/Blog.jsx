"use client";

import { useState, useEffect, useMemo } from "react";
import {
    MapPin,
    ChevronRight,
    ChevronLeft,
    Sparkles,
    Send,
    CheckCircle2,
} from "lucide-react";
import {
    FaXTwitter,
    FaPinterestP,
    FaFacebookF,
    FaLinkedinIn,
    FaWhatsapp,
} from "react-icons/fa6";
import Header from "../layouts/Header";
import Footer from "../layouts/Footer";
import { contentService } from "../../services/content.service";
import { articleService } from "../../services/article.service";
import { resolveAssetUrl } from "../admin/content/ImageUploader";
import "./Blog.css";

const DEFAULT_HEADER_SLIDES = [
    {
        id: "luxury-rebound-high-end-homes",
        title: "Luxury Rebound: High-End Homes Back in Vogue?",
        estateName: "The Grand Reserve",
        estateLocation: "2715 Ash Dr. San Jose, South Dakota 83475",
        heroImage:
            "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?auto=format&fit=crop&w=2000&q=85",
    },
    {
        id: "pune-expensive-penthouses",
        title: "Inside Pune's Most Exclusive Penthouses: Architecture & Value",
        estateName: "Trump Towers & Presidential Suites",
        estateLocation: "Kalyani Nagar, Pune 411006",
        heroImage:
            "https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=2000&q=85",
    },
    {
        id: "rental-boom-infrastructure",
        title: "Rental Boom & Infrastructure Corridors: Kharadi to Baner",
        estateName: "The Riverside Promenade",
        estateLocation: "Riverside Kharadi, Pune 411014",
        heroImage:
            "https://images.unsplash.com/photo-1580587771525-78b9dba3b914?auto=format&fit=crop&w=2000&q=85",
    },
    {
        id: "biophilic-sanctuary-living",
        title: "Biophilic Sanctuary Living: The Rise of Modern Garden Estates",
        estateName: "Panchshil One North",
        estateLocation: "Hadapsar South, Pune 411028",
        heroImage:
            "https://images.unsplash.com/photo-1613977257363-707ba9348227?auto=format&fit=crop&w=2000&q=85",
    },
];

export default function Blog() {
    const [customSlides, setCustomSlides] = useState([]);
    const [customHeroBg, setCustomHeroBg] = useState("");
    const [dbArticles, setDbArticles] = useState([]);
    const [selectedArticleId, setSelectedArticleId] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        let isMounted = true;
        Promise.allSettled([
            contentService.listInsightsSlides(),
            articleService.list(),
            contentService.getPageBackgrounds(),
        ])
            .then(([slidesRes, articlesRes, bgRes]) => {
                if (!isMounted) return;
                if (bgRes.status === "fulfilled") {
                    const bgData = bgRes.value?.data || bgRes.value;
                    if (bgData?.insights) setCustomHeroBg(resolveAssetUrl(bgData.insights));
                }
                if (slidesRes.status === "fulfilled") {
                    const list = Array.isArray(slidesRes.value) ? slidesRes.value : slidesRes.value?.data;
                    if (Array.isArray(list)) {
                        setCustomSlides(list.filter((s) => s.visible !== false && (s.heroImage || s.title)));
                    }
                }
                if (articlesRes.status === "fulfilled") {
                    const list = Array.isArray(articlesRes.value) ? articlesRes.value : articlesRes.value?.data;
                    if (Array.isArray(list)) {
                        const published = list.filter((a) => a.status !== "Draft");
                        setDbArticles(published);
                        if (published.length > 0) {
                            setSelectedArticleId(published[0].id || published[0].slug);
                        }
                    }
                }
            })
            .finally(() => {
                if (isMounted) setLoading(false);
            });

        return () => {
            isMounted = false;
        };
    }, []);

    const activeSlides = useMemo(() => {
        const source = customSlides.length > 0 ? customSlides : DEFAULT_HEADER_SLIDES;
        return source.map((s, idx) => ({
            ...s,
            id: s.id || `custom-slide-${idx}`,
            title: s.title || "Pune Real Estate Insights",
            estateName: s.estateName || "",
            estateLocation: s.estateLocation || "",
            heroImage: customHeroBg || resolveAssetUrl(s.heroImage),
            inlineImage: resolveAssetUrl(s.inlineImage || s.heroImage),
        }));
    }, [customSlides, customHeroBg]);

    const [currentSlideIndex, setCurrentSlideIndex] = useState(0);
    const [isPaused, setIsPaused] = useState(false);

    useEffect(() => {
        if (currentSlideIndex >= activeSlides.length) {
            setCurrentSlideIndex(0);
        }
    }, [activeSlides.length, currentSlideIndex]);

    const currentSlide = activeSlides[currentSlideIndex] || null;

    const nextSlide = () => {
        if (activeSlides.length === 0) return;
        setCurrentSlideIndex((prev) => (prev + 1) % activeSlides.length);
    };

    const prevSlide = () => {
        if (activeSlides.length === 0) return;
        setCurrentSlideIndex(
            (prev) => (prev - 1 + activeSlides.length) % activeSlides.length
        );
    };

    const categories = useMemo(() => {
        const set = new Set(dbArticles.map((a) => a.category).filter(Boolean));
        return ["All", ...Array.from(set)];
    }, [dbArticles]);

    const [selectedCategory, setSelectedCategory] = useState("All");
    const [emailInput, setEmailInput] = useState("");
    const [subscribed, setSubscribed] = useState(false);
    const [showLearnMoreModal, setShowLearnMoreModal] = useState(false);

    useEffect(() => {
        if (isPaused || showLearnMoreModal || activeSlides.length <= 1) return;
        if (typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches) {
            return;
        }
        const timer = setInterval(() => {
            setCurrentSlideIndex((prev) => (prev + 1) % activeSlides.length);
        }, 3500);
        return () => clearInterval(timer);
    }, [isPaused, showLearnMoreModal, currentSlideIndex, activeSlides.length]);

    const selectedArticle = useMemo(() => {
        if (dbArticles.length === 0) return null;
        return (
            dbArticles.find((a) => (a.id || a.slug) === selectedArticleId) ||
            dbArticles[0]
        );
    }, [dbArticles, selectedArticleId]);

    const filteredArticles = useMemo(() => {
        if (selectedCategory === "All") return dbArticles;
        return dbArticles.filter((a) => a.category === selectedCategory);
    }, [dbArticles, selectedCategory]);

    const featuredArticle = dbArticles[0] || null;

    const handleSelectArticle = (article) => {
        setSelectedArticleId(article.id || article.slug);
        if (typeof window !== "undefined") {
            const readerEl = document.getElementById("insights-article-reader");
            if (readerEl) {
                readerEl.scrollIntoView({ behavior: "smooth", block: "start" });
            }
        }
    };

    const handleNewsletterSubmit = (e) => {
        e.preventDefault();
        if (emailInput.trim()) {
            setSubscribed(true);
            setTimeout(() => {
                setEmailInput("");
            }, 3000);
        }
    };

    const handleShare = (platform) => {
        const url = typeof window !== "undefined" ? window.location.href : "https://punepropertyinvestors.com/insights";
        const title = encodeURIComponent(selectedArticle?.title || currentSlide?.title || "Pune Property Investors Insights");

        switch (platform) {
            case "twitter":
                window.open(`https://twitter.com/intent/tweet?text=${title}&url=${encodeURIComponent(url)}`, "_blank");
                break;
            case "facebook":
                window.open(`https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`, "_blank");
                break;
            case "linkedin":
                window.open(`https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`, "_blank");
                break;
            case "pinterest":
                window.open(`https://pinterest.com/pin/create/button/?url=${encodeURIComponent(url)}&description=${title}`, "_blank");
                break;
            case "whatsapp":
                window.open(`https://api.whatsapp.com/send?text=${title}%20${encodeURIComponent(url)}`, "_blank");
                break;
            default:
                break;
        }
    };

    return (
        <div className="dream-blog-page">
            <Header />

            <main className="dream-blog-main">
                {/* 1. HEADER SLIDESHOW (Managed from Admin -> Insights Edits -> Header Slideshow) */}
                {activeSlides.length > 0 && currentSlide && (
                    <section className="dream-hero-section">
                        <div className="dream-hero-media">
                            {activeSlides.map((slide, idx) => (
                                <div
                                    key={slide.id}
                                    className={`dream-hero-slide ${idx === currentSlideIndex ? "active" : ""}`}
                                >
                                    <img
                                        src={slide.heroImage}
                                        alt={slide.title}
                                        className="dream-hero-bg-img"
                                    />
                                </div>
                            ))}
                            <div className="dream-hero-overlay" />

                            {activeSlides.length > 1 && (
                                <>
                                    <button
                                        type="button"
                                        className="dream-slide-nav-btn dream-slide-nav-btn--prev"
                                        onClick={prevSlide}
                                        onMouseEnter={() => setIsPaused(true)}
                                        onMouseLeave={() => setIsPaused(false)}
                                        aria-label="Previous slide"
                                    >
                                        <ChevronLeft size={22} />
                                    </button>
                                    <button
                                        type="button"
                                        className="dream-slide-nav-btn dream-slide-nav-btn--next"
                                        onClick={nextSlide}
                                        onMouseEnter={() => setIsPaused(true)}
                                        onMouseLeave={() => setIsPaused(false)}
                                        aria-label="Next slide"
                                    >
                                        <ChevronRight size={22} />
                                    </button>
                                </>
                            )}
                        </div>

                        <div className="dream-hero-inner">
                            <div className="dream-hero-top-row">
                                {(currentSlide.estateName || currentSlide.estateLocation) && (
                                    <div className="dream-estate-badge-pill">
                                        <div className="dream-badge-icon-wrap">
                                            <MapPin size={18} className="dream-badge-pin" />
                                        </div>
                                        <div className="dream-badge-text-col">
                                            {currentSlide.estateName && (
                                                <span className="dream-badge-name">
                                                    {currentSlide.estateName}
                                                </span>
                                            )}
                                            {currentSlide.estateLocation && (
                                                <span className="dream-badge-address">
                                                    {currentSlide.estateLocation}
                                                </span>
                                            )}
                                        </div>
                                        <button
                                            type="button"
                                            className="dream-badge-action-btn"
                                            onClick={() => setShowLearnMoreModal(true)}
                                        >
                                            Learn More
                                        </button>
                                    </div>
                                )}
                            </div>

                            <div className="dream-hero-bottom-row">
                                <div className="dream-hero-title-group">
                                    <h1 className="dream-hero-title">
                                        {currentSlide.title}
                                    </h1>

                                    {activeSlides.length > 1 && (
                                        <div className="dream-slides-progress-strip">
                                            {activeSlides.map((_, idx) => (
                                                <button
                                                    key={idx}
                                                    type="button"
                                                    className={`dream-slide-dot ${idx === currentSlideIndex ? "active" : ""}`}
                                                    onClick={() => setCurrentSlideIndex(idx)}
                                                    aria-label={`Go to slide ${idx + 1}`}
                                                />
                                            ))}
                                            <span className="dream-slide-counter">
                                                {String(currentSlideIndex + 1).padStart(2, "0")} / {String(activeSlides.length).padStart(2, "0")}
                                            </span>
                                        </div>
                                    )}
                                </div>
                            </div>
                        </div>
                    </section>
                )}

                {/* 2. INSIGHTS CONTENT (Managed from Admin -> Insights Edits -> Insights Articles) */}
                <div className="dream-content-container" id="insights-article-reader">
                    {!loading && dbArticles.length === 0 ? (
                        <div style={{ textAlign: "center", padding: "64px 20px", color: "#64748b" }}>
                            <h2 style={{ fontFamily: "var(--font-serif)", color: "#0f172a", marginBottom: 8 }}>
                                Insights Coming Soon
                            </h2>
                            <p style={{ margin: 0, fontSize: 15 }}>
                                Published market insights and articles from the admin panel will appear here.
                            </p>
                        </div>
                    ) : (
                        <div className="dream-master-layout">
                            {/* LEFT COLUMN: Share + Newsletter + Active Article Reader */}
                            <div className="dream-left-column">
                                <aside className="dream-left-rail">
                                    <div className="dream-share-box">
                                        <span className="dream-share-label">Share Article</span>
                                        <div className="dream-share-icons">
                                            <button
                                                type="button"
                                                className="dream-social-btn"
                                                aria-label="Share on X"
                                                onClick={() => handleShare("twitter")}
                                            >
                                                <FaXTwitter size={14} />
                                            </button>
                                            <button
                                                type="button"
                                                className="dream-social-btn"
                                                aria-label="Share on Pinterest"
                                                onClick={() => handleShare("pinterest")}
                                            >
                                                <FaPinterestP size={14} />
                                            </button>
                                            <button
                                                type="button"
                                                className="dream-social-btn"
                                                aria-label="Share on Facebook"
                                                onClick={() => handleShare("facebook")}
                                            >
                                                <FaFacebookF size={14} />
                                            </button>
                                            <button
                                                type="button"
                                                className="dream-social-btn"
                                                aria-label="Share on LinkedIn"
                                                onClick={() => handleShare("linkedin")}
                                            >
                                                <FaLinkedinIn size={14} />
                                            </button>
                                        </div>
                                    </div>

                                    <div className="dream-newsletter-box">
                                        <h4 className="dream-newsletter-title">
                                            Subscribe to Our Newsletter
                                        </h4>
                                        <p className="dream-newsletter-sub">
                                            Get the latest news and updates delivered straight to your inbox.
                                        </p>

                                        {subscribed ? (
                                            <div className="dream-newsletter-success">
                                                <CheckCircle2 size={18} />
                                                <span>Thank you for subscribing!</span>
                                            </div>
                                        ) : (
                                            <form onSubmit={handleNewsletterSubmit} className="dream-newsletter-form">
                                                <input
                                                    type="email"
                                                    required
                                                    placeholder="Enter Your Email"
                                                    value={emailInput}
                                                    onChange={(e) => setEmailInput(e.target.value)}
                                                    className="dream-newsletter-input"
                                                />
                                                <button type="submit" className="dream-newsletter-btn">
                                                    <Send size={14} /> Subscribe
                                                </button>
                                            </form>
                                        )}
                                    </div>
                                </aside>

                                {selectedArticle && (
                                    <article className="dream-article-body">
                                        <section className="dream-article-section">
                                            <div style={{ fontSize: 13, color: "#64748b", marginBottom: 10 }}>
                                                {selectedArticle.category && <span>{selectedArticle.category}</span>}
                                                {selectedArticle.publishDate && <span> · {selectedArticle.publishDate}</span>}
                                                {selectedArticle.author && <span> · {selectedArticle.author}</span>}
                                            </div>
                                            <h2 className="dream-article-h2">{selectedArticle.title}</h2>
                                            {selectedArticle.image && (
                                                <div className="dream-inline-media-wrap" style={{ marginBottom: 20 }}>
                                                    <img
                                                        src={resolveAssetUrl(selectedArticle.image)}
                                                        alt={selectedArticle.title}
                                                        className="dream-inline-img"
                                                    />
                                                </div>
                                            )}
                                            <div
                                                className="dream-article-p"
                                                dangerouslySetInnerHTML={{
                                                    __html: selectedArticle.content || selectedArticle.excerpt || "",
                                                }}
                                            />
                                        </section>
                                    </article>
                                )}
                            </div>

                            {/* RIGHT COLUMN: Highlights + Published Insights */}
                            <div className="dream-right-column">
                                {featuredArticle && (
                                    <section className="dream-highlights-section">
                                        <h3 className="dream-col-heading">Featured Insight</h3>
                                        <div
                                            className="dream-hero-card"
                                            onClick={() => handleSelectArticle(featuredArticle)}
                                        >
                                            {featuredArticle.image && (
                                                <img
                                                    src={resolveAssetUrl(featuredArticle.image)}
                                                    alt={featuredArticle.title}
                                                    className="dream-hero-card-img"
                                                />
                                            )}
                                            <div className="dream-hero-card-overlay">
                                                <h4 className="dream-hero-card-title">
                                                    {featuredArticle.title}
                                                </h4>
                                                {featuredArticle.excerpt && (
                                                    <p className="dream-hero-card-sub">
                                                        {featuredArticle.excerpt}
                                                    </p>
                                                )}
                                                <div className="dream-hero-card-meta">
                                                    <span>{featuredArticle.publishDate || "Recent"}</span>
                                                    {featuredArticle.category && (
                                                        <>
                                                            <span>·</span>
                                                            <span>{featuredArticle.category}</span>
                                                        </>
                                                    )}
                                                </div>
                                            </div>
                                        </div>
                                    </section>
                                )}

                                {dbArticles.length > 0 && (
                                    <section className="dream-editors-section">
                                        <h3 className="dream-col-heading">All Insights</h3>

                                        {categories.length > 1 && (
                                            <div className="dream-cat-tabs">
                                                {categories.map((cat) => (
                                                    <button
                                                        key={cat}
                                                        type="button"
                                                        className={`dream-cat-tab-btn ${selectedCategory === cat ? "active" : ""}`}
                                                        onClick={() => setSelectedCategory(cat)}
                                                    >
                                                        {cat}
                                                    </button>
                                                ))}
                                            </div>
                                        )}

                                        <div className="dream-cards-grid-2col">
                                            {filteredArticles.map((card) => (
                                                <div
                                                    key={card.id || card.slug}
                                                    className="dream-card-item"
                                                    onClick={() => handleSelectArticle(card)}
                                                >
                                                    {card.image && (
                                                        <div className="dream-card-thumb-wrap">
                                                            <img
                                                                src={resolveAssetUrl(card.image)}
                                                                alt={card.title}
                                                                className="dream-card-thumb"
                                                            />
                                                        </div>
                                                    )}
                                                    <span className="dream-card-date">
                                                        {card.publishDate || card.createdAt?.slice(0, 10) || "Recent"}
                                                    </span>
                                                    <h5 className="dream-card-title">{card.title}</h5>
                                                    {card.excerpt && (
                                                        <p className="dream-card-excerpt">{card.excerpt}</p>
                                                    )}
                                                    {card.category && (
                                                        <span className="dream-card-readtime">{card.category}</span>
                                                    )}
                                                </div>
                                            ))}
                                        </div>
                                    </section>
                                )}
                            </div>
                        </div>
                    )}
                </div>

                {showLearnMoreModal && currentSlide && (
                    <div
                        className="dream-modal-backdrop"
                        onClick={() => setShowLearnMoreModal(false)}
                    >
                        <div
                            className="dream-modal-content"
                            onClick={(e) => e.stopPropagation()}
                        >
                            <button
                                type="button"
                                className="dream-modal-close"
                                onClick={() => setShowLearnMoreModal(false)}
                            >
                                ✕
                            </button>
                            <div className="dream-modal-badge">
                                <Sparkles size={16} /> Exclusive Estate Advisory
                            </div>
                            <h3 className="dream-modal-title">
                                {currentSlide.estateName || currentSlide.title}
                            </h3>
                            {currentSlide.estateLocation && (
                                <p className="dream-modal-loc">
                                    📍 {currentSlide.estateLocation}
                                </p>
                            )}
                            <p className="dream-modal-text">
                                Experience bespoke private residence viewing, complete legal verification audits, and RERA sanctioned dossier review directly with our senior advisory partners.
                            </p>
                            <div className="dream-modal-actions">
                                <a
                                    href="https://api.whatsapp.com/send?phone=917019707070&text=Hello,%20I%20would%20like%20to%20schedule%20a%20private%20tour%20for%20this%20estate."
                                    target="_blank"
                                    rel="noreferrer"
                                    className="dream-modal-wa-btn"
                                >
                                    <FaWhatsapp size={16} /> Schedule Private Tour
                                </a>
                                <button
                                    type="button"
                                    className="dream-modal-sec-btn"
                                    onClick={() => setShowLearnMoreModal(false)}
                                >
                                    Close
                                </button>
                            </div>
                        </div>
                    </div>
                )}
            </main>

            <Footer />
        </div>
    );
}
