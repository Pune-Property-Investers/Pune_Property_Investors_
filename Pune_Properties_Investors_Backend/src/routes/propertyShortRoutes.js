import { Router } from "express";
import {
    listPropertyShorts,
    getPropertyShortById,
    createPropertyShort,
    updatePropertyShort,
    deletePropertyShort
} from "../controllers/propertyShortController.js";
import { verifyToken, requireAdmin } from "../middlewares/authMiddleware.js";

const router = Router();

router.get("/", (req, res, next) => {
    const { includeHidden, isVisible } = req.query;
    if (includeHidden === "true" || ["all", "false", "0"].includes(isVisible)) {
        return verifyToken(req, res, () => requireAdmin(req, res, next));
    }
    next();
}, listPropertyShorts);
router.get("/:id", getPropertyShortById);
router.post("/", verifyToken, requireAdmin, createPropertyShort);
router.put("/:id", verifyToken, requireAdmin, updatePropertyShort);
router.patch("/:id", verifyToken, requireAdmin, updatePropertyShort);
router.delete("/:id", verifyToken, requireAdmin, deletePropertyShort);

export default router;
