import { Router } from "express";
import {
    listUpcomingProjects,
    getFeaturedUpcomingProject,
    getUpcomingProjectById,
    createUpcomingProject,
    updateUpcomingProject,
    deleteUpcomingProject,
} from "../controllers/upcomingProjectController.js";
import { verifyToken, requireAdmin } from "../middlewares/authMiddleware.js";

const router = Router();

router.get("/", listUpcomingProjects);
router.get("/featured", getFeaturedUpcomingProject);
router.get("/:id", getUpcomingProjectById);
router.post("/", verifyToken, requireAdmin, createUpcomingProject);
router.patch("/:id", verifyToken, requireAdmin, updateUpcomingProject);
router.put("/:id", verifyToken, requireAdmin, updateUpcomingProject);
router.delete("/:id", verifyToken, requireAdmin, deleteUpcomingProject);

export default router;
