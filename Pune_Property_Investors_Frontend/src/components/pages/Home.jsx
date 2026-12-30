"use client";

import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Header from "../layouts/Header";
import HeroSection from "../home/HeroSection";
import TrustHighlights from "../home/TrustHighlights";
import SectionSkeleton from "../home/SectionSkeleton";
import Footer from "../layouts/Footer";
import ErrorBoundary from "../common/ErrorBoundary";
import { homeSections } from "../../lib/homeLayout";
import { useCmsState } from "../../services/liveContent";
import "./Home.css";

// Code-split below-the-fold sections & floating popups to minimize initial JS execution
const FeaturedProperties = dynamic(() => import("../home/FeaturedProperties"));
const NewLaunchProjects = dynamic(() => import("../home/NewLaunchProjects"));
const PropertyReels = dynamic(() => import("../property-details/PropertyReels"));
const BrowseLocations = dynamic(() => import("../home/BrowseLocations"));
const UpcomingProjects = dynamic(() => import("../home/UpcomingProjects"));
const FeaturedProjects = dynamic(() => import("../home/FeaturedProjects"));
const AdvertisementSidebar = dynamic(() => import("../common/AdvertisementSidebar"));
const AdvertisementPopup = dynamic(() => import("../common/AdvertisementPopup"), { ssr: false });
const TrustStats = dynamic(() => import("../home/TrustStats"));
const Workflow = dynamic(() => import("../home/Workflow"));
const DeveloperLogos = dynamic(() => import("../home/DeveloperLogos"));
const Testimonials = dynamic(() => import("../home/Testimonials"));
const HomeContact = dynamic(() => import("../home/HomeContact"));
const CustomContainersRenderer = dynamic(() => import("../home/CustomContainersRenderer"));

const MAIN_COLUMN_TYPES = new Set([
    "trust-highlights",
    "featured-properties",
    "new-launches",
    "property-reels",
    "browse-locations",
    "featured-projects",
    "upcoming-projects",
]);

// Phase-based anchor targets & viewport prefetch margins (zero artificial delays!)
const SECTION_LOADING_CONFIG = {
    // Phase 1 (Critical): immediate mount, never deferred
    // Phase 2 (High Priority): eager near-fold prefetch
    "featured-properties": { anchor: "featured-properties", rootMargin: "250px 0px", phase: 2 },
    "featured-projects": { anchor: "projects", rootMargin: "450px 0px", phase: 2 },
    // Phase 3 (Background): load shortly before entering viewport
    "new-launches": { anchor: "new-launch-projects", rootMargin: "450px 0px", phase: 3 },
    "browse-locations": { anchor: "browse-locations", rootMargin: "450px 0px", phase: 3 },
    "upcoming-projects": { anchor: "upcoming-projects", rootMargin: "450px 0px", phase: 3 },
    advertisements: { anchor: "", rootMargin: "350px 0px", phase: 3 },
    // Phase 4 (Deferred): load when approaching viewport
    "property-reels": { anchor: "", rootMargin: "350px 0px", phase: 4 },
    reels: { anchor: "", rootMargin: "350px 0px", phase: 4 },
    shorts: { anchor: "", rootMargin: "350px 0px", phase: 4 },
    workflow: { anchor: "", rootMargin: "300px 0px", phase: 4 },
    "developer-logos": { anchor: "", rootMargin: "300px 0px", phase: 4 },
    testimonials: { anchor: "testimonials", rootMargin: "300px 0px", phase: 4 },
    "home-contact": { anchor: "home-contact", rootMargin: "300px 0px", phase: 4 },
    "trust-stats": { anchor: "", rootMargin: "300px 0px", phase: 4 },
};

function renderPublishedSection(section, activeTab, setActiveTab, published) {
    if (!section?.enabled) return null;
    const data = section.data || {};

    switch (section.type) {
        case "hero":
            return (
                <HeroSection
                    key={section.id}
                    activeTab={activeTab}
                    onTabChange={setActiveTab}
                    previewData={data}
                />
            );
        case "trust-highlights":
            return <TrustHighlights key={section.id} previewData={data} />;
        case "featured-properties":
            return <FeaturedProperties key={section.id} filters={{ projectType: activeTab }} previewData={data} />;
        case "new-launches":
            return <NewLaunchProjects key={section.id} previewData={data} />;
        case "property-reels":
        case "shorts":
        case "reels":
            return <PropertyReels key={section.id} previewData={data} />;
        case "browse-locations":
            return <BrowseLocations key={section.id} customLocations={published?.locations} previewData={data} />;
        case "featured-projects":
            return (
                <FeaturedProjects
                    key={section.id}
                    previewData={data}
                    customProjects={published?.projects}
                />
            );
        case "upcoming-projects":
            return <UpcomingProjects key={section.id} previewData={data} />;
        case "scroll-story-properties":
        case "featured-prop":
            return null;
        case "workflow":
            return <Workflow key={section.id} previewData={data} />;
        case "developer-logos":
            return <DeveloperLogos key={section.id} previewData={data} />;
        case "testimonials":
            return (
                <Testimonials
                    key={section.id}
                    previewData={data}
                    customTestimonials={published?.testimonials}
                />
            );
        case "home-contact":
            return <HomeContact key={section.id} previewData={data} />;
        case "smart-calculator":
            return null;
        case "trust-stats":
            return <TrustStats key={section.id} previewData={data} />;
        case "custom-containers":
        case "custom-container":
        case "container":
            return (
                <CustomContainersRenderer
                    key={section.id}
                    containers={data.containers || data.items}
                    title={data.heading || data.title}
                    eyebrow={data.eyebrow}
                />
            );
        default:
            return null;
    }
}

