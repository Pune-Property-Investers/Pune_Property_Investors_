-- ============================================================================
-- Migration 010: Automatic Job Application Integration with Google Sheets
-- Tables:
--   1. google_sheets_integrations  (Super Admin configuration per integration)
--   2. google_sheets_sync_jobs     (Durable sync queue & status per application)
--   3. google_sheets_sync_logs     (Sanitized audit & diagnostic event log)
-- ============================================================================

CREATE TABLE IF NOT EXISTS google_sheets_integrations (
    id INT AUTO_INCREMENT PRIMARY KEY,
    integration_key VARCHAR(64) NOT NULL UNIQUE,
    display_name VARCHAR(120) NOT NULL DEFAULT 'Job Applications',
    is_enabled TINYINT(1) NOT NULL DEFAULT 0,
    auto_sync TINYINT(1) NOT NULL DEFAULT 1,
    retry_failed TINYINT(1) NOT NULL DEFAULT 1,
    spreadsheet_url TEXT NULL,
    spreadsheet_id VARCHAR(128) NULL,
    worksheet_name VARCHAR(120) NOT NULL DEFAULT 'Job Applications',
    header_row INT NOT NULL DEFAULT 1,
    data_start_row INT NOT NULL DEFAULT 2,
    timezone VARCHAR(64) NOT NULL DEFAULT 'Asia/Kolkata',
    column_mapping JSON NULL,
    connection_status VARCHAR(32) NOT NULL DEFAULT 'not_configured',
    last_connection_check_at DATETIME NULL,
    last_connection_error TEXT NULL,
    last_successful_sync_at DATETIME NULL,
    updated_by VARCHAR(120) NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS google_sheets_sync_jobs (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    integration_id INT NOT NULL,
    application_id VARCHAR(64) NOT NULL,
    spreadsheet_id VARCHAR(128) NULL,
    worksheet_name VARCHAR(120) NULL,
    sheet_row_number INT NULL,
    sync_status VARCHAR(24) NOT NULL DEFAULT 'not_synced',
    sync_attempts INT NOT NULL DEFAULT 0,
    max_attempts INT NOT NULL DEFAULT 6,
    is_permanent_error TINYINT(1) NOT NULL DEFAULT 0,
    last_sync_at DATETIME NULL,
    next_retry_at DATETIME NULL,
    last_error TEXT NULL,
    last_error_code VARCHAR(64) NULL,
    lease_owner VARCHAR(100) NULL,
    lease_until DATETIME NULL,
    payload_snapshot JSON NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    UNIQUE KEY uniq_integration_application (integration_id, application_id),
    INDEX idx_gsj_status_retry (sync_status, next_retry_at),
    INDEX idx_gsj_app_id (application_id),
    INDEX idx_gsj_lease (lease_until),
    CONSTRAINT fk_gsj_integration
        FOREIGN KEY (integration_id) REFERENCES google_sheets_integrations(id)
        ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE IF NOT EXISTS google_sheets_sync_logs (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    integration_id INT NULL,
    application_id VARCHAR(64) NULL,
    event_type VARCHAR(48) NOT NULL,
    status VARCHAR(24) NOT NULL,
    message TEXT NULL,
    error_code VARCHAR(64) NULL,
    sheet_row_number INT NULL,
    attempt_number INT NULL,
    duration_ms INT NULL,
    actor VARCHAR(120) NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    INDEX idx_gsl_integration_created (integration_id, created_at),
    INDEX idx_gsl_app_id (application_id),
    INDEX idx_gsl_event_status (event_type, status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

INSERT INTO google_sheets_integrations (
    integration_key,
    display_name,
    is_enabled,
    auto_sync,
    retry_failed,
    worksheet_name,
    header_row,
    data_start_row,
    timezone,
    connection_status
)
VALUES (
    'job_applications',
    'Job Applications',
    0,
    1,
    1,
    'Job Applications',
    1,
    2,
    'Asia/Kolkata',
    'not_configured'
)
ON DUPLICATE KEY UPDATE integration_key = VALUES(integration_key);
