"use client";

import { useState, useEffect, useMemo } from "react";
import NextLink from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import {
    Menu,
    X,
    ChevronDown,
    ChevronLeft,
    Phone,
    Search,
    Building2,
    ChevronRight,
    Home,
    Film,
} from "lucide-react";
import { FaWhatsapp } from "react-icons/fa";
import PropertyFlightSearchBar from "../properties/PropertyFlightSearchBar";
import PropertyFilters from "../properties/PropertyFilters";
import { propertyService } from "../../services/property.service";
import { locationService } from "../../services/location.service";
import { settingsService } from "../../services/settings.service";
import { isBackendConfigured } from "../../services/api";
import { normalizeThemeColor } from "../../lib/colorUtils";
import { classifyPropertySearch } from "../../lib/propertySearch";
import "./Header.css";

function Link(props) {
    return <NextLink prefetch={false} {...props} />;
}

function ShortsIcon({ size = 20, className = "" }) {
    return (
        <svg
            width={size}
            height={size}
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
            className={className}
        >
            <rect x="5.5" y="2.5" width="13" height="19" rx="3" />
            <line x1="7.5" y1="5.5" x2="16.5" y2="5.5" strokeWidth="1.4" opacity="0.65" />
            <polygon points="10 9.5 15.5 12 10 14.5" fill="currentColor" stroke="none" />
            <line x1="7.5" y1="18.5" x2="16.5" y2="18.5" strokeWidth="1.4" opacity="0.65" />
        </svg>
    );
}

const navigationItems = [
    {
        label: "Home",
        href: "/",
    },
    {
        label: "Properties",
        href: "/buy",
        dropdown: [
            { label: "All Properties", href: "/buy" },
            { label: "Search Properties", href: "/properties?focus=search#property-search" },
            { label: "New Launches", href: "/buy?type=new-launch" },
            { label: "Commercial Properties", href: "/commercial" },
            { label: "Plots & Land", href: "/plots" },
        ],
    },
    {
        label: "About Us",
        href: "/about",
    },
    {
        label: "Insights",
        href: "/insights",
    },
    {
        label: "Careers",
        href: "/career",
    },
];

const basePath = process.env.NEXT_PUBLIC_BASE_PATH || "";

const PUNE_LOCALITIES = [
    "kharadi", "hinjewadi", "hinjawadi", "wakad", "baner", "balewadi",
    "hadapsar", "kothrud", "viman nagar", "bavdhan", "nibm", "magarpatta",
    "kalyani nagar", "aundh", "ravet", "punawale", "tathawade", "mahalunge",
    "undri", "pisoli", "wagholi", "dhanori", "moshi", "chakan", "pcmc"
];

function isKnownLocality(term = "") {
    const lower = term.toLowerCase().trim();
    return PUNE_LOCALITIES.some((loc) => lower.includes(loc) || loc.includes(lower));
}

const DEFAULT_DRAWER_FILTERS = {
    location: "all",
    bhk: "all",
    minPrice: "",
    maxPrice: "",
    propertyType: "all",
    sortBy: "recommended",
};

