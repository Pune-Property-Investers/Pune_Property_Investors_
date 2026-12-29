import { CareerModel } from "../models/CareerModel.js";
import { TrashService } from "../services/trashService.js";
import { sendCareerApplicationEmail } from "../services/mailService.js";
import { renderSuccess, renderError } from "../views/responseView.js";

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
        const payload = {
            ...req.body,
            ...(resumeFile
                ? {
                    resumeName: resumeFile.originalname || "",
                    resumeSize: resumeFile.size || 0,
                    resumeMimeType: resumeFile.mimetype || "",
                }
                : {}),
        };
        delete payload.resume;

        const created = await CareerModel.createApplication(payload);

        // Send all filled fields + resume attachment to hr@punepropertyinvestor.com
        // without blocking or failing the Admin panel save if SMTP is unavailable.
        sendCareerApplicationEmail(created, resumeFile).catch((mailErr) => {
            console.error("[careerController] Failed to send career application email:", mailErr?.message || mailErr);
        });

        return renderSuccess(res, created, "Application submitted successfully", 201);
    } catch (err) {
        next(err);
    }
};
