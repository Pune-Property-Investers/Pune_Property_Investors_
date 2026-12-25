import { Router } from "express";
import {
    listJobs,
    createJob,
    updateJob,
    deleteJob,
    listApplications,
    createApplication
} from "../controllers/careerController.js";
import { CareerModel } from "../models/CareerModel.js";
import { renderSuccess } from "../views/responseView.js";
import { verifyToken, requireAdmin } from "../middlewares/authMiddleware.js";

const router = Router();

router.get("/jobs", (req, res, next) => {
    const { includeHidden, isVisible } = req.query;
    if (includeHidden === "true" || ["all", "false", "0"].includes(isVisible)) {
        return verifyToken(req, res, () => requireAdmin(req, res, next));
    }
    next();
}, listJobs);
router.post("/jobs", verifyToken, requireAdmin, createJob);
router.put("/jobs/:id", verifyToken, requireAdmin, updateJob);
router.patch("/jobs/:id", verifyToken, requireAdmin, updateJob);
router.delete("/jobs/:id", verifyToken, requireAdmin, deleteJob);

router.get("/applications", verifyToken, requireAdmin, listApplications);
router.post("/applications", createApplication);
router.patch("/applications/:id", verifyToken, requireAdmin, async (req, res, next) => {
    try {
        const updated = await CareerModel.updateApplication(req.params.id, req.body);
        return renderSuccess(res, updated, "Application updated successfully");
    } catch (err) {
        next(err);
    }
});
router.put("/applications/:id", verifyToken, requireAdmin, async (req, res, next) => {
    try {
        const updated = await CareerModel.updateApplication(req.params.id, req.body);
        return renderSuccess(res, updated, "Application updated successfully");
    } catch (err) {
        next(err);
    }
});

export default router;
