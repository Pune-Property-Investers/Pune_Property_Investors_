-- Rollback for Migration 008: Drop only the staging enrichment tables.
-- Does NOT touch live `properties`, `floor_plans`, `media`, `articles`, etc.
DROP TABLE IF EXISTS `staging_property_evidence`;
DROP TABLE IF EXISTS `staging_unit_variants`;
DROP TABLE IF EXISTS `staging_towers`;
DROP TABLE IF EXISTS `staging_rera_registrations`;
DROP TABLE IF EXISTS `staging_property_enrichment`;
