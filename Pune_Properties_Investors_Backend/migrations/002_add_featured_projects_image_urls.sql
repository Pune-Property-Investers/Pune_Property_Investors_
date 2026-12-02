-- Migration 002: Add image_urls JSON column to featured_projects
ALTER TABLE featured_projects
ADD COLUMN image_urls JSON NULL;
