import { Router } from "express";
import {
    listNewLaunches,
    getNewLaunchById,
    createNewLaunch,
    updateNewLaunch,
    deleteNewLaunch
} from "../controllers/newLaunchProjectController.js";
import { verifyToken, requireAdmin } from "../middlewares/authMiddleware.js";

const router = Router();

router.get("/", listNewLaunches);
router.get("/:id", getNewLaunchById);
router.post("/", verifyToken, requireAdmin, createNewLaunch);
router.put("/:id", verifyToken, requireAdmin, updateNewLaunch);
router.patch("/:id", verifyToken, requireAdmin, updateNewLaunch);
router.delete("/:id", verifyToken, requireAdmin, deleteNewLaunch);

export default router;
