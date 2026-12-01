import { Router } from "express";
import {
    listLocations,
    getLocationById,
    createLocation,
    updateLocation,
    deleteLocation
} from "../controllers/locationController.js";
import { verifyToken, requireAdmin } from "../middlewares/authMiddleware.js";

const router = Router();

router.get("/", listLocations);
router.get("/:id", getLocationById);
router.post("/", verifyToken, requireAdmin, createLocation);
router.put("/:id", verifyToken, requireAdmin, updateLocation);
router.patch("/:id", verifyToken, requireAdmin, updateLocation);
router.delete("/:id", verifyToken, requireAdmin, deleteLocation);

export default router;
