import { Router } from "express";
import {
    listTrustStats,
    getTrustStatById,
    createTrustStat,
    updateTrustStat,
    deleteTrustStat,
} from "../controllers/trustStatController.js";
import { verifyToken, requireAdmin } from "../middlewares/authMiddleware.js";

const router = Router();

router.get("/", listTrustStats);
router.get("/:id", getTrustStatById);
router.post("/", verifyToken, requireAdmin, createTrustStat);
router.put("/:id", verifyToken, requireAdmin, updateTrustStat);
router.patch("/:id", verifyToken, requireAdmin, updateTrustStat);
router.delete("/:id", verifyToken, requireAdmin, deleteTrustStat);

export default router;
