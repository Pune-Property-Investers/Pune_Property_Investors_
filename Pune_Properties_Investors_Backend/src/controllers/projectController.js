import { ProjectModel } from "../models/ProjectModel.js";
import { TrashService } from "../services/trashService.js";
import { renderSuccess, renderError } from "../views/responseView.js";

export const listProjects = async (req, res, next) => {
    try {
        const projects = await ProjectModel.list(req.query);
        return renderSuccess(res, projects, "Projects retrieved successfully");
    } catch (err) {
        next(err);
    }
};

export const getProjectById = async (req, res, next) => {
    try {
        const project = await ProjectModel.getById(req.params.id);
        if (project?.publicationStatus !== "Published") return renderError(res, "Project not found", 404);
        return renderSuccess(res, project, "Project retrieved successfully");
    } catch (err) {
        next(err);
    }
};

export const createProject = async (req, res, next) => {
    try {
        const created = await ProjectModel.create(req.body);
        return renderSuccess(res, created, "Project created successfully", 201);
    } catch (err) {
        next(err);
    }
};

export const updateProject = async (req, res, next) => {
    try {
        const updated = await ProjectModel.update(req.params.id, req.body);
        return renderSuccess(res, updated, "Project updated successfully");
    } catch (err) {
        next(err);
    }
};

export const deleteProject = async (req, res, next) => {
    try {
        const result = await TrashService.softDelete({
            moduleKey: "projects",
            id: req.params.id,
            actor: req.user,
            reason: req.body?.reason || req.query?.reason,
        });
        return renderSuccess(res, result, "Project moved to Trash Bin");
    } catch (err) {
        next(err);
    }
};
