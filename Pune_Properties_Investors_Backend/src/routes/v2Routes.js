import { Router } from "express";
import { cache } from "../utils/cache.js";
import { HeroSettingModel } from "../models/HeroSettingModel.js";
import { LocationModel } from "../models/LocationModel.js";
import { TrustHighlightModel } from "../models/TrustHighlightModel.js";
import { ContentModel } from "../models/ContentModel.js";
import { renderSuccess } from "../views/responseView.js";

const router = Router();

/**
 * Ultra-lightweight cache version endpoint (~90 bytes).
 * Returning browsers poll this lazily on idle to invalidate only mutated resources
 * without clearing unchanged persistent caches or images.
 */
router.get("/cache-version", (_req, res) => {
    res.setHeader("Cache-Control", "no-store");
    return renderSuccess(res, cache.getVersionInfo(), "Cache version retrieved");
});

/**
 * Backward-compatible versioned critical homepage bootstrap endpoint.
 * Aggregates ONLY Phase 1 critical above-the-fold data (layout + hero + localities + trust highlights)
 * into a single compressed, short-TTL cached response while leaving all existing /api/* endpoints untouched.
 */
router.get("/homepage/critical", async (_req, res, next) => {
    try {
        const data = await cache.getOrSet("v2:homepage:critical", 30_000, async () => {
            const [layoutRes, hero, locations, trustHighlights] = await Promise.all([
                ContentModel.getPublicContent("layout").catch(() => ({ homepage: null })),
                HeroSettingModel.getFullHero().catch(() => null),
                LocationModel.list().catch(() => []),
                TrustHighlightModel.list().catch(() => []),
            ]);
            return {
                homepage: layoutRes?.homepage || null,
                hero,
                locations: Array.isArray(locations) ? locations : [],
                trustHighlights: Array.isArray(trustHighlights) ? trustHighlights : [],
            };
        });
        return renderSuccess(res, data, "Critical homepage data retrieved successfully");
    } catch (err) {
        next(err);
    }
});

export default router;
