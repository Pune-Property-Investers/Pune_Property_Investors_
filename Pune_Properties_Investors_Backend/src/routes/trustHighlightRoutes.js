import { Router } from "express";
import {
    listTrustHighlights,
    getTrustHighlightById,
    createTrustHighlight,
    updateTrustHighlight,
    deleteTrustHighlight,
} from "../controllers/trustHighlightController.js";
import { verifyToken, requireAdmin } from "../middlewares/authMiddleware.js";

const router = Router();

router.get("/", listTrustHighlights);
router.get("/:id", getTrustHighlightById);
router.post("/", verifyToken, requireAdmin, createTrustHighlight);
router.put("/:id", verifyToken, requireAdmin, updateTrustHighlight);
router.patch("/:id", verifyToken, requireAdmin, updateTrustHighlight);
router.delete("/:id", verifyToken, requireAdmin, deleteTrustHighlight);

export default router;
