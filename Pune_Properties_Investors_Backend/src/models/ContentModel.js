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
    pageBackgrounds: "cms_page_backgrounds"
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
        return readSetting(KEYS.pageBackgrounds, { career: "", insights: "", about: "" });
    },

    async updatePageBackgrounds(payload) {
        const current = (await readSetting(KEYS.pageBackgrounds, {})) || {};
        const updated = {
            career: payload?.career !== undefined ? String(payload.career || "") : (current.career || ""),
            insights: payload?.insights !== undefined ? String(payload.insights || "") : (current.insights || ""),
            about: payload?.about !== undefined ? String(payload.about || "") : (current.about || ""),
        };
        await writeSetting(KEYS.pageBackgrounds, updated);
        return updated;
    },

    async getPublicContent(scope = "all") {
        const normalizedScope = ["layout", "homepage", "about", "buy", "shorts", "shell"].includes(scope)
            ? scope
            : "all";

        return cache.getOrSet(`content:public:${normalizedScope}`, 0, async () => {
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
