import { Router } from "express";
import {
    getSettings,
    getSection,
    updateSection,
    updatePageSeo
} from "../controllers/settingsController.js";
import { verifyToken, requireAdmin } from "../middlewares/authMiddleware.js";

const router = Router();

// Publicly read settings for website & seo metadata
router.get("/", getSettings);
router.get("/:section", getSection);

// Update settings sections (website, seo, pagesSeo, profile)
router.patch("/:section", verifyToken, requireAdmin, updateSection);
router.put("/:section", verifyToken, requireAdmin, updateSection);
router.post("/:section", verifyToken, requireAdmin, updateSection);

// Update individual page SEO metadata
router.put("/pages-seo/:pageKey", verifyToken, requireAdmin, updatePageSeo);
router.post("/pages-seo/:pageKey", verifyToken, requireAdmin, updatePageSeo);

export default router;
