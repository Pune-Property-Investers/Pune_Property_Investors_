import { PartnerModel } from "../models/PartnerModel.js";
import { PartnerLeadModel } from "../models/PartnerLeadModel.js";
import { PartnerWebhookService } from "../services/partnerWebhookService.js";
import { validatePartnerRegisterDTO, validatePartnerLeadDTO } from "../dtos/PartnerDTO.js";
import { renderSuccess, renderError } from "../views/responseView.js";
import { pingDB } from "../config/db.js";
import { validateSafeWebhookUrl } from "../utils/ssrfGuard.js";

// =============================================================================
// ADMIN ENDPOINTS (Protected by verifyToken + requireAdmin)
// =============================================================================

export const registerPartner = async (req, res, next) => {
    try {
        const dto = validatePartnerRegisterDTO(req.body);
        if (dto.webhookUrl) {
            await validateSafeWebhookUrl(dto.webhookUrl).catch((err) => {
                const validationErr = new Error("Validation failed");
                validationErr.statusCode = 422;
                validationErr.errors = [err.message];
                throw validationErr;
            });
        }
        const created = await PartnerModel.createPartner(dto);
        return renderSuccess(res, created, "Partner registered successfully. Save the API key and webhook secret now; they will not be shown again.", 201);
    } catch (error) {
        return next(error);
    }
};

export const listPartners = async (req, res, next) => {
    try {
        const partners = await PartnerModel.listPartners();
        return renderSuccess(res, partners, "Partners retrieved successfully", 200, { total: partners.length });
    } catch (error) {
        return next(error);
    }
};

export const getPartnerDetails = async (req, res, next) => {
    try {
        const partner = await PartnerModel.getPartnerById(req.params.id);
        if (!partner) return renderError(res, "Partner not found", 404);
        const usage = await PartnerModel.getUsageStats(partner.id);
        return renderSuccess(res, { ...partner, usage }, "Partner details retrieved successfully");
    } catch (error) {
        return next(error);
    }
};

export const updatePartnerStatus = async (req, res, next) => {
    try {
        const isActive = req.body?.isActive ?? req.body?.is_active;
        if (typeof isActive !== "boolean") {
            return renderError(res, "Validation failed", 422, ["is_active (boolean) is required"]);
        }
        const updated = await PartnerModel.updateStatus(req.params.id, isActive);
        if (!updated) return renderError(res, "Partner not found", 404);
        return renderSuccess(res, updated, `Partner ${isActive ? "activated" : "deactivated"} successfully`);
    } catch (error) {
        return next(error);
    }
};

export const rotatePartnerKey = async (req, res, next) => {
    try {
        const rotated = await PartnerModel.rotateKey(req.params.id, {
            scopes: Array.isArray(req.body?.scopes) ? req.body.scopes : null
        });
        if (!rotated) return renderError(res, "Partner not found", 404);
        return renderSuccess(res, rotated, "API key rotated successfully. Store the new plaintext key now.", 201);
    } catch (error) {
        return next(error);
    }
};

export const revokePartnerKey = async (req, res, next) => {
    try {
        const updated = await PartnerModel.revokeKey(req.params.id, req.body?.keyId || req.body?.key_id || null);
        if (!updated) return renderError(res, "Partner not found", 404);
        return renderSuccess(res, updated, "API key revoked successfully");
    } catch (error) {
        return next(error);
    }
};

export const retryWebhookDelivery = async (req, res, next) => {
    try {
        const outcome = await PartnerWebhookService.retryDeliveryById(req.params.id);
        if (!outcome) return renderError(res, "Webhook delivery not found", 404);
        return renderSuccess(res, outcome, "Webhook retry processed");
    } catch (error) {
        return next(error);
    }
};

export const grantPartnerLeadAccess = async (req, res, next) => {
    try {
        const partnerId = req.body?.partnerId || req.body?.partner_id;
        if (!partnerId) return renderError(res, "Validation failed", 422, ["partner_id is required"]);
        await PartnerModel.grantLeadAccess(req.params.id, partnerId);
        return renderSuccess(res, { leadId: req.params.id, partnerId }, "Lead access granted to partner");
    } catch (error) {
        return next(error);
    }
};

