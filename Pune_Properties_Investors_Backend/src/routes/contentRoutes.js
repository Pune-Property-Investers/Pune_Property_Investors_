import { Router } from "express";
import {
    getHomepage,
    saveHomepageDraft,
    publishHomepage,
    getFestivalPopup,
    updateFestivalPopup,
    getShorts,
    updateShorts,
    getTestimonials,
    updateTestimonials,
    getAdvertisements,
    updateAdvertisements,
    getInsightsSlides,
    updateInsightsSlides,
    getPageBackgrounds,
    updatePageBackgrounds,
    getFestivalCelebration,
    updateFestivalCelebration,
    getUniversalReelThumbnail,
    updateUniversalReelThumbnail,
    getPublicContent,
    publishSection,
    retrieveSection,
    revertHomepage
} from "../controllers/contentController.js";
import { verifyToken, requireAdmin } from "../middlewares/authMiddleware.js";

const router = Router();

router.get("/public", getPublicContent);
router.get("/homepage", verifyToken, requireAdmin, getHomepage);
router.put("/homepage/draft", verifyToken, requireAdmin, saveHomepageDraft);
router.post("/homepage/publish", verifyToken, requireAdmin, publishHomepage);
router.post("/homepage/revert", verifyToken, requireAdmin, revertHomepage);

router.post("/sections/:sectionKey/publish", verifyToken, requireAdmin, publishSection);
router.post("/sections/:sectionKey/retrieve", verifyToken, requireAdmin, retrieveSection);

router.get("/festival-popup", getFestivalPopup);
router.put("/festival-popup", verifyToken, requireAdmin, updateFestivalPopup);

router.get("/shorts", getShorts);
router.put("/shorts", verifyToken, requireAdmin, updateShorts);
router.put("/shorts/bulk", verifyToken, requireAdmin, updateShorts);

router.get("/testimonials", getTestimonials);
router.put("/testimonials", verifyToken, requireAdmin, updateTestimonials);
router.put("/testimonials/bulk", verifyToken, requireAdmin, updateTestimonials);

router.get("/advertisements", getAdvertisements);
router.put("/advertisements", verifyToken, requireAdmin, updateAdvertisements);
router.put("/advertisements/bulk", verifyToken, requireAdmin, updateAdvertisements);

router.get("/insights-slides", getInsightsSlides);
router.put("/insights-slides", verifyToken, requireAdmin, updateInsightsSlides);
router.put("/insights-slides/bulk", verifyToken, requireAdmin, updateInsightsSlides);

router.get("/page-backgrounds", getPageBackgrounds);
router.put("/page-backgrounds", verifyToken, requireAdmin, updatePageBackgrounds);

router.get("/festival-celebration", getFestivalCelebration);
router.put("/festival-celebration", verifyToken, requireAdmin, updateFestivalCelebration);

router.get("/universal-reel-thumbnail", getUniversalReelThumbnail);
router.put("/universal-reel-thumbnail", verifyToken, requireAdmin, updateUniversalReelThumbnail);

export default router;
