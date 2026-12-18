-- Migration 005: Add CRM sync tracking columns to enquiries & create crm_sync_logs table
ALTER TABLE enquiries
    ADD COLUMN IF NOT EXISTS crm_lead_id VARCHAR(120) NULL,
    ADD COLUMN IF NOT EXISTS crm_sync_status VARCHAR(32) DEFAULT 'pending',
    ADD COLUMN IF NOT EXISTS crm_synced_at TIMESTAMP NULL,
    ADD COLUMN IF NOT EXISTS crm_last_error TEXT NULL,
    ADD COLUMN IF NOT EXISTS source_form VARCHAR(100) NULL,
    ADD COLUMN IF NOT EXISTS source_url VARCHAR(255) NULL;

CREATE TABLE IF NOT EXISTS crm_sync_logs (
    id INT AUTO_INCREMENT PRIMARY KEY,
    enquiry_id VARCHAR(64) NOT NULL,
    direction VARCHAR(20) DEFAULT 'outbound',
    status VARCHAR(32) NOT NULL,
    http_status INT NULL,
    crm_lead_id VARCHAR(120) NULL,
    request_payload JSON NULL,
    response_body TEXT NULL,
    error_message TEXT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_crm_log_enquiry (enquiry_id),
    INDEX idx_crm_log_status (status),
    INDEX idx_crm_log_created (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
