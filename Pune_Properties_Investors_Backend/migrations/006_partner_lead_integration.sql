-- Migration 006: Partner Lead Integration API Schema
-- Compatible with MySQL 8.x / MariaDB on Hostinger shared hosting (non-destructive)

-- 1. Extend existing enquiries table for partner attribution, idempotency, and privacy consent
ALTER TABLE enquiries
    ADD COLUMN source_type VARCHAR(32) DEFAULT 'website',
    ADD COLUMN partner_id VARCHAR(64) NULL,
    ADD COLUMN external_id VARCHAR(128) NULL,
    ADD COLUMN consent_given TINYINT(1) DEFAULT 0,
    ADD COLUMN consent_timestamp TIMESTAMP NULL,
    ADD COLUMN consent_source VARCHAR(120) NULL,
    ADD COLUMN sharing_purpose VARCHAR(255) NULL,
    ADD COLUMN consent_withdrawn_at TIMESTAMP NULL;

CREATE UNIQUE INDEX uniq_enquiries_partner_external ON enquiries (partner_id, external_id);
CREATE INDEX idx_enquiries_partner ON enquiries (partner_id);
CREATE INDEX idx_enquiries_source_type ON enquiries (source_type);

-- 2. Partner registry
CREATE TABLE IF NOT EXISTS api_partners (
    id VARCHAR(64) PRIMARY KEY,
    partner_name VARCHAR(150) NOT NULL,
    website_url VARCHAR(255) NULL,
    webhook_url VARCHAR(500) NULL,
    encrypted_webhook_secret TEXT NULL,
    auto_share_consent_leads TINYINT(1) DEFAULT 0,
    is_active TINYINT(1) DEFAULT 1,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    INDEX idx_partner_active (is_active)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. Hashed partner API keys (SHA-256 only; plaintext never stored)
CREATE TABLE IF NOT EXISTS api_keys (
    id VARCHAR(64) PRIMARY KEY,
    partner_id VARCHAR(64) NOT NULL,
    key_prefix VARCHAR(24) NOT NULL,
    key_hash CHAR(64) NOT NULL UNIQUE,
    scopes JSON NOT NULL,
    is_active TINYINT(1) DEFAULT 1,
    last_used_at TIMESTAMP NULL,
    expires_at TIMESTAMP NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_apikey_partner (partner_id),
    INDEX idx_apikey_active (is_active, expires_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. Explicit record-level lead access control
CREATE TABLE IF NOT EXISTS lead_partner_access (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    lead_id VARCHAR(64) NOT NULL,
    partner_id VARCHAR(64) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE KEY uniq_lead_partner (lead_id, partner_id),
    INDEX idx_lpa_partner_lead (partner_id, lead_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. Transactional / lease-based webhook delivery queue
CREATE TABLE IF NOT EXISTS api_webhook_deliveries (
    id VARCHAR(64) PRIMARY KEY,
    partner_id VARCHAR(64) NOT NULL,
    event_type VARCHAR(64) NOT NULL,
    lead_id VARCHAR(64) NOT NULL,
    idempotency_key VARCHAR(128) NOT NULL UNIQUE,
    payload JSON NOT NULL,
    status VARCHAR(32) DEFAULT 'pending',
    attempts INT DEFAULT 0,
    max_attempts INT DEFAULT 5,
    next_attempt_at TIMESTAMP NULL,
    locked_by VARCHAR(64) NULL,
    locked_until TIMESTAMP NULL,
    last_response TEXT NULL,
    last_status_code INT NULL,
    delivered_at TIMESTAMP NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_wh_queue (status, next_attempt_at, locked_until),
    INDEX idx_wh_partner (partner_id, created_at),
    INDEX idx_wh_lead (lead_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6. Partner API usage & audit request logs (no secrets or PII)
CREATE TABLE IF NOT EXISTS api_request_logs (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    partner_id VARCHAR(64) NULL,
    request_id VARCHAR(64) NULL,
    endpoint VARCHAR(255) NOT NULL,
    http_method VARCHAR(12) NOT NULL,
    status_code INT NOT NULL,
    response_time INT NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_reqlog_partner (partner_id, created_at),
    INDEX idx_reqlog_created (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- ROLLBACK INSTRUCTIONS (manual, run only if reverting Migration 006):
-- DROP TABLE IF EXISTS api_request_logs;
-- DROP TABLE IF EXISTS api_webhook_deliveries;
-- DROP TABLE IF EXISTS lead_partner_access;
-- DROP TABLE IF EXISTS api_keys;
-- DROP TABLE IF EXISTS api_partners;
-- DROP INDEX uniq_enquiries_partner_external ON enquiries;
-- DROP INDEX idx_enquiries_partner ON enquiries;
-- DROP INDEX idx_enquiries_source_type ON enquiries;
-- ALTER TABLE enquiries
--     DROP COLUMN source_type, DROP COLUMN partner_id, DROP COLUMN external_id,
--     DROP COLUMN consent_given, DROP COLUMN consent_timestamp,
--     DROP COLUMN consent_source, DROP COLUMN sharing_purpose, DROP COLUMN consent_withdrawn_at;
