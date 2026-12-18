/**
 * Enquiry Data Transfer Objects (DTO)
 * Validates, sanitizes, and normalizes inputs for customer enquiries and site visits.
 */

const PHONE_REGEX = /^[6-9]\d{9}$/;
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const VALID_STATUSES = [
    "New",
    "Contacted",
    "Site Visit Scheduled",
    "Follow-up",
    "Follow Up",
    "Closed",
    "Archived"
];

export const validateEnquiryDTO = (data) => {
    const errors = [];

    if (!data.name || typeof data.name !== "string" || data.name.trim().length < 2) {
        errors.push("Full name must be at least 2 characters");
    }

    const cleanPhone = String(data.phone || "").replace(/\D/g, "").slice(-10);
    if (!PHONE_REGEX.test(cleanPhone)) {
        errors.push("A valid 10-digit Indian phone number starting with 6-9 is required");
    }

    if (data.email && !EMAIL_REGEX.test(String(data.email).trim())) {
        errors.push("Please provide a valid email address");
    }

    if (errors.length > 0) {
        const error = new Error("Validation Error");
        error.statusCode = 400;
        error.errors = errors;
        throw error;
    }

    return {
        name: data.name.trim(),
        phone: cleanPhone,
        email: data.email ? String(data.email).trim().toLowerCase() : "",
        propertyId: data.propertyId ? String(data.propertyId).trim() : null,
        propertyTitle: data.propertyTitle ? String(data.propertyTitle).trim() : "",
        locality: data.locality ? String(data.locality).trim().slice(0, 150) : "Pune",
        budget: data.budget ? String(data.budget).trim().slice(0, 100) : "",
        type: data.type ? String(data.type).trim().slice(0, 50) : (data.date ? "site_visit" : "contact"),
        message: data.message ? String(data.message).trim().slice(0, 1000) : "",
        notes: data.notes ? String(data.notes).trim().slice(0, 1000) : "",
        sourceForm: data.sourceForm ? String(data.sourceForm).trim().slice(0, 100) : "",
        sourceUrl: data.sourceUrl ? String(data.sourceUrl).trim().slice(0, 255) : "",
        consentGiven: data.consent === true || data.consentGiven === true,
        consentSource: data.consentSource ? String(data.consentSource).trim().slice(0, 120) : "website_form",
        sharingPurpose: data.sharingPurpose ? String(data.sharingPurpose).trim().slice(0, 255) : "real_estate_property_consultation",
        date: data.date ? String(data.date).trim() : null,
        time: data.time ? String(data.time).trim() : null,
        leadType: data.leadType || (data.date ? "Site Visit" : "General Enquiry")
    };
};

export const validateEnquiryStatusDTO = (data) => {
    if (!data.status || !VALID_STATUSES.includes(data.status)) {
        const error = new Error(`Invalid status. Allowed values: ${VALID_STATUSES.join(", ")}`);
        error.statusCode = 400;
        throw error;
    }

    return {
        status: data.status
    };
};
