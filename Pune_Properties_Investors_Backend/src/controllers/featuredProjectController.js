import { FeaturedProjectModel } from "../models/FeaturedProjectModel.js";
import { TrashService } from "../services/trashService.js";
import { renderSuccess, renderError } from "../views/responseView.js";

export const listFeaturedProjects = async (req, res, next) => {
    try {
        const items = await FeaturedProjectModel.list(req.query);
        return renderSuccess(res, items, "Featured projects retrieved successfully");
    } catch (err) {
        next(err);
    }
};

export const getFeaturedProjectById = async (req, res, next) => {
    try {
        const item = await FeaturedProjectModel.getById(req.params.id);
        if (!item) return renderError(res, "Featured project not found", 404);
        return renderSuccess(res, item, "Featured project retrieved successfully");
    } catch (err) {
        next(err);
    }
};

export const createFeaturedProject = async (req, res, next) => {
    try {
        const created = await FeaturedProjectModel.create(req.body);
        return renderSuccess(res, created, "Featured project created successfully", 201);
    } catch (err) {
        next(err);
    }
};

export const updateFeaturedProject = async (req, res, next) => {
    try {
        const updated = await FeaturedProjectModel.update(req.params.id, req.body);
        return renderSuccess(res, updated, "Featured project updated successfully");
    } catch (err) {
        next(err);
    }
};

export const deleteFeaturedProject = async (req, res, next) => {
    try {
        const result = await TrashService.softDelete({
            moduleKey: "featured_projects",
            id: req.params.id,
            actor: req.user,
            reason: req.body?.reason || req.query?.reason,
        });
        return renderSuccess(res, result, "Featured project moved to Trash Bin");
    } catch (err) {
        next(err);
    }
};
