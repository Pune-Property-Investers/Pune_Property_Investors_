const basePath = process.env.NEXT_PUBLIC_BASE_PATH || "";
const API_ORIGIN = (process.env.NEXT_PUBLIC_API_URL || "https://api.ppiinfra.com/api").replace(/\/api\/?$/, "");

export function resolveFestivalAssetUrl(rawUrl, fallback = "") {
    const val = String(rawUrl || "").trim();
    if (!val || val.includes("santa_clean.webp") || val.includes("santa_clean.gif")) {
        return fallback ? resolveFestivalAssetUrl(fallback, "") : "";
    }
    if (val.startsWith("http://") || val.startsWith("https://") || val.startsWith("data:")) {
        return val;
    }
    if (val.startsWith("/media/") || val.startsWith("/uploads/")) {
        return `${API_ORIGIN}${val}`;
    }
    if (val.startsWith("/")) {
        return `${basePath}${val}`;
    }
    return val;
}

export const FESTIVAL_PRESETS = [
    { id: "christmas", label: "Christmas Celebration", defaultName: "Christmas Celebration" },
    { id: "new_year", label: "New Year Celebration", defaultName: "Happy New Year 2027" },
    { id: "diwali", label: "Diwali Festival of Lights", defaultName: "Diwali Celebration" },
    { id: "holi", label: "Holi Festival of Colors", defaultName: "Holi Celebration" },
    { id: "independence_day", label: "Independence Day", defaultName: "Independence Day" },
    { id: "republic_day", label: "Republic Day", defaultName: "Republic Day" },
];

export const DEFAULT_FESTIVAL_CONFIG = {
    enabled: false,
    forceActive: false,
    festivalType: "christmas",
    festivalName: "Christmas Celebration",
    startAt: "2026-12-25T00:00:00+05:30",
    endAt: "2026-12-26T00:00:00+05:30",
    timezone: "Asia/Kolkata",
    scope: "all", // "all" | "homepage"
    mobileAnimations: true,
    santa: {
        enabled: true,
        assetUrl: "/images/festival/Christmas.gif",
        fallbackUrl: "/images/festival/Christmas.gif",
        desktopWidth: 220,
        tabletWidth: 175,
        mobileWidth: 130,
        flightSpeed: 1,
        minDelaySec: 20,
        maxDelaySec: 45,
        randomDirection: true,
        floatingIntensity: 1,
        goldenTrail: true,
    },
    gifts: {
        enabled: true,
        countPerFlight: 7,
        size: 24,
        fallingSpeed: 1,
        sparkleIntensity: 1,
    },
    snowfall: {
        enabled: false,
        intensity: "medium", // "low" | "medium" | "high"
        flakeSize: 1,
        fallingSpeed: 1,
        windIntensity: 1,
        footerAccumulation: false,
        containerAccumulation: false,
        maxAccumulationHeight: 28,
        meltingSpeed: 1,
    },
    cursorSnowball: {
        enabled: false,
        size: 14,
        particleCount: 11,
        durationMs: 600,
        mobileTouch: true,
    },
};

export function mergeFestivalConfig(raw) {
    if (!raw || typeof raw !== "object") return DEFAULT_FESTIVAL_CONFIG;
    return {
        ...DEFAULT_FESTIVAL_CONFIG,
        ...raw,
        santa: { ...DEFAULT_FESTIVAL_CONFIG.santa, ...(raw.santa || {}) },
        gifts: { ...DEFAULT_FESTIVAL_CONFIG.gifts, ...(raw.gifts || {}) },
        snowfall: { ...DEFAULT_FESTIVAL_CONFIG.snowfall, ...(raw.snowfall || {}) },
        cursorSnowball: { ...DEFAULT_FESTIVAL_CONFIG.cursorSnowball, ...(raw.cursorSnowball || {}) },
    };
}

/**
 * Checks whether the configured festival schedule is active at `nowMs`.
 * Dates without an explicit offset are interpreted in Asia/Kolkata (+05:30).
 */
export function isFestivalScheduleActive(config, nowMs = Date.now()) {
    if (!config || !config.enabled) return false;
    if (config.forceActive) return true;

    const parseIst = (val) => {
        if (!val) return NaN;
        const s = String(val).trim();
        if (/[+-]\d{2}:\d{2}|Z$/i.test(s)) {
            return Date.parse(s);
        }
        return Date.parse(`${s}+05:30`);
    };

    const startMs = parseIst(config.startAt);
    const endMs = parseIst(config.endAt);

    if (Number.isFinite(startMs) && nowMs < startMs) return false;
    if (Number.isFinite(endMs) && nowMs > endMs) return false;
    return true;
}

/**
 * Excludes admin, SEO, and auth pages by default, and enforces homepage-only scope when configured.
 */
export function shouldRenderFestivalOnRoute(pathname, config) {
    const p = String(pathname || "/").toLowerCase();
    if (
        p.startsWith("/admin") ||
        p.startsWith("/seo") ||
        p.startsWith("/login") ||
        p.startsWith("/api")
    ) {
        return false;
    }
    if (config?.scope === "homepage") {
        return p === "/" || p === "";
    }
    return true;
}

/**
 * Converts an ISO / +05:30 timestamp string to `YYYY-MM-DDTHH:mm` in Asia/Kolkata for <input type="datetime-local">.
 */
export function toIstDatetimeLocal(isoStr) {
    if (!isoStr) return "";
    const ms = Date.parse(String(isoStr).includes("+") || String(isoStr).endsWith("Z") ? isoStr : `${isoStr}+05:30`);
    if (!Number.isFinite(ms)) return "";
    const istDate = new Date(ms + 5.5 * 60 * 60 * 1000);
    return istDate.toISOString().slice(0, 16);
}

/**
 * Converts `YYYY-MM-DDTHH:mm` (entered as IST) into an explicit `+05:30` ISO string.
 */
export function fromIstDatetimeLocal(localStr) {
    if (!localStr) return "";
    const clean = String(localStr).trim();
    if (!clean) return "";
    return clean.length === 16 ? `${clean}:00+05:30` : `${clean}+05:30`;
}
