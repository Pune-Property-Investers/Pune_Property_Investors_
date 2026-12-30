"use client";

import "../pages/Home.css";

const HEIGHT_BY_TYPE = {
    "featured-properties": 620,
    "new-launches": 540,
    "property-reels": 460,
    reels: 460,
    shorts: 460,
    "browse-locations": 520,
    "featured-projects": 520,
    "upcoming-projects": 540,
    advertisements: 640,
    workflow: 420,
    "developer-logos": 300,
    testimonials: 420,
    "home-contact": 480,
    "trust-stats": 240,
};

export default function SectionSkeleton({ type = "", anchorId }) {
    const minHeight = HEIGHT_BY_TYPE[type] || 360;
    return (
        <div
            id={anchorId || undefined}
            className="home-section-skeleton"
            style={{ minHeight }}
            aria-hidden="true"
        >
            <div className="home-section-skeleton__shimmer" />
        </div>
    );
}
