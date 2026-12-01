import { query } from "../config/db.js";

function formatContact(row) {
    if (!row) return null;
    return {
        id: row.id,
        eyebrow: row.eyebrow || "",
        title: row.title || "",
        cardEyebrow: row.card_eyebrow || "",
        cardTitle: row.card_title || "",
        cardSubtitle: row.card_subtitle || "",
        officeLocation: row.office_location || "",
        phoneNumber: row.phone_number || "",
        whatsappNumber: row.whatsapp_number || "",
        backgroundImage: row.background_image || "",
        isActive: Boolean(row.is_active ?? true),
        createdAt: row.created_at,
        updatedAt: row.updated_at,
    };
}

export class ContactSettingModel {
    static async getSettings() {
        const rows = await query("SELECT * FROM contact_settings WHERE is_active = 1 ORDER BY id ASC LIMIT 1");
        return rows && rows.length > 0 ? formatContact(rows[0]) : null;
    }

    static async updateSettings(data) {
        const current = (await this.getSettings()) || {};
        const eyebrow = data.eyebrow !== undefined ? data.eyebrow : (current.eyebrow || "GET IN TOUCH");
        const title = data.title !== undefined ? data.title : (current.title || "Connect With Our Property Advisors");
        const cardEyebrow = data.cardEyebrow !== undefined ? data.cardEyebrow : (current.cardEyebrow || "PUNE PROPERTY INVESTORS");
        const cardTitle = data.cardTitle !== undefined ? data.cardTitle : (current.cardTitle || "");
        const cardSubtitle = data.cardSubtitle !== undefined ? data.cardSubtitle : (current.cardSubtitle || "");
        const officeLocation = data.officeLocation !== undefined ? data.officeLocation : (current.officeLocation || "");
        const phoneNumber = data.phoneNumber !== undefined ? data.phoneNumber : (current.phoneNumber || "");
        const whatsappNumber = data.whatsappNumber !== undefined ? data.whatsappNumber : (current.whatsappNumber || "");
        const backgroundImage = data.backgroundImage !== undefined ? data.backgroundImage : (current.backgroundImage || "");
        const isActive = data.isActive !== undefined ? (data.isActive ? 1 : 0) : (current.isActive !== false ? 1 : 0);

        const existingRows = await query("SELECT id FROM contact_settings LIMIT 1");
        const existing = existingRows && existingRows[0];
        if (existing) {
            await query(
                `UPDATE contact_settings
                 SET eyebrow = ?, title = ?, card_eyebrow = ?, card_title = ?, card_subtitle = ?,
                     office_location = ?, phone_number = ?, whatsapp_number = ?, background_image = ?, is_active = ?
                 WHERE id = ?`,
                [
                    eyebrow,
                    title,
                    cardEyebrow,
                    cardTitle,
                    cardSubtitle,
                    officeLocation,
                    phoneNumber,
                    whatsappNumber,
                    backgroundImage,
                    isActive,
                    existing.id,
                ]
            );
        } else {
            await query(
                `INSERT INTO contact_settings (
                    id, eyebrow, title, card_eyebrow, card_title, card_subtitle,
                    office_location, phone_number, whatsapp_number, background_image, is_active
                ) VALUES (1, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                [
                    eyebrow,
                    title,
                    cardEyebrow,
                    cardTitle,
                    cardSubtitle,
                    officeLocation,
                    phoneNumber,
                    whatsappNumber,
                    backgroundImage,
                    isActive,
                ]
            );
        }

        return this.getSettings();
    }
}