// Viewport-aware section loader with reserved skeleton height to prevent CLS.
// Preserves anchor IDs for hash navigation and fast-scroll discoverability.
function NearbySection({ type, children, showcasesReady, setShowcasesReady }) {
    const marker = useRef(null);
    const [near, setNear] = useState(false);
    const cfg = SECTION_LOADING_CONFIG[type];
    const showcase = type === "featured-properties" || type === "new-launches";
    const visible = showcase ? showcasesReady : near;
    const setVisible = showcase ? setShowcasesReady : setNear;

    useEffect(() => {
        if (visible || !cfg) return;
        if (typeof window === "undefined" || !window.IntersectionObserver) {
            setVisible(true);
            return;
        }
        const el = marker.current;
        if (!el) return;
        const observer = new IntersectionObserver(
            (entries) => {
                if (entries.some((entry) => entry.isIntersecting)) {
                    setVisible(true);
                    observer.disconnect();
                }
            },
            { rootMargin: cfg.rootMargin }
        );
        observer.observe(el);
        return () => observer.disconnect();
    }, [cfg, visible, setVisible]);

    if (!cfg || visible) return children;
    return (
        <div ref={marker} style={{ width: "100%" }}>
            <SectionSkeleton type={type} anchorId={cfg.anchor} />
        </div>
    );
}

// Memoized per-section boundary so a single API response or tab change never cascades across the entire homepage.
const MemoizedHomeSection = memo(function MemoizedHomeSection({
    section,
    activeTab,
    onTabChange,
    published,
    showcasesReady,
    setShowcasesReady,
}) {
    return (
        <ErrorBoundary>
            <NearbySection
                type={section.type}
                showcasesReady={showcasesReady}
                setShowcasesReady={setShowcasesReady}
            >
                {renderPublishedSection(section, activeTab, onTabChange, published)}
            </NearbySection>
        </ErrorBoundary>
    );
});

// Always fallback immediately to default homepage layout so Phase 1 (Header + Hero + TrustHighlights)
// renders on first paint with ZERO blocking API wait!
const DEFAULT_SECTIONS = homeSections(null);

function Home() {
    const [activeTab, setActiveTab] = useState("");
    const [showcasesReady, setShowcasesReady] = useState(false);
    const { data: published } = useCmsState("layout");
    const handleTabChange = useCallback((tab) => setActiveTab(tab), []);

    // Once CMS layout arrives, smoothly adopt its enabled flags and ordering without unmounting Hero.
    const sections = useMemo(() => {
        const source = published ? homeSections(published.homepage) : DEFAULT_SECTIONS;
        return [...source]
            .filter((section) => section?.enabled)
            .sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
    }, [published]);

    const render = (section) => (
        <MemoizedHomeSection
            key={section.type === "hero" ? "hero-stable" : section.id}
            section={section}
            activeTab={section.type === "hero" || section.type === "featured-properties" ? activeTab : ""}
            onTabChange={handleTabChange}
            published={published}
            showcasesReady={showcasesReady}
            setShowcasesReady={setShowcasesReady}
        />
    );

    const sidebar = sections.find((section) => section.type === "advertisements");
    const main = sections.filter((section) => MAIN_COLUMN_TYPES.has(section.type));
    const heroes = sections.filter((section) => section.type === "hero");
    const footerSections = sections.filter(
        (section) => !["hero", "advertisements"].includes(section.type) && !MAIN_COLUMN_TYPES.has(section.type)
    );

    return (
        <>
            <Header />
            <main className="home-page">
                {heroes.map(render)}
                {(main.length > 0 || sidebar) && (
                    <div className="home-page__content-layout">
                        <div className="home-page__main-content">{main.map(render)}</div>
                        {sidebar && (
                            <aside className="home-page__sidebar">
                                <ErrorBoundary>
                                    <NearbySection
                                        type="advertisements"
                                        showcasesReady={showcasesReady}
                                        setShowcasesReady={setShowcasesReady}
                                    >
                                        <AdvertisementSidebar customAds={sidebar.data?.items} />
                                    </NearbySection>
                                </ErrorBoundary>
                            </aside>
                        )}
                    </div>
                )}
                {footerSections.map(render)}
            </main>
            <Footer />
            <ErrorBoundary><AdvertisementPopup /></ErrorBoundary>
        </>
    );
}

export default Home;
