import express from "express";
import {
    getTestimonials,
    getTestimonialById,
    createTestimonial,
    updateTestimonial,
    deleteTestimonial,
} from "../controllers/testimonialController.js";
import { verifyToken, requireAdmin } from "../middlewares/authMiddleware.js";

const router = express.Router();

router.get("/", getTestimonials);
router.get("/:id", getTestimonialById);
router.post("/", verifyToken, requireAdmin, createTestimonial);
router.put("/:id", verifyToken, requireAdmin, updateTestimonial);
router.delete("/:id", verifyToken, requireAdmin, deleteTestimonial);

export default router;
