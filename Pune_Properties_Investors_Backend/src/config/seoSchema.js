/**
 * Initializes all PPI SEO Workspace tables and admin RBAC columns safely.
 * Idempotent: safe to run on every startup on MySQL 5.7+ / 8.0+ / MariaDB.
 */
export async function initializeSeoSchema(pool) {
    if (!pool) return;

    const adminColumnMigrations = [
        "ALTER TABLE admins MODIFY COLUMN role VARCHAR(50) NOT NULL DEFAULT 'SEO'",
        "ALTER TABLE admins ADD COLUMN status ENUM('active', 'inactive') NOT NULL DEFAULT 'active'",
        "ALTER TABLE admins ADD COLUMN permissions JSON NULL",
        "ALTER TABLE admins ADD COLUMN assigned_locations JSON NULL",
        "ALTER TABLE admins ADD COLUMN daily_target INT NOT NULL DEFAULT 5",
        "ALTER TABLE admins ADD COLUMN token_version INT NOT NULL DEFAULT 1",
        "ALTER TABLE admins ADD COLUMN last_login_at TIMESTAMP NULL",
        "ALTER TABLE admins ADD COLUMN failed_login_attempts INT NOT NULL DEFAULT 0",
        "ALTER TABLE admins ADD COLUMN locked_until TIMESTAMP NULL",
        "ALTER TABLE admins ADD COLUMN password_reset_token VARCHAR(255) NULL",
        "ALTER TABLE admins ADD COLUMN password_reset_expires TIMESTAMP NULL",
        "ALTER TABLE admins ADD COLUMN invited_by INT NULL",
    ];
    for (const stmt of adminColumnMigrations) {
        try {
            await pool.execute(stmt);
        } catch (_) {
            // Column already exists
        }
    }

    const ddlStatements = [
        `CREATE TABLE IF NOT EXISTS seo_pages (
            id INT AUTO_INCREMENT PRIMARY KEY,
            resource_type VARCHAR(50) NOT NULL,
            resource_id VARCHAR(100) NULL,
            url_path VARCHAR(255) NOT NULL UNIQUE,
            title VARCHAR(255) NULL,
            seo_status ENUM('pending', 'in_progress', 'optimized', 'needs_review') NOT NULL DEFAULT 'pending',
            indexability ENUM('index', 'noindex') NOT NULL DEFAULT 'index',
            follow_directive ENUM('follow', 'nofollow') NOT NULL DEFAULT 'follow',
            sitemap_included TINYINT(1) NOT NULL DEFAULT 1,
            assigned_to INT NULL,
            publishing_status ENUM('draft', 'submitted', 'under_review', 'changes_requested', 'approved', 'published') NOT NULL DEFAULT 'draft',
            health_score TINYINT UNSIGNED NOT NULL DEFAULT 0,
            latest_audit_status VARCHAR(50) DEFAULT 'not_audited',
            last_modified_by INT NULL,
            last_modified_at TIMESTAMP NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            INDEX idx_seo_pages_resource (resource_type, resource_id),
            INDEX idx_seo_pages_status (seo_status, publishing_status),
            INDEX idx_seo_pages_assigned (assigned_to)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

        `CREATE TABLE IF NOT EXISTS seo_metadata (
            id INT AUTO_INCREMENT PRIMARY KEY,
            page_id INT NOT NULL UNIQUE,
            seo_mode ENUM('automatic', 'manual', 'hybrid') NOT NULL DEFAULT 'hybrid',
            draft_data JSON NULL,
            published_data JSON NULL,
            manual_overrides JSON NULL,
            updated_by INT NULL,
            published_by INT NULL,
            published_at TIMESTAMP NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            CONSTRAINT fk_seo_metadata_page FOREIGN KEY (page_id) REFERENCES seo_pages(id) ON DELETE CASCADE
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

        `CREATE TABLE IF NOT EXISTS seo_content (
            id INT AUTO_INCREMENT PRIMARY KEY,
            page_id INT NOT NULL UNIQUE,
            draft_sections JSON NULL,
            published_sections JSON NULL,
            word_count INT NOT NULL DEFAULT 0,
            updated_by INT NULL,
            published_by INT NULL,
            published_at TIMESTAMP NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            CONSTRAINT fk_seo_content_page FOREIGN KEY (page_id) REFERENCES seo_pages(id) ON DELETE CASCADE
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

        `CREATE TABLE IF NOT EXISTS seo_keywords (
            id INT AUTO_INCREMENT PRIMARY KEY,
            keyword VARCHAR(255) NOT NULL,
            normalized_keyword VARCHAR(255) NOT NULL UNIQUE,
            intent ENUM('informational', 'navigational', 'commercial', 'transactional') NOT NULL DEFAULT 'commercial',
            target_location VARCHAR(150) NULL,
            notes TEXT NULL,
            created_by INT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            INDEX idx_seo_kw_location (target_location)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

        `CREATE TABLE IF NOT EXISTS seo_page_keywords (
            id INT AUTO_INCREMENT PRIMARY KEY,
            page_id INT NOT NULL,
            keyword_id INT NOT NULL,
            keyword_role ENUM('primary', 'secondary', 'long_tail', 'related') NOT NULL DEFAULT 'secondary',
            current_position DECIMAL(6,2) NULL,
            previous_position DECIMAL(6,2) NULL,
            impressions INT NOT NULL DEFAULT 0,
            clicks INT NOT NULL DEFAULT 0,
            ctr DECIMAL(6,4) NOT NULL DEFAULT 0,
            last_synced_at TIMESTAMP NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            UNIQUE KEY uq_page_kw (page_id, keyword_id),
            CONSTRAINT fk_spkw_page FOREIGN KEY (page_id) REFERENCES seo_pages(id) ON DELETE CASCADE,
            CONSTRAINT fk_spkw_kw FOREIGN KEY (keyword_id) REFERENCES seo_keywords(id) ON DELETE CASCADE
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

        `CREATE TABLE IF NOT EXISTS seo_templates (
            id INT AUTO_INCREMENT PRIMARY KEY,
            name VARCHAR(150) NOT NULL,
            resource_type VARCHAR(50) NOT NULL,
            title_template TEXT NOT NULL,
            description_template TEXT NOT NULL,
            h1_template VARCHAR(500) NULL,
            schema_type VARCHAR(80) DEFAULT 'RealEstateListing',
            is_default TINYINT(1) NOT NULL DEFAULT 0,
            is_active TINYINT(1) NOT NULL DEFAULT 1,
            created_by INT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            INDEX idx_seo_tpl_type (resource_type, is_active)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

        `CREATE TABLE IF NOT EXISTS seo_media (
            id INT AUTO_INCREMENT PRIMARY KEY,
            page_id INT NULL,
            resource_type VARCHAR(50) NULL,
            resource_id VARCHAR(100) NULL,
            media_url VARCHAR(500) NOT NULL,
            media_type ENUM('image', 'video') NOT NULL DEFAULT 'image',
            alt_text VARCHAR(500) NULL,
            caption VARCHAR(500) NULL,
            filename VARCHAR(255) NULL,
            category VARCHAR(100) NULL,
            file_size INT NULL,
            dimensions VARCHAR(64) NULL,
            compression_status VARCHAR(50) DEFAULT 'unknown',
            video_title VARCHAR(255) NULL,
            video_description TEXT NULL,
            video_thumbnail VARCHAR(500) NULL,
            video_duration VARCHAR(32) NULL,
            video_transcript TEXT NULL,
            updated_by INT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            INDEX idx_seo_media_page (page_id),
            INDEX idx_seo_media_res (resource_type, resource_id)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

        `CREATE TABLE IF NOT EXISTS seo_faqs (
            id INT AUTO_INCREMENT PRIMARY KEY,
            page_id INT NOT NULL,
            question VARCHAR(500) NOT NULL,
            answer TEXT NOT NULL,
            display_order INT NOT NULL DEFAULT 0,
            is_published TINYINT(1) NOT NULL DEFAULT 1,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            CONSTRAINT fk_seo_faqs_page FOREIGN KEY (page_id) REFERENCES seo_pages(id) ON DELETE CASCADE
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

        `CREATE TABLE IF NOT EXISTS seo_internal_links (
            id INT AUTO_INCREMENT PRIMARY KEY,
            source_page_id INT NOT NULL,
            target_page_id INT NULL,
            target_url VARCHAR(255) NOT NULL,
            anchor_text VARCHAR(255) NOT NULL,
            link_type VARCHAR(50) DEFAULT 'related',
            status ENUM('suggested', 'approved', 'rejected') NOT NULL DEFAULT 'suggested',
            created_by INT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            CONSTRAINT fk_seo_links_src FOREIGN KEY (source_page_id) REFERENCES seo_pages(id) ON DELETE CASCADE
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

        `CREATE TABLE IF NOT EXISTS seo_redirects (
            id INT AUTO_INCREMENT PRIMARY KEY,
            old_url VARCHAR(255) NOT NULL UNIQUE,
            destination_url VARCHAR(255) NOT NULL,
            status_code SMALLINT NOT NULL DEFAULT 301,
            is_active TINYINT(1) NOT NULL DEFAULT 1,
            hits INT NOT NULL DEFAULT 0,
            created_by INT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

        `CREATE TABLE IF NOT EXISTS seo_audits (
            id INT AUTO_INCREMENT PRIMARY KEY,
            scope ENUM('single', 'full') NOT NULL DEFAULT 'full',
            target_url VARCHAR(255) NULL,
            status ENUM('queued', 'running', 'completed', 'failed') NOT NULL DEFAULT 'completed',
            total_pages INT NOT NULL DEFAULT 0,
            issues_count INT NOT NULL DEFAULT 0,
            critical_count INT NOT NULL DEFAULT 0,
            warning_count INT NOT NULL DEFAULT 0,
            started_by INT NULL,
            started_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            completed_at TIMESTAMP NULL
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

        `CREATE TABLE IF NOT EXISTS seo_audit_issues (
            id INT AUTO_INCREMENT PRIMARY KEY,
            audit_id INT NOT NULL,
            page_id INT NULL,
            url VARCHAR(255) NOT NULL,
            issue_type VARCHAR(100) NOT NULL,
            severity ENUM('critical', 'warning', 'info') NOT NULL DEFAULT 'warning',
            evidence TEXT NULL,
            suggested_fix TEXT NULL,
            assigned_to INT NULL,
            resolution_status ENUM('open', 'in_progress', 'resolved', 'ignored') NOT NULL DEFAULT 'open',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            CONSTRAINT fk_seo_issue_audit FOREIGN KEY (audit_id) REFERENCES seo_audits(id) ON DELETE CASCADE,
            INDEX idx_seo_issue_status (resolution_status, severity)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

        `CREATE TABLE IF NOT EXISTS seo_search_performance (
            id INT AUTO_INCREMENT PRIMARY KEY,
            page_id INT NULL,
            url VARCHAR(255) NOT NULL,
            query_text VARCHAR(255) NULL,
            metric_date DATE NOT NULL,
            device VARCHAR(32) DEFAULT 'all',
            country VARCHAR(64) DEFAULT 'IND',
            clicks INT NOT NULL DEFAULT 0,
            impressions INT NOT NULL DEFAULT 0,
            ctr DECIMAL(6,4) NOT NULL DEFAULT 0,
            position DECIMAL(6,2) NOT NULL DEFAULT 0,
            source ENUM('gsc', 'ga4') NOT NULL DEFAULT 'gsc',
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            INDEX idx_seo_perf_date (metric_date, source),
            INDEX idx_seo_perf_url (url(191))
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

        `CREATE TABLE IF NOT EXISTS seo_indexing_status (
            id INT AUTO_INCREMENT PRIMARY KEY,
            page_id INT NOT NULL UNIQUE,
            url VARCHAR(255) NOT NULL,
            indexability ENUM('indexable', 'noindex', 'blocked', 'error') NOT NULL DEFAULT 'indexable',
            gsc_verdict VARCHAR(100) NULL,
            google_canonical VARCHAR(255) NULL,
            last_inspected_at TIMESTAMP NULL,
            inspection_error TEXT NULL,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            CONSTRAINT fk_seo_idx_page FOREIGN KEY (page_id) REFERENCES seo_pages(id) ON DELETE CASCADE
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

        `CREATE TABLE IF NOT EXISTS seo_tasks (
            id INT AUTO_INCREMENT PRIMARY KEY,
            title VARCHAR(255) NOT NULL,
            description TEXT NULL,
            page_id INT NULL,
            resource_type VARCHAR(50) NULL,
            resource_id VARCHAR(100) NULL,
            assigned_to INT NULL,
            assigned_by INT NULL,
            priority ENUM('low', 'medium', 'high', 'urgent') NOT NULL DEFAULT 'medium',
            status ENUM('unassigned', 'assigned', 'in_progress', 'submitted', 'under_review', 'changes_requested', 'approved', 'published', 'completed') NOT NULL DEFAULT 'assigned',
            due_date DATE NULL,
            employee_notes TEXT NULL,
            manager_comments TEXT NULL,
            completed_at TIMESTAMP NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
            INDEX idx_seo_tasks_assignee (assigned_to, status)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

        `CREATE TABLE IF NOT EXISTS seo_revisions (
            id INT AUTO_INCREMENT PRIMARY KEY,
            page_id INT NOT NULL,
            changed_field VARCHAR(100) NOT NULL,
            previous_value LONGTEXT NULL,
            new_value LONGTEXT NULL,
            snapshot_json JSON NULL,
            changed_by INT NULL,
            approval_status ENUM('draft', 'submitted', 'approved', 'rejected', 'published', 'restored') NOT NULL DEFAULT 'draft',
            is_published TINYINT(1) NOT NULL DEFAULT 0,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            CONSTRAINT fk_seo_rev_page FOREIGN KEY (page_id) REFERENCES seo_pages(id) ON DELETE CASCADE,
            INDEX idx_seo_rev_page (page_id, created_at)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

        `CREATE TABLE IF NOT EXISTS seo_activity_logs (
            id INT AUTO_INCREMENT PRIMARY KEY,
            user_id INT NULL,
            user_email VARCHAR(191) NULL,
            user_role VARCHAR(50) NULL,
            action VARCHAR(120) NOT NULL,
            resource_type VARCHAR(50) NULL,
            resource_id VARCHAR(100) NULL,
            details JSON NULL,
            ip_address VARCHAR(64) NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            INDEX idx_seo_act_user (user_id, created_at),
            INDEX idx_seo_act_action (action)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

        `CREATE TABLE IF NOT EXISTS seo_integrations (
            id INT AUTO_INCREMENT PRIMARY KEY,
            provider ENUM('gsc', 'ga4', 'pagespeed') NOT NULL UNIQUE,
            is_connected TINYINT(1) NOT NULL DEFAULT 0,
            config_json JSON NULL,
            last_sync_at TIMESTAMP NULL,
            last_error TEXT NULL,
            updated_by INT NULL,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

        `CREATE TABLE IF NOT EXISTS seo_notifications (
            id INT AUTO_INCREMENT PRIMARY KEY,
            user_id INT NULL,
            type VARCHAR(60) NOT NULL,
            title VARCHAR(255) NOT NULL,
            message TEXT NULL,
            link VARCHAR(255) NULL,
            is_read TINYINT(1) NOT NULL DEFAULT 0,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            INDEX idx_seo_notif_user (user_id, is_read)
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

        `CREATE TABLE IF NOT EXISTS seo_bulk_jobs (
            id INT AUTO_INCREMENT PRIMARY KEY,
            job_type VARCHAR(80) NOT NULL,
            status ENUM('queued', 'running', 'completed', 'partial', 'failed', 'cancelled') NOT NULL DEFAULT 'completed',
            total_items INT NOT NULL DEFAULT 0,
            processed_items INT NOT NULL DEFAULT 0,
            failed_items INT NOT NULL DEFAULT 0,
            dry_run TINYINT(1) NOT NULL DEFAULT 0,
            diff_preview JSON NULL,
            error_log JSON NULL,
            created_by INT NULL,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            completed_at TIMESTAMP NULL
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,

        `CREATE TABLE IF NOT EXISTS seo_settings (
            setting_key VARCHAR(100) PRIMARY KEY,
            setting_value JSON NOT NULL,
            updated_by INT NULL,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci`,
    ];

    for (const ddl of ddlStatements) {
        await pool.execute(ddl);
    }
}
