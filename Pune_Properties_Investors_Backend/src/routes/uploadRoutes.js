import { Router } from "express";
import { listMedia, handleUpload, deleteMedia } from "../controllers/uploadController.js";
import { verifyToken, requireAdmin } from "../middlewares/authMiddleware.js";

const router = Router();

router.get("/", listMedia);
router.post("/", verifyToken, requireAdmin, handleUpload);
router.post("/external", verifyToken, requireAdmin, handleUpload);
router.delete("/:id", verifyToken, requireAdmin, deleteMedia);

export default router;
