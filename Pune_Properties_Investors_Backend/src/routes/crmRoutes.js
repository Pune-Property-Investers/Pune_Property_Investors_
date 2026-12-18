import { Router } from "express";
import {
    getCrmLeads,
    getCrmLeadById,
    acknowledgeCrmLead,
    pushLeadToCrm,
    retryFailedCrmLeads,
    getCrmSyncLogs,
    getCrmProperties
} from "../controllers/crmController.js";
import { verifyCrmOrAdmin } from "../middlewares/crmAuthMiddleware.js";

const router = Router();

router.use(verifyCrmOrAdmin);

router.get("/leads", getCrmLeads);
router.get("/leads/:id", getCrmLeadById);
router.patch("/leads/:id/sync", acknowledgeCrmLead);
router.post("/leads/:id/push", pushLeadToCrm);
router.post("/leads/retry-failed", retryFailedCrmLeads);
router.get("/logs", getCrmSyncLogs);
router.get("/properties", getCrmProperties);

export default router;
