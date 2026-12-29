-- ============================================================================
-- Rollback for Migration 010: Google Sheets Job Applications Integration
-- ============================================================================
DROP TABLE IF EXISTS google_sheets_sync_logs;
DROP TABLE IF EXISTS google_sheets_sync_jobs;
DROP TABLE IF EXISTS google_sheets_integrations;
