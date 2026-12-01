import express from "express";
import {
    getHeroBadges,
    createHeroBadge,
    updateHeroBadge,
    deleteHeroBadge,
} from "../controllers/heroSettingController.js";
import { verifyToken, requireAdmin } from "../middlewares/authMiddleware.js";

const router = express.Router();

router.get("/", getHeroBadges);
router.post("/", verifyToken, requireAdmin, createHeroBadge);
router.put("/:id", verifyToken, requireAdmin, updateHeroBadge);
router.delete("/:id", verifyToken, requireAdmin, deleteHeroBadge);

export default router;
