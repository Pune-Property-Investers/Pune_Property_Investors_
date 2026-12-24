"use client";

import { useMemo, useState, useEffect, useRef, useCallback } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
    ArrowRight,
    Search,
    SlidersHorizontal,
    MapPin,
    Sparkles,
    X,
} from "lucide-react";

import Header from "../layouts/Header";
import Footer from "../layouts/Footer";

import PropertyFilters from "../properties/PropertyFilters";
import PropertyListingCard from "../properties/PropertyListingCard";
import PropertyFlightSearchBar from "../properties/PropertyFlightSearchBar";
import AdvertisementSidebar from "../common/AdvertisementSidebar";

import { propertyService } from "../../services/property.service.js";
import { locationService } from "../../services/location.service";
import { usePublishedCms } from "../../services/liveContent";
import { matchesBhkFilter } from "../../lib/propertyBhk";
import { matchesPriceFilter, getSortablePrice } from "../../lib/propertyPrice";
import { matchesLocationFilter, normalizeLocationText } from "../../lib/propertyLocation";
import { classifyPropertySearch } from "../../lib/propertySearch";
import "./BuyProperties.css";

const DEFAULT_FILTERS = {
    location: "all",
    bhk: "all",
    minPrice: "",
    maxPrice: "",
    propertyType: "all",
    sortBy: "recommended",
};