export const withdrawLeadConsent = async (req, res, next) => {
    try {
        const ok = await PartnerLeadModel.withdrawConsent(req.params.id);
        if (!ok) return renderError(res, "Lead not found", 404);
        return renderSuccess(res, { leadId: req.params.id, consentWithdrawn: true }, "Customer sharing consent withdrawn");
    } catch (error) {
        return next(error);
    }
};

// =============================================================================
// PARTNER API-KEY ENDPOINTS (Authenticated via X-API-Key)
// =============================================================================

export const receivePartnerLead = async (req, res, next) => {
    try {
        const dto = validatePartnerLeadDTO(req.body);
        // Never trust partner_id in request body; derive strictly from authenticated API key
        const result = await PartnerLeadModel.createExternalLead({
            partnerId: req.partner.id,
            ...dto
        });

        const statusCode = result.duplicate ? 200 : 201;
        const message = result.duplicate
            ? "Duplicate external_id detected; returning existing lead"
            : "Lead received and stored successfully";

        return renderSuccess(res, { ...result.lead, duplicate: result.duplicate }, message, statusCode);
    } catch (error) {
        return next(error);
    }
};

export const listPartnerLeads = async (req, res, next) => {
    try {
        const {
            limit = 50,
            after_id = null,
            date_from = null,
            date_to = null,
            source_type = null,
            property_interest = null
        } = req.query;

        const { items, nextCursor } = await PartnerLeadModel.listAuthorizedLeads({
            partnerId: req.partner.id,
            limit,
            afterId: after_id,
            dateFrom: date_from,
            dateTo: date_to,
            sourceType: source_type,
            propertyInterest: property_interest
        });

        return renderSuccess(res, items, "Authorized leads retrieved successfully", 200, {
            total: items.length,
            limit: Math.max(1, Math.min(100, Number(limit) || 50)),
            nextCursor
        });
    } catch (error) {
        return next(error);
    }
};

export const getPartnerLeadById = async (req, res, next) => {
    try {
        const lead = await PartnerLeadModel.getAuthorizedLeadById(req.partner.id, req.params.id);
        if (!lead) return renderError(res, "Lead not found or not authorized", 404);
        return renderSuccess(res, lead, "Lead retrieved successfully");
    } catch (error) {
        return next(error);
    }
};

export const testPartnerWebhook = async (req, res, next) => {
    try {
        const result = await PartnerWebhookService.sendTestWebhook(req.partner.id);
        if (!result.ok) {
            return renderError(res, result.message || "Webhook test failed", result.statusCode || 502, [result.responseBody].filter(Boolean));
        }
        return renderSuccess(res, result, "Test webhook delivered successfully");
    } catch (error) {
        return renderError(res, `Webhook test failed: ${error.message}`, 422);
    }
};

export const listPartnerWebhookEvents = async (req, res, next) => {
    try {
        const events = await PartnerWebhookService.listDeliveriesForPartner(req.partner.id, req.query.limit);
        return renderSuccess(res, events || [], "Webhook delivery history retrieved successfully", 200, {
            total: (events || []).length
        });
    } catch (error) {
        return next(error);
    }
};

export const getPartnerUsage = async (req, res, next) => {
    try {
        const usage = await PartnerModel.getUsageStats(req.partner.id);
        return renderSuccess(res, usage, "Partner API usage retrieved successfully");
    } catch (error) {
        return next(error);
    }
};

export const getPartnerHealth = async (req, res) => {
    const db = await pingDB();
    return renderSuccess(res, {
        status: "OK",
        service: "PPI Partner Lead Integration API v1",
        database: db.connected ? "MySQL Connected" : "Disconnected",
        dbLatencyMs: db.latencyMs,
        timestamp: new Date().toISOString()
    }, "Partner API is healthy");
};
