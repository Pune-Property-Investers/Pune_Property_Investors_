import { Router } from "express";
import {
    listFeaturedProperties,
    getFeaturedPropertyById,
    createFeaturedProperty,
    updateFeaturedProperty,
    deleteFeaturedProperty
} from "../controllers/featuredPropertyController.js";
import { verifyToken, requireAdmin } from "../middlewares/authMiddleware.js";

const router = Router();

// Public & admin routes
router.get("/", listFeaturedProperties);
router.get("/:id", getFeaturedPropertyById);
router.post("/", verifyToken, requireAdmin, createFeaturedProperty);
router.put("/:id", verifyToken, requireAdmin, updateFeaturedProperty);
router.patch("/:id", verifyToken, requireAdmin, updateFeaturedProperty);
router.delete("/:id", verifyToken, requireAdmin, deleteFeaturedProperty);

export default router;
