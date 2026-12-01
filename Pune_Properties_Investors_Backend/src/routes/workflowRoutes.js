import { Router } from "express";
import {
    listWorkflowSteps,
    getWorkflowStepById,
    createWorkflowStep,
    updateWorkflowStep,
    deleteWorkflowStep,
} from "../controllers/workflowController.js";
import { verifyToken, requireAdmin } from "../middlewares/authMiddleware.js";

const router = Router();

router.get("/", listWorkflowSteps);
router.get("/:id", getWorkflowStepById);
router.post("/", verifyToken, requireAdmin, createWorkflowStep);
router.put("/:id", verifyToken, requireAdmin, updateWorkflowStep);
router.patch("/:id", verifyToken, requireAdmin, updateWorkflowStep);
router.delete("/:id", verifyToken, requireAdmin, deleteWorkflowStep);

export default router;
