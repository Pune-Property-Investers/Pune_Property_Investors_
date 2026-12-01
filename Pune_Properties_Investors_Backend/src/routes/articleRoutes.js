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

router.get("/", listArticles);
router.get("/:id", getArticleById);
router.post("/", verifyToken, requireAdmin, createArticle);
router.put("/:id", verifyToken, requireAdmin, updateArticle);
router.patch("/:id", verifyToken, requireAdmin, updateArticle);
router.delete("/:id", verifyToken, requireAdmin, deleteArticle);

export default router;
