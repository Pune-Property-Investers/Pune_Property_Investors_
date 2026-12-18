# PPI Partner Lead Integration API — Hostinger Deployment & Integration Guide

## 1. Pre-Deployment Backup & Migration (Hostinger MySQL)
1. **Backup MySQL** in Hostinger hPanel → **Databases → phpMyAdmin → Export** (or `mysqldump` via SSH).
2. **Run Migration** (`migrations/006_partner_lead_integration.sql`) in phpMyAdmin, or let `initializeSchema()` in `src/config/db.js` apply the idempotent `ALTER TABLE` / `CREATE TABLE IF NOT EXISTS` statements automatically on server startup.
3. **Environment Variables** (Hostinger Node.js App UI / `.env`):
   - Keep all existing variables (`PORT`, `JWT_SECRET`, `MYSQL_*` / `DATABASE_URL`, `FRONTEND_URL`).
   - Optionally set:
     - `WEBHOOK_ENCRYPTION_KEY=<32+ char random secret>` (defaults to `JWT_SECRET` if omitted)
     - `PARTNER_RATE_LIMIT_MAX=120`
     - `PARTNER_WEBHOOK_TIMEOUT_MS=8000`
4. **Restart Node.js App** in Hostinger hPanel and verify:
   - `GET https://api.ppiinfra.com/api/v1/partner/health` → `200 OK`

## 2. Example: Register Partner & Get API Key (Admin)
```bash
curl -X POST https://api.ppiinfra.com/api/v1/partner/partners \
  -H "Authorization: Bearer <ADMIN_JWT>" \
  -H "Content-Type: application/json" \
  -d '{
    "partner_name": "Acme Realty Portal",
    "website_url": "https://acmerealty.example.com",
    "webhook_url": "https://acmerealty.example.com/api/ppi-webhook",
    "auto_share_consent_leads": true,
    "scopes": ["leads:read", "leads:write", "webhooks:read", "webhooks:write"]
  }'
```
Save `data.credentials.apiKey` (`ppi_live_...`) and `data.credentials.webhookSecret` (`whsec_...`) immediately — they are shown only once.

## 3. Partner Webhook HMAC-SHA256 Verification (Node.js)
```js
import crypto from "crypto";

export function verifyPpiWebhook(rawBodyString, signatureHeader, webhookSecret) {
  const expected = "sha256=" + crypto
    .createHmac("sha256", webhookSecret)
    .update(rawBodyString, "utf8")
    .digest("hex");

  const a = Buffer.from(String(signatureHeader || ""), "utf8");
  const b = Buffer.from(expected, "utf8");
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}
```

## 4. Rollback Steps
If needed, restore your pre-deployment MySQL backup or execute the rollback SQL block at the bottom of `migrations/006_partner_lead_integration.sql`, then redeploy the previous commit.

## 5. Known Limitations
- In Hostinger shared Node.js hosting without Redis, rate limiting (`partnerRateLimiter`) is per-process in-memory, and the webhook retry sweep runs every 60 seconds inside the Node.js process (with DB lease locking `locked_by` / `locked_until` so multiple workers cannot double-deliver).
