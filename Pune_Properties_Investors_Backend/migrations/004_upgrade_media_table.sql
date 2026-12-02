-- Migration 004: Upgrade media table for Hostinger Cloud Storage & Developer/Project folders
ALTER TABLE `media` ADD COLUMN `original_name` VARCHAR(255) NULL;
ALTER TABLE `media` ADD COLUMN `mime_type` VARCHAR(120) NULL;
ALTER TABLE `media` ADD COLUMN `file_size_bytes` BIGINT DEFAULT 0;
ALTER TABLE `media` ADD COLUMN `developer_slug` VARCHAR(150) NULL;
ALTER TABLE `media` ADD COLUMN `project_id` VARCHAR(64) NULL;
ALTER TABLE `media` ADD COLUMN `project_slug` VARCHAR(191) NULL;
ALTER TABLE `media` ADD COLUMN `folder_path` VARCHAR(255) NULL;
ALTER TABLE `media` ADD COLUMN `storage_path` TEXT NULL;
ALTER TABLE `media` ADD COLUMN `width` INT NULL;
ALTER TABLE `media` ADD COLUMN `height` INT NULL;
ALTER TABLE `media` ADD COLUMN `updated_at` TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP;

CREATE INDEX `idx_media_type` ON `media` (`type`);
CREATE INDEX `idx_media_folder` ON `media` (`developer_slug`, `project_slug`);
CREATE INDEX `idx_media_project` ON `media` (`project_id`);
