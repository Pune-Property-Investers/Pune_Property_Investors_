import { Router } from "express";
import {
    listProjects,
    getProjectById,
    createProject,
    updateProject,
    deleteProject
} from "../controllers/projectController.js";
import { verifyToken, requireAdmin } from "../middlewares/authMiddleware.js";

const router = Router();

router.get("/", (req, res, next) => {
    if (req.query.includeHidden !== "true") return next();
    return verifyToken(req, res, () => requireAdmin(req, res, next));
}, listProjects);
router.get("/:id", getProjectById);
router.post("/", verifyToken, requireAdmin, createProject);
router.put("/:id", verifyToken, requireAdmin, updateProject);
router.patch("/:id", verifyToken, requireAdmin, updateProject);
router.delete("/:id", verifyToken, requireAdmin, deleteProject);

export default router;
