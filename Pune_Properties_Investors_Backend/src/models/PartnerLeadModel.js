import crypto from "crypto";
import * as db from "../config/db.js";
const { query } = db;

/**
 * Privacy-filtered lead projection for external partners.
 * Never exposes internal admin notes, follow-up dates, CRM error logs, or passwords.
 */
export function sanitizeLeadForPartner(row) {
    if (!row) return null;
    return {
        id: String(row.id),
        externalId: row.external_id || null,
        sourceType: row.source_type || "website",
        name: row.name || "",
        phone: row.phone || "",
        email: row.email || "",
        propertyId: row.property_id || null,
        propertyInterest: row.property_title || "",
        location: row.locality || "Pune",
        budget: row.budget || "",
        message: row.message || "",
        type: row.type || "contact",
        status: row.status || "New",
        consentGiven: Boolean(row.consent_given),
        consentTimestamp: row.consent_timestamp || null,
        sharingPurpose: row.sharing_purpose || null,
        createdAt: row.created_at
    };
}

export const PartnerLeadModel = {
    async createExternalLead({
        partnerId,
        externalId,
        name,
        phone,
        email,
        propertyInterest,
        propertyId,
        location,
        budget,
        message,
        consentSource,
        sharingPurpose
    }) {
        // Idempotency check: if (partner_id, external_id) already exists, return existing lead without overwriting
        if (externalId) {
            const existingRows = await query(
                `SELECT e.*
                 FROM enquiries e
                 INNER JOIN lead_partner_access lpa ON lpa.lead_id = e.id AND lpa.partner_id = ?
                 WHERE e.partner_id = ? AND e.external_id = ?
                 LIMIT 1`,
                [String(partnerId), String(partnerId), String(externalId)]
            );
            if (existingRows && existingRows.length > 0) {
                return { duplicate: true, lead: sanitizeLeadForPartner(existingRows[0]) };
            }
        }

        const leadId = `${Date.now()}${crypto.randomInt(100, 999)}`;
        const pool = typeof db.connectDB === "function" ? await db.connectDB() : null;
        const now = new Date();

        const insertEnquirySql = `
            INSERT INTO enquiries (
                id, name, phone, email, property_id, property_title,
                locality, budget, message, type, status,
                source_type, partner_id, external_id, source_form,
                consent_given, consent_timestamp, consent_source, sharing_purpose,
                crm_sync_status
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 'partner', 'New', 'partner', ?, ?, 'partner_api', 1, ?, ?, ?, 'synced')
        `;
        const insertEnquiryParams = [
            leadId,
            name,
            phone,
            email || "",
            propertyId || null,
            propertyInterest || "",
            location || "Pune",
            budget || "",
            message || "",
            String(partnerId),
            externalId || null,
            now,
            consentSource,
            sharingPurpose
        ];

        const insertAccessSql = "INSERT IGNORE INTO lead_partner_access (lead_id, partner_id) VALUES (?, ?)";
        const insertAccessParams = [leadId, String(partnerId)];

        if (pool) {
            const conn = await pool.getConnection();
            try {
                await conn.beginTransaction();
                await conn.execute(insertEnquirySql, insertEnquiryParams);
                await conn.execute(insertAccessSql, insertAccessParams);
                await conn.commit();
            } catch (err) {
                await conn.rollback();
                // Handle race-condition duplicate on uniq_enquiries_partner_external
                if (err?.code === "ER_DUP_ENTRY" && externalId) {
                    const dupRows = await query(
                        "SELECT * FROM enquiries WHERE partner_id = ? AND external_id = ? LIMIT 1",
                        [String(partnerId), String(externalId)]
                    );
                    if (dupRows && dupRows.length > 0) {
                        return { duplicate: true, lead: sanitizeLeadForPartner(dupRows[0]) };
                    }
                }
                throw err;
            } finally {
                conn.release();
            }
        } else {
            await query(insertEnquirySql, insertEnquiryParams);
            await query(insertAccessSql, insertAccessParams);
        }

        const createdRows = await query("SELECT * FROM enquiries WHERE id = ? LIMIT 1", [leadId]);
        return { duplicate: false, lead: sanitizeLeadForPartner(createdRows?.[0] || { id: leadId, name, phone, email }) };
    },

    async listAuthorizedLeads({
        partnerId,
        limit = 50,
        afterId = null,
        dateFrom = null,
        dateTo = null,
        sourceType = null,
        propertyInterest = null
    }) {
        const conditions = [
            "lpa.partner_id = ?",
            "e.consent_given = 1",
            "e.consent_withdrawn_at IS NULL"
        ];
        const params = [String(partnerId)];

        if (afterId) {
            conditions.push("e.id < ?");
            params.push(String(afterId));
        }
        if (dateFrom) {
            conditions.push("e.created_at >= ?");
            params.push(new Date(dateFrom));
        }
        if (dateTo) {
            conditions.push("e.created_at <= ?");
            params.push(new Date(dateTo));
        }
        if (sourceType) {
            conditions.push("e.source_type = ?");
            params.push(String(sourceType));
        }
        if (propertyInterest) {
            conditions.push("e.property_title LIKE ?");
            params.push(`%${String(propertyInterest).trim()}%`);
        }

        const safeLimit = Math.max(1, Math.min(100, Number(limit) || 50));
        const rows = await query(
            `SELECT e.*
             FROM enquiries e
             INNER JOIN lead_partner_access lpa ON lpa.lead_id = e.id
             WHERE ${conditions.join(" AND ")}
             ORDER BY e.id DESC
             LIMIT ${safeLimit}`,
            params
        );

        const items = (rows || []).map(sanitizeLeadForPartner);
        const nextCursor = items.length === safeLimit ? items[items.length - 1].id : null;
        return { items, nextCursor };
    },

    async getAuthorizedLeadById(partnerId, leadId) {
        const rows = await query(
            `SELECT e.*
             FROM enquiries e
             INNER JOIN lead_partner_access lpa ON lpa.lead_id = e.id AND lpa.partner_id = ?
             WHERE e.id = ? AND e.consent_given = 1 AND e.consent_withdrawn_at IS NULL
             LIMIT 1`,
            [String(partnerId), String(leadId)]
        );
        return rows && rows.length > 0 ? sanitizeLeadForPartner(rows[0]) : null;
    },

    async withdrawConsent(leadId) {
        const idStr = String(leadId);
        const res = await query(
            "UPDATE enquiries SET consent_withdrawn_at = CURRENT_TIMESTAMP, consent_given = 0 WHERE id = ?",
            [idStr]
        );
        if (!res || res.affectedRows === 0) return false;
        await query(
            "UPDATE api_webhook_deliveries SET status = 'cancelled', last_response = 'Consent withdrawn' WHERE lead_id = ? AND status IN ('pending', 'retry')",
            [idStr]
        );
        return true;
    }
};
