"use client";

import { useEffect, useRef, useState } from "react";
import dynamic from "next/dynamic";
import Header from "../layouts/Header";
import HeroSection from "../home/HeroSection";
import TrustHighlights from "../home/TrustHighlights";
import Footer from "../layouts/Footer";
import AdvertisementSidebar from "../common/AdvertisementSidebar";
import ErrorBoundary from "../common/ErrorBoundary";
import { homeSections } from "../../lib/homeLayout";
import { useCmsState } from "../../services/liveContent";
import "./Home.css";

// Lazy-load below-the-fold sections & floating popups to reduce initial JS bundle & improve LCP/INP
const FeaturedProperties = dynamic(() => import("../home/FeaturedProperties"));
const NewLaunchProjects = dynamic(() => import("../home/NewLaunchProjects"));
const PropertyReels = dynamic(() => import("../property-details/PropertyReels"));
const BrowseLocations = dynamic(() => import("../home/BrowseLocations"));
const UpcomingProjects = dynamic(() => import("../home/UpcomingProjects"));
const FeaturedProjects = dynamic(() => import("../home/FeaturedProjects"));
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

const deferredSections = {
    "featured-properties": "featured-properties", "new-launches": "new-launch-projects",
    "property-reels": "", reels: "", shorts: "", "browse-locations": "browse-locations",
    "featured-projects": "projects", "upcoming-projects": "upcoming-projects",
    "developer-logos": "", testimonials: "testimonials", workflow: "", "trust-stats": "",
};

// Keep anchor targets available while carousels and embeds are outside the viewport.
function NearbySection({ type, children, showcasesReady, setShowcasesReady }) {
    const marker = useRef(null);
    const [near, setNear] = useState(false);
    // These two carousels share the same property link lookup.
    const showcase = type === "featured-properties" || type === "new-launches";
    const visible = showcase ? showcasesReady : near;
    const setVisible = showcase ? setShowcasesReady : setNear;
    const anchor = deferredSections[type];
    useEffect(() => {
        if (visible || anchor === undefined) return;
        if (!window.IntersectionObserver) {
            setVisible(true);
            return;
        }
        const observer = new IntersectionObserver(entries => {
            if (entries.some(entry => entry.isIntersecting)) setVisible(true);
        }, { rootMargin: showcase ? "0px" : "350px 0px" });
        observer.observe(marker.current);
        return () => observer.disconnect();
    }, [anchor, visible, setVisible, showcase]);
    if (visible || anchor === undefined) return children;
    return <div ref={marker} id={anchor || undefined} style={{ minHeight: 480 }} aria-hidden="true" />;
}

function Home() {
    const [activeTab, setActiveTab] = useState("");
    const [showcasesReady, setShowcasesReady] = useState(false);
    const { data: published, error, retry } = useCmsState("layout");
    const sections = published ? [...homeSections(published.homepage)]
        .filter(section => section?.enabled)
        .sort((a, b) => (a.order ?? 0) - (b.order ?? 0)) : [];
    const render = section => (
        <ErrorBoundary key={section.id}>
            <NearbySection type={section.type} showcasesReady={showcasesReady} setShowcasesReady={setShowcasesReady}>
                {renderPublishedSection(section, activeTab, setActiveTab, published)}
            </NearbySection>
        </ErrorBoundary>
    );
    const sidebar = sections.find(section => section.type === "advertisements");
    const main = sections.filter(section => MAIN_COLUMN_TYPES.has(section.type));
    return (
        <>
            <Header />
            <main className="home-page" aria-busy={!published && !error}>
                {error && <p role="alert">Unable to load homepage sections. <button onClick={retry}>Try again</button></p>}
                {!published && !error && <div style={{ minHeight: "100dvh" }} />}
                {sections.filter(section => section.type === "hero").map(render)}
                {(main.length > 0 || sidebar) && (
                    <div className="home-page__content-layout">
                        <div className="home-page__main-content">{main.map(render)}</div>
                        {sidebar && (
                            <aside className="home-page__sidebar">
                                <ErrorBoundary><AdvertisementSidebar customAds={sidebar.data?.items} /></ErrorBoundary>
                            </aside>
                        )}
                    </div>
                )}
                {sections.filter(section => !["hero", "advertisements"].includes(section.type) && !MAIN_COLUMN_TYPES.has(section.type)).map(render)}
            </main>
            <Footer />
            <ErrorBoundary><AdvertisementPopup /></ErrorBoundary>
        </>
    );
}

export default Home;
