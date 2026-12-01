-- Migration: 001_add_performance_indexes.sql
-- Purpose: Add non-destructive performance indexes for frequent read queries and sorting.
-- Safe on existing production data (no drops/truncates).

-- UP
CREATE INDEX idx_properties_created ON properties (created_at);
CREATE INDEX idx_properties_flags ON properties (is_featured, is_trending, is_new_launch);
CREATE INDEX idx_ads_active_order ON advertisements (is_active, display_order);
CREATE INDEX idx_dev_active_order ON developers (is_active, display_order);
CREATE INDEX idx_enquiries_phone ON enquiries (phone);

-- DOWN (Rollback)
-- DROP INDEX idx_properties_created ON properties;
-- DROP INDEX idx_properties_flags ON properties;
-- DROP INDEX idx_ads_active_order ON advertisements;
-- DROP INDEX idx_dev_active_order ON developers;
-- DROP INDEX idx_enquiries_phone ON enquiries;
