import { TrashService, TRASH_MODULES } from "../services/trashService.js";
import { renderSuccess, renderError } from "../views/responseView.js";

export const getTrashSummary = async (req, res, next) => {
    try {
        const summary = await TrashService.getSummary();
        return renderSuccess(res, { ...summary, modules: Object.values(TRASH_MODULES) }, "Trash summary retrieved");
    } catch (err) {
        next(err);
    }
};

export const listTrashItems = async (req, res, next) => {
    try {
        const data = await TrashService.list({
            moduleKey: req.query.moduleKey || "all",
            search: req.query.search || "",
            deletedBy: req.query.deletedBy || "",
            dateFrom: req.query.dateFrom || "",
            dateTo: req.query.dateTo || "",
            sortBy: req.query.sortBy || "deleted_at",
            sortDir: req.query.sortDir || "DESC",
            page: req.query.page || 1,
            limit: req.query.limit || 20,
        });
        return renderSuccess(res, data, "Trash items retrieved");
    } catch (err) {
        next(err);
    }
};

export const getTrashItem = async (req, res, next) => {
    try {
        const item = await TrashService.getById(req.params.id);
        if (!item) return renderError(res, "Trash record not found", 404);
        return renderSuccess(res, item, "Trash record retrieved");
    } catch (err) {
        next(err);
    }
};

export const restoreTrashItem = async (req, res, next) => {
    try {
        const restored = await TrashService.restore(req.params.id, { actor: req.user });
        return renderSuccess(res, restored, "Record restored successfully");
    } catch (err) {
        if (err.statusCode) {
            return renderError(res, err.message, err.statusCode);
        }
        next(err);
    }
};

export const bulkRestoreTrashItems = async (req, res, next) => {
    try {
        const ids = Array.isArray(req.body?.ids) ? req.body.ids : [];
        if (ids.length === 0) return renderError(res, "No record IDs provided", 400);
        const result = await TrashService.bulkRestore(ids, { actor: req.user });
        return renderSuccess(res, result, `Restored ${result.restored.length} record(s)`);
    } catch (err) {
        next(err);
    }
};

export const restoreTrashSection = async (req, res, next) => {
    try {
        const { moduleKey } = req.body || {};
        if (!moduleKey) return renderError(res, "moduleKey is required", 400);
        const result = await TrashService.restoreSection(moduleKey, { actor: req.user });
        return renderSuccess(res, result, `Restored ${result.restored.length} record(s) from ${moduleKey}`);
    } catch (err) {
        next(err);
    }
};

export const permanentDeleteTrashItem = async (req, res, next) => {
    try {
        const deleted = await TrashService.permanentDelete(req.params.id, { actor: req.user });
        if (!deleted) return renderError(res, "Trash record not found", 404);
        return renderSuccess(res, deleted, "Record permanently deleted");
    } catch (err) {
        next(err);
    }
};

export const bulkPermanentDeleteTrashItems = async (req, res, next) => {
    try {
        const { ids, confirmText } = req.body || {};
        if (String(confirmText || "").trim() !== "DELETE") {
            return renderError(res, "Confirmation text 'DELETE' is required for bulk permanent deletion", 400);
        }
        if (!Array.isArray(ids) || ids.length === 0) {
            return renderError(res, "No record IDs provided", 400);
        }
        const result = await TrashService.bulkPermanentDelete(ids, { actor: req.user });
        return renderSuccess(res, result, `Permanently deleted ${result.deletedCount} record(s)`);
    } catch (err) {
        next(err);
    }
};

export const emptyTrashBin = async (req, res, next) => {
    try {
        const { confirmText, moduleKey } = req.body || {};
        if (String(confirmText || "").trim() !== "DELETE") {
            return renderError(res, "Confirmation text 'DELETE' is required to empty Trash Bin", 400);
        }
        const result = await TrashService.emptyTrash({ actor: req.user, moduleKey: moduleKey || null });
        return renderSuccess(res, result, `Permanently purged ${result.purgedCount} record(s)`);
    } catch (err) {
        next(err);
    }
};

export const listTrashAuditLogs = async (req, res, next) => {
    try {
        const logs = await TrashService.listAuditLogs({
            page: req.query.page || 1,
            limit: req.query.limit || 30,
            action: req.query.action || "",
            moduleKey: req.query.moduleKey || "",
        });
        return renderSuccess(res, logs, "Trash audit logs retrieved");
    } catch (err) {
        next(err);
    }
};

export const triggerManualPurgeSweep = async (req, res, next) => {
    try {
        const result = await TrashService.purgeExpired({ batchSize: 100 });
        return renderSuccess(res, result, `Purged ${result.purgedCount} expired record(s)`);
    } catch (err) {
        next(err);
    }
};
