-- Migration: 011_add_extra_perf_indexes.sql
-- Purpose: Non-destructive composite indexes for frequent public read filters & ordering.
-- Safe on existing production data (no drops, no truncates, no schema alterations).

CREATE INDEX idx_properties_vis_status_order ON properties (is_visible, status, display_order);
CREATE INDEX idx_jobs_vis_status_order ON jobs (is_visible, status, display_order);
CREATE INDEX idx_feat_proj_active_order ON featured_projects (is_active, display_order);
CREATE INDEX idx_feat_prop_active_order ON featured_properties (is_active, display_order);
CREATE INDEX idx_new_launch_active_order ON new_launch_projects (is_active, display_order);

-- Rollback:
-- DROP INDEX idx_properties_vis_status_order ON properties;
-- DROP INDEX idx_jobs_vis_status_order ON jobs;
-- DROP INDEX idx_feat_proj_active_order ON featured_projects;
-- DROP INDEX idx_feat_prop_active_order ON featured_properties;
-- DROP INDEX idx_new_launch_active_order ON new_launch_projects;
