"use client";

import { useState, useEffect, useMemo, useRef } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { heroSettingService } from "../../services/heroSetting.service";
import { locationService } from "../../services/location.service";
import "./HeroSection.css";

import {
    Search,
    MapPin,
    Building2,
    IndianRupee,
    Star,
    Users,
    ShieldCheck,
    Bed,
    ChevronDown,
    Sparkles,
    CirclePercent,
    Percent,
    Calendar,
} from "lucide-react";

const ICON_MAP = {
    ShieldCheck,
    Building2,
    MapPin,
    Users,
    Star,
    CirclePercent,
    Percent,
    Calendar,
};

const basePath = process.env.NEXT_PUBLIC_BASE_PATH || "";
const GUMLET_VIDEO_URL =
    "https://play.gumlet.io/embed/6aec1cf3981592d058d2775e?background=true&autoplay=true&loop=true&disable_player_controls=true&preload=true";
const MOBILE_HERO_VIDEO_URL =
    "https://play.gumlet.io/embed/6b13d909f7d67ad455067f06?background=true&autoplay=true&loop=true&disable_player_controls=true&preload=true";
const MOBILE_HERO_POSTER_URL = `${basePath}/images/hero-mobile-poster.webp`;
const DEFAULT_HERO_POSTER = "/images/hero-poster-1280.webp";

const locations = [
    "All Locations",
    "Wakad",
    "Baner",
    "Hinjewadi",
    "Kharadi",
    "Hadapsar",
    "Kothrud",
    "Viman Nagar",
    "Ravet",
    "Dhanori",
    "Wagholi",
    "Charholi",
    "Mundhwa",
    "NIBM",
    "Keshav Nagar",
    "Pimple Saudagar",
    "Punawale",
    "Tathawade",
    "Undri",
    "Mohammed Wadi",
    "Balewadi",
];

const propertyTypes = [
    { label: "All Residential", value: "Residential" },
    { label: "Apartment / Flat", value: "Apartment" },
    { label: "Villa / Independent House", value: "Villa" },
    { label: "Plot / Land", value: "Plot" },
    { label: "Commercial", value: "Commercial" },
];

const bhkOptions = [
    { label: "Any BHK", value: "Any" },
    { label: "1 BHK", value: "1" },
    { label: "2 BHK", value: "2" },
    { label: "3 BHK", value: "3" },
    { label: "4 BHK", value: "4" },
    { label: "5+ BHK", value: "5+" },
];

const budgetOptions = [
    { label: "Any Budget", value: "Any Budget" },
    { label: "Under ₹30 Lakh", value: "Under 30 Lakhs" },
    { label: "₹30–50 Lakh", value: "30-50 Lakhs" },
    { label: "₹50–80 Lakh", value: "50-80 Lakhs" },
    { label: "₹80 Lakh–₹1.5 Cr", value: "80 Lakhs-1.5 Crore" },
    { label: "Above ₹1.5 Cr", value: "Above 1.5 Crore" },
];

const searchTabs = [
    { key: "projects", label: "Projects", href: "/projects" },
    { key: "new-launches", label: "New Launches", href: "/new-launches" },
    { key: "residential", label: "Residential", href: "/buy?type=Residential" },
    { key: "commercial", label: "Commercial", href: "/commercial" },
    { key: "plot-land", label: "Plot / Land", href: "/plots" },
    { key: "upcoming", label: "Upcoming", href: "/buy?status=Upcoming" },
];

const trustStats = [
    { icon: ShieldCheck, strong: "Since 2022", text: "in Pune" },
    { icon: Star, strong: "4.9/5", text: "Client Rating" },
    { icon: CirclePercent, strong: "0%", text: "Brokerage" },
    { icon: Users, strong: "20,000+", text: "Happy Families" },
    { icon: Building2, strong: "200+", text: "Team Size" },
    { icon: MapPin, strong: "30+", text: "Pune Localities" },
];

