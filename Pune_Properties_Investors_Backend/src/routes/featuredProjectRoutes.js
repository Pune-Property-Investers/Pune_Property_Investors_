import { Router } from "express";
import {
    listFeaturedProjects,
    getFeaturedProjectById,
    createFeaturedProject,
    updateFeaturedProject,
    deleteFeaturedProject
} from "../controllers/featuredProjectController.js";
import { verifyToken, requireAdmin } from "../middlewares/authMiddleware.js";

const router = Router();

router.get("/", listFeaturedProjects);
router.get("/:id", getFeaturedProjectById);
router.post("/", verifyToken, requireAdmin, createFeaturedProject);
router.put("/:id", verifyToken, requireAdmin, updateFeaturedProject);
router.patch("/:id", verifyToken, requireAdmin, updateFeaturedProject);
router.delete("/:id", verifyToken, requireAdmin, deleteFeaturedProject);

export default router;
