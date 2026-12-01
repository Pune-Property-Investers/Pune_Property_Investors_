import { Router } from "express";
import {
    listAdvertisements,
    getAdvertisementById,
    createAdvertisement,
    updateAdvertisement,
    deleteAdvertisement,
} from "../controllers/advertisementController.js";
import { verifyToken, requireAdmin } from "../middlewares/authMiddleware.js";

const router = Router();

router.get("/", listAdvertisements);
router.get("/:id", getAdvertisementById);
router.post("/", verifyToken, requireAdmin, createAdvertisement);
router.put("/:id", verifyToken, requireAdmin, updateAdvertisement);
router.patch("/:id", verifyToken, requireAdmin, updateAdvertisement);
router.delete("/:id", verifyToken, requireAdmin, deleteAdvertisement);

export default router;
