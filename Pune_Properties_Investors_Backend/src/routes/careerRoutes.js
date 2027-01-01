import { Router } from "express";
import multer from "multer";
import path from "path";
import {
    listJobs,
    createJob,
    updateJob,
    deleteJob,
    listApplications,
    createApplication,
    downloadApplicationResume
} from "../controllers/careerController.js";
import { CareerModel } from "../models/CareerModel.js";
import { TrashService } from "../services/trashService.js";
import { renderSuccess } from "../views/responseView.js";
import { verifyToken, requireAdmin } from "../middlewares/authMiddleware.js";

const router = Router();

const resumeUpload = multer({
    storage: multer.memoryStorage(),
    limits: { fileSize: 10 * 1024 * 1024 },
    fileFilter: (_req, file, cb) => {
        const ext = path.extname(file.originalname || "").toLowerCase();
        const allowedExt = [".pdf", ".doc", ".docx"];
        if (allowedExt.includes(ext)) {
            return cb(null, true);
        }
        return cb(Object.assign(new Error("Only PDF, DOC, and DOCX resumes are allowed."), { statusCode: 400 }));
    },
});

const maybeUploadResume = (req, res, next) => {
    const contentType = req.headers["content-type"] || "";
    if (contentType.includes("multipart/form-data")) {
        return resumeUpload.single("resume")(req, res, next);
    }
    return next();
};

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
router.get("/applications/:id/resume", verifyToken, requireAdmin, downloadApplicationResume);
router.post("/applications", maybeUploadResume, createApplication);
router.patch("/applications/:id", verifyToken, requireAdmin, async (req, res, next) => {
    try {
        const updated = await CareerModel.updateApplication(req.params.id, req.body);
        return renderSuccess(res, updated, "Application updated successfully");
    } catch (err) {
        next(err);
    }
});

router.delete("/applications/:id", verifyToken, requireAdmin, async (req, res, next) => {
    try {
        const result = await TrashService.softDelete({
            moduleKey: "career_applications",
            id: req.params.id,
            actor: req.user,
            reason: req.body?.reason || req.query?.reason,
        });
        return renderSuccess(res, result, "Application moved to Trash Bin");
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
