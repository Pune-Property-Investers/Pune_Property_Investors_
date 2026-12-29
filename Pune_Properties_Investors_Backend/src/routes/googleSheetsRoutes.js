import { Router } from "express";
import { verifyToken, requireAdmin, requireSuperAdmin } from "../middlewares/authMiddleware.js";
import { GoogleSheetsSyncService } from "../services/googleSheetsSyncService.js";
import { renderSuccess, renderError } from "../views/responseView.js";

const router = Router();

// Admin-accessible: read sync status map for the Careers Applications listing
router.get("/job-applications/status-map", verifyToken, requireAdmin, async (_req, res, next) => {
    try {
        const [statusMap, config] = await Promise.all([
            GoogleSheetsSyncService.getSyncStatusMap(),
            GoogleSheetsSyncService.getConfig(),
        ]);
        return renderSuccess(res, {
            statusMap,
            enabled: config.isEnabled,
            spreadsheetUrl: config.spreadsheetUrl,
        }, "Sync status map retrieved");
    } catch (err) {
        next(err);
    }
});

// Super Admin ONLY: Full integration settings, credentials status, and stats
router.get("/job-applications/settings", verifyToken, requireSuperAdmin, async (_req, res, next) => {
    try {
        const data = await GoogleSheetsSyncService.getPublicSettings();
        return renderSuccess(res, data, "Google Sheets integration settings retrieved");
    } catch (err) {
        next(err);
    }
});

router.put("/job-applications/settings", verifyToken, requireSuperAdmin, async (req, res, next) => {
    try {
        const actor = req.user?.email || req.user?.name || "super_admin";
        const data = await GoogleSheetsSyncService.saveSettings(req.body || {}, actor);
        return renderSuccess(res, data, "Google Sheets settings saved successfully");
    } catch (err) {
        next(err);
    }
});

router.put("/job-applications/credentials", verifyToken, requireSuperAdmin, async (req, res, next) => {
    try {
        const actor = req.user?.email || req.user?.name || "super_admin";
        const data = await GoogleSheetsSyncService.saveCredentials(req.body || {}, actor);
        return renderSuccess(res, data, "Service account credentials saved securely (encrypted)");
    } catch (err) {
        next(err);
    }
});

router.delete("/job-applications/credentials", verifyToken, requireSuperAdmin, async (req, res, next) => {
    try {
        const actor = req.user?.email || req.user?.name || "super_admin";
        const data = await GoogleSheetsSyncService.clearCredentials(actor);
        return renderSuccess(res, data, "Stored service account credentials removed");
    } catch (err) {
        next(err);
    }
});

router.post("/job-applications/test-connection", verifyToken, requireSuperAdmin, async (req, res, next) => {
    try {
        const actor = req.user?.email || req.user?.name || "super_admin";
        const data = await GoogleSheetsSyncService.testConnection(actor);
        return renderSuccess(res, data, `Connected successfully to "${data.spreadsheetTitle}"`);
    } catch (err) {
        next(err);
    }
});

router.post("/job-applications/validate-mapping", verifyToken, requireSuperAdmin, async (req, res, next) => {
    try {
        const actor = req.user?.email || req.user?.name || "super_admin";
        const data = await GoogleSheetsSyncService.validateColumnMapping(actor);
        return renderSuccess(res, data, data.valid ? "Column mapping validated" : "Column mapping has warnings");
    } catch (err) {
        next(err);
    }
});

router.post("/job-applications/send-test", verifyToken, requireSuperAdmin, async (req, res, next) => {
    try {
        const actor = req.user?.email || req.user?.name || "super_admin";
        const data = await GoogleSheetsSyncService.sendTestApplication(actor);
        return renderSuccess(res, data, `Test application (${data.testApplicationId}) added to Google Sheet`);
    } catch (err) {
        next(err);
    }
});

router.post("/job-applications/sync-pending", verifyToken, requireSuperAdmin, async (req, res, next) => {
    try {
        const actor = req.user?.email || req.user?.name || "super_admin";
        const data = await GoogleSheetsSyncService.processDueSyncJobs({ batchSize: 50, actor });
        return renderSuccess(res, data, "Pending applications sync completed");
    } catch (err) {
        next(err);
    }
});

router.post("/job-applications/retry-failed", verifyToken, requireSuperAdmin, async (req, res, next) => {
    try {
        const actor = req.user?.email || req.user?.name || "super_admin";
        const data = await GoogleSheetsSyncService.retryFailedApplications(actor);
        return renderSuccess(res, data, `Retried ${data.total} failed application(s): ${data.synced} synced, ${data.failed} failed`);
    } catch (err) {
        next(err);
    }
});

router.post("/job-applications/historical-preview", verifyToken, requireSuperAdmin, async (req, res, next) => {
    try {
        const data = await GoogleSheetsSyncService.getHistoricalPreview(req.body || {});
        return renderSuccess(res, data, "Historical sync preview calculated");
    } catch (err) {
        next(err);
    }
});

router.post("/job-applications/historical-sync", verifyToken, requireSuperAdmin, async (req, res, next) => {
    try {
        const actor = req.user?.email || req.user?.name || "super_admin";
        const data = await GoogleSheetsSyncService.startHistoricalSync(req.body || {}, actor);
        return renderSuccess(res, data, `Historical sync processed ${data.processed} application(s)`);
    } catch (err) {
        next(err);
    }
});

router.post("/job-applications/sync-bulk", verifyToken, requireSuperAdmin, async (req, res, next) => {
    try {
        const ids = Array.isArray(req.body?.applicationIds) ? req.body.applicationIds : [];
        if (ids.length === 0) {
            return renderError(res, "Select at least one application to sync.", 400);
        }
        const actor = req.user?.email || req.user?.name || "super_admin";
        const data = await GoogleSheetsSyncService.syncBulkApplications(ids, actor);
        return renderSuccess(res, data, `Synced ${data.synced}, skipped ${data.skipped}, failed ${data.failed}`);
    } catch (err) {
        next(err);
    }
});

// Single application sync / retry (Admin or Super Admin)
router.post("/job-applications/:id/sync", verifyToken, requireAdmin, async (req, res, next) => {
    try {
        const actor = req.user?.email || req.user?.name || "admin";
        const data = await GoogleSheetsSyncService.syncApplicationById(req.params.id, { actor, forceRetry: true });
        return renderSuccess(res, data, data.status === "synced" ? "Application synced to Google Sheets" : `Sync status: ${data.status}`);
    } catch (err) {
        next(err);
    }
});

router.get("/job-applications/logs", verifyToken, requireSuperAdmin, async (req, res, next) => {
    try {
        const logs = await GoogleSheetsSyncService.listSyncLogs({
            limit: req.query?.limit,
            status: req.query?.status,
            applicationId: req.query?.applicationId,
        });
        return renderSuccess(res, logs, "Sync logs retrieved");
    } catch (err) {
        next(err);
    }
});

export default router;
