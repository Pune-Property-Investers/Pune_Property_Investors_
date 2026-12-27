import { ArticleModel } from "../models/ArticleModel.js";
import { TrashService } from "../services/trashService.js";
import { renderSuccess, renderError } from "../views/responseView.js";

export const listArticles = async (req, res, next) => {
    try {
        const { type } = req.query;
        const rows = await ArticleModel.list(type);
        const articles = req.query.includeHidden === "true" ? rows : rows.filter(row => row.status === "Published");
        return renderSuccess(res, articles, "Articles retrieved successfully");
    } catch (err) {
        next(err);
    }
};

export const getArticleById = async (req, res, next) => {
    try {
        const article = await ArticleModel.getById(req.params.id);
        if (!article || article.status !== "Published") return renderError(res, "Article not found", 404);
        return renderSuccess(res, article, "Article retrieved successfully");
    } catch (err) {
        next(err);
    }
};

export const createArticle = async (req, res, next) => {
    try {
        const created = await ArticleModel.create(req.body);
        return renderSuccess(res, created, "Article created successfully", 201);
    } catch (err) {
        next(err);
    }
};

export const updateArticle = async (req, res, next) => {
    try {
        const updated = await ArticleModel.update(req.params.id, req.body);
        return renderSuccess(res, updated, "Article updated successfully");
    } catch (err) {
        next(err);
    }
};

export const deleteArticle = async (req, res, next) => {
    try {
        const result = await TrashService.softDelete({
            moduleKey: "blogs",
            id: req.params.id,
            actor: req.user,
            reason: req.body?.reason || req.query?.reason,
        });
        return renderSuccess(res, result, "Article moved to Trash Bin");
    } catch (err) {
        next(err);
    }
};
