import path from "path";
import { CareerModel } from "../models/CareerModel.js";
import { TrashService } from "../services/trashService.js";
import { sendCareerApplicationEmail } from "../services/mailService.js";
import { GoogleSheetsSyncService } from "../services/googleSheetsSyncService.js";
import {
    savePrivateResume,
    resolvePrivateResumePath,
    getSafeDownloadFilename,
} from "../services/privateResumeStorage.js";
import { renderSuccess, renderError } from "../views/responseView.js";
import { persistUploadedFile } from "./uploadController.js";

export const listJobs = async (req, res, next) => {
    try {
        const includeHidden = req.query?.includeHidden === "true";
        const jobs = await CareerModel.listJobs({ includeHidden });
        return renderSuccess(res, jobs, "Jobs retrieved successfully");
    } catch (err) {
        next(err);
    }
};

export const createJob = async (req, res, next) => {
    try {
        const created = await CareerModel.createJob(req.body);
        return renderSuccess(res, created, "Job created successfully", 201);
    } catch (err) {
        next(err);
    }
};

export const updateJob = async (req, res, next) => {
    try {
        const updated = await CareerModel.updateJob(req.params.id, req.body);
        return renderSuccess(res, updated, "Job updated successfully");
    } catch (err) {
        next(err);
    }
};

export const deleteJob = async (req, res, next) => {
    try {
        const result = await TrashService.softDelete({
            moduleKey: "jobs",
            id: req.params.id,
            actor: req.user,
            reason: req.body?.reason || req.query?.reason,
        });
        return renderSuccess(res, result, "Job moved to Trash Bin");
    } catch (err) {
        next(err);
    }
};

export const listApplications = async (req, res, next) => {
    try {
        const apps = await CareerModel.listApplications();
        return renderSuccess(res, apps, "Applications retrieved successfully");
    } catch (err) {
        next(err);
    }
};

export const createApplication = async (req, res, next) => {
    try {
        const resumeFile = req.file || null;
        let resumeStorageKey = "";
        let uploadedDoc = null;

        if (resumeFile && resumeFile.buffer) {
            const isPdf =
                path.extname(resumeFile.originalname || "").toLowerCase() === ".pdf" ||
                String(resumeFile.mimetype || "").toLowerCase() === "application/pdf";

            if (isPdf) {
                try {
                    uploadedDoc = await persistUploadedFile(req, resumeFile, {
                        folderPath: "documents/resumes",
                        developerSlug: "documents",
                        projectSlug: "resumes",
                    });
                } catch (docErr) {
                    console.error("[careerController] Failed to store PDF in documents storage:", docErr?.message || docErr);
                }
            }

            if (!uploadedDoc) {
                try {
                    resumeStorageKey = savePrivateResume(
                        resumeFile.buffer,
                        resumeFile.originalname || "resume.pdf",
                        `job-${req.body?.jobId || "gen"}`
                    ) || "";
                } catch (storageErr) {
                    console.error("[careerController] Failed to save private resume:", storageErr?.message || storageErr);
                }
            }
        }

        const payload = {
            ...req.body,
            ...(resumeFile
                ? {
                    resumeName: resumeFile.originalname || uploadedDoc?.name || "",
                    resumeSize: resumeFile.size || 0,
                    resumeMimeType: uploadedDoc?.mimeType || resumeFile.mimetype || "",
                    ...(uploadedDoc?.url ? { resumeUrl: uploadedDoc.url, resumeMediaId: uploadedDoc.id } : {}),
                    ...(resumeStorageKey ? { resumeStorageKey } : {}),
                }
                : {}),
        };
        delete payload.resume;

        const created = await CareerModel.createApplication(payload);

        // Durable, non-blocking Google Sheets synchronization (never blocks or fails submission)
        GoogleSheetsSyncService.enqueueApplicationSync(created).catch((syncErr) => {
            console.error("[careerController] Google Sheets enqueue error:", syncErr?.message || syncErr);
        });

        // Send all filled fields + resume attachment to hr@punepropertyinvestor.com
        // without blocking or failing the Admin panel save if SMTP is unavailable.
        sendCareerApplicationEmail(created, resumeFile).catch((mailErr) => {
            console.error("[careerController] Failed to send career application email:", mailErr?.message || mailErr);
        });

        // Never expose internal storage key in public API response
        const safeResponse = { ...created };
        delete safeResponse.resumeStorageKey;

        return renderSuccess(res, safeResponse, "Application submitted successfully", 201);
    } catch (err) {
        next(err);
    }
};

export const downloadApplicationResume = async (req, res, next) => {
    try {
        const apps = await CareerModel.listApplications();
        const found = apps.find((a) => String(a.id) === String(req.params.id));
        if (!found) {
            return renderError(res, "Application not found", 404);
        }

        if (found.resumeStorageKey) {
            const fullPath = resolvePrivateResumePath(found.resumeStorageKey);
            if (!fullPath) {
                return renderError(res, "Resume file is no longer available", 404);
            }
            const safeName = getSafeDownloadFilename(found.resumeName || `resume-${found.id}${path.extname(fullPath)}`);
            res.setHeader("Content-Type", found.resumeMimeType || "application/octet-stream");
            res.setHeader("Content-Disposition", `inline; filename="${safeName}"`);
            res.setHeader("X-Content-Type-Options", "nosniff");
            res.setHeader("Cache-Control", "no-store, no-cache, must-revalidate");
            return res.sendFile(fullPath);
        }

        const externalUrl = String(found.resumeUrl || (typeof found.resume === "string" ? found.resume : "") || "").trim();
        if (/^https:\/\//i.test(externalUrl)) {
            return res.redirect(302, externalUrl);
        }

        return renderError(res, "No resume attached to this application", 404);
    } catch (err) {
        next(err);
    }
};
