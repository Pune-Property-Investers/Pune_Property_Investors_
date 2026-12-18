import { EnquiryModel } from "../models/EnquiryModel.js";
import { CrmSyncService, buildCrmLeadPayload } from "../services/crmSyncService.js";
import { query } from "../config/db.js";
import { renderSuccess, renderError } from "../views/responseView.js";

const ALLOWED_SYNC_STATUSES = new Set(["pending", "synced", "failed", "skipped"]);

export const getCrmLeads = async (req, res, next) => {
    try {
        const { since, syncStatus, status, type, limit = 50, offset = 0 } = req.query;

        if (syncStatus && !ALLOWED_SYNC_STATUSES.has(String(syncStatus))) {
            return renderError(res, "Invalid syncStatus. Allowed: pending, synced, failed, skipped", 400);
        }

        const leads = await EnquiryModel.findForCrm({
            since,
            syncStatus,
            status,
            type,
            limit,
            offset
        });

        return renderSuccess(
            res,
            leads.map((lead) => ({
                ...buildCrmLeadPayload(lead),
                crmLeadId: lead.crmLeadId,
                crmSyncStatus: lead.crmSyncStatus,
                crmSyncedAt: lead.crmSyncedAt,
                crmLastError: lead.crmLastError
            })),
            "CRM leads retrieved successfully",
            200,
            { total: leads.length, limit: Number(limit) || 50, offset: Number(offset) || 0 }
        );
    } catch (error) {
        next(error);
    }
};

export const getCrmLeadById = async (req, res, next) => {
    try {
        const lead = await EnquiryModel.findById(req.params.id);
        if (!lead) {
            return renderError(res, `Lead '${req.params.id}' not found`, 404);
        }
        const logs = await CrmSyncService.getSyncLogs(25, lead.id);
        return renderSuccess(
            res,
            {
                ...buildCrmLeadPayload(lead),
                crmLeadId: lead.crmLeadId,
                crmSyncStatus: lead.crmSyncStatus,
                crmSyncedAt: lead.crmSyncedAt,
                crmLastError: lead.crmLastError,
                syncLogs: logs || []
            },
            "CRM lead retrieved successfully"
        );
    } catch (error) {
        next(error);
    }
};

export const acknowledgeCrmLead = async (req, res, next) => {
    try {
        const { crmLeadId, syncStatus = "synced", status, notes, responseBody } = req.body || {};

        if (!ALLOWED_SYNC_STATUSES.has(String(syncStatus))) {
            return renderError(res, "Invalid syncStatus. Allowed: pending, synced, failed, skipped", 400);
        }

        const updated = await CrmSyncService.acknowledgeFromCrm(req.params.id, {
            crmLeadId,
            syncStatus,
            status,
            notes,
            responseBody
        });

        if (!updated) {
            return renderError(res, `Lead '${req.params.id}' not found`, 404);
        }

        return renderSuccess(res, updated, "CRM sync status acknowledged");
    } catch (error) {
        next(error);
    }
};

export const pushLeadToCrm = async (req, res, next) => {
    try {
        const lead = await EnquiryModel.findById(req.params.id);
        if (!lead) {
            return renderError(res, `Lead '${req.params.id}' not found`, 404);
        }
        const result = await CrmSyncService.pushLead(lead, { source: "Manual CRM Push" });
        return renderSuccess(res, { id: lead.id, ...result }, "CRM push completed");
    } catch (error) {
        next(error);
    }
};

export const retryFailedCrmLeads = async (req, res, next) => {
    try {
        const limit = req.body?.limit ?? req.query?.limit ?? 25;
        const results = await CrmSyncService.retryFailedLeads(limit);
        return renderSuccess(
            res,
            results,
            `Processed ${results.length} pending/failed lead(s)`,
            200,
            { total: results.length }
        );
    } catch (error) {
        next(error);
    }
};

export const getCrmSyncLogs = async (req, res, next) => {
    try {
        const { limit = 50, enquiryId = null } = req.query;
        const logs = await CrmSyncService.getSyncLogs(limit, enquiryId);
        return renderSuccess(res, logs || [], "CRM sync logs retrieved successfully", 200, {
            total: (logs || []).length
        });
    } catch (error) {
        next(error);
    }
};

export const getCrmProperties = async (req, res, next) => {
    try {
        const rows = await query(
            "SELECT id, slug, title, developer, locality, location, price, bhk, property_category, property_type, status FROM properties ORDER BY created_at DESC"
        );
        return renderSuccess(res, rows || [], "CRM property catalog retrieved successfully", 200, {
            total: (rows || []).length
        });
    } catch (error) {
        next(error);
    }
};
