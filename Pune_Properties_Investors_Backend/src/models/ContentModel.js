import { AdvertisementModel } from "./AdvertisementModel.js";
import { query } from "../config/db.js";
import { cache } from "../utils/cache.js";
import { LocationModel } from "./LocationModel.js";
import { ProjectModel } from "./ProjectModel.js";
import { PropertyModel } from "./PropertyModel.js";
import { ArticleModel } from "./ArticleModel.js";
import { DeveloperModel } from "./DeveloperModel.js";
import { CareerModel } from "./CareerModel.js";

const KEYS = {
    homepageDraft: "cms_homepage_draft",
    homepagePublished: "cms_homepage_published",
    festivalPopup: "cms_festival_popup",
    shorts: "cms_shorts",
    testimonials: "cms_testimonials",
    advertisements: "cms_advertisements",
    insightsSlides: "cms_insights_slides",
    pageBackgrounds: "cms_page_backgrounds",
    festivalCelebration: "cms_festival_celebration",
    universalReelThumbnail: "cms_universal_reel_thumbnail"
};

const DEFAULT_FESTIVAL_CELEBRATION = {
    enabled: true,
    forceActive: false,
    festivalType: "christmas",
    festivalName: "Christmas Celebration",
    startAt: "2026-12-25T00:00:00+05:30",
    endAt: "2026-12-26T00:00:00+05:30",
    timezone: "Asia/Kolkata",
    scope: "all",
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
        enabled: true,
        intensity: "medium",
        flakeSize: 1,
        fallingSpeed: 1,
        windIntensity: 1,
        footerAccumulation: true,
        containerAccumulation: true,
        maxAccumulationHeight: 28,
        meltingSpeed: 1,
    },
    cursorSnowball: {
        enabled: true,
        size: 14,
        particleCount: 11,
        durationMs: 600,
        mobileTouch: true,
    },
};

async function readSetting(sectionKey, defaultValue = null) {
    const rows = await query("SELECT section_data FROM settings WHERE section_key = ? LIMIT 1", [sectionKey]);
    if (rows && rows.length > 0 && rows[0].section_data !== undefined) {
        const raw = rows[0].section_data;
        return typeof raw === "string" ? JSON.parse(raw) : raw;
    }
    return defaultValue;
}

async function writeSetting(sectionKey, data) {
    await query(
        `INSERT INTO settings (section_key, section_data)
         VALUES (?, ?)
         ON DUPLICATE KEY UPDATE section_data = VALUES(section_data), updated_at = CURRENT_TIMESTAMP`,
        [sectionKey, JSON.stringify(data)]
    );
    cache.invalidate("content:public:");
}

