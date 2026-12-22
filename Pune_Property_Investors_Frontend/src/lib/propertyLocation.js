/**
 * Normalizes Pune locality spelling variants so location filtering and counts
 * match across locality, location, title/name, slug, and description.
 */
export function normalizeLocationText(text) {
    return String(text || "")
        .toLowerCase()
        .replace(/charholi/g, "charoli")
        .replace(/hinjawadi/g, "hinjewadi")
        .replace(/kondhwa/g, "kondwa")
        .replace(/\s+/g, " ")
        .trim();
}

export function getPropertyLocationSearchText(property) {
    if (!property) return "";
    const localityOnly = String(property.locality || "").trim();
    if (localityOnly) {
        return normalizeLocationText(localityOnly);
    }
    const locationOnly = String(property.location || "").trim();
    if (locationOnly) {
        return normalizeLocationText(locationOnly);
    }
    return normalizeLocationText(
        [
            property.city,
            property.title,
            property.name,
            property.projectName,
            property.slug ? String(property.slug).replace(/-/g, " ") : "",
        ]
            .filter(Boolean)
            .join(" ")
    );
}

export function matchesLocationFilter(property, locationFilter) {
    if (!locationFilter || locationFilter === "all") return true;
    const target = normalizeLocationText(locationFilter);
    if (!target) return true;

    const searchable = getPropertyLocationSearchText(property);
    if (searchable.includes(target)) return true;

    // Also match multi-word locality tokens if all tokens appear
    const tokens = target.split(/\s+/).filter(Boolean);
    return tokens.length > 1 && tokens.every((t) => searchable.includes(t));
}
