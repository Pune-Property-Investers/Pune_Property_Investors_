import crypto from "crypto";
import * as db from "../config/db.js";
const { query } = db;
import {
    generateApiKey,
    generateWebhookSecret,
    encryptWebhookSecret,
    decryptWebhookSecret
} from "../utils/partnerCrypto.js";

function parseJsonScopes(raw) {
    if (Array.isArray(raw)) return raw;
    if (typeof raw === "string") {
        try {
            const parsed = JSON.parse(raw);
            return Array.isArray(parsed) ? parsed : [];
        } catch {
            return [];
        }
    }
    return [];
}

function formatPartner(row, keys = []) {
    if (!row) return null;
    return {
        id: row.id,
        partnerName: row.partner_name,
        websiteUrl: row.website_url || null,
        webhookUrl: row.webhook_url || null,
        hasWebhookSecret: Boolean(row.encrypted_webhook_secret),
        autoShareConsentLeads: Boolean(row.auto_share_consent_leads),
        isActive: Boolean(row.is_active),
        createdAt: row.created_at,
        updatedAt: row.updated_at,
        keys: keys.map((k) => ({
            id: k.id,
            keyPrefix: k.key_prefix,
            scopes: parseJsonScopes(k.scopes),
            isActive: Boolean(k.is_active),
            lastUsedAt: k.last_used_at,
            expiresAt: k.expires_at,
            createdAt: k.created_at
        }))
    };
}

