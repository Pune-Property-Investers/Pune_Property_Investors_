/**
 * Parses a single amenity or bulk list (comma-, semicolon-, pipe-, or newline-separated,
 * including bulleted or numbered lists) into clean, individual amenity names.
 */
export function parseAmenitiesList(raw) {
    if (!raw) return [];
    const text = Array.isArray(raw) ? raw.join("\n") : String(raw);
    return text
        .split(/[\r\n,;|]+/)
        .map((item) =>
            item
                .replace(/^\s*(?:[-*•▪◦‣–—]+|\d+[.)])\s*/, "")
                .replace(/\s+/g, " ")
                .trim()
        )
        .filter(Boolean);
}

/**
 * Merges new amenity items (single or bulk text) into an existing array one by one,
 * skipping empty entries and case-insensitive duplicates.
 */
export function mergeAmenities(existing = [], rawInput) {
    const current = Array.isArray(existing) ? existing : [];
    const seen = new Set(current.map((a) => String(a).trim().toLowerCase()));
    const next = [...current];

    for (const item of parseAmenitiesList(rawInput)) {
        const key = item.toLowerCase();
        if (!seen.has(key)) {
            seen.add(key);
            next.push(item);
        }
    }
    return next;
}
