import { query } from "../config/db.js";

function parseFollowUpDate(val) {
    if (!val) return null;
    const str = String(val).trim();
    if (!str || str.toLowerCase() === "not scheduled") return null;

    if (/^\d{4}-\d{2}-\d{2}$/.test(str)) return str;

    const dmy = str.match(/^(\d{2})[-/](\d{2})[-/](\d{4})$/);
    if (dmy) {
        return `${dmy[3]}-${dmy[2]}-${dmy[1]}`;
    }

    return str.slice(0, 10);
}

function formatEnquiry(row) {
    if (!row) return null;
    let followUp = "";
    if (row.follow_up_date) {
        if (typeof row.follow_up_date === "string") {
            followUp = row.follow_up_date.slice(0, 10);
        } else if (row.follow_up_date instanceof Date) {
            const y = row.follow_up_date.getFullYear();
            const m = String(row.follow_up_date.getMonth() + 1).padStart(2, "0");
            const d = String(row.follow_up_date.getDate()).padStart(2, "0");
            followUp = `${y}-${m}-${d}`;
        } else {
            followUp = String(row.follow_up_date).slice(0, 10);
        }
    } else if (row.followUpDate) {
        followUp = String(row.followUpDate).slice(0, 10);
    }

    return {
        id: String(row.id),
        name: row.name || "",
        phone: row.phone || "",
        email: row.email || "",
        propertyId: row.property_id || row.propertyId || null,
        propertyTitle: row.property_title || row.propertyTitle || "General Advisory",
        locality: row.locality || "Pune",
        budget: row.budget || "",
        message: row.message || "",
        type: row.type || "contact",
        date: row.date || null,
        time: row.time || null,
        status: row.status || "New",
        followUpDate: followUp,
        notes: row.notes || "",
        sourceForm: row.source_form || row.sourceForm || "",
        sourceUrl: row.source_url || row.sourceUrl || "",
        crmLeadId: row.crm_lead_id || row.crmLeadId || null,
        crmSyncStatus: row.crm_sync_status || row.crmSyncStatus || "pending",
        crmSyncedAt: row.crm_synced_at || row.crmSyncedAt || null,
        crmLastError: row.crm_last_error || row.crmLastError || null,
        sourceType: row.source_type || row.sourceType || "website",
        partnerId: row.partner_id || row.partnerId || null,
        externalId: row.external_id || row.externalId || null,
        consentGiven: Boolean(row.consent_given ?? row.consentGiven ?? false),
        consentTimestamp: row.consent_timestamp || row.consentTimestamp || null,
        consentWithdrawnAt: row.consent_withdrawn_at || row.consentWithdrawnAt || null,
        createdAt: row.created_at || row.createdAt || new Date().toISOString()
    };
}

