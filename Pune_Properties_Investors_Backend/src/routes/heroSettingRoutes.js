import express from "express";
import {
    getHeroSettings,
    updateHeroSettings,
    getHeroBadges,
    createHeroBadge,
    updateHeroBadge,
    deleteHeroBadge,
} from "../controllers/heroSettingController.js";
import { verifyToken, requireAdmin } from "../middlewares/authMiddleware.js";

const router = express.Router();

router.get("/", getHeroSettings);
router.put("/", verifyToken, requireAdmin, updateHeroSettings);

router.get("/badges", getHeroBadges);
router.post("/badges", verifyToken, requireAdmin, createHeroBadge);
router.put("/badges/:id", verifyToken, requireAdmin, updateHeroBadge);
router.delete("/badges/:id", verifyToken, requireAdmin, deleteHeroBadge);

export default router;
