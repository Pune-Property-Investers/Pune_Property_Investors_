import { VALID_PARTNER_SCOPES } from "../middlewares/partnerAuthMiddleware.js";

const PHONE_REGEX = /^[6-9]\d{9}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function validatePartnerRegisterDTO(data = {}) {
    const errors = [];
    const partnerName = String(data.partnerName || data.partner_name || "").trim();
    if (partnerName.length < 2 || partnerName.length > 150) {
        errors.push("partner_name must be between 2 and 150 characters");
    }

    const websiteUrl = data.websiteUrl || data.website_url ? String(data.websiteUrl || data.website_url).trim() : null;
    if (websiteUrl) {
        try {
            const u = new URL(websiteUrl);
            if (!["http:", "https:"].includes(u.protocol)) {
                errors.push("website_url must use http or https");
            }
        } catch {
            errors.push("website_url must be a valid URL");
        }
    }

    const webhookUrl = data.webhookUrl || data.webhook_url ? String(data.webhookUrl || data.webhook_url).trim() : null;
    if (webhookUrl) {
        try {
            const u = new URL(webhookUrl);
            if (u.protocol !== "https:") {
                errors.push("webhook_url must use HTTPS");
            }
        } catch {
            errors.push("webhook_url must be a valid HTTPS URL");
        }
    }

    let scopes = Array.isArray(data.scopes) ? data.scopes : ["leads:read", "leads:write", "webhooks:read", "webhooks:write"];
    scopes = scopes.map((s) => String(s).trim()).filter(Boolean);
    const invalidScopes = scopes.filter((s) => !VALID_PARTNER_SCOPES.has(s));
    if (scopes.length === 0 || invalidScopes.length > 0) {
        errors.push(`Invalid scopes. Allowed: ${Array.from(VALID_PARTNER_SCOPES).join(", ")}`);
    }

    if (errors.length > 0) {
        const err = new Error("Validation failed");
        err.statusCode = 422;
        err.errors = errors;
        throw err;
    }

    const expiresInDays = data.expiresInDays ?? data.expires_in_days ?? null;
    let expiresAt = null;
    if (expiresInDays !== null && expiresInDays !== "" && Number(expiresInDays) > 0) {
        expiresAt = new Date(Date.now() + Number(expiresInDays) * 24 * 60 * 60 * 1000);
    }

    return {
        partnerName,
        websiteUrl,
        webhookUrl,
        webhookSecret: data.webhookSecret || data.webhook_secret ? String(data.webhookSecret || data.webhook_secret).trim() : null,
        autoShareConsentLeads: Boolean(data.autoShareConsentLeads ?? data.auto_share_consent_leads ?? false),
        scopes,
        expiresAt
    };
}

export function validatePartnerLeadDTO(data = {}) {
    const errors = [];

    const name = String(data.name || "").trim();
    if (name.length < 2 || name.length > 150) {
        errors.push("name must be between 2 and 150 characters");
    }

    const rawDigits = String(data.phone || "").replace(/\D/g, "");
    const cleanPhone = rawDigits.length >= 10 ? rawDigits.slice(-10) : rawDigits;
    if (!PHONE_REGEX.test(cleanPhone)) {
        errors.push("phone must be a valid 10-digit Indian mobile number starting with 6-9 (e.g. +919876543210)");
    }

    const email = data.email ? String(data.email).trim().toLowerCase() : "";
    if (email && !EMAIL_REGEX.test(email)) {
        errors.push("email must be a valid email address");
    }

    if (data.consent !== true) {
        errors.push("Affirmative customer sharing consent (consent: true) is required");
    }

    const externalId = data.external_id ?? data.externalId;
    const cleanExternalId = externalId !== undefined && externalId !== null ? String(externalId).trim().slice(0, 128) : null;
    if (cleanExternalId !== null && cleanExternalId.length === 0) {
        errors.push("external_id cannot be empty when provided");
    }

    if (errors.length > 0) {
        const err = new Error("Validation failed");
        err.statusCode = 422;
        err.errors = errors;
        throw err;
    }

    return {
        externalId: cleanExternalId,
        name,
        phone: cleanPhone,
        email,
        propertyInterest: String(data.property_interest || data.propertyInterest || "").trim().slice(0, 255),
        propertyId: data.property_id || data.propertyId ? String(data.property_id || data.propertyId).trim().slice(0, 64) : null,
        location: String(data.location || data.locality || "Pune").trim().slice(0, 150),
        budget: String(data.budget || "").trim().slice(0, 100),
        message: String(data.message || "").trim().slice(0, 1000),
        consent: true,
        consentSource: String(data.consent_source || data.consentSource || "partner_portal_form").trim().slice(0, 120),
        sharingPurpose: String(data.sharing_purpose || data.sharingPurpose || "real_estate_property_consultation").trim().slice(0, 255)
    };
}