export const EnquiryModel = {
    async findAll() {
        const rows = await query("SELECT * FROM enquiries ORDER BY created_at DESC");
        return (rows || []).map(formatEnquiry);
    },

    async findById(id) {
        const rows = await query("SELECT * FROM enquiries WHERE id = ? LIMIT 1", [String(id)]);
        return rows && rows.length > 0 ? formatEnquiry(rows[0]) : null;
    },

    async create(enquiryData) {
        const id = String(enquiryData.id || Date.now());
        const followUp = parseFollowUpDate(enquiryData.followUpDate || enquiryData.follow_up_date);

        await query(
            `INSERT INTO enquiries (
                id, name, phone, email, property_id, property_title,
                locality, budget, message, type, date, time, status, follow_up_date, notes,
                source_form, source_url, crm_sync_status,
                consent_given, consent_timestamp, consent_source, sharing_purpose
            ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                id,
                enquiryData.name,
                enquiryData.phone,
                enquiryData.email || "",
                enquiryData.propertyId || null,
                enquiryData.propertyTitle || "",
                enquiryData.locality || "",
                enquiryData.budget || "",
                enquiryData.message || "",
                enquiryData.type || "contact",
                enquiryData.date || null,
                enquiryData.time || null,
                enquiryData.status || "New",
                followUp,
                enquiryData.notes || "",
                enquiryData.sourceForm || null,
                enquiryData.sourceUrl || null,
                enquiryData.crmSyncStatus || "pending",
                enquiryData.consentGiven ? 1 : 0,
                enquiryData.consentGiven ? new Date() : null,
                enquiryData.consentGiven ? (enquiryData.consentSource || "website_form") : null,
                enquiryData.consentGiven ? (enquiryData.sharingPurpose || "real_estate_property_consultation") : null
            ]
        );

        return this.findById(id);
    },

    async update(id, data) {
        const idStr = String(id);
        const existingRows = await query("SELECT * FROM enquiries WHERE id = ? LIMIT 1", [idStr]);

        if (!existingRows || existingRows.length === 0) {
            return null;
        }

        const updates = [];
        const values = [];

        if (data.status !== undefined) { updates.push("status = ?"); values.push(data.status); }
        if (data.notes !== undefined) { updates.push("notes = ?"); values.push(data.notes); }
        if (data.followUpDate !== undefined || data.follow_up_date !== undefined) {
            updates.push("follow_up_date = ?");
            values.push(parseFollowUpDate(data.followUpDate ?? data.follow_up_date));
        }
        if (data.name !== undefined) { updates.push("name = ?"); values.push(data.name); }
        if (data.phone !== undefined) { updates.push("phone = ?"); values.push(data.phone); }
        if (data.email !== undefined) { updates.push("email = ?"); values.push(data.email); }
        if (data.locality !== undefined) { updates.push("locality = ?"); values.push(data.locality); }
        if (data.budget !== undefined) { updates.push("budget = ?"); values.push(data.budget); }

        if (updates.length > 0) {
            values.push(idStr);
            await query(`UPDATE enquiries SET ${updates.join(", ")} WHERE id = ?`, values);
        }

        return this.findById(idStr);
    },

    async updateStatus(id, status) {
        return this.update(id, { status });
    },

    async delete(id) {
        const res = await query("DELETE FROM enquiries WHERE id = ?", [String(id)]);
        return Boolean(res && res.affectedRows > 0);
    },

    async findForCrm({ since, syncStatus, status, type, limit = 50, offset = 0 } = {}) {
        const conditions = [];
        const params = [];

        if (since) {
            conditions.push("created_at >= ?");
            params.push(new Date(since));
        }
        if (syncStatus) {
            conditions.push("crm_sync_status = ?");
            params.push(String(syncStatus));
        }
        if (status) {
            conditions.push("status = ?");
            params.push(String(status));
        }
        if (type) {
            conditions.push("type = ?");
            params.push(String(type));
        }

        const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(" AND ")}` : "";
        const safeLimit = Math.max(1, Math.min(200, Number(limit) || 50));
        const safeOffset = Math.max(0, Number(offset) || 0);

        const rows = await query(
            `SELECT * FROM enquiries ${whereClause} ORDER BY created_at DESC LIMIT ${safeLimit} OFFSET ${safeOffset}`,
            params
        );
        return (rows || []).map(formatEnquiry);
    },

    async updateCrmSync(id, { crmLeadId, crmSyncStatus, crmSyncedAt, crmLastError } = {}) {
        const idStr = String(id);
        const updates = [];
        const values = [];

        if (crmLeadId !== undefined) { updates.push("crm_lead_id = ?"); values.push(crmLeadId ? String(crmLeadId) : null); }
        if (crmSyncStatus !== undefined) { updates.push("crm_sync_status = ?"); values.push(String(crmSyncStatus)); }
        if (crmSyncedAt !== undefined) { updates.push("crm_synced_at = ?"); values.push(crmSyncedAt ? new Date(crmSyncedAt) : null); }
        if (crmLastError !== undefined) { updates.push("crm_last_error = ?"); values.push(crmLastError ? String(crmLastError).slice(0, 1000) : null); }

        if (updates.length > 0) {
            values.push(idStr);
            await query(`UPDATE enquiries SET ${updates.join(", ")} WHERE id = ?`, values);
        }

        return this.findById(idStr);
    }
};
