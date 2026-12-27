import { Router } from "express";
import { verifyToken, requireSuperAdmin } from "../middlewares/authMiddleware.js";
import {
    getTrashSummary,
    listTrashItems,
    getTrashItem,
    restoreTrashItem,
    bulkRestoreTrashItems,
    restoreTrashSection,
    permanentDeleteTrashItem,
    bulkPermanentDeleteTrashItems,
    emptyTrashBin,
    listTrashAuditLogs,
    triggerManualPurgeSweep,
} from "../controllers/trashController.js";

const router = Router();

// Every Trash Bin endpoint is strictly Super Admin only (returns 403 Forbidden otherwise)
router.use(verifyToken, requireSuperAdmin);

router.get("/summary", getTrashSummary);
router.get("/audit-logs", listTrashAuditLogs);
router.get("/", listTrashItems);
router.get("/:id", getTrashItem);

router.post("/:id/restore", restoreTrashItem);
router.post("/bulk-restore", bulkRestoreTrashItems);
router.post("/restore-section", restoreTrashSection);

router.delete("/:id", permanentDeleteTrashItem);
router.post("/bulk-delete", bulkPermanentDeleteTrashItems);
router.post("/empty", emptyTrashBin);
router.post("/purge-expired", triggerManualPurgeSweep);

export default router;