export const PartnerModel = {
    async createPartner({ partnerName, websiteUrl, webhookUrl, webhookSecret, autoShareConsentLeads, scopes, expiresAt }) {
        const pool = typeof db.connectDB === "function" ? await db.connectDB() : null;
        const partnerId = `ptr_${crypto.randomBytes(8).toString("hex")}`;
        const keyId = `key_${crypto.randomBytes(8).toString("hex")}`;
        const { plaintext: apiKey, keyPrefix, keyHash } = generateApiKey();
        const plainWebhookSecret = webhookSecret || generateWebhookSecret();
        const encryptedSecret = encryptWebhookSecret(plainWebhookSecret);

        if (pool) {
            const conn = await pool.getConnection();
            try {
                await conn.beginTransaction();
                await conn.execute(
                    `INSERT INTO api_partners (id, partner_name, website_url, webhook_url, encrypted_webhook_secret, auto_share_consent_leads, is_active)
                     VALUES (?, ?, ?, ?, ?, ?, 1)`,
                    [partnerId, partnerName, websiteUrl, webhookUrl, encryptedSecret, autoShareConsentLeads ? 1 : 0]
                );
                await conn.execute(
                    `INSERT INTO api_keys (id, partner_id, key_prefix, key_hash, scopes, is_active, expires_at)
                     VALUES (?, ?, ?, ?, ?, 1, ?)`,
                    [keyId, partnerId, keyPrefix, keyHash, JSON.stringify(scopes), expiresAt]
                );
                await conn.commit();
            } catch (err) {
                await conn.rollback();
                throw err;
            } finally {
                conn.release();
            }
        } else {
            await query(
                `INSERT INTO api_partners (id, partner_name, website_url, webhook_url, encrypted_webhook_secret, auto_share_consent_leads, is_active)
                 VALUES (?, ?, ?, ?, ?, ?, 1)`,
                [partnerId, partnerName, websiteUrl, webhookUrl, encryptedSecret, autoShareConsentLeads ? 1 : 0]
            );
            await query(
                `INSERT INTO api_keys (id, partner_id, key_prefix, key_hash, scopes, is_active, expires_at)
                 VALUES (?, ?, ?, ?, ?, 1, ?)`,
                [keyId, partnerId, keyPrefix, keyHash, JSON.stringify(scopes), expiresAt]
            );
        }

        const partner = await this.getPartnerById(partnerId);
        return {
            partner,
            credentials: {
                apiKey, // Shown once at generation
                keyPrefix,
                webhookSecret: plainWebhookSecret // Shown once at generation
            }
        };
    },

    async listPartners() {
        const partners = await query("SELECT * FROM api_partners ORDER BY created_at DESC");
        const keys = await query("SELECT id, partner_id, key_prefix, scopes, is_active, last_used_at, expires_at, created_at FROM api_keys ORDER BY created_at DESC");
        const keysByPartner = new Map();
        for (const k of keys || []) {
            if (!keysByPartner.has(k.partner_id)) keysByPartner.set(k.partner_id, []);
            keysByPartner.get(k.partner_id).push(k);
        }
        return (partners || []).map((p) => formatPartner(p, keysByPartner.get(p.id) || []));
    },

    async getPartnerById(id) {
        const rows = await query("SELECT * FROM api_partners WHERE id = ? LIMIT 1", [String(id)]);
        if (!rows || rows.length === 0) return null;
        const keys = await query(
            "SELECT id, partner_id, key_prefix, scopes, is_active, last_used_at, expires_at, created_at FROM api_keys WHERE partner_id = ? ORDER BY created_at DESC",
            [String(id)]
        );
        return formatPartner(rows[0], keys || []);
    },

    async getPartnerWithSecret(id) {
        const rows = await query("SELECT * FROM api_partners WHERE id = ? LIMIT 1", [String(id)]);
        if (!rows || rows.length === 0) return null;
        const row = rows[0];
        return {
            id: row.id,
            partnerName: row.partner_name,
            websiteUrl: row.website_url,
            webhookUrl: row.webhook_url,
            webhookSecret: decryptWebhookSecret(row.encrypted_webhook_secret),
            autoShareConsentLeads: Boolean(row.auto_share_consent_leads),
            isActive: Boolean(row.is_active)
        };
    },

    async updateStatus(id, isActive) {
        const res = await query("UPDATE api_partners SET is_active = ? WHERE id = ?", [isActive ? 1 : 0, String(id)]);
        if (!res || res.affectedRows === 0) return null;
        return this.getPartnerById(id);
    },

    async rotateKey(partnerId, { scopes = null, expiresAt = null } = {}) {
        const existing = await this.getPartnerById(partnerId);
        if (!existing) return null;

        const activeScopes = Array.isArray(scopes) && scopes.length > 0
            ? scopes
            : (existing.keys?.[0]?.scopes?.length > 0 ? existing.keys[0].scopes : ["leads:read", "leads:write", "webhooks:read", "webhooks:write"]);

        const keyId = `key_${crypto.randomBytes(8).toString("hex")}`;
        const { plaintext: apiKey, keyPrefix, keyHash } = generateApiKey();
        const pool = typeof db.connectDB === "function" ? await db.connectDB() : null;

        if (pool) {
            const conn = await pool.getConnection();
            try {
                await conn.beginTransaction();
                await conn.execute("UPDATE api_keys SET is_active = 0 WHERE partner_id = ? AND is_active = 1", [String(partnerId)]);
                await conn.execute(
                    `INSERT INTO api_keys (id, partner_id, key_prefix, key_hash, scopes, is_active, expires_at)
                     VALUES (?, ?, ?, ?, ?, 1, ?)`,
                    [keyId, String(partnerId), keyPrefix, keyHash, JSON.stringify(activeScopes), expiresAt]
                );
                await conn.commit();
            } catch (err) {
                await conn.rollback();
                throw err;
            } finally {
                conn.release();
            }
        } else {
            await query("UPDATE api_keys SET is_active = 0 WHERE partner_id = ? AND is_active = 1", [String(partnerId)]);
            await query(
                `INSERT INTO api_keys (id, partner_id, key_prefix, key_hash, scopes, is_active, expires_at)
                 VALUES (?, ?, ?, ?, ?, 1, ?)`,
                [keyId, String(partnerId), keyPrefix, keyHash, JSON.stringify(activeScopes), expiresAt]
            );
        }

        return {
            partnerId: String(partnerId),
            keyId,
            keyPrefix,
            scopes: activeScopes,
            expiresAt,
            apiKey // Shown once
        };
    },

    async revokeKey(partnerId, keyId = null) {
        const existing = await this.getPartnerById(partnerId);
        if (!existing) return null;

        if (keyId) {
            await query("UPDATE api_keys SET is_active = 0 WHERE id = ? AND partner_id = ?", [String(keyId), String(partnerId)]);
        } else {
            await query("UPDATE api_keys SET is_active = 0 WHERE partner_id = ?", [String(partnerId)]);
        }
        return this.getPartnerById(partnerId);
    },

    async listAutoSharePartners() {
        const rows = await query(
            "SELECT * FROM api_partners WHERE is_active = 1 AND auto_share_consent_leads = 1 AND webhook_url IS NOT NULL AND webhook_url <> ''"
        );
        return (rows || []).map((row) => ({
            id: row.id,
            partnerName: row.partner_name,
            webhookUrl: row.webhook_url,
            webhookSecret: decryptWebhookSecret(row.encrypted_webhook_secret)
        }));
    },

    async grantLeadAccess(leadId, partnerId) {
        await query(
            `INSERT IGNORE INTO lead_partner_access (lead_id, partner_id) VALUES (?, ?)`,
            [String(leadId), String(partnerId)]
        );
        return true;
    },

    async getUsageStats(partnerId) {
        const [summaryRows, recentRows, deliveryRows] = await Promise.all([
            query(
                `SELECT
                    COUNT(*) AS totalRequests,
                    SUM(CASE WHEN status_code >= 200 AND status_code < 400 THEN 1 ELSE 0 END) AS successRequests,
                    SUM(CASE WHEN status_code >= 400 THEN 1 ELSE 0 END) AS errorRequests,
                    ROUND(AVG(response_time), 2) AS avgResponseTimeMs
                 FROM api_request_logs
                 WHERE partner_id = ?`,
                [String(partnerId)]
            ),
            query(
                `SELECT endpoint, http_method, status_code, response_time, created_at
                 FROM api_request_logs
                 WHERE partner_id = ?
                 ORDER BY created_at DESC
                 LIMIT 25`,
                [String(partnerId)]
            ),
            query(
                `SELECT status, COUNT(*) AS count
                 FROM api_webhook_deliveries
                 WHERE partner_id = ?
                 GROUP BY status`,
                [String(partnerId)]
            )
        ]);

        return {
            partnerId: String(partnerId),
            requests: summaryRows?.[0] || { totalRequests: 0, successRequests: 0, errorRequests: 0, avgResponseTimeMs: 0 },
            webhookSummary: deliveryRows || [],
            recentRequests: recentRows || []
        };
    }
};
