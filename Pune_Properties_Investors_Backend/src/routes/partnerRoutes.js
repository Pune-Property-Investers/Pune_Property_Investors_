import { Router } from "express";
import { verifyToken, requireAdmin } from "../middlewares/authMiddleware.js";
import {
    attachRequestId,
    authenticateApiKey,
    requireScope,
    partnerRateLimiter,
    trackPartnerApiUsage
} from "../middlewares/partnerAuthMiddleware.js";
import {
    registerPartner,
    listPartners,
    getPartnerDetails,
    updatePartnerStatus,
    rotatePartnerKey,
    revokePartnerKey,
    retryWebhookDelivery,
    grantPartnerLeadAccess,
    withdrawLeadConsent,
    receivePartnerLead,
    listPartnerLeads,
    getPartnerLeadById,
    testPartnerWebhook,
    listPartnerWebhookEvents,
    getPartnerUsage,
    getPartnerHealth
} from "../controllers/partnerController.js";

const router = Router();

router.use(attachRequestId);

// Public Health Check
router.get("/health", getPartnerHealth);

// =============================================================================
// Admin-Only Partner Management & Monitoring
// =============================================================================
router.post("/partners", verifyToken, requireAdmin, registerPartner);
router.get("/partners", verifyToken, requireAdmin, listPartners);
router.get("/partners/:id", verifyToken, requireAdmin, getPartnerDetails);
router.patch("/partners/:id/status", verifyToken, requireAdmin, updatePartnerStatus);
router.post("/partners/:id/rotate-key", verifyToken, requireAdmin, rotatePartnerKey);
router.post("/partners/:id/revoke-key", verifyToken, requireAdmin, revokePartnerKey);
router.post("/webhook-events/:id/retry", verifyToken, requireAdmin, retryWebhookDelivery);
router.post("/leads/:id/grant-access", verifyToken, requireAdmin, grantPartnerLeadAccess);
router.post("/leads/:id/withdraw-consent", verifyToken, requireAdmin, withdrawLeadConsent);

// =============================================================================
// Partner-Authenticated Endpoints (X-API-Key + Scopes + Rate Limit + Usage Log)
// =============================================================================
const partnerGuard = [authenticateApiKey, partnerRateLimiter, trackPartnerApiUsage];

router.post("/leads", ...partnerGuard, requireScope("leads:write"), receivePartnerLead);
router.get("/leads", ...partnerGuard, requireScope("leads:read"), listPartnerLeads);
router.get("/leads/:id", ...partnerGuard, requireScope("leads:read"), getPartnerLeadById);
router.post("/webhooks/test", ...partnerGuard, requireScope("webhooks:write"), testPartnerWebhook);
router.get("/webhook-events", ...partnerGuard, requireScope("webhooks:read"), listPartnerWebhookEvents);
router.get("/usage", ...partnerGuard, getPartnerUsage);

export default router;
