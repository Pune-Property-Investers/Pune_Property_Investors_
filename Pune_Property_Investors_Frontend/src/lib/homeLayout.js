// Layout only for installations without a saved section list. An explicit [] stays empty.
export function homeSections(homepage) {
    if (Array.isArray(homepage?.sections)) return homepage.sections;
    return [
        "hero", "trust-highlights", "featured-properties", "new-launches", "property-reels",
        "browse-locations", "featured-projects", "upcoming-projects", "advertisements",
        "workflow", "developer-logos", "testimonials", "home-contact", "trust-stats",
    ].map((type, order) => ({ type, order, id: type, enabled: true, data: {} }));
}
