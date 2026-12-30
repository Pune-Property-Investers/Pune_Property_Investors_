"use client";

import { memo, useCallback, useMemo, useState } from "react";
import dynamic from "next/dynamic";
import Header from "../layouts/Header";
import HeroSection from "../home/HeroSection";
import TrustHighlights from "../home/TrustHighlights";
import FeaturedProperties from "../home/FeaturedProperties";
import NewLaunchProjects from "../home/NewLaunchProjects";
import PropertyReels from "../property-details/PropertyReels";
import BrowseLocations from "../home/BrowseLocations";
import UpcomingProjects from "../home/UpcomingProjects";
import FeaturedProjects from "../home/FeaturedProjects";
import AdvertisementSidebar from "../common/AdvertisementSidebar";
import TrustStats from "../home/TrustStats";
import Workflow from "../home/Workflow";
import DeveloperLogos from "../home/DeveloperLogos";
import Testimonials from "../home/Testimonials";
import HomeContact from "../home/HomeContact";
import CustomContainersRenderer from "../home/CustomContainersRenderer";
import Footer from "../layouts/Footer";
import ErrorBoundary from "../common/ErrorBoundary";
import { homeSections } from "../../lib/homeLayout";
import { useCmsState } from "../../services/liveContent";
import "./Home.css";

const AdvertisementPopup = dynamic(() => import("../common/AdvertisementPopup"), { ssr: false });

const MAIN_COLUMN_TYPES = new Set([
    "trust-highlights",
    "featured-properties",
    "new-launches",
    "property-reels",
    "browse-locations",
    "featured-projects",
    "upcoming-projects",
]);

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

// Memoized per-section boundary so a single API response or tab change never cascades across the entire homepage.
const MemoizedHomeSection = memo(function MemoizedHomeSection({
    section,
    activeTab,
    onTabChange,
    published,
}) {
    return (
        <ErrorBoundary>
            {renderPublishedSection(section, activeTab, onTabChange, published)}
        </ErrorBoundary>
    );
});

// Always fallback immediately to default homepage layout so Phase 1 (Header + Hero + TrustHighlights)
// renders on first paint with ZERO blocking API wait!
const DEFAULT_SECTIONS = homeSections(null);

function Home() {
    const [activeTab, setActiveTab] = useState("");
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
                                    <AdvertisementSidebar customAds={sidebar.data?.items} />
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