function BuyPropertiesContent({ defaultPropertyType = "", pageTitle = "" }) {
    const published = usePublishedCms("buy");
    const [dbProjects, setDbProjects] = useState([]);
    const [dbLocalities, setDbLocalities] = useState([]);
    const [isLoadingDb, setIsLoadingDb] = useState(true);

    useEffect(() => {
        let isMounted = true;
        Promise.allSettled([propertyService.list(), locationService.list()])
            .then(([propRes, locRes]) => {
                if (!isMounted) return;
                if (propRes.status === "fulfilled") {
                    const list = Array.isArray(propRes.value) ? propRes.value : propRes.value?.data;
                    if (Array.isArray(list) && list.length > 0) {
                        setDbProjects(list);
                    }
                }
                if (locRes.status === "fulfilled") {
                    const locList = Array.isArray(locRes.value) ? locRes.value : locRes.value?.data;
                    if (Array.isArray(locList)) {
                        setDbLocalities(
                            locList.map((l) => String(l.name || l.title || "").trim()).filter(Boolean)
                        );
                    }
                }
            })
            .finally(() => {
                if (isMounted) setIsLoadingDb(false);
            });

        return () => {
            isMounted = false;
        };
    }, []);

    const sourceProperties = useMemo(() => {
        if (dbProjects.length > 0) {
            return dbProjects;
        }
        const publishedList = Array.isArray(published?.properties) ? published.properties : [];
        if (publishedList.length > 0) {
            return publishedList;
        }
        return [];
    }, [dbProjects, published?.properties]);

    const searchParams = useSearchParams();
    const rawSearch = searchParams?.get("search") || searchParams?.get("q") || "";
    const rawLocation = searchParams?.get("location");
    const initialLocation = rawLocation || "all";
    const initialBhk = searchParams?.get("bhk") || "all";
    const initialType = searchParams?.get("type") || defaultPropertyType || "all";
    const initialProject = searchParams?.get("project") || rawSearch || "";

    const [filters, setFilters] = useState({
        ...DEFAULT_FILTERS,
        location: initialLocation,
        bhk: initialBhk,
        propertyType: initialType,
    });
    const [searchQuery, setSearchQuery] = useState(initialProject);
    const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
    const [visibleCount, setVisibleCount] = useState(10);
    const searchInputRef = useRef(null);

    useEffect(() => {
        setVisibleCount(10);
    }, [filters, searchQuery]);

    // Sync filters and search box if searchParams change dynamically
    useEffect(() => {
        const loc = searchParams?.get("location");
        const proj = searchParams?.get("project");
        const search = searchParams?.get("search") || searchParams?.get("q");
        if (loc) {
            setFilters((prev) => ({ ...prev, location: loc }));
        }
        if (proj && proj !== "true") {
            setSearchQuery(proj);
        } else if (search && search !== "true") {
            const classified = classifyPropertySearch(search, dbLocalities, sourceProperties);
            if (!loc && classified.type === "location") {
                setFilters((prev) => ({ ...prev, location: classified.value }));
                setSearchQuery("");
            } else if (classified.type === "bhk") {
                setFilters((prev) => ({ ...prev, bhk: classified.value }));
                setSearchQuery("");
            } else {
                setSearchQuery(search);
            }
        }
    }, [searchParams, dbLocalities, sourceProperties]);

    const handleSmartSearchSubmit = useCallback(() => {
        const q = String(searchQuery || "").trim();
        if (!q) return;
        const classified = classifyPropertySearch(q, dbLocalities, sourceProperties);
        if (classified.type === "location") {
            setFilters((prev) => ({ ...prev, location: classified.value }));
            setSearchQuery("");
        } else if (classified.type === "bhk") {
            setFilters((prev) => ({ ...prev, bhk: classified.value }));
            setSearchQuery("");
        } else {
            setSearchQuery(q);
        }
    }, [searchQuery, dbLocalities, sourceProperties]);

    // Scroll and focus on search input ("Search location, builder, or project...")
    const scrollToSearchSection = useCallback(() => {
        const target =
            document.getElementById("property-search") ||
            document.querySelector(".buy-properties-sticky-header") ||
            document.querySelector(".buy-properties-intro");

        if (target) {
            const header = document.querySelector(".site-header");
            const headerOffset = header ? header.getBoundingClientRect().height : 60;
            const elementPosition = target.getBoundingClientRect().top;
            const offsetPosition = elementPosition + window.pageYOffset - headerOffset;

            window.scrollTo({
                top: Math.max(0, offsetPosition),
                behavior: "smooth",
            });

            setTimeout(() => {
                if (searchInputRef.current) {
                    try {
                        searchInputRef.current.focus({ preventScroll: true });
                    } catch (e) {
                        searchInputRef.current.focus();
                    }
                }
            }, 350);
        }
    }, []);

    // Handle incoming search requests from URL or events (both mobile and laptop view)
    useEffect(() => {
        const isSearchRequested =
            searchParams?.get("focus") === "search" ||
            searchParams?.get("search") === "true" ||
            searchParams?.get("filter") === "open" ||
            (typeof window !== "undefined" && window.location.hash.includes("property-search"));

        if (isSearchRequested) {
            // Keep mobile filter drawer closed so the property listings and search bar are directly shown
            setMobileFiltersOpen(false);

            const timer1 = setTimeout(() => {
                scrollToSearchSection();
            }, 200);

            const timer2 = setTimeout(() => {
                scrollToSearchSection();
            }, 550);

            return () => {
                clearTimeout(timer1);
                clearTimeout(timer2);
            };
        }

        const handleFocusSearch = () => {
            setMobileFiltersOpen(false);
            scrollToSearchSection();
        };

        window.addEventListener("focus-property-search", handleFocusSearch);
        return () => {
            window.removeEventListener("focus-property-search", handleFocusSearch);
        };
    }, [searchParams, scrollToSearchSection]);

    // Lock body scroll when mobile filter drawer is open
    useEffect(() => {
        if (mobileFiltersOpen) {
            document.body.style.overflow = "hidden";
        } else {
            document.body.style.overflow = "";
        }
        return () => {
            document.body.style.overflow = "";
        };
    }, [mobileFiltersOpen]);

    const handleCloseMobileFilters = () => {
        setMobileFiltersOpen(false);
        if (typeof window !== "undefined" && searchParams?.get("filter") === "open") {
            try {
                const url = new URL(window.location.href);
                url.searchParams.delete("filter");
                window.history.replaceState({}, "", url.toString());
            } catch (err) {
                // Ignore URL parsing errors
            }
        }
    };

    // Sync if URL search params change
    useEffect(() => {
        const loc = searchParams?.get("location");
        const proj = searchParams?.get("project");
        const bhkParam = searchParams?.get("bhk");
        const typeParam = searchParams?.get("type");

        if (loc) {
            setFilters((prev) => ({ ...prev, location: loc }));
        }
        if (proj) {
            setSearchQuery(proj);
        }
        if (bhkParam) {
            setFilters((prev) => ({ ...prev, bhk: bhkParam }));
        }
        if (typeParam) {
            setFilters((prev) => ({ ...prev, propertyType: typeParam }));
        }
    }, [searchParams]);

    // Normalize category key for ScrollStoryProperties and dynamic title
    const normalizedCategory = useMemo(() => {
        const raw = String(filters.propertyType || defaultPropertyType || "all").toLowerCase();
        if (raw.includes("new")) return "new-launch";
        if (raw.includes("commercial") || raw.includes("office") || raw.includes("retail")) return "commercial";
        if (raw.includes("plot") || raw.includes("land")) return "plot";
        return "all";
    }, [filters.propertyType, defaultPropertyType]);

    // Update an individual filter.
    const handleFilterChange = (key, value) => {
        setFilters((previousFilters) => ({
            ...previousFilters,
            [key]: value,
        }));
    };

    // Reset every filter and the search field.
    const handleResetFilters = () => {
        setFilters({ ...DEFAULT_FILTERS });
        setSearchQuery("");
    };

    // Calculate active filter count for mobile badge
    const activeFilterCount = useMemo(() => {
        let count = 0;
        if (filters.location && filters.location !== "all") count++;
        if (filters.bhk && filters.bhk !== "all") count++;
        if (filters.propertyType && filters.propertyType !== "all") count++;
        if (filters.minPrice !== "") count++;
        if (filters.maxPrice !== "") count++;
        return count;
    }, [filters]);

    // Filter and sort the property listings.
    const filteredProperties = useMemo(() => {
        let properties = [...sourceProperties];

        // Location filter (checks locality, location, title, name, slug, and description with spelling normalization).
        if (filters.location && filters.location !== "all") {
            properties = properties.filter((property) =>
                matchesLocationFilter(property, filters.location)
            );
        }

        // BHK filter (checks structured bhk/bedrooms as well as title/name/configuration/description).
        if (filters.bhk && filters.bhk !== "all") {
            properties = properties.filter((property) =>
                matchesBhkFilter(property, filters.bhk)
            );
        }

        // Minimum and maximum budget (parsed from formatted price strings or numericPrice).
        if (filters.minPrice !== "" || filters.maxPrice !== "") {
            properties = properties.filter((property) =>
                matchesPriceFilter(property, filters.minPrice, filters.maxPrice)
            );
        }

        // Property type filter.
        if (filters.propertyType && filters.propertyType !== "all") {
            properties = properties.filter((property) => {
                const type = String(
                    property.propertyType || ""
                ).toLowerCase();
                const target = String(filters.propertyType).toLowerCase();

                if (target.includes("new")) {
                    return (
                        Boolean(property.isNewLaunch) ||
                        String(property.badge || "").toLowerCase().includes("new") ||
                        String(property.status || "").toLowerCase().includes("launch")
                    );
                }

                if (target === "plot" || target === "land") {
                    return (
                        type.includes("plot") ||
                        type.includes("land")
                    );
                }

                if (target === "commercial") {
                    return (
                        type.includes("commercial") ||
                        type.includes("office") ||
                        type.includes("retail")
                    );
                }

                if (
                    target === "apartment" ||
                    target === "flat" ||
                    target === "residential"
                ) {
                    return (
                        type.includes("apartment") ||
                        type.includes("flat") ||
                        type.includes("residential")
                    );
                }

                return type.includes(target);
            });
        }

        // Smart search: classify query into location, BHK, developer, or property name
        const trimmedQuery = String(searchQuery || "").trim();
        const query = normalizeLocationText(trimmedQuery);

        if (query) {
            const classified = classifyPropertySearch(trimmedQuery, dbLocalities, sourceProperties);

            if (classified.type === "location") {
                properties = properties.filter((property) =>
                    matchesLocationFilter(property, classified.value)
                );
            } else if (classified.type === "bhk") {
                properties = properties.filter((property) =>
                    matchesBhkFilter(property, classified.value)
                );
            } else if (classified.type === "developer") {
                const devTokens = query.split(/\s+/).filter(Boolean);
                properties = properties.filter((property) => {
                    const devText = normalizeLocationText(
                        [property.developer, property.brandName].filter(Boolean).join(" ")
                    );
                    return (
                        devText.includes(query) ||
                        (devTokens.length > 0 && devTokens.every((t) => devText.includes(t)))
                    );
                });
            } else {
                const exactMatches = properties.filter((property) => {
                    const titleVal = String(property.title || "").trim().toLowerCase();
                    const nameVal = String(property.name || "").trim().toLowerCase();
                    const slugVal = String(property.slug || "").trim().toLowerCase();
                    const devVal = String(property.developer || "").trim().toLowerCase();
                    const brandVal = String(property.brandName || "").trim().toLowerCase();
                    return (
                        titleVal === query ||
                        nameVal === query ||
                        slugVal === query ||
                        devVal === query ||
                        brandVal === query
                    );
                });

                if (exactMatches.length > 0) {
                    properties = exactMatches;
                } else {
                    const tokens = query.split(/\s+/).filter(Boolean);
                    properties = properties.filter((property) => {
                        const searchableText = normalizeLocationText(
                            [
                                property.title,
                                property.name,
                                property.projectName,
                                property.developer,
                                property.brandName,
                                property.propertyType,
                                property.slug ? String(property.slug).replace(/-/g, " ") : "",
                            ]
                                .filter(Boolean)
                                .join(" ")
                        );

                        return searchableText.includes(query) || tokens.every((t) => searchableText.includes(t));
                    });
                }
            }
        }

        // Sorting.
        if (filters.sortBy === "price-low-high") {
            properties.sort(
                (a, b) => getSortablePrice(a, Infinity) - getSortablePrice(b, Infinity)
            );
        } else if (filters.sortBy === "price-high-low") {
            properties.sort(
                (a, b) => getSortablePrice(b, -1) - getSortablePrice(a, -1)
            );
        } else {
            properties.sort(
                (a, b) => Number(Boolean(b.featured)) - Number(Boolean(a.featured))
            );
        }

        return properties;
    }, [filters, searchQuery, sourceProperties, dbLocalities]);

    return (
        <div className="buy-properties-page">
            {/* Top header hidden; mobile bottom nav + mobile drawer rendered */}
            <Header hideTopHeader={true} />

            <main>
                {/* Main listings area */}
                <section className="buy-properties-content" id="listings">
                    {/* Sticky Search Bar with Quick Filter Chips */}
                    <div className="buy-properties-sticky-header" id="property-search">
                        <div className="buy-properties-container">
                            {/* Search Filter Bar (Search input + BHK ▾, Area ▾, Property Type ▾, New Projects, Filters, ⇅) */}
                            <div className="buy-properties-search-filter-box">
                                <PropertyFlightSearchBar
                                    filters={filters}
                                    onFilterChange={handleFilterChange}
                                    searchQuery={searchQuery}
                                    onSearchQueryChange={setSearchQuery}
                                    onSearchSubmit={handleSmartSearchSubmit}
                                    onOpenFilterDrawer={() => setMobileFiltersOpen(true)}
                                    totalResults={filteredProperties.length}
                                    showBack={true}
                                />
                            </div>
                        </div>
                    </div>

                    <div className="buy-properties-container">
                        {/* Explore Properties Badge (Scrollable below sticky search bar) */}
                        <div className="buy-properties-explore-badge-wrap buy-properties-explore-badge-wrap--scrollable">
                            <div className="buy-properties-curated-badge">
                                <span className="buy-properties-curated-badge__line" />
                                <span className="buy-properties-curated-badge__sparkle">✦</span>
                                <span className="buy-properties-curated-badge__text">
                                    EXPLORE PROPERTIES
                                </span>
                                <span className="buy-properties-curated-badge__line" />
                            </div>
                        </div>

                        {/* Three-column layout */}
                        <div className="buy-properties-layout">
                            {/* Left: filters (desktop sticky sidebar / mobile slide drawer) */}
                            <div
                                className={`buy-properties-filter-column ${mobileFiltersOpen ? "is-mobile-open" : ""
                                    }`}
                            >
                                {/* Mobile Drawer Backdrop */}
                                <div
                                    className="buy-properties-drawer-backdrop"
                                    onClick={handleCloseMobileFilters}
                                    aria-hidden="true"
                                />

                                <div className="buy-properties-drawer-content">
                                    <PropertyFilters
                                        filters={filters}
                                        onFilterChange={handleFilterChange}
                                        onReset={handleResetFilters}
                                        resultCount={filteredProperties.length}
                                        onCloseMobile={handleCloseMobileFilters}
                                        properties={sourceProperties}
                                        searchQuery={searchQuery}
                                        onSearchQueryChange={setSearchQuery}
                                    />
                                </div>
                            </div>

                            {/* Centre: listings */}
                            <div className="buy-properties-results">
                                <div className="buy-properties-results__header">
                                    <div>
                                        <h2>Available Properties</h2>
                                        <p>
                                            Showing{" "}
                                            <strong>
                                                {filteredProperties.length}
                                            </strong>{" "}
                                            {filteredProperties.length === 1
                                                ? "verified property"
                                                : "verified properties"}
                                        </p>
                                    </div>

                                    {(activeFilterCount > 0 || searchQuery) && (
                                        <button
                                            type="button"
                                            className="buy-properties-clear-button"
                                            onClick={handleResetFilters}
                                        >
                                            Clear all filters
                                        </button>
                                    )}
                                </div>

                                {filteredProperties.length > 0 ? (
                                    <>
                                        <div className="buy-properties-grid">
                                            {filteredProperties.slice(0, visibleCount).map((property) => (
                                                <PropertyListingCard
                                                    key={property.id}
                                                    property={property}
                                                />
                                            ))}
                                        </div>

                                        {filteredProperties.length > visibleCount && (
                                            <div className="buy-properties-view-more-wrap">
                                                <button
                                                    type="button"
                                                    className="buy-properties-view-more-btn"
                                                    onClick={() => setVisibleCount((prev) => prev + 10)}
                                                >
                                                    <span>View More</span>
                                                    <ArrowRight size={16} />
                                                </button>
                                            </div>
                                        )}
                                    </>
                                ) : (
                                    <div className="buy-properties-empty">
                                        <div className="buy-properties-empty__icon">
                                            <Search size={32} />
                                        </div>

                                        <h3>No matching properties found</h3>

                                        <p>
                                            We couldn&apos;t find any properties matching your current criteria.
                                            Try adjusting your locality, BHK preference, or budget filters.
                                        </p>

                                        <button
                                            type="button"
                                            onClick={handleResetFilters}
                                            className="buy-properties-empty__reset-btn"
                                        >
                                            <span>Reset All Filters</span>
                                            <ArrowRight size={16} />
                                        </button>
                                    </div>
                                )}

                                {/* Enquiry call to action */}
                                <div className="buy-properties-enquiry">
                                    <div className="buy-properties-enquiry__text">
                                        <span className="buy-properties-enquiry__eyebrow">
                                            NEED HELP FINDING A HOME?
                                        </span>

                                        <h3>
                                            Let our Pune property experts guide your search.
                                        </h3>

                                        <p>
                                            Share your requirements with our dedicated advisors and receive curated,
                                            verified property recommendations with zero brokerage on select new launches.
                                        </p>
                                    </div>

                                    <Link
                                        href="/#home-contact"
                                        className="buy-properties-enquiry__button"
                                    >
                                        <span>Talk to an Expert</span>
                                        <ArrowRight size={17} />
                                    </Link>
                                </div>
                            </div>

                            {/* Right: advertisements */}
                            <aside className="buy-properties-ad-column">
                                <AdvertisementSidebar />
                            </aside>
                        </div>
                    </div>
                </section>
            </main>

            <Footer />
        </div>
    );
}

export default function BuyProperties({ defaultPropertyType = "", pageTitle = "" }) {
    return <BuyPropertiesContent defaultPropertyType={defaultPropertyType} pageTitle={pageTitle} />;
}
