import { normalizeLocationText } from "./propertyLocation";

export const DEFAULT_PUNE_LOCALITIES = [
    "Kharadi",
    "New Kharadi",
    "Hinjewadi",
    "Hinjawadi",
    "Wakad",
    "Baner",
    "Balewadi",
    "Hadapsar",
    "Kothrud",
    "Viman Nagar",
    "Bavdhan",
    "NIBM",
    "Magarpatta",
    "Kalyani Nagar",
    "Aundh",
    "Ravet",
    "Punawale",
    "Tathawade",
    "Mahalunge",
    "Undri",
    "Pisoli",
    "Wagholi",
    "Dhanori",
    "Charholi",
    "Moshi",
    "Chakan",
    "Mundhwa",
    "Keshav Nagar",
    "Lohegaon",
    "Sus",
    "Pashan",
    "PCMC",
];

function normalizePlain(text) {
    return String(text || "")
        .toLowerCase()
        .replace(/['’]s\b/g, "")
        .replace(/['’]/g, "")
        .replace(/[^a-z0-9]+/g, " ")
        .trim();
}

/**
 * Classifies a free-text property search query into one of:
 * - { type: "bhk", value: "1" | "2" | "3" | "4+" }
 * - { type: "location", value: string }
 * - { type: "developer", value: string }
 * - { type: "property", value: string }
 * - { type: "empty", value: "" }
 */
export function classifyPropertySearch(rawQuery, knownLocalities = [], properties = []) {
    const trimmed = String(rawQuery || "").trim();
    if (!trimmed) {
        return { type: "empty", value: "" };
    }

    // 1. Check for BHK query (e.g., "2 bhk", "3bhk", "4+ bhk", "2 bhk flats")
    const bhkMatch = trimmed.match(
        /^(?:(\d(?:\.\d+)?)\s*(\+?)\s*bhk(?:\s+(?:flat|flats|apartment|apartments|home|homes|in\s+pune))?|bhk\s*(\d(?:\.\d+)?))$/i
    );
    if (bhkMatch) {
        const num = Number(bhkMatch[1] || bhkMatch[3]);
        const hasPlus = Boolean(bhkMatch[2]);
        if (Number.isFinite(num) && num > 0) {
            const bhkVal = num >= 4 || hasPlus ? "4+" : String(Math.floor(num));
            return { type: "bhk", value: bhkVal };
        }
    }

    // 2. Check for known Pune locality
    const normLocQuery = normalizeLocationText(trimmed);
    const localityCandidates = Array.from(
        new Set([...(Array.isArray(knownLocalities) ? knownLocalities : []), ...DEFAULT_PUNE_LOCALITIES])
    )
        .map((l) => String(l || "").trim())
        .filter((l) => l && l.toLowerCase() !== "all pune" && l.toLowerCase() !== "all");

    const matchedLocality = localityCandidates.find(
        (loc) => normalizeLocationText(loc) === normLocQuery
    );
    if (matchedLocality) {
        return { type: "location", value: matchedLocality };
    }

    if (Array.isArray(properties) && properties.length > 0) {
        const matchesPropertyLocality = properties.some((p) => {
            const locParts = [p?.locality, p?.location]
                .filter(Boolean)
                .flatMap((v) => String(v).split(","))
                .map((part) => normalizeLocationText(part))
                .filter(Boolean);
            return locParts.includes(normLocQuery);
        });
        if (matchesPropertyLocality) {
            return { type: "location", value: trimmed };
        }
    }

    // 3. Check for developer / builder query (when not an exact property title/name match)
    const normQ = normalizePlain(trimmed);
    if (normQ.length >= 2 && Array.isArray(properties) && properties.length > 0) {
        const isExactPropertyTitle = properties.some((p) =>
            [p?.title, p?.name, p?.projectName, p?.slug]
                .map(normalizePlain)
                .some((val) => val && val === normQ)
        );
        if (!isExactPropertyTitle) {
            const hasDeveloperMatch = properties.some((p) => {
                const dev = normalizePlain(p?.developer || p?.brandName || "");
                if (!dev) return false;
                return dev === normQ || dev.split(/\s+/).includes(normQ) || dev.includes(normQ);
            });
            if (hasDeveloperMatch) {
                return { type: "developer", value: trimmed };
            }
        }
    }

    // 4. Default: property / project name search
    return { type: "property", value: trimmed };
}
