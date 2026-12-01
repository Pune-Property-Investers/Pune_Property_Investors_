import { Router } from "express";
import {
    listDevelopers,
    getDeveloperById,
    createDeveloper,
    updateDeveloper,
    deleteDeveloper
} from "../controllers/developerController.js";
import { verifyToken, requireAdmin } from "../middlewares/authMiddleware.js";

const router = Router();

router.get("/", listDevelopers);
router.get("/:id", getDeveloperById);
router.post("/", verifyToken, requireAdmin, createDeveloper);
router.put("/:id", verifyToken, requireAdmin, updateDeveloper);
router.patch("/:id", verifyToken, requireAdmin, updateDeveloper);
router.delete("/:id", verifyToken, requireAdmin, deleteDeveloper);

export default router;