function Header({
    transparentAtTop = false,
    forceDark = false,
    theme = "default",
    hideTopHeader = false,
    showFilterChips = true,
}) {
    const router = useRouter();
    const pathname = usePathname();
    const [searchQuery, setSearchQuery] = useState("");
    const [isFilterDrawerOpen, setIsFilterDrawerOpen] = useState(false);
    const [drawerFilters, setDrawerFilters] = useState(DEFAULT_DRAWER_FILTERS);
    const [propertiesData, setPropertiesData] = useState(() => propertyService.getCachedList() || []);
    const [mobileNavBgColor, setMobileNavBgColor] = useState(null);
    const [headerBgColor, setHeaderBgColor] = useState(null);

    useEffect(() => {
        let isMounted = true;
        const loadNavTheme = async () => {
            if (!isBackendConfigured()) return;
            try {
                const data = await settingsService.getSettings();
                const validMobileNav = normalizeThemeColor(data?.website?.mobileNavBgColor);
                const validHeader = normalizeThemeColor(data?.website?.headerBgColor);
                if (isMounted && validMobileNav) {
                    setMobileNavBgColor(validMobileNav);
                }
                if (isMounted && validHeader) {
                    setHeaderBgColor(validHeader);
                }
            } catch {
                // Keep default header & mobile nav backgrounds
            }
        };
        loadNavTheme();

        const handleSettingsUpdated = (e) => {
            const validMobileNav = normalizeThemeColor(e?.detail?.mobileNavBgColor);
            const validHeader = normalizeThemeColor(e?.detail?.headerBgColor);
            if (validMobileNav) {
                setMobileNavBgColor(validMobileNav);
            }
            if (validHeader) {
                setHeaderBgColor(validHeader);
            }
            if (!validMobileNav && !validHeader) {
                loadNavTheme();
            }
        };
        window.addEventListener("ppi:settings-updated", handleSettingsUpdated);
        return () => {
            isMounted = false;
            window.removeEventListener("ppi:settings-updated", handleSettingsUpdated);
        };
    }, []);

    useEffect(() => {
        if (!isFilterDrawerOpen || propertiesData.length > 0) return;
        let isMounted = true;
        propertyService.list().then((res) => {
            const list = Array.isArray(res) ? res : res?.data;
            if (isMounted && Array.isArray(list)) {
                setPropertiesData(list);
            }
        }).catch(() => { });
        return () => {
            isMounted = false;
        };
    }, [isFilterDrawerOpen, propertiesData.length]);

    const handleDrawerFilterChange = (key, value) => {
        setDrawerFilters((prev) => ({ ...prev, [key]: value }));
    };

    const handleResetDrawerFilters = () => {
        setDrawerFilters(DEFAULT_DRAWER_FILTERS);
        setSearchQuery("");
    };

    const drawerMatchingCount = useMemo(() => {
        const list = Array.isArray(propertiesData) ? propertiesData : [];
        const q = (searchQuery || "").toLowerCase().trim();
        return list.filter((p) => {
            if (q) {
                const hay = `${p.title || ""} ${p.location || ""} ${p.developer || ""} ${p.builder || ""}`.toLowerCase();
                if (!hay.includes(q)) return false;
            }
            if (drawerFilters.location !== "all") {
                const loc = (p.location || "").toLowerCase();
                if (!loc.includes(drawerFilters.location.toLowerCase())) return false;
            }
            if (drawerFilters.bhk !== "all") {
                const bhkStr = `${p.bhk || ""} ${p.configuration || ""} ${p.availableFlats || ""}`.toLowerCase();
                if (drawerFilters.bhk === "4+") {
                    if (!/(4|5|6)\s*bhk/i.test(bhkStr)) return false;
                } else if (!bhkStr.includes(drawerFilters.bhk)) {
                    return false;
                }
            }
            if (drawerFilters.propertyType !== "all") {
                const typeStr = `${p.propertyType || ""} ${p.category || ""} ${p.type || ""}`.toLowerCase();
                if (!typeStr.includes(drawerFilters.propertyType.toLowerCase())) return false;
            }
            const priceVal = Number(p.priceValue || p.numericPrice || 0);
            if (priceVal > 0) {
                if (drawerFilters.minPrice && priceVal < Number(drawerFilters.minPrice)) return false;
                if (drawerFilters.maxPrice && priceVal > Number(drawerFilters.maxPrice)) return false;
            }
            return true;
        }).length;
    }, [drawerFilters, searchQuery]);

    const handleApplyDrawerFilters = () => {
        setIsFilterDrawerOpen(false);
        const params = new URLSearchParams();
        if (searchQuery.trim()) params.set("search", searchQuery.trim());
        if (drawerFilters.location !== "all") params.set("location", drawerFilters.location);
        if (drawerFilters.bhk !== "all") params.set("bhk", drawerFilters.bhk);
        if (drawerFilters.minPrice) params.set("minPrice", drawerFilters.minPrice);
        if (drawerFilters.maxPrice) params.set("maxPrice", drawerFilters.maxPrice);
        if (drawerFilters.propertyType !== "all") params.set("propertyType", drawerFilters.propertyType);
        if (drawerFilters.sortBy && drawerFilters.sortBy !== "recommended") {
            params.set("sortBy", drawerFilters.sortBy);
        }
        const qs = params.toString();
        router.push(qs ? `/properties?${qs}#property-search` : "/properties#property-search");
    };

    const handleGoBack = () => {
        if (typeof window !== "undefined" && window.history.length > 1) {
            window.history.back();
        } else {
            router.push("/buy");
        }
    };

    const [dbLocalities, setDbLocalities] = useState([]);

    useEffect(() => {
        let isMounted = true;
        locationService
            .list()
            .then((res) => {
                const list = Array.isArray(res) ? res : res?.data;
                if (isMounted && Array.isArray(list)) {
                    setDbLocalities(list.map((l) => String(l.name || l.title || "").trim()).filter(Boolean));
                }
            })
            .catch(() => {});
        return () => {
            isMounted = false;
        };
    }, []);

    const handleSearchSubmit = (e) => {
        e.preventDefault();
        const q = (searchQuery || "").trim();
        if (q) {
            const classified = classifyPropertySearch(q, dbLocalities);
            if (classified.type === "location") {
                router.push(`/buy?location=${encodeURIComponent(classified.value)}#property-search`);
            } else if (classified.type === "bhk") {
                router.push(`/buy?bhk=${encodeURIComponent(classified.value)}#property-search`);
            } else {
                router.push(`/buy?search=${encodeURIComponent(q)}#property-search`);
            }
        } else {
            router.push("/buy?focus=search#property-search");
        }
    };
    const normalizedPath =
        pathname === "/" ? "/" : (pathname || "/").replace(/\/+$/, "");
    const isHome = normalizedPath === "/";
    const isTransparent =
        transparentAtTop ||
        (!forceDark &&
            theme !== "black" &&
            !normalizedPath.startsWith("/property") &&
            !normalizedPath.startsWith("/buy") &&
            !normalizedPath.startsWith("/properties") &&
            (isHome ||
                normalizedPath.startsWith("/commercial") ||
                normalizedPath.startsWith("/plots") ||
                normalizedPath.startsWith("/new-launches") ||
                normalizedPath.startsWith("/about") ||
                normalizedPath.startsWith("/insights") ||
                normalizedPath.startsWith("/career")));
    const [menuOpen, setMenuOpen] = useState(false);
    const [openDropdown, setOpenDropdown] = useState(null);
    const [isScrolled, setIsScrolled] = useState(false);
    const [isHeaderHidden, setIsHeaderHidden] = useState(false);

    // Dynamic Active Index for Mobile Bottom Nav:
    // 0: Home, 1: Shorts, 2: WhatsApp, 3: Menu
    const getActiveIndex = () => {
        if (menuOpen) return 3;
        if (normalizedPath === "/shorts") return 1;
        return 0; // Default to Home
    };

    const [activeNavIndex, setActiveNavIndex] = useState(getActiveIndex);

    useEffect(() => {
        setActiveNavIndex(getActiveIndex());
    }, [normalizedPath, menuOpen]);

    const renderActiveBubbleIcon = (idx) => {
        switch (idx) {
            case 0:
                return <Home size={20} strokeWidth={2.2} className="mobile-bottom-nav__bubble-icon" />;
            case 1:
                return <ShortsIcon size={20} className="mobile-bottom-nav__bubble-icon" />;
            case 2:
                return <FaWhatsapp size={22} className="mobile-bottom-nav__bubble-icon mobile-bottom-nav__bubble-icon--wa" />;
            case 3:
                return menuOpen ? (
                    <X size={20} strokeWidth={2.2} className="mobile-bottom-nav__bubble-icon" />
                ) : (
                    <Menu size={20} strokeWidth={2.2} className="mobile-bottom-nav__bubble-icon" />
                );
            default:
                return <Home size={20} strokeWidth={2.2} className="mobile-bottom-nav__bubble-icon" />;
        }
    };

    const closeMenu = () => {
        setMenuOpen(false);
        setOpenDropdown(null);
    };

    const handleHomeClick = (e) => {
        closeMenu();
        if (pathname === "/") {
            e.preventDefault();
            window.scrollTo({ top: 0, behavior: "smooth" });
        }
    };

    const handleShortsClick = (e) => {
        closeMenu();
        if (pathname === "/") {
            const section = document.getElementById("featured-properties");
            if (section) {
                e.preventDefault();
                section.scrollIntoView({ behavior: "smooth", block: "start" });
                return;
            }
        }
    };

    const handleSearchClick = (e) => {
        closeMenu();
        if (
            normalizedPath === "/properties" ||
            normalizedPath === "/buy" ||
            normalizedPath.startsWith("/properties") ||
            normalizedPath.startsWith("/buy")
        ) {
            e.preventDefault();
            window.dispatchEvent(new CustomEvent("focus-property-search"));
            try {
                const url = new URL(window.location.href);
                url.searchParams.set("focus", "search");
                url.hash = "property-search";
                window.history.replaceState({}, "", url.toString());
            } catch (err) {
                // Ignore URL parsing errors
            }
        }
    };

    const toggleDropdown = (label) => {
        setOpenDropdown((current) => (current === label ? null : label));
    };

    // Track scroll position and auto-hide header on scroll up/down
    useEffect(() => {
        let ticking = false;
        let lastScrollY = typeof window !== "undefined" ? window.scrollY : 0;

        const handleScroll = () => {
            if (!ticking) {
                window.requestAnimationFrame(() => {
                    const currentScrollY = window.scrollY;
                    const scrolled = currentScrollY > 20;
                    setIsScrolled((prev) => (prev !== scrolled ? scrolled : prev));

                    if (isHome) {
                        // For only home page in mobile and laptop view:
                        // Always keep the header visible when scrolling down!
                        setIsHeaderHidden(false);
                    } else if (transparentAtTop) {
                        // Static header with back button & search pill stays visible on scroll
                        setIsHeaderHidden(false);
                    } else {
                        // Standard pages
                        if (currentScrollY <= 20) {
                            setIsHeaderHidden(false);
                        } else if (currentScrollY > lastScrollY + 6) {
                            setIsHeaderHidden(true);
                        } else if (currentScrollY < lastScrollY - 10) {
                            setIsHeaderHidden(false);
                        }
                    }

                    lastScrollY = Math.max(0, currentScrollY);
                    ticking = false;
                });
                ticking = true;
            }
        };

        handleScroll();
        window.addEventListener("scroll", handleScroll, { passive: true });
        return () => window.removeEventListener("scroll", handleScroll);
    }, [transparentAtTop, isHome]);

    // Close on Escape key and lock body scroll on mobile when drawer is open
    useEffect(() => {
        const handleKeyDown = (e) => {
            if (e.key === "Escape") {
                closeMenu();
            }
        };

        if (menuOpen) {
            window.addEventListener("keydown", handleKeyDown);
            document.body.style.overflow = "hidden";
        } else {
            document.body.style.overflow = "";
        }

        return () => {
            window.removeEventListener("keydown", handleKeyDown);
            document.body.style.overflow = "";
        };
    }, [menuOpen]);

    return (
        <>
            {/* Header Main Bar (Fixed, Luxury Scrolled State) */}
            {!hideTopHeader && (
                <header
                    className={`site-header ${transparentAtTop ? "site-header--transparent" : ""} ${isTransparent && !isScrolled && !transparentAtTop ? "site-header--home" : ""} ${isScrolled ? "site-header--scrolled" : ""
                        } ${menuOpen ? "site-header--open" : ""} ${(theme === "black" || forceDark || (normalizedPath.startsWith("/property") && !transparentAtTop)) && (!isTransparent || isScrolled) && !transparentAtTop ? "site-header--black" : ""} ${isHeaderHidden && !menuOpen ? "site-header--hidden" : ""} ${isHome ? "site-header--is-home" : ""}`}
                    style={headerBgColor ? { "--header-bg": headerBgColor } : undefined}
                >
                    {transparentAtTop ? (
                        <div
                            className={`property-header-container ${!(showFilterChips && !normalizedPath.startsWith("/property") && !/^\/properties\/.+/.test(normalizedPath))
                                ? "property-header-container--compact"
                                : ""
                                }`}
                        >
                            <PropertyFlightSearchBar
                                filters={drawerFilters}
                                searchQuery={searchQuery}
                                onSearchQueryChange={setSearchQuery}
                                onSearchSubmit={handleSearchSubmit}
                                onFilterChange={(key, val) => {
                                    router.push(`/properties?${key}=${encodeURIComponent(val)}`);
                                }}
                                onOpenFilterDrawer={() => {
                                    setIsFilterDrawerOpen(true);
                                }}
                                showBack={true}
                                onBack={handleGoBack}
                                showFilterChips={showFilterChips && !normalizedPath.startsWith("/property") && !/^\/properties\/.+/.test(normalizedPath)}
                            />
                        </div>
                    ) : (
                        <div className="header-container">
                            {/* Company Logo and Brand Name */}
                            <Link
                                href="/"
                                className="header-brand"
                                aria-label="Pune Property Investor home"
                                onClick={closeMenu}
                            >
                                <Image
                                    src={`${basePath}/images/logo.webp`}
                                    alt="Pune Property Investor logo"
                                    className="header-brand__image"
                                    width={68}
                                    height={68}
                                    priority
                                />

                                <span className="header-brand__text">
                                    <span className="header-brand__name">
                                        PUNE PROPERTY
                                    </span>
                                    <span className="header-brand__subtitle">
                                        INVESTOR
                                    </span>
                                </span>
                            </Link>

                            {/* Desktop Horizontal Navigation (Hidden on Mobile) */}
                            <nav
                                className="header-navigation desktop-only"
                                aria-label="Main navigation"
                            >
                                {navigationItems.map((item) => {
                                    const isDropdownOpen = openDropdown === item.label;

                                    return (
                                        <div
                                            key={item.label}
                                            className={`header-nav-item ${isDropdownOpen
                                                ? "header-nav-item--open"
                                                : ""
                                                }`}
                                        >
                                            <div className="header-nav-item__main">
                                                <Link
                                                    href={item.href}
                                                    className={`header-nav-link ${item.label === "Home"
                                                        ? "header-nav-link--home"
                                                        : ""
                                                        }`}
                                                >
                                                    <span>{item.label}</span>
                                                </Link>

                                                {item.dropdown && (
                                                    <button
                                                        type="button"
                                                        className="header-dropdown-toggle"
                                                        aria-label={`Toggle ${item.label} submenu`}
                                                        aria-expanded={isDropdownOpen}
                                                        onClick={() =>
                                                            toggleDropdown(item.label)
                                                        }
                                                    >
                                                        <ChevronDown size={17} />
                                                    </button>
                                                )}
                                            </div>

                                            {item.dropdown && (
                                                <div
                                                    className={`header-dropdown ${isDropdownOpen
                                                        ? "header-dropdown--visible"
                                                        : ""
                                                        }`}
                                                >
                                                    {item.dropdown.map((subItem) => (
                                                        <Link
                                                            key={subItem.label}
                                                            href={subItem.href}
                                                            className="header-dropdown__link"
                                                        >
                                                            {subItem.label}
                                                        </Link>
                                                    ))}
                                                </div>
                                            )}
                                        </div>
                                    );
                                })}

                                <Link
                                    href="/#home-contact"
                                    className="header-cta-link"
                                    onClick={(e) => {
                                        if (isHome) {
                                            const el = document.getElementById("home-contact");
                                            if (el) {
                                                e.preventDefault();
                                                el.scrollIntoView({ behavior: "smooth", block: "start" });
                                            }
                                        }
                                    }}
                                >
                                    <span>Enquire Now</span>
                                </Link>

                                {/* Search Icon Only (Desktop Right Corner: shown on scroll or non-home pages) */}
                                {(!isHome || isScrolled) && (
                                    <div className="header-nav-item">
                                        <div className="header-nav-item__main">
                                            <Link
                                                href="/properties?focus=search#property-search"
                                                onClick={handleSearchClick}
                                                className="header-mobile-search-btn"
                                                aria-label="Search properties"
                                                title="Search properties"
                                            >
                                                <Search size={20} strokeWidth={2.1} />
                                            </Link>
                                        </div>
                                    </div>
                                )}
                            </nav>

                            {/* Mobile Header Actions (Right corner in logo row) */}
                            <div className="header-mobile-actions">
                                {(!isHome || isScrolled) && (
                                    <Link
                                        href="/properties?focus=search#property-search"
                                        onClick={handleSearchClick}
                                        className="header-mobile-search-btn"
                                        aria-label="Search properties"
                                        title="Search properties"
                                    >
                                        <Search size={22} strokeWidth={2.1} />
                                    </Link>
                                )}

                                {/* Mobile Hamburger Menu Toggle Button (matches Image 2 on tablet) */}
                                <button
                                    type="button"
                                    className="header-mobile-hamburger"
                                    onClick={() => setMenuOpen((prev) => !prev)}
                                    aria-label={menuOpen ? "Close menu" : "Open menu"}
                                    aria-expanded={menuOpen}
                                >
                                    <span className="header-mobile-hamburger__bar" />
                                    <span className="header-mobile-hamburger__bar" />
                                    <span className="header-mobile-hamburger__bar" />
                                </button>
                            </div>
                        </div>
                    )}
                </header>
            )}

            {/* Backdrop Overlay for Mobile Drawer */}
            <div
                className={`mobile-drawer-backdrop ${menuOpen ? "mobile-drawer-backdrop--visible" : ""
                    }`}
                onClick={closeMenu}
                aria-hidden="true"
            />

            {/* Mobile Navigation Drawer */}
            <aside
                className={`mobile-drawer ${menuOpen ? "mobile-drawer--open" : ""
                    }`}
                aria-label="Mobile menu"
                aria-hidden={!menuOpen}
                inert={!menuOpen}
            >
                {/* Top Header in Black Background (matches reference image) */}
                <div className="mobile-drawer__header">
                    <Link
                        href="/"
                        className="mobile-drawer__brand"
                        onClick={closeMenu}
                        aria-label="Pune Property Investor home"
                    >
                        <Image
                            src={`${basePath}/images/logo.webp`}
                            alt="Pune Property Investor logo"
                            className="mobile-drawer__logo"
                            width={40}
                            height={40}
                            priority
                        />

                        <span className="mobile-drawer__brand-text">
                            <span className="mobile-drawer__brand-name">
                                PUNE PROPERTY
                            </span>
                            <span className="mobile-drawer__brand-subtitle">
                                INVESTOR
                            </span>
                        </span>
                    </Link>

                    <button
                        type="button"
                        className="mobile-drawer__close-btn"
                        onClick={closeMenu}
                        aria-label="Close navigation drawer"
                    >
                        <X size={22} strokeWidth={2.2} />
                    </button>
                </div>

                <div className="mobile-drawer__content">
                    {/* Navigation Options from Menu (Home, Properties, About Us, Blog, Career) */}
                    <nav className="mobile-drawer__nav">
                        {navigationItems.map((item) => {
                            const isDropdownOpen = openDropdown === item.label;

                            if (!item.dropdown) {
                                return (
                                    <Link
                                        key={item.label}
                                        href={item.href}
                                        className="mobile-drawer__link"
                                        onClick={closeMenu}
                                    >
                                        <span>{item.label}</span>
                                        <ChevronRight size={17} className="mobile-drawer__arrow" />
                                    </Link>
                                );
                            }

                            return (
                                <div
                                    key={item.label}
                                    className={`mobile-drawer__item ${isDropdownOpen ? "mobile-drawer__item--open" : ""
                                        }`}
                                >
                                    <div className="mobile-drawer__link-row">
                                        <Link
                                            href={item.href}
                                            className="mobile-drawer__link-title"
                                            onClick={closeMenu}
                                        >
                                            <span>{item.label}</span>
                                        </Link>

                                        <button
                                            type="button"
                                            className="mobile-drawer__dropdown-trigger"
                                            onClick={() => toggleDropdown(item.label)}
                                            aria-label={`Toggle ${item.label} dropdown`}
                                            aria-expanded={isDropdownOpen}
                                        >
                                            <ChevronDown
                                                size={18}
                                                className={`mobile-drawer__chevron ${isDropdownOpen ? "mobile-drawer__chevron--rotated" : ""
                                                    }`}
                                            />
                                        </button>
                                    </div>

                                    {/* Submenu Accordion */}
                                    {isDropdownOpen && (
                                        <div className="mobile-drawer__submenu">
                                            {item.dropdown.map((subItem) => (
                                                <Link
                                                    key={subItem.label}
                                                    href={subItem.href}
                                                    className="mobile-drawer__sublink"
                                                    onClick={closeMenu}
                                                >
                                                    <span>{subItem.label}</span>
                                                    <ChevronRight size={14} className="mobile-drawer__subarrow" />
                                                </Link>
                                            ))}
                                        </div>
                                    )}
                                </div>
                            );
                        })}
                    </nav>

                    {/* Bottom Action Buttons & Caption */}
                    <div className="mobile-drawer__footer">
                        <a
                            href="tel:+917398174444"
                            className="mobile-drawer__btn mobile-drawer__btn--call"
                            onClick={closeMenu}
                        >
                            <Phone size={16} />
                            <span>Talk to Our Team</span>
                        </a>

                        <Link
                            href="/properties?focus=search#property-search"
                            className="mobile-drawer__btn mobile-drawer__btn--search"
                            onClick={handleSearchClick}
                        >
                            <Search size={16} />
                            <span>Search All Properties</span>
                        </Link>

                        <p className="mobile-drawer__caption">
                            Demonstration platform for Pune, Maharashtra
                        </p>
                    </div>
                </div>
            </aside>

            {/* Mobile Bottom Navigation Bar (Fluid Dynamic Cutout Notch Bar matching website luxury emerald & gold theme) */}
            <nav
                className={`mobile-bottom-nav ${isScrolled ||
                    normalizedPath === "/shorts" ||
                    hideTopHeader ||
                    normalizedPath.startsWith("/properties") ||
                    normalizedPath.startsWith("/buy")
                    ? "mobile-bottom-nav--visible"
                    : ""
                    }`}
                aria-label="Mobile Bottom Navigation"
                style={{
                    "--active-idx": activeNavIndex,
                    "--active-pct": `${12.5 + activeNavIndex * 25}%`,
                    ...(mobileNavBgColor ? { "--mobile-nav-bg": mobileNavBgColor } : {}),
                }}
            >
                {/* 1. Base Pill Bar Boundary (Clips the bar background AND the notch rim to the exact pill shape) */}
                <div className="mobile-bottom-nav__pill-boundary" aria-hidden="true">
                    <div className="mobile-bottom-nav__bar-bg" />

                    {/* Sliding Concave Cutout Notch Rim Line strictly clipped inside the navbar boundary */}
                    <div
                        className="mobile-bottom-nav__slider mobile-bottom-nav__slider--rim"
                        style={{ transform: `translateX(${activeNavIndex * 100}%)` }}
                    >
                        <div className="mobile-bottom-nav__notch-cutout">
                            <svg className="mobile-bottom-nav__notch-svg" viewBox="0 0 68 36">
                                <defs>
                                    <linearGradient id="ppi-notch-rim-glow" x1="0" y1="0" x2="1" y2="0">
                                        <stop offset="0%" stopColor="transparent" />
                                        <stop offset="14%" stopColor="rgba(212, 175, 55, 0.45)" />
                                        <stop offset="30%" stopColor="#F5D78E" />
                                        <stop offset="50%" stopColor="#D4AF37" />
                                        <stop offset="70%" stopColor="#F5D78E" />
                                        <stop offset="86%" stopColor="rgba(212, 175, 55, 0.45)" />
                                        <stop offset="100%" stopColor="transparent" />
                                    </linearGradient>
                                </defs>
                                {/* Precision concentric circular arc matching the 30px cutout with smooth blended fillets */}
                                <path
                                    d="M 1,0 C 2.5,0 3.5,0.4 4.3,1.2 A 30 30 0 0 0 63.7,1.2 C 64.5,0.4 65.5,0 67,0"
                                    fill="none"
                                    stroke="url(#ppi-notch-rim-glow)"
                                    strokeWidth="3.2"
                                    strokeLinecap="round"
                                />
                            </svg>
                        </div>
                    </div>
                </div>

                {/* 2. Sliding Popped-Up Bubble (Unclipped, floats above the navbar) */}
                <div
                    className="mobile-bottom-nav__slider mobile-bottom-nav__slider--bubble"
                    style={{ transform: `translateX(${activeNavIndex * 100}%)` }}
                    aria-hidden="true"
                >
                    <div className="mobile-bottom-nav__bubble" key={activeNavIndex}>
                        {renderActiveBubbleIcon(activeNavIndex)}
                    </div>
                </div>

                {/* 3. The 4 Interactive Navigation Buttons */}
                {/* 1. Home */}
                <Link
                    href="/"
                    onClick={(e) => {
                        setActiveNavIndex(0);
                        handleHomeClick(e);
                    }}
                    className={`mobile-bottom-nav__item ${activeNavIndex === 0 ? "mobile-bottom-nav__item--active" : ""}`}
                    aria-label="Home"
                >
                    <div className="mobile-bottom-nav__icon-wrap">
                        <Home className="mobile-bottom-nav__icon" size={20} strokeWidth={1.8} />
                    </div>
                    <span className="mobile-bottom-nav__label">Home</span>
                    <span className="mobile-bottom-nav__indicator" aria-hidden="true" />
                </Link>

                {/* 2. PPI Shorts */}
                <Link
                    href="/shorts"
                    onClick={() => {
                        setActiveNavIndex(1);
                        closeMenu();
                    }}
                    className={`mobile-bottom-nav__item ${activeNavIndex === 1 ? "mobile-bottom-nav__item--active" : ""}`}
                    aria-label="PPI Shorts"
                >
                    <div className="mobile-bottom-nav__icon-wrap">
                        <ShortsIcon size={20} className="mobile-bottom-nav__icon" />
                    </div>
                    <span className="mobile-bottom-nav__label">Shorts</span>
                    <span className="mobile-bottom-nav__indicator" aria-hidden="true" />
                </Link>

                {/* 3. WhatsApp */}
                <a
                    href="https://wa.me/917019707070?text=Hello%20Pune%20Property%20Investors%2C%20I%20would%20like%20to%20know%20more%20about%20your%20properties."
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => {
                        setActiveNavIndex(2);
                        closeMenu();
                    }}
                    className={`mobile-bottom-nav__item mobile-bottom-nav__item--wa ${activeNavIndex === 2 ? "mobile-bottom-nav__item--active" : ""}`}
                    aria-label="WhatsApp"
                >
                    <div className="mobile-bottom-nav__icon-wrap">
                        <FaWhatsapp size={21} className="mobile-bottom-nav__icon mobile-bottom-nav__icon--wa" />
                    </div>
                    <span className="mobile-bottom-nav__label mobile-bottom-nav__label--wa">WhatsApp</span>
                    <span className="mobile-bottom-nav__indicator" aria-hidden="true" />
                </a>

                {/* 4. Menu */}
                <button
                    type="button"
                    onClick={() => {
                        const next = !menuOpen;
                        setMenuOpen(next);
                        setActiveNavIndex(next ? 3 : getActiveIndex());
                    }}
                    className={`mobile-bottom-nav__item mobile-bottom-nav__item--menu ${activeNavIndex === 3 ? "mobile-bottom-nav__item--active" : ""}`}
                    aria-label={menuOpen ? "Close menu" : "Open menu"}
                    aria-expanded={menuOpen}
                >
                    <div className="mobile-bottom-nav__icon-wrap">
                        {menuOpen ? (
                            <X className="mobile-bottom-nav__icon mobile-bottom-nav__icon--menu-toggle" size={20} strokeWidth={1.8} />
                        ) : (
                            <Menu className="mobile-bottom-nav__icon mobile-bottom-nav__icon--menu-toggle" size={20} strokeWidth={1.8} />
                        )}
                    </div>
                    <span className="mobile-bottom-nav__label">Menu</span>
                    <span className="mobile-bottom-nav__indicator" aria-hidden="true" />
                </button>
            </nav>

            {/* In-Page Property Filter Drawer (Opened from Header Filter Icon) */}
            {isFilterDrawerOpen && (
                <div className="header-filter-drawer-wrapper" role="dialog" aria-modal="true" aria-label="Property filters">
                    <div
                        className="header-filter-drawer-backdrop"
                        onClick={() => setIsFilterDrawerOpen(false)}
                        aria-hidden="true"
                    />
                    <div className="header-filter-drawer-content">
                        <PropertyFilters
                            filters={drawerFilters}
                            onFilterChange={handleDrawerFilterChange}
                            onReset={handleResetDrawerFilters}
                            resultCount={drawerMatchingCount}
                            onCloseMobile={() => setIsFilterDrawerOpen(false)}
                            onApply={handleApplyDrawerFilters}
                            properties={propertiesData}
                            searchQuery={searchQuery}
                            onSearchQueryChange={setSearchQuery}
                        />
                    </div>
                </div>
            )}
        </>
    );
}

export default Header;
