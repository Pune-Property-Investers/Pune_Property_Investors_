import { Router } from "express";
import {
    listArticles,
    getArticleById,
    createArticle,
    updateArticle,
    deleteArticle
} from "../controllers/articleController.js";
import { verifyToken, requireAdmin } from "../middlewares/authMiddleware.js";

const router = Router();

router.get("/", (req, res, next) => {
    const { includeHidden, isVisible } = req.query;
    if (includeHidden === "true" || ["all", "false", "0"].includes(isVisible)) {
        return verifyToken(req, res, () => requireAdmin(req, res, next));
    }
    next();
}, listArticles);
router.get("/:id", getArticleById);
router.post("/", verifyToken, requireAdmin, createArticle);
router.put("/:id", verifyToken, requireAdmin, updateArticle);
router.patch("/:id", verifyToken, requireAdmin, updateArticle);
router.delete("/:id", verifyToken, requireAdmin, deleteArticle);

export default router;