function HeroSection({ activeTab = "", onTabChange, previewData }) {
    const router = useRouter();

    const [location, setLocation] = useState("All Locations");
    const [propertyType, setPropertyType] = useState("Residential");
    const [bhk, setBhk] = useState("Any");
    const [budget, setBudget] = useState("Any Budget");
    const [openMobileDropdown, setOpenMobileDropdown] = useState(null);

    const [dbHero, setDbHero] = useState(null);
    const [dbLocalities, setDbLocalities] = useState([]);
    const [isMobileViewport, setIsMobileViewport] = useState(null);
    const [isMobileVideoPlaying, setIsMobileVideoPlaying] = useState(false);
    const [isDesktopVideoPlaying, setIsDesktopVideoPlaying] = useState(false);
    const tabsRef = useRef(null);
    const searchCardRef = useRef(null);
    const mobileIframeRef = useRef(null);
    const desktopIframeRef = useRef(null);
    const dragStateRef = useRef({ isDown: false, startX: 0, scrollLeft: 0, didDrag: false });

    const handleTabsMouseDown = (e) => {
        const el = tabsRef.current;
        if (!el) return;
        dragStateRef.current = {
            isDown: true,
            startX: e.pageX - el.offsetLeft,
            scrollLeft: el.scrollLeft,
            didDrag: false,
        };
    };

    const handleTabsMouseMove = (e) => {
        const el = tabsRef.current;
        const state = dragStateRef.current;
        if (!el || !state.isDown) return;
        const x = e.pageX - el.offsetLeft;
        const walk = x - state.startX;
        if (Math.abs(walk) > 4) {
            state.didDrag = true;
            e.preventDefault();
            el.scrollLeft = state.scrollLeft - walk;
        }
    };

    const handleTabsMouseUpOrLeave = () => {
        dragStateRef.current.isDown = false;
    };

    const handleTabsWheel = (e) => {
        const el = tabsRef.current;
        if (!el || el.scrollWidth <= el.clientWidth) return;
        if (Math.abs(e.deltaY) > Math.abs(e.deltaX)) {
            e.preventDefault();
            el.scrollLeft += e.deltaY;
        }
    };

    useEffect(() => {
        let isMounted = true;
        heroSettingService
            .get({ full: true })
            .then((res) => {
                const data = res?.data || res;
                if (isMounted && data && Object.entries(data).some(
                    ([key, value]) => key !== "trustBadges" ? value != null : value?.length > 0,
                )) {
                    setDbHero(data);
                }
            })
            .catch((err) => console.error("Failed to load hero settings:", err));

        locationService
            .list()
            .then((res) => {
                const list = Array.isArray(res) ? res : res?.data;
                if (isMounted && Array.isArray(list) && list.length > 0) {
                    setDbLocalities(list);
                }
            })
            .catch((err) => console.error("Failed to load localities for hero:", err));

        return () => {
            isMounted = false;
        };
    }, []);

    const locationOptions = useMemo(() => {
        if (dbLocalities.length > 0) {
            return ["All Locations", ...dbLocalities.map((l) => l.name || l.title)];
        }
        return locations;
    }, [dbLocalities]);

    const badgesList = useMemo(() => {
        if (Array.isArray(dbHero?.trustBadges) && dbHero.trustBadges.length > 0) {
            return dbHero.trustBadges.map((b) => ({
                icon: ICON_MAP[b.iconName] || ShieldCheck,
                strong: b.strongText || b.strong,
                text: b.labelText || b.text,
            }));
        }
        return trustStats;
    }, [dbHero?.trustBadges]);

    const heroEyebrow =
        (previewData?.eyebrow && previewData.eyebrow.trim()) ||
        (dbHero?.eyebrow && dbHero.eyebrow.trim()) ||
        "YOUR PROPERTY PARTNER IN PUNE";
    const heroHeading1 =
        (previewData?.headingLine1 && previewData.headingLine1.trim()) ||
        (dbHero?.headingLine1 && dbHero.headingLine1.trim()) ||
        "Find Your Dream Home.";
    const heroHeading2 =
        (previewData?.headingLine2 && previewData.headingLine2.trim()) ||
        (dbHero?.headingLine2 && dbHero.headingLine2.trim()) ||
        "Invest in Your Future";
    const heroSubtitle = previewData?.subtitle ?? dbHero?.subtitle ?? "";
    const heroVideoUrl = previewData?.videoUrl || dbHero?.videoUrl || GUMLET_VIDEO_URL;
    const heroBgImage = previewData?.backgroundImage || dbHero?.backgroundImage || "";
    const heroPoster = heroBgImage || DEFAULT_HERO_POSTER;
    const showCategoryTabs = previewData?.showCategoryTabs ?? dbHero?.showCategoryTabs ?? true;
    const showSearchCard = previewData?.showSearchCard ?? dbHero?.showSearchCard ?? true;
    const ctaText = previewData?.primaryCtaText || dbHero?.primaryCtaText || "";
    const ctaUrl = previewData?.primaryCtaUrl || dbHero?.primaryCtaUrl || "/buy";

    useEffect(() => {
        const mq = window.matchMedia("(max-width: 768px)");
        const update = () => setIsMobileViewport(mq.matches);
        update();
        mq.addEventListener("change", update);
        return () => mq.removeEventListener("change", update);
    }, []);

    // Subscribe to Gumlet Player.js postMessage events so the fallback poster stays
    // visible until actual playback is confirmed, and is restored on playback error.
    const subscribeGumletEvents = (iframeEl) => {
        const win = iframeEl?.contentWindow;
        if (!win) return;
        ["ready", "play", "playing", "timeupdate", "error"].forEach((eventName) => {
            win.postMessage(
                JSON.stringify({
                    context: "player.js",
                    version: "0.0.11",
                    method: "addEventListener",
                    value: eventName,
                }),
                "*",
            );
        });
    };

    useEffect(() => {
        const handleGumletMessage = (event) => {
            if (!event.origin || !event.origin.includes("gumlet.io")) return;

            let data = event.data;
            if (typeof data === "string") {
                try {
                    data = JSON.parse(data);
                } catch {
                    return;
                }
            }
            if (!data || typeof data !== "object") return;

            const isMobileSource =
                mobileIframeRef.current?.contentWindow &&
                event.source === mobileIframeRef.current.contentWindow;
            const isDesktopSource =
                desktopIframeRef.current?.contentWindow &&
                event.source === desktopIframeRef.current.contentWindow;

            const setPlaying = isMobileSource
                ? setIsMobileVideoPlaying
                : isDesktopSource
                    ? setIsDesktopVideoPlaying
                    : isMobileViewport
                        ? setIsMobileVideoPlaying
                        : setIsDesktopVideoPlaying;

            const targetIframe = isMobileSource
                ? mobileIframeRef.current
                : isDesktopSource
                    ? desktopIframeRef.current
                    : isMobileViewport
                        ? mobileIframeRef.current
                        : desktopIframeRef.current;

            const evtName = String(data.event || "").toLowerCase();
            if (evtName === "ready") {
                subscribeGumletEvents(targetIframe);
                targetIframe?.contentWindow?.postMessage(
                    JSON.stringify({ context: "player.js", version: "0.0.11", method: "play" }),
                    "*",
                );
            } else if (
                evtName === "playing" ||
                evtName === "play" ||
                (evtName === "timeupdate" && Number(data.value?.seconds || 0) > 0)
            ) {
                setPlaying(true);
            } else if (evtName === "error") {
                setPlaying(false);
            }
        };

        window.addEventListener("message", handleGumletMessage);
        return () => window.removeEventListener("message", handleGumletMessage);
    }, [isMobileViewport]);

    // Category tab handling
    const handleTabChange = (tabKey) => {
        if (onTabChange) {
            onTabChange(tabKey);
        }

        if (tabKey === "commercial") {
            setPropertyType("Commercial");
        } else if (tabKey === "plot-land") {
            setPropertyType("Plot");
        } else if (tabKey === "residential") {
            setPropertyType("Residential");
        }

        const target = document.getElementById("featured-properties");

        if (target) {
            target.scrollIntoView({
                behavior: "smooth",
                block: "start",
            });
        }
    };

    useEffect(() => {
        if (!openMobileDropdown) return;

        const handleOutside = (e) => {
            if (searchCardRef.current && !searchCardRef.current.contains(e.target)) {
                setOpenMobileDropdown(null);
            }
        };

        const handleKeyDown = (e) => {
            if (e.key === "Escape") {
                setOpenMobileDropdown(null);
            }
        };

        document.addEventListener("mousedown", handleOutside);
        document.addEventListener("touchstart", handleOutside, { passive: true });
        document.addEventListener("keydown", handleKeyDown);

        return () => {
            document.removeEventListener("mousedown", handleOutside);
            document.removeEventListener("touchstart", handleOutside);
            document.removeEventListener("keydown", handleKeyDown);
        };
    }, [openMobileDropdown]);

    const toggleMobileDropdown = (key) => {
        setOpenMobileDropdown((prev) => (prev === key ? null : key));
    };

    // Property search
    const handleSearch = (event) => {
        event.preventDefault();
        setOpenMobileDropdown(null);

        const params = new URLSearchParams({
            projectType: activeTab || "projects",
            location:
                location === "All Locations" ? "all" : location,
            type:
                propertyType === "Residential" ? "all" : propertyType,
            bhk: bhk === "Any" ? "all" : bhk,
            budget,
        });

        router.push(`/buy?${params.toString()}`);
    };

    return (
        <section className="hero-oyo-section" id="buy">

            {/* =========================================
                GUMLET BACKGROUND VIDEO
                TOP-ALIGNED FULL-BLEED VIDEO
            ========================================= */}

            <div className="hero-oyo-video-wrapper">
                {isMobileViewport !== false && (
                    <img
                        src={MOBILE_HERO_POSTER_URL}
                        srcSet="/images/hero-mobile-poster-480.webp 480w, /images/hero-mobile-poster.webp 768w"
                        sizes="100vw"
                        alt=""
                        aria-hidden="true"
                        className="hero-oyo-video hero-oyo-poster hero-oyo-poster--mobile"
                        width="768"
                        height="1365"
                        loading="eager"
                        fetchPriority="high"
                        decoding="async"
                    />
                )}

                {isMobileViewport !== true && (
                    <img
                        src={heroPoster}
                        srcSet={heroBgImage ? undefined : [
                            "/images/hero-poster-768.webp 768w",
                            "/images/hero-poster-1280.webp 1280w",
                            "/images/hero-poster-1920.webp 1920w",
                        ].join(", ")}
                        sizes="100vw"
                        alt=""
                        aria-hidden="true"
                        className="hero-oyo-video hero-oyo-poster hero-oyo-poster--desktop"
                        width="1920"
                        height="1080"
                        loading="eager"
                        fetchPriority="high"
                        decoding="async"
                    />
                )}

                {isMobileViewport === true && (
                    <iframe
                        ref={mobileIframeRef}
                        src={MOBILE_HERO_VIDEO_URL}
                        title="Pune Property Investor"
                        className="hero-oyo-video hero-oyo-video--player hero-oyo-video--mobile"
                        allow="accelerometer; gyroscope; autoplay; encrypted-media; picture-in-picture; fullscreen; clipboard-write;"
                        referrerPolicy="origin"
                        loading="eager"
                        onLoad={() => {
                            subscribeGumletEvents(mobileIframeRef.current);
                            setIsMobileVideoPlaying(true);
                        }}
                        aria-hidden="true"
                        tabIndex={-1}
                        style={{
                            position: "absolute",
                            top: "0",
                            left: "50%",
                            transform: "translateX(-50%)",
                            width: "max(100vw, 56.25vh)",
                            height: "max(100vh, 177.78vw)",
                            minWidth: "100%",
                            minHeight: "100%",
                            border: "none",
                            pointerEvents: "none",
                            opacity: isMobileVideoPlaying ? 1 : 0,
                            transition: "opacity 220ms ease",
                        }}
                    />
                )}

                {isMobileViewport === false && (
                    <iframe
                        ref={desktopIframeRef}
                        src={heroVideoUrl}
                        title="Pune Property Investor Background Video"
                        className="hero-oyo-video hero-oyo-video--player"
                        allow="accelerometer; gyroscope; autoplay; encrypted-media; picture-in-picture; fullscreen"
                        referrerPolicy="origin"
                        loading="eager"
                        onLoad={() => {
                            subscribeGumletEvents(desktopIframeRef.current);
                            setIsDesktopVideoPlaying(true);
                        }}
                        aria-hidden="true"
                        tabIndex={-1}
                        style={{
                            position: "absolute",

                            // Align video from the TOP
                            top: "0",
                            left: "50%",
                            transform: "translateX(-50%)",

                            // Full-screen 16:9 cover sizing
                            width: "max(100vw, 177.78vh)",
                            height: "max(100vh, 56.25vw)",

                            minWidth: "100%",
                            minHeight: "100%",

                            border: "none",
                            pointerEvents: "none",
                            opacity: isDesktopVideoPlaying ? 1 : 0,
                            transition: "opacity 220ms ease",
                        }}
                    />
                )}
            </div>

            {/* Dark Vignette Overlay */}
            <div className="hero-oyo-overlay" />

            {/* =========================================
                CENTERED HERO CONTENT
            ========================================= */}

            <div className="hero-oyo-stage">

                {/* Eyebrow */}
                <span className="hero-oyo-eyebrow">
                    <Sparkles size={12} strokeWidth={1.75} className="hero-oyo-eyebrow__icon" />
                    <span>{heroEyebrow}</span>
                </span>

                {/* Main Heading */}
                <h1 className="hero-oyo-title">
                    <span>{heroHeading1}</span>

                    <span className="hero-oyo-title-sub">
                        {heroHeading2}
                    </span>
                </h1>

                {/* Category Tabs */}
                {showCategoryTabs && (
                    <div
                        ref={tabsRef}
                        className="hero-oyo-tabs"
                        role="tablist"
                        aria-label="Project category tabs"
                        onMouseDown={handleTabsMouseDown}
                        onMouseMove={handleTabsMouseMove}
                        onMouseUp={handleTabsMouseUpOrLeave}
                        onMouseLeave={handleTabsMouseUpOrLeave}
                        onWheel={handleTabsWheel}
                    >
                        {searchTabs.map((tab) => (
                            <Link
                                key={tab.key}
                                href={tab.href}
                                prefetch={false}
                                role="tab"
                                aria-selected={activeTab === tab.key}
                                draggable={false}
                                className={`hero-oyo-tab ${activeTab === tab.key
                                    ? "hero-oyo-tab--active"
                                    : ""
                                    }`}
                                onClick={(e) => {
                                    if (dragStateRef.current.didDrag) {
                                        e.preventDefault();
                                        dragStateRef.current.didDrag = false;
                                        return;
                                    }
                                    handleTabChange(tab.key);
                                }}
                            >
                                {tab.label}
                            </Link>
                        ))}
                    </div>
                )}

                {/* =========================================
                    PROPERTY SEARCH CARD (Transparent Slim Pill Design - Matches Curated Search Bar)
                ========================================= */}

                {showSearchCard && (
                    <form
                        ref={searchCardRef}
                        className="hero-search-card"
                        onSubmit={handleSearch}
                    >
                        {/* 1. Full-Width Top Container: LOCATION IN PUNE */}
                        <div
                            className={`hero-search-card__field hero-search-card__field--location ${openMobileDropdown === "location" ? "hero-search-card__field--dropdown-open" : ""}`}
                            onClick={() => toggleMobileDropdown("location")}
                        >
                            <MapPin
                                className="hero-search-card__icon"
                                size={15}
                            />

                            <div className="hero-search-card__text-group">
                                <label
                                    htmlFor="search-location"
                                    className="hero-search-card__label"
                                >
                                    LOCATION IN PUNE
                                </label>

                                <button
                                    type="button"
                                    id="search-location"
                                    className={`hero-search-card__mobile-trigger ${location === "All Locations" ? "hero-search-card__mobile-trigger--placeholder" : ""}`}
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        toggleMobileDropdown("location");
                                    }}
                                    aria-expanded={openMobileDropdown === "location"}
                                    aria-haspopup="listbox"
                                >
                                    {location === "All Locations"
                                        ? "e.g. Baner, Wakad, Kharadi..."
                                        : `${location}, Pune`}
                                </button>
                            </div>

                            <span className="hero-search-card__badge">30+ Localities</span>

                            <ChevronDown
                                className={`hero-search-card__chevron ${openMobileDropdown === "location" ? "hero-search-card__chevron--open" : ""}`}
                                size={13}
                            />

                            {openMobileDropdown === "location" && (
                                <div
                                    className="hero-search-card__dropdown-menu hero-search-card__dropdown-menu--location"
                                    role="listbox"
                                    aria-label="Location options"
                                    onClick={(e) => e.stopPropagation()}
                                >
                                    <button
                                        type="button"
                                        role="option"
                                        aria-selected={location === "All Locations"}
                                        className={`hero-search-card__dropdown-item ${location === "All Locations" ? "hero-search-card__dropdown-item--active" : ""}`}
                                        onClick={() => {
                                            setLocation("All Locations");
                                            setOpenMobileDropdown(null);
                                        }}
                                    >
                                        All Locations
                                    </button>
                                    {locationOptions
                                        .filter((l) => l !== "All Locations")
                                        .map((item) => (
                                            <button
                                                key={item}
                                                type="button"
                                                role="option"
                                                aria-selected={location === item}
                                                className={`hero-search-card__dropdown-item ${location === item ? "hero-search-card__dropdown-item--active" : ""}`}
                                                onClick={() => {
                                                    setLocation(item);
                                                    setOpenMobileDropdown(null);
                                                }}
                                            >
                                                {item}, Pune
                                            </button>
                                        ))}
                                </div>
                            )}
                        </div>

                        {/* 2. Bottom Row: Budget + Bedrooms + Search Button */}
                        <div className="hero-search-card__bottom-row">
                            {/* Budget */}
                            <div
                                className={`hero-search-card__field hero-search-card__field--budget ${openMobileDropdown === "budget" ? "hero-search-card__field--dropdown-open" : ""}`}
                                onClick={() => toggleMobileDropdown("budget")}
                            >
                                <IndianRupee
                                    className="hero-search-card__icon"
                                    size={14}
                                />

                                <div className="hero-search-card__text-group">
                                    <label
                                        htmlFor="search-budget"
                                        className="hero-search-card__label"
                                    >
                                        BUDGET
                                    </label>

                                    <button
                                        type="button"
                                        id="search-budget"
                                        className={`hero-search-card__mobile-trigger ${budget === "Any Budget" ? "hero-search-card__mobile-trigger--placeholder" : ""}`}
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            toggleMobileDropdown("budget");
                                        }}
                                        aria-expanded={openMobileDropdown === "budget"}
                                        aria-haspopup="listbox"
                                    >
                                        {budgetOptions.find((item) => item.value === budget)?.label || "Any Budget"}
                                    </button>
                                </div>

                                <ChevronDown
                                    className={`hero-search-card__chevron ${openMobileDropdown === "budget" ? "hero-search-card__chevron--open" : ""}`}
                                    size={13}
                                />

                                {openMobileDropdown === "budget" && (
                                    <div
                                        className="hero-search-card__dropdown-menu hero-search-card__dropdown-menu--budget"
                                        role="listbox"
                                        aria-label="Budget options"
                                        onClick={(e) => e.stopPropagation()}
                                    >
                                        {budgetOptions.map((item) => (
                                            <button
                                                key={item.value}
                                                type="button"
                                                role="option"
                                                aria-selected={budget === item.value}
                                                className={`hero-search-card__dropdown-item ${budget === item.value ? "hero-search-card__dropdown-item--active" : ""}`}
                                                onClick={() => {
                                                    setBudget(item.value);
                                                    setOpenMobileDropdown(null);
                                                }}
                                            >
                                                {item.label}
                                            </button>
                                        ))}
                                    </div>
                                )}
                            </div>

                            {/* Bedrooms (BHK) */}
                            <div
                                className={`hero-search-card__field hero-search-card__field--bhk ${openMobileDropdown === "bhk" ? "hero-search-card__field--dropdown-open" : ""}`}
                                onClick={() => toggleMobileDropdown("bhk")}
                            >
                                <Bed
                                    className="hero-search-card__icon"
                                    size={15}
                                />

                                <div className="hero-search-card__text-group">
                                    <label
                                        htmlFor="search-bhk"
                                        className="hero-search-card__label"
                                    >
                                        BEDROOMS
                                    </label>

                                    <button
                                        type="button"
                                        id="search-bhk"
                                        className={`hero-search-card__mobile-trigger ${bhk === "Any" ? "hero-search-card__mobile-trigger--placeholder" : ""}`}
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            toggleMobileDropdown("bhk");
                                        }}
                                        aria-expanded={openMobileDropdown === "bhk"}
                                        aria-haspopup="listbox"
                                    >
                                        {bhk === "Any"
                                            ? "BHK"
                                            : bhkOptions.find((item) => item.value === bhk)?.label || bhk}
                                    </button>
                                </div>

                                <ChevronDown
                                    className={`hero-search-card__chevron ${openMobileDropdown === "bhk" ? "hero-search-card__chevron--open" : ""}`}
                                    size={13}
                                />

                                {openMobileDropdown === "bhk" && (
                                    <div
                                        className="hero-search-card__dropdown-menu hero-search-card__dropdown-menu--bhk"
                                        role="listbox"
                                        aria-label="Bedroom options"
                                        onClick={(e) => e.stopPropagation()}
                                    >
                                        <button
                                            type="button"
                                            role="option"
                                            aria-selected={bhk === "Any"}
                                            className={`hero-search-card__dropdown-item ${bhk === "Any" ? "hero-search-card__dropdown-item--active" : ""}`}
                                            onClick={() => {
                                                setBhk("Any");
                                                setOpenMobileDropdown(null);
                                            }}
                                        >
                                            Any BHK
                                        </button>
                                        {bhkOptions
                                            .filter((b) => b.value !== "Any")
                                            .map((item) => (
                                                <button
                                                    key={item.value}
                                                    type="button"
                                                    role="option"
                                                    aria-selected={bhk === item.value}
                                                    className={`hero-search-card__dropdown-item ${bhk === item.value ? "hero-search-card__dropdown-item--active" : ""}`}
                                                    onClick={() => {
                                                        setBhk(item.value);
                                                        setOpenMobileDropdown(null);
                                                    }}
                                                >
                                                    {item.label}
                                                </button>
                                            ))}
                                    </div>
                                )}
                            </div>

                            {/* Search Button */}
                            <button
                                type="submit"
                                className="hero-search-card__submit-btn"
                                aria-label="Search properties"
                            >
                                <Search
                                    size={15}
                                    strokeWidth={2.4}
                                />
                                <span>Search</span>
                            </button>
                        </div>
                    </form>
                )}
            </div>

            {/* =========================================
                BOTTOM TRUST STATISTICS MARQUEE
            ========================================= */}

            <div
                className="hero-oyo-trust-strip"
                aria-label="Key Trust Statistics"
            >
                <div className="hero-oyo-trust-marquee">

                    <div className="hero-oyo-trust-track">

                        {[
                            ...badgesList,
                            ...badgesList,
                            ...badgesList,
                            ...badgesList,
                        ].map((item, idx) => (
                            <div
                                key={idx}
                                className="hero-oyo-trust-item"
                            >
                                <item.icon
                                    size={17}
                                    className="hero-oyo-trust-icon"
                                />

                                <span>
                                    <strong>{item.strong}</strong>{" "}
                                    {item.text}
                                </span>

                                <span className="hero-oyo-trust-divider" />
                            </div>
                        ))}

                    </div>
                </div>
            </div>

        </section>
    );
}

export default HeroSection;