export const ContentModel = {
    async getHomepage() {
        const [draft, published] = await Promise.all([
            readSetting(KEYS.homepageDraft, null),
            readSetting(KEYS.homepagePublished, null)
        ]);
        return { draft, published };
    },

    async saveHomepageDraft(draft) {
        const nextDraft = { ...draft, status: "Draft", updatedAt: new Date().toISOString() };
        await writeSetting(KEYS.homepageDraft, nextDraft);
        return nextDraft;
    },

    async publishHomepage(payload) {
        const base = payload && Object.keys(payload).length ? payload : await readSetting(KEYS.homepageDraft);
        if (!Array.isArray(base?.sections)) {
            throw Object.assign(new Error("Homepage sections are required"), { statusCode: 400 });
        }
        const published = {
            ...base,
            status: "Published",
            publishedAt: new Date().toISOString()
        };
        await Promise.all([
            writeSetting(KEYS.homepagePublished, published),
            writeSetting(KEYS.homepageDraft, published)
        ]);
        return published;
    },

    async getFestivalPopup() {
        return readSetting(KEYS.festivalPopup, null);
    },

    async updateFestivalPopup(payload) {
        const current = (await readSetting(KEYS.festivalPopup, {})) || {};
        const updated = { ...current, ...payload };
        await writeSetting(KEYS.festivalPopup, updated);
        return updated;
    },

    async getShorts() {
        return readSetting(KEYS.shorts, []);
    },

    async updateShorts(payload) {
        const list = Array.isArray(payload) ? payload : (Array.isArray(payload?.shorts) ? payload.shorts : []);
        await writeSetting(KEYS.shorts, list);
        return list;
    },

    async getTestimonials() {
        return readSetting(KEYS.testimonials, []);
    },

    async updateTestimonials(payload) {
        const list = Array.isArray(payload) ? payload : (Array.isArray(payload?.testimonials) ? payload.testimonials : []);
        await writeSetting(KEYS.testimonials, list);
        return list;
    },

    async getAdvertisements() {
        const saved = await readSetting(KEYS.advertisements);
        return saved ?? AdvertisementModel.list();
    },

    async updateAdvertisements(payload) {
        const list = Array.isArray(payload) ? payload : (Array.isArray(payload?.advertisements) ? payload.advertisements : []);
        await writeSetting(KEYS.advertisements, list);
        return list;
    },

    async getInsightsSlides() {
        return readSetting(KEYS.insightsSlides, []);
    },

    async updateInsightsSlides(payload) {
        const list = Array.isArray(payload) ? payload : (Array.isArray(payload?.slides) ? payload.slides : []);
        await writeSetting(KEYS.insightsSlides, list);
        return list;
    },

    async getPageBackgrounds() {
        return readSetting(KEYS.pageBackgrounds, {
            career: "",
            insights: "",
            about: "",
            careerSubImages: [],
        });
    },

    async updatePageBackgrounds(payload) {
        const current = (await readSetting(KEYS.pageBackgrounds, {})) || {};
        const updated = {
            career: payload?.career !== undefined ? String(payload.career || "") : (current.career || ""),
            insights: payload?.insights !== undefined ? String(payload.insights || "") : (current.insights || ""),
            about: payload?.about !== undefined ? String(payload.about || "") : (current.about || ""),
            careerSubImages: Array.isArray(payload?.careerSubImages)
                ? payload.careerSubImages.map((u) => String(u || "").trim()).filter(Boolean)
                : (Array.isArray(current.careerSubImages) ? current.careerSubImages : []),
        };
        await writeSetting(KEYS.pageBackgrounds, updated);
        return updated;
    },

    async getFestivalCelebration() {
        const stored = await readSetting(KEYS.festivalCelebration, null);
        if (!stored || typeof stored !== "object") {
            return DEFAULT_FESTIVAL_CELEBRATION;
        }
        return {
            ...DEFAULT_FESTIVAL_CELEBRATION,
            ...stored,
            santa: { ...DEFAULT_FESTIVAL_CELEBRATION.santa, ...(stored.santa || {}) },
            gifts: { ...DEFAULT_FESTIVAL_CELEBRATION.gifts, ...(stored.gifts || {}) },
            snowfall: { ...DEFAULT_FESTIVAL_CELEBRATION.snowfall, ...(stored.snowfall || {}) },
            cursorSnowball: { ...DEFAULT_FESTIVAL_CELEBRATION.cursorSnowball, ...(stored.cursorSnowball || {}) },
        };
    },

    async updateFestivalCelebration(payload = {}) {
        const current = await this.getFestivalCelebration();
        const clampNum = (v, min, max, fallback) => {
            const n = Number(v);
            return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
        };
        const updated = {
            enabled: payload.enabled !== undefined ? Boolean(payload.enabled) : current.enabled,
            forceActive: payload.forceActive !== undefined ? Boolean(payload.forceActive) : Boolean(current.forceActive),
            festivalType: String(payload.festivalType || current.festivalType || "christmas").slice(0, 40),
            festivalName: String(payload.festivalName ?? current.festivalName ?? "Christmas Celebration").slice(0, 120),
            startAt: String(payload.startAt || current.startAt || DEFAULT_FESTIVAL_CELEBRATION.startAt),
            endAt: String(payload.endAt || current.endAt || DEFAULT_FESTIVAL_CELEBRATION.endAt),
            timezone: String(payload.timezone || current.timezone || "Asia/Kolkata"),
            scope: payload.scope === "homepage" ? "homepage" : "all",
            mobileAnimations: payload.mobileAnimations !== undefined ? Boolean(payload.mobileAnimations) : current.mobileAnimations,
            santa: {
                enabled: payload.santa?.enabled !== undefined ? Boolean(payload.santa.enabled) : current.santa.enabled,
                assetUrl: String(payload.santa?.assetUrl ?? current.santa.assetUrl ?? "/images/festival/Christmas.gif"),
                fallbackUrl: String(payload.santa?.fallbackUrl ?? current.santa.fallbackUrl ?? "/images/festival/Christmas.gif"),
                desktopWidth: clampNum(payload.santa?.desktopWidth, 120, 360, current.santa.desktopWidth),
                tabletWidth: clampNum(payload.santa?.tabletWidth, 100, 280, current.santa.tabletWidth),
                mobileWidth: clampNum(payload.santa?.mobileWidth, 80, 220, current.santa.mobileWidth),
                flightSpeed: clampNum(payload.santa?.flightSpeed, 0.4, 2.5, current.santa.flightSpeed),
                minDelaySec: clampNum(payload.santa?.minDelaySec, 3, 180, current.santa.minDelaySec),
                maxDelaySec: clampNum(payload.santa?.maxDelaySec, 5, 300, current.santa.maxDelaySec),
                randomDirection: payload.santa?.randomDirection !== undefined ? Boolean(payload.santa.randomDirection) : current.santa.randomDirection,
                floatingIntensity: clampNum(payload.santa?.floatingIntensity, 0, 2.5, current.santa.floatingIntensity),
                goldenTrail: payload.santa?.goldenTrail !== undefined ? Boolean(payload.santa.goldenTrail) : current.santa.goldenTrail,
            },
            gifts: {
                enabled: payload.gifts?.enabled !== undefined ? Boolean(payload.gifts.enabled) : current.gifts.enabled,
                countPerFlight: clampNum(payload.gifts?.countPerFlight, 1, 15, current.gifts.countPerFlight),
                size: clampNum(payload.gifts?.size, 14, 48, current.gifts.size),
                fallingSpeed: clampNum(payload.gifts?.fallingSpeed, 0.4, 2.5, current.gifts.fallingSpeed),
                sparkleIntensity: clampNum(payload.gifts?.sparkleIntensity, 0, 2.5, current.gifts.sparkleIntensity),
            },
            snowfall: {
                enabled: payload.snowfall?.enabled !== undefined ? Boolean(payload.snowfall.enabled) : current.snowfall.enabled,
                intensity: ["low", "medium", "high"].includes(payload.snowfall?.intensity)
                    ? payload.snowfall.intensity
                    : current.snowfall.intensity,
                flakeSize: clampNum(payload.snowfall?.flakeSize, 0.5, 2.5, current.snowfall.flakeSize),
                fallingSpeed: clampNum(payload.snowfall?.fallingSpeed, 0.4, 2.5, current.snowfall.fallingSpeed),
                windIntensity: clampNum(payload.snowfall?.windIntensity, 0, 2.5, current.snowfall.windIntensity),
                footerAccumulation: payload.snowfall?.footerAccumulation !== undefined ? Boolean(payload.snowfall.footerAccumulation) : current.snowfall.footerAccumulation,
                containerAccumulation: payload.snowfall?.containerAccumulation !== undefined ? Boolean(payload.snowfall.containerAccumulation) : current.snowfall.containerAccumulation,
                maxAccumulationHeight: clampNum(payload.snowfall?.maxAccumulationHeight, 10, 45, current.snowfall.maxAccumulationHeight),
                meltingSpeed: clampNum(payload.snowfall?.meltingSpeed, 0.2, 3, current.snowfall.meltingSpeed),
            },
            cursorSnowball: {
                enabled: payload.cursorSnowball?.enabled !== undefined ? Boolean(payload.cursorSnowball.enabled) : current.cursorSnowball.enabled,
                size: clampNum(payload.cursorSnowball?.size, 8, 28, current.cursorSnowball.size),
                particleCount: clampNum(payload.cursorSnowball?.particleCount, 6, 20, current.cursorSnowball.particleCount),
                durationMs: clampNum(payload.cursorSnowball?.durationMs, 350, 1000, current.cursorSnowball.durationMs),
                mobileTouch: payload.cursorSnowball?.mobileTouch !== undefined ? Boolean(payload.cursorSnowball.mobileTouch) : current.cursorSnowball.mobileTouch,
            },
        };
        if (updated.santa.maxDelaySec < updated.santa.minDelaySec) {
            updated.santa.maxDelaySec = updated.santa.minDelaySec;
        }
        await writeSetting(KEYS.festivalCelebration, updated);
        return updated;
    },

    async getUniversalReelThumbnail() {
        const stored = await readSetting(KEYS.universalReelThumbnail, null);
        const defAdj = { zoom: 100, posX: 50, posY: 50 };
        if (!stored || typeof stored !== "object") {
            return { thumbnail: "", imageAdjustment: defAdj, reelAdjustments: {} };
        }
        return {
            thumbnail: String(stored.thumbnail || ""),
            imageAdjustment: { ...defAdj, ...(stored.imageAdjustment || {}) },
            reelAdjustments: stored.reelAdjustments && typeof stored.reelAdjustments === "object"
                ? stored.reelAdjustments
                : {},
        };
    },

    async updateUniversalReelThumbnail(payload = {}) {
        const current = await this.getUniversalReelThumbnail();
        const clampNum = (v, min, max, fallback) => {
            const n = Number(v);
            return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
        };
        const nextAdj = payload.imageAdjustment
            ? {
                  zoom: clampNum(payload.imageAdjustment.zoom, 50, 200, current.imageAdjustment.zoom),
                  posX: clampNum(payload.imageAdjustment.posX, 0, 100, current.imageAdjustment.posX),
                  posY: clampNum(payload.imageAdjustment.posY, 0, 100, current.imageAdjustment.posY),
              }
            : current.imageAdjustment;

        const nextReelAdjustments = { ...(current.reelAdjustments || {}) };
        if (payload.reelId && payload.reelAdjustment) {
            nextReelAdjustments[String(payload.reelId)] = {
                zoom: clampNum(payload.reelAdjustment.zoom, 50, 200, 100),
                posX: clampNum(payload.reelAdjustment.posX, 0, 100, 50),
                posY: clampNum(payload.reelAdjustment.posY, 0, 100, 50),
            };
        }

        const updated = {
            thumbnail: payload.thumbnail !== undefined ? String(payload.thumbnail || "").trim() : current.thumbnail,
            imageAdjustment: nextAdj,
            reelAdjustments: nextReelAdjustments,
        };
        await writeSetting(KEYS.universalReelThumbnail, updated);
        return updated;
    },

    async getPublicContent(scope = "all") {
        const normalizedScope = ["layout", "homepage", "about", "buy", "shorts", "shell"].includes(scope)
            ? scope
            : "all";

        // 30s short-TTL memory cache with instant invalidation on every write/publish
        return cache.getOrSet(`content:public:${normalizedScope}`, 30_000, async () => {
            if (normalizedScope === "homepage") {
                const [homepage, shorts, testimonials, advertisements, locations, projects, developers] = await Promise.all([
                    readSetting(KEYS.homepagePublished, null),
                    readSetting(KEYS.shorts, []),
                    readSetting(KEYS.testimonials, []),
                    this.getAdvertisements(),
                    LocationModel.list(),
                    ProjectModel.list().then(rows => rows.filter(row => row.publication_status === "Published")),
                    DeveloperModel.list()
                ]);
                return {
                    homepage,
                    shorts: Array.isArray(shorts) ? shorts.filter((item) => item.visible !== false && item.isActive !== false) : [],
                    testimonials: Array.isArray(testimonials) ? testimonials.filter((item) => item.visible !== false && item.isActive !== false) : [],
                    advertisements: Array.isArray(advertisements) ? advertisements.filter((item) => item.visible !== false && item.isActive !== false) : [],
                    locations,
                    projects,
                    developers
                };
            }

            if (normalizedScope === "layout" || normalizedScope === "about") {
                return { homepage: await readSetting(KEYS.homepagePublished, null) };
            }

            if (normalizedScope === "buy") {
                const [properties, locations, developers] = await Promise.all([
                    PropertyModel.findAll().then(rows => rows.filter(row => row.isVisible && row.publicationStatus === "Published")),
                    LocationModel.list(),
                    DeveloperModel.list()
                ]);
                return { properties, locations, developers };
            }

            if (normalizedScope === "shorts") {
                const shorts = await readSetting(KEYS.shorts, []);
                return { shorts: Array.isArray(shorts) ? shorts.filter((item) => item.visible !== false && item.isActive !== false) : [] };
            }

            if (normalizedScope === "shell") {
                return { festivalPopup: await readSetting(KEYS.festivalPopup, null) };
            }

            const [homepage, festivalPopup, shorts, testimonials, advertisements, locations, projects, properties, articles, developers, jobs] =
                await Promise.all([
                    readSetting(KEYS.homepagePublished, null),
                    readSetting(KEYS.festivalPopup, null),
                    readSetting(KEYS.shorts, []),
                    readSetting(KEYS.testimonials, []),
                    this.getAdvertisements(),
                    LocationModel.list(),
                    ProjectModel.list().then(rows => rows.filter(row => row.publication_status === "Published")),
                    PropertyModel.findAll().then(rows => rows.filter(row => row.isVisible && row.publicationStatus === "Published")),
                    ArticleModel.list(),
                    DeveloperModel.list(),
                    CareerModel.listJobs()
                ]);

            return {
                homepage,
                festivalPopup,
                shorts: Array.isArray(shorts) ? shorts.filter((s) => s.visible !== false) : [],
                testimonials: Array.isArray(testimonials) ? testimonials.filter((t) => t.visible !== false) : [],
                advertisements: Array.isArray(advertisements) ? advertisements.filter((a) => a.visible !== false && a.isActive !== false) : [],
                locations,
                projects,
                properties,
                articles: Array.isArray(articles) ? articles.filter((a) => a.status === "Published") : [],
                developers,
                jobs: Array.isArray(jobs) ? jobs.filter((j) => j.isVisible && j.status === "Open") : []
            };
        });
    },

    async publishSection(sectionKey) {
        if (sectionKey === "homepage") {
            return this.publishHomepage();
        }
        const publicData = await this.getPublicContent();
        const publishedAt = new Date().toISOString();
        await writeSetting(`cms_section_published_${sectionKey}`, {
            sectionKey,
            publishedAt
        });
        return {
            sectionKey,
            publishedAt,
            data: publicData[sectionKey] ?? publicData
        };
    },

    async retrieveSection(sectionKey, mode = "original") {
        const publicData = await this.getPublicContent();
        return {
            sectionKey,
            mode,
            restoredAt: new Date().toISOString(),
            data: publicData[sectionKey] ?? publicData
        };
    },

    async revertHomepage(mode = "original") {
        const published = await readSetting(KEYS.homepagePublished, null);
        return {
            mode,
            revertedAt: new Date().toISOString(),
            homepage: published
        };
    }
};
