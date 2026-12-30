import "./env.js";
import mysql from "mysql2/promise";
import { initializeSeoSchema } from "./seoSchema.js";

let pool = null;
let isConnected = false;
let schemaInitialized = false;
let connectPromise = null;

const SLOW_QUERY_THRESHOLD_MS = Number(process.env.SLOW_QUERY_MS || 500);
const CONNECTION_ERROR_CODES = new Set([
    "PROTOCOL_CONNECTION_LOST",
    "PROTOCOL_ENQUEUE_AFTER_FATAL_ERROR",
    "ECONNREFUSED",
    "ECONNRESET",
    "EPIPE",
    "ETIMEDOUT"
]);

const isConnectionError = (error) => CONNECTION_ERROR_CODES.has(error?.code);
const isReadOnlyQuery = (sql) => /^\s*(SELECT|SHOW|DESCRIBE|EXPLAIN)\b/i.test(sql);

const sanitizeDbError = (error) => {
    const message = error?.message || "Unknown MySQL error";
    const code = error?.code ? ` (${error.code})` : "";
    return `${message.replace(/mysql:\/\/[^@]+@/gi, "mysql://***:***@")}${code}`;
};

/**
 * Initializes MySQL Connection Pool
 * Supports both DATABASE_URL (connection URI) and discrete environment variables.
 */
export const connectDB = async () => {
    if (pool && isConnected) {
        return pool;
    }
    if (connectPromise) {
        return connectPromise;
    }

    connectPromise = (async () => {
        const nodeEnv = (process.env.NODE_ENV || "development").trim();
        const useInMemory = process.env.USE_IN_MEMORY_DB === "true";

        if (useInMemory && (nodeEnv === "development" || nodeEnv === "test")) {
            console.log(`ℹ️ USE_IN_MEMORY_DB=true in ${nodeEnv} mode. Running with in-memory adapter.`);
            isConnected = false;
            return null;
        }

        const databaseUrl = (process.env.DATABASE_URL || "").trim();
        const mysqlHost = (process.env.MYSQL_HOST || "").trim();
        const mysqlUser = (process.env.MYSQL_USER || "").trim();
        const mysqlPassword = process.env.MYSQL_PASSWORD !== undefined ? String(process.env.MYSQL_PASSWORD) : "";
        const mysqlDatabase = (process.env.MYSQL_DATABASE || "").trim();
        const mysqlPort = Number((process.env.MYSQL_PORT || "3306").trim()) || 3306;
        const mysqlSsl = (process.env.MYSQL_SSL || "false").trim().toLowerCase() === "true";

        if (!databaseUrl && (!mysqlHost || !mysqlUser || !mysqlDatabase)) {
            const missing = [];
            if (!mysqlHost) missing.push("MYSQL_HOST");
            if (!mysqlUser) missing.push("MYSQL_USER");
            if (!mysqlDatabase) missing.push("MYSQL_DATABASE");
            throw new Error(
                `MySQL configuration missing required variables (${missing.join(", ")}). ` +
                `Set them in Pune_Properties_Investors_Backend/.env or set USE_IN_MEMORY_DB=true in development/test.`
            );
        }

        const config = databaseUrl
            ? { uri: databaseUrl }
            : {
                host: mysqlHost,
                user: mysqlUser,
                password: mysqlPassword,
                database: mysqlDatabase,
                port: mysqlPort,
                ssl: mysqlSsl ? { rejectUnauthorized: true } : undefined,
                waitForConnections: true,
                connectionLimit: 10,
                queueLimit: 0
            };

        try {
            const {
                DATABASE_URL,
                MYSQL_HOST = "localhost",
                MYSQL_USER = "root",
                MYSQL_PASSWORD = "",
                MYSQL_DATABASE = "ppi_real_estate",
                MYSQL_PORT = 3306,
                MYSQL_SSL = "false",
                MYSQL_POOL_LIMIT = "20"
            } = process.env;

            const poolOptions = {
                charset: "utf8mb4",
                waitForConnections: true,
                connectionLimit: Math.max(5, Math.min(50, Number(MYSQL_POOL_LIMIT) || 20)),
                maxIdle: 10,
                idleTimeout: 60000,
                queueLimit: 100,
                connectTimeout: 5000,
                enableKeepAlive: true,
                keepAliveInitialDelay: 10000
            };

            // Configuration object
            const mergedConfig = DATABASE_URL
                ? {
                    uri: DATABASE_URL,
                    ...poolOptions
                }
                : {
                    host: MYSQL_HOST,
                    user: MYSQL_USER,
                    password: MYSQL_PASSWORD,
                    database: MYSQL_DATABASE,
                    port: Number(MYSQL_PORT),
                    ssl: MYSQL_SSL === "true" ? { rejectUnauthorized: true } : undefined,
                    ...poolOptions
                };

            // If no credentials or connection string provided in production, warn
            if (!DATABASE_URL && !process.env.MYSQL_DATABASE && !process.env.MYSQL_HOST) {
                console.log("ℹ️ MySQL credentials not configured in .env. Running with in-memory adapter fallback.");
                return null;
            }

            if (!pool) {
                pool = mysql.createPool(mergedConfig);
                pool.on("error", (err) => {
                    console.error("⚠️ MySQL Pool error:", err.code || err.message);
                    if (isConnectionError(err)) {
                        isConnected = false;
                    }
                });
            }

            const connection = await pool.getConnection();
            try {
                const [dbRows] = await connection.query("SELECT DATABASE() AS db");
                const [tableRows] = await connection.query("SHOW TABLES");
                const activeDb = dbRows?.[0]?.db || process.env.MYSQL_DATABASE || "unknown";
                console.log(`✅ MySQL Database connected successfully! (database: ${activeDb}, tables: ${tableRows.length})`);
                isConnected = true;
            } finally {
                connection.release();
            }

            // Auto-run schema migrations once per process lifetime
            if (!schemaInitialized) {
                await initializeSchema();
                schemaInitialized = true;
            }

            return pool;
        } catch (error) {
            isConnected = false;
            if (pool) {
                try {
                    await pool.end();
                } catch (_) { }
                pool = null;
            }
            const safeError = sanitizeDbError(error);
            console.error(`❌ MySQL connection failed: ${safeError}`);
            throw new Error(`MySQL connection failed: ${safeError}`);
        } finally {
            connectPromise = null;
        }
    })();

    return connectPromise;
};

/**
 * Executes a parameterized SQL query safely with slow-query monitoring
 */
export const query = async (sql, params = []) => {
    if (!pool || !isConnected) {
        try {
            // Recover from transient MySQL failures without requiring a
            // container restart. Concurrent attempts are coalesced by
            // connectDB through connectPromise.
            await connectDB();
        } catch (_) {
            // Let the guard below throw standard error
        }
    }
    if (!pool || !isConnected) {
        throw new Error("MySQL database is not connected");
    }
    const start = Date.now();
    let attempt = 0;

    while (attempt < 2) {
        try {
            const [results] = await pool.execute(sql, params);
            const duration = Date.now() - start;
            if (duration > SLOW_QUERY_THRESHOLD_MS) {
                console.warn(`🐢 Slow query (${duration}ms): ${sql.replace(/\s+/g, " ").trim().slice(0, 120)}`);
            }
            return results;
        } catch (error) {
            if (isConnectionError(error)) {
                isConnected = false;
            }

            // Retrying reads is safe and keeps a brief database/network drop
            // from appearing as an empty search result. Mutations are never
            // retried because the database may already have applied them.
            if (attempt === 0 && isConnectionError(error) && isReadOnlyQuery(sql)) {
                attempt += 1;
                await connectDB();
                continue;
            }

            throw error;
        }
    }
};

export const isDBConnected = () => isConnected;
export const getPool = () => pool;

/**
 * Runs an async callback inside a MySQL transaction.
 */
export const withTransaction = async (fn) => {
    if (!pool || !isConnected) {
        await connectDB();
    }
    if (!pool) {
        throw new Error("Database connection unavailable for transaction");
    }
    const conn = await pool.getConnection();
    try {
        await conn.beginTransaction();
        const result = await fn(conn);
        await conn.commit();
        return result;
    } catch (err) {
        try {
            await conn.rollback();
        } catch (_) {
            // Ignore rollback error
        }
        throw err;
    } finally {
        conn.release();
    }
};

/**
 * Active MySQL health check for /health endpoint
 */
export const pingDB = async () => {
    if (!pool) return { connected: false, latencyMs: null };
    const start = Date.now();
    try {
        await pool.query("SELECT 1");
        isConnected = true;
        return { connected: true, latencyMs: Date.now() - start };
    } catch (err) {
        isConnected = false;
        return { connected: false, latencyMs: Date.now() - start, error: err.code || "DB_PING_FAILED" };
    }
};

/**
 * Graceful pool shutdown
 */
export const closeDB = async () => {
    if (pool) {
        try {
            await pool.end();
            console.log("🛑 MySQL connection pool closed.");
        } catch (err) {
            console.error("Error closing MySQL pool:", err.message);
        } finally {
            pool = null;
            isConnected = false;
        }
    }
};

/**
 * Auto-creates tables if they do not exist
 */
async function initializeSchema() {
    if (!pool) return;

    try {
        // 1. Admins Table
        await pool.execute(`
            CREATE TABLE IF NOT EXISTS admins (
                id INT AUTO_INCREMENT PRIMARY KEY,
                name VARCHAR(120) NOT NULL,
                email VARCHAR(191) NOT NULL UNIQUE,
                password_hash VARCHAR(255) NOT NULL,
                role VARCHAR(50) DEFAULT 'SUPER_ADMIN',
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
        `);

        // 2. Properties Table
        await pool.execute(`
            CREATE TABLE IF NOT EXISTS properties (
                id VARCHAR(64) PRIMARY KEY,
                slug VARCHAR(191) NOT NULL UNIQUE,
                title VARCHAR(255) NOT NULL,
                developer VARCHAR(150),
                location VARCHAR(200),
                locality VARCHAR(100),
                city VARCHAR(100) DEFAULT 'Pune',
                property_category VARCHAR(50) DEFAULT 'residential',
                property_type VARCHAR(50) DEFAULT 'Apartment',
                purpose VARCHAR(20) DEFAULT 'buy',
                price VARCHAR(100),
                numeric_price BIGINT DEFAULT 0,
                bhk JSON,
                area VARCHAR(100),
                status VARCHAR(50) DEFAULT 'Under Construction',
                possession VARCHAR(50),
                is_new_launch BOOLEAN DEFAULT FALSE,
                is_featured BOOLEAN DEFAULT FALSE,
                is_trending BOOLEAN DEFAULT FALSE,
                is_visible BOOLEAN DEFAULT TRUE,
                display_order INT DEFAULT 0,
                verified BOOLEAN DEFAULT TRUE,
                badge VARCHAR(100),
                image TEXT,
                images JSON,
                video_url TEXT,
                description TEXT,
                amenities JSON,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                INDEX idx_locality (locality),
                INDEX idx_category (property_category),
                INDEX idx_purpose (purpose)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
        `);

        // 3. Enquiries / Leads Table
        await pool.execute(`
            CREATE TABLE IF NOT EXISTS enquiries (
                id VARCHAR(64) PRIMARY KEY,
                name VARCHAR(150) NOT NULL,
                phone VARCHAR(30) NOT NULL,
                email VARCHAR(191),
                property_id VARCHAR(64),
                property_title VARCHAR(255),
                locality VARCHAR(150),
                budget VARCHAR(100),
                message TEXT,
                type VARCHAR(50) DEFAULT 'contact',
                date VARCHAR(50),
                time VARCHAR(50),
                status VARCHAR(50) DEFAULT 'New',
                follow_up_date DATE,
                notes TEXT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                INDEX idx_status (status),
                INDEX idx_created (created_at)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
        `);

        // Upgrade legacy enum type column to VARCHAR(50) if necessary
        try {
            await pool.execute(`ALTER TABLE enquiries MODIFY COLUMN type VARCHAR(50) DEFAULT 'contact';`);
        } catch (_) { }

        // 4. Floor Plans Table
        await pool.execute(`
            CREATE TABLE IF NOT EXISTS floor_plans (
                id VARCHAR(64) PRIMARY KEY,
                property_id VARCHAR(64),
                property_title VARCHAR(255),
                plan_name VARCHAR(150) NOT NULL,
                bhk VARCHAR(50) NOT NULL,
                bhk_category VARCHAR(50),
                config VARCHAR(100),
                carpet_area INT,
                super_area INT,
                balcony_area INT,
                facing VARCHAR(100),
                price VARCHAR(100),
                price_label VARCHAR(50) DEFAULT 'Starting from',
                description TEXT,
                rooms JSON,
                tag VARCHAR(100),
                image_url TEXT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                INDEX idx_fp_property (property_id),
                INDEX idx_fp_bhk (bhk)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
        `);

        // 5. Floor Plan Enquiries Table (WhatsApp & Website inquiries)
        await pool.execute(`
            CREATE TABLE IF NOT EXISTS floor_plan_enquiries (
                id VARCHAR(64) PRIMARY KEY,
                property_id VARCHAR(64),
                property_title VARCHAR(255),
                plan_id VARCHAR(64),
                plan_name VARCHAR(150),
                bhk VARCHAR(50),
                carpet_area VARCHAR(50),
                price VARCHAR(100),
                client_name VARCHAR(150) NOT NULL,
                client_phone VARCHAR(30) NOT NULL,
                client_email VARCHAR(191),
                message TEXT,
                channel VARCHAR(50) DEFAULT 'WhatsApp',
                status VARCHAR(50) DEFAULT 'New',
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                INDEX idx_fpe_phone (client_phone),
                INDEX idx_fpe_property (property_id)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
        `);

        // 6. Settings Table (Website, Global SEO, Page-by-Page SEO, Profile)
        await pool.execute(`
            CREATE TABLE IF NOT EXISTS settings (
                section_key VARCHAR(64) PRIMARY KEY,
                section_data JSON NOT NULL,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
        `);

        // 7. Projects Table
        await pool.execute(`
            CREATE TABLE IF NOT EXISTS projects (
                id VARCHAR(64) PRIMARY KEY,
                name VARCHAR(255) NOT NULL,
                slug VARCHAR(191) NOT NULL UNIQUE,
                developer VARCHAR(150),
                location VARCHAR(200),
                locality VARCHAR(100),
                price VARCHAR(100),
                status VARCHAR(50) DEFAULT 'Under Construction',
                publication_status VARCHAR(50) DEFAULT 'Published',
                configurations VARCHAR(100),
                possession_date VARCHAR(50),
                featured BOOLEAN DEFAULT FALSE,
                image TEXT,
                description TEXT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
        `);

        // 8. Developers Table
        await pool.execute(`
            CREATE TABLE IF NOT EXISTS developers (
                id INT AUTO_INCREMENT PRIMARY KEY,
                name VARCHAR(150) NOT NULL,
                domain VARCHAR(100),
                logo_url TEXT,
                website TEXT,
                phone VARCHAR(50),
                email VARCHAR(191),
                description TEXT,
                is_active BOOLEAN DEFAULT TRUE,
                display_order INT DEFAULT 0,
                experience_years INT DEFAULT 5,
                total_projects INT DEFAULT 5,
                slug VARCHAR(191),
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
        `);

        try { await pool.execute(`ALTER TABLE developers ADD COLUMN is_active BOOLEAN DEFAULT TRUE;`); } catch (_) { }
        try { await pool.execute(`ALTER TABLE developers ADD COLUMN display_order INT DEFAULT 0;`); } catch (_) { }
        try { await pool.execute(`ALTER TABLE developers ADD COLUMN phone VARCHAR(50) NULL;`); } catch (_) { }
        try { await pool.execute(`ALTER TABLE developers ADD COLUMN email VARCHAR(191) NULL;`); } catch (_) { }
        try { await pool.execute(`ALTER TABLE developers ADD COLUMN experience_years INT DEFAULT 5;`); } catch (_) { }
        try { await pool.execute(`ALTER TABLE developers ADD COLUMN total_projects INT DEFAULT 5;`); } catch (_) { }
        try { await pool.execute(`ALTER TABLE developers ADD COLUMN slug VARCHAR(191);`); } catch (_) { }

        // 10. Articles Table
        await pool.execute(`
            CREATE TABLE IF NOT EXISTS articles (
                id INT AUTO_INCREMENT PRIMARY KEY,
                type VARCHAR(50) DEFAULT 'blog',
                title VARCHAR(255) NOT NULL,
                slug VARCHAR(191) NOT NULL UNIQUE,
                category VARCHAR(100),
                author VARCHAR(100),
                date VARCHAR(50),
                read_time VARCHAR(50),
                status VARCHAR(50) DEFAULT 'Published',
                image TEXT,
                excerpt TEXT,
                content LONGTEXT,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
        `);

        // 11. Careers Table
        await pool.execute(`
            CREATE TABLE IF NOT EXISTS jobs (
                id INT AUTO_INCREMENT PRIMARY KEY,
                title VARCHAR(255) NOT NULL,
                category VARCHAR(100),
                department VARCHAR(120) NULL,
                location VARCHAR(100),
                gender_criteria VARCHAR(255) NULL,
                salary VARCHAR(150) NULL,
                image TEXT NULL,
                image_adjustment TEXT NULL,
                experience VARCHAR(100),
                type VARCHAR(50) DEFAULT 'Full Time',
                status VARCHAR(50) DEFAULT 'Open',
                description TEXT,
                requirements TEXT NULL,
                is_visible TINYINT(1) DEFAULT 1,
                display_order INT DEFAULT 0,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
        `);

        // 11b. Career Leads Table (CRM Integration & Career Applications)
        await pool.execute(`
            CREATE TABLE IF NOT EXISTS career_leads (
                id VARCHAR(64) PRIMARY KEY,
                full_name VARCHAR(255) NOT NULL,
                mobile_number VARCHAR(32) NOT NULL,
                email VARCHAR(255) NULL,
                position_applied VARCHAR(255) NULL,
                job_id VARCHAR(64) NULL,
                preferred_location VARCHAR(255) NULL,
                current_location VARCHAR(255) NULL,
                total_experience VARCHAR(120) NULL,
                current_company VARCHAR(255) NULL,
                current_salary VARCHAR(120) NULL,
                expected_salary VARCHAR(120) NULL,
                notice_period VARCHAR(120) NULL,
                qualification VARCHAR(255) NULL,
                gender VARCHAR(50) NULL,
                resume_path TEXT NULL,
                resume_original_name VARCHAR(255) NULL,
                message TEXT NULL,
                source VARCHAR(120) NOT NULL DEFAULT 'Website Careers',
                utm_source VARCHAR(150) NULL,
                utm_medium VARCHAR(150) NULL,
                utm_campaign VARCHAR(150) NULL,
                utm_content VARCHAR(150) NULL,
                status VARCHAR(50) NOT NULL DEFAULT 'New',
                dedup_hash VARCHAR(64) NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                INDEX idx_cl_created (created_at),
                INDEX idx_cl_updated (updated_at),
                INDEX idx_cl_mobile (mobile_number),
                INDEX idx_cl_email (email),
                INDEX idx_cl_status (status),
                INDEX idx_cl_dedup (dedup_hash, created_at)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
        `);

        // 12. Featured Projects Table (Container 1: Explore Our Featured Projects)
        await pool.execute(`
            CREATE TABLE IF NOT EXISTS featured_projects (
                id INT AUTO_INCREMENT PRIMARY KEY,
                slug VARCHAR(191) NOT NULL UNIQUE,
                name VARCHAR(255) NOT NULL,
                developer VARCHAR(150) NOT NULL,
                logo_url VARCHAR(255),
                logo_size INT DEFAULT 100,
                domain VARCHAR(150),
                logo_brand VARCHAR(100),
                logo_sub VARCHAR(100),
                location VARCHAR(200) NOT NULL,
                price VARCHAR(100) NOT NULL,
                numeric_price BIGINT DEFAULT 0,
                property_type VARCHAR(60) DEFAULT 'Residential',
                configuration VARCHAR(150),
                subtitle VARCHAR(255),
                area VARCHAR(100),
                status VARCHAR(60) DEFAULT 'Under Construction',
                possession VARCHAR(60) DEFAULT 'Under Construction',
                rera_id VARCHAR(100) DEFAULT 'RERA Approved',
                image_url TEXT NOT NULL,
                image_urls JSON NULL,
                badge VARCHAR(100) DEFAULT 'Featured',
                description TEXT,
                amenities JSON,
                display_order INT DEFAULT 0,
                is_active BOOLEAN DEFAULT TRUE,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                INDEX idx_fp_slug (slug),
                INDEX idx_fp_developer (developer),
                INDEX idx_fp_price (numeric_price),
                INDEX idx_fp_order (display_order)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
        `);

        // 13. New Launch Projects Table (Container 2: New Launch Projects)
        await pool.execute(`
            CREATE TABLE IF NOT EXISTS new_launch_projects (
                id INT AUTO_INCREMENT PRIMARY KEY,
                slug VARCHAR(191) NOT NULL UNIQUE,
                name VARCHAR(255) NOT NULL,
                developer VARCHAR(150) NOT NULL,
                developer_logo VARCHAR(100),
                location VARCHAR(200) NOT NULL,
                area_locality VARCHAR(100),
                property_type VARCHAR(100) DEFAULT 'Luxury Residences',
                configuration VARCHAR(100) DEFAULT '2 & 3 BHK',
                area VARCHAR(100),
                price VARCHAR(100) NOT NULL,
                numeric_price BIGINT DEFAULT 0,
                emi VARCHAR(100),
                offer TEXT,
                status VARCHAR(100) DEFAULT 'Newly Launched',
                badge VARCHAR(100) DEFAULT 'New Launch',
                possession VARCHAR(100) DEFAULT 'Under Construction',
                rera_number VARCHAR(100),
                towers VARCHAR(100),
                total_units VARCHAR(100),
                image_url TEXT NOT NULL,
                gallery JSON,
                highlights JSON,
                description TEXT,
                display_order INT DEFAULT 0,
                is_active BOOLEAN DEFAULT TRUE,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                INDEX idx_nlp_slug (slug),
                INDEX idx_nlp_developer (developer),
                INDEX idx_nlp_locality (area_locality),
                INDEX idx_nlp_price (numeric_price),
                INDEX idx_nlp_order (display_order)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
        `);
        const newLaunchMigrations = [
            "ALTER TABLE new_launch_projects ADD COLUMN image_adjustments JSON NULL",
            "ALTER TABLE new_launch_projects ADD COLUMN mobile_gallery JSON NULL",
            "ALTER TABLE new_launch_projects ADD COLUMN mobile_image_adjustments JSON NULL",
        ];
        for (const stmt of newLaunchMigrations) {
            try {
                await pool.execute(stmt);
            } catch (_) {
                // Column already exists
            }
        }

        // 14. Featured Properties Table (Container 4: Featured Pune Developments with Walkthrough Videos)
        await pool.execute(`
            CREATE TABLE IF NOT EXISTS featured_properties (
                id INT AUTO_INCREMENT PRIMARY KEY,
                slug VARCHAR(191) NOT NULL UNIQUE,
                name VARCHAR(255) NOT NULL,
                brand_name VARCHAR(100) NOT NULL,
                location VARCHAR(200) NOT NULL,
                locality_name VARCHAR(100),
                youtube_id VARCHAR(50) NOT NULL,
                start_seconds INT DEFAULT 0,
                youtube_url VARCHAR(255) NOT NULL,
                title VARCHAR(255) NOT NULL,
                tagline TEXT,
                completion VARCHAR(100) DEFAULT 'Under Construction',
                completion_sub VARCHAR(100) DEFAULT 'MahaRERA',
                configurations VARCHAR(100) DEFAULT '2, 3 BHK',
                config_sub VARCHAR(100),
                carpet VARCHAR(100),
                carpet_sub VARCHAR(100),
                price VARCHAR(100) NOT NULL,
                price_sub VARCHAR(100) DEFAULT 'Direct Price',
                badge VARCHAR(100) DEFAULT 'SAMPLE FLAT TOUR',
                whatsapp_number VARCHAR(30) DEFAULT '',
                thumbnail_url TEXT,
                site_images JSON,
                display_order INT DEFAULT 0,
                is_active BOOLEAN DEFAULT TRUE,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                INDEX idx_fp_slug (slug),
                INDEX idx_fp_locality (locality_name),
                INDEX idx_fp_brand (brand_name),
                INDEX idx_fp_order (display_order)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
        `);

        // 15. Property Shorts / Reels Table (Container 5: Property Reels & YouTube Shorts)
        await pool.execute(`
            CREATE TABLE IF NOT EXISTS property_shorts (
                id INT AUTO_INCREMENT PRIMARY KEY,
                slug VARCHAR(191) NOT NULL UNIQUE,
                title VARCHAR(255) NOT NULL,
                display_title VARCHAR(100),
                duration VARCHAR(20) DEFAULT '1:30',
                location VARCHAR(150) NOT NULL,
                price VARCHAR(100),
                configurations VARCHAR(100),
                developer VARCHAR(150),
                youtube_url TEXT NOT NULL,
                youtube_id VARCHAR(32) NOT NULL,
                thumbnail_url TEXT,
                likes_count INT DEFAULT 0,
                description TEXT,
                is_visible TINYINT(1) DEFAULT 1,
                display_order INT DEFAULT 0,
                property_id VARCHAR(64),
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                INDEX idx_ps_slug (slug),
                INDEX idx_ps_visible (is_visible),
                INDEX idx_ps_order (display_order),
                INDEX idx_ps_location (location)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
        `);

        // 16. Upcoming Projects Table (Container 6: Upcoming Project Showcase)
        await pool.execute(`
            CREATE TABLE IF NOT EXISTS upcoming_projects (
                id INT AUTO_INCREMENT PRIMARY KEY,
                slug VARCHAR(191) NOT NULL UNIQUE,
                title VARCHAR(255) NOT NULL,
                brand_subtext VARCHAR(255),
                developer VARCHAR(150),
                location VARCHAR(200) NOT NULL,
                locality VARCHAR(100),
                badge_text VARCHAR(100) DEFAULT 'GRAND PRE-LAUNCH',
                rera_status VARCHAR(100) DEFAULT 'MahaRERA Applied',
                youtube_url TEXT NOT NULL,
                youtube_id VARCHAR(32) NOT NULL,
                video_start_seconds INT DEFAULT 14,
                configurations VARCHAR(100),
                configurations_sub VARCHAR(150),
                price VARCHAR(100),
                price_sub VARCHAR(150),
                launch_timeline VARCHAR(100),
                launch_timeline_sub VARCHAR(150),
                eyebrow VARCHAR(150),
                heading VARCHAR(255),
                subtitle TEXT,
                whatsapp_number VARCHAR(30) DEFAULT '917398174444',
                is_active TINYINT(1) DEFAULT 1,
                is_featured TINYINT(1) DEFAULT 1,
                display_order INT DEFAULT 1,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                INDEX idx_up_slug (slug),
                INDEX idx_up_active (is_active),
                INDEX idx_up_featured (is_featured),
                INDEX idx_up_order (display_order)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
        `);

        // 17. Workflow Steps Table (Container 8: How It Works / Buying Journey)
        await pool.execute(`
            CREATE TABLE IF NOT EXISTS workflow_steps (
                id INT AUTO_INCREMENT PRIMARY KEY,
                step_number INT NOT NULL,
                title VARCHAR(150) NOT NULL,
                description TEXT NOT NULL,
                icon_name VARCHAR(50) DEFAULT 'MapPin',
                is_active TINYINT(1) DEFAULT 1,
                display_order INT DEFAULT 0,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                INDEX idx_ws_order (display_order),
                INDEX idx_ws_active (is_active)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
        `);

        // 18. Trust Stats Table (Container 9: Our Achievements / Trust Statistics)
        await pool.execute(`
            CREATE TABLE IF NOT EXISTS trust_stats (
                id INT AUTO_INCREMENT PRIMARY KEY,
                stat_key VARCHAR(100) NOT NULL UNIQUE,
                label VARCHAR(150) NOT NULL,
                target_value INT NOT NULL DEFAULT 0,
                suffix VARCHAR(20) DEFAULT ' +',
                icon_name VARCHAR(50) DEFAULT 'Users',
                display_order INT DEFAULT 0,
                is_active TINYINT(1) DEFAULT 1,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                INDEX idx_ts_order (display_order),
                INDEX idx_ts_active (is_active)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
        `);

        // 19. Trust Highlights Table (Container 10: Trust Highlights Banner)
        await pool.execute(`
            CREATE TABLE IF NOT EXISTS trust_highlights (
                id INT AUTO_INCREMENT PRIMARY KEY,
                highlight_key VARCHAR(100) NOT NULL UNIQUE,
                title VARCHAR(150) NOT NULL,
                line1 VARCHAR(100),
                line2 VARCHAR(100),
                description TEXT NOT NULL,
                icon_name VARCHAR(50) DEFAULT 'ShieldCheck',
                display_order INT DEFAULT 0,
                is_active TINYINT(1) DEFAULT 1,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                INDEX idx_th_order (display_order),
                INDEX idx_th_active (is_active)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
        `);

        // 20. Advertisements Table (Container 11: Partner Spotlight Sidebar)
        await pool.execute(`
            CREATE TABLE IF NOT EXISTS advertisements (
                id INT AUTO_INCREMENT PRIMARY KEY,
                title VARCHAR(255) NOT NULL,
                eyebrow VARCHAR(100) DEFAULT 'FEATURED PROPERTY',
                type VARCHAR(50) DEFAULT 'video',
                description TEXT,
                video_id VARCHAR(50),
                video_url TEXT,
                image_url TEXT,
                button_text VARCHAR(100) DEFAULT 'Explore Properties',
                button_url VARCHAR(255) DEFAULT '/properties',
                external_url VARCHAR(255),
                display_order INT DEFAULT 0,
                is_active TINYINT(1) DEFAULT 1,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                INDEX idx_ad_type (type),
                INDEX idx_ad_order (display_order),
                INDEX idx_ad_active (is_active)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
        `);

        // 21. Testimonials Table (Container 12: Customer Reviews & Experiences)
        await pool.execute(`
            CREATE TABLE IF NOT EXISTS testimonials (
                id INT AUTO_INCREMENT PRIMARY KEY,
                name VARCHAR(150) NOT NULL,
                role VARCHAR(100) DEFAULT 'Homebuyer',
                location VARCHAR(100) DEFAULT 'Pune',
                rating TINYINT UNSIGNED DEFAULT 5,
                text TEXT NOT NULL,
                avatar_url VARCHAR(500) NULL,
                project_name VARCHAR(150) NULL,
                display_order INT DEFAULT 0,
                is_active TINYINT(1) DEFAULT 1,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                INDEX idx_testimonial_order (display_order),
                INDEX idx_testimonial_active (is_active)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
        `);

        // 22. Hero Settings & Hero Trust Badges (Container 14: Top Banner & Trust Marquee)
        await pool.execute(`
            CREATE TABLE IF NOT EXISTS hero_settings (
                id INT AUTO_INCREMENT PRIMARY KEY,
                eyebrow VARCHAR(150) DEFAULT 'YOUR PROPERTY PARTNER IN PUNE',
                heading_line1 VARCHAR(255) DEFAULT 'Find Your Dream Home.',
                heading_line2 VARCHAR(255) DEFAULT 'Invest in Your Future',
                subtitle VARCHAR(1000) DEFAULT 'Explore verified residential apartments, luxury villas, and high-yield commercial spaces across Pune with 0% brokerage and guaranteed builder pricing.',
                video_url VARCHAR(1000) DEFAULT 'https://play.gumlet.io/embed/6aec1cf3981592d058d2775e?background=true&autoplay=true&loop=true&disable_player_controls=true&preload=true',
                background_image VARCHAR(500) NULL,
                primary_cta_text VARCHAR(100) DEFAULT 'Explore Verified Properties',
                primary_cta_url VARCHAR(255) DEFAULT '/buy',
                show_category_tabs TINYINT(1) DEFAULT 1,
                show_search_card TINYINT(1) DEFAULT 1,
                is_active TINYINT(1) DEFAULT 1,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
        `);

        await pool.execute(`
            CREATE TABLE IF NOT EXISTS hero_trust_badges (
                id INT AUTO_INCREMENT PRIMARY KEY,
                badge_key VARCHAR(50) NOT NULL UNIQUE,
                strong_text VARCHAR(50) NOT NULL,
                label_text VARCHAR(100) NOT NULL,
                icon_name VARCHAR(50) DEFAULT 'ShieldCheck',
                display_order INT DEFAULT 0,
                is_active TINYINT(1) DEFAULT 1,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
                INDEX idx_badge_order (display_order),
                INDEX idx_badge_active (is_active)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
        `);

        // 23. Contact Settings (Container 16: Home Contact Showcase)
        await pool.execute(`
            CREATE TABLE IF NOT EXISTS contact_settings (
                id INT AUTO_INCREMENT PRIMARY KEY,
                eyebrow VARCHAR(100) DEFAULT 'GET IN TOUCH',
                title VARCHAR(255) DEFAULT 'Connect With Our Property Advisors',
                card_eyebrow VARCHAR(100) DEFAULT 'PUNE PROPERTY INVESTORS',
                card_title VARCHAR(255) DEFAULT 'Start your Pune property journey today',
                card_subtitle TEXT,
                office_location VARCHAR(255) DEFAULT 'Gera Imperium Alpha, Kharadi',
                phone_number VARCHAR(50) DEFAULT '+91 73981 74444',
                whatsapp_number VARCHAR(50) DEFAULT '917398174444',
                background_image VARCHAR(500) DEFAULT '/images/luxury-villa-bg.webp',
                is_active TINYINT(1) DEFAULT 1,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
        `);

        // 24. Advertisement Popup Settings (Container 17: Floating Corner Video Reel)
        await pool.execute(`
            CREATE TABLE IF NOT EXISTS advertisement_popup_settings (
                id INT AUTO_INCREMENT PRIMARY KEY,
                is_enabled TINYINT(1) DEFAULT 1,
                delay_seconds INT DEFAULT 3,
                auto_mute TINYINT(1) DEFAULT 1,
                source_type VARCHAR(50) DEFAULT 'shorts',
                pinned_video_id VARCHAR(100) NULL,
                pinned_title VARCHAR(255) NULL,
                pinned_link VARCHAR(255) DEFAULT '/shorts',
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
        `);

        // 25. Localities Table (Aligned with LocationModel)
        await pool.execute(`
            CREATE TABLE IF NOT EXISTS localities (
                id INT AUTO_INCREMENT PRIMARY KEY,
                city VARCHAR(100) DEFAULT 'Pune',
                slug VARCHAR(100) NOT NULL UNIQUE,
                name VARCHAR(100) NOT NULL,
                zone VARCHAR(60) DEFAULT 'West Pune',
                subtitle VARCHAR(255),
                description TEXT,
                avg_rate VARCHAR(50),
                numeric_avg_rate INT DEFAULT 0,
                image_url TEXT,
                image_urls JSON NULL,
                search_location VARCHAR(100),
                is_featured TINYINT(1) DEFAULT 0,
                display_order INT DEFAULT 0,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
        `);

        // Performance Indexes & Legacy Column Backfills (safe idempotent additions; never drops data)
        const indexStatements = [
            "ALTER TABLE developers ADD COLUMN updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP",
            "ALTER TABLE featured_projects ADD COLUMN image_urls JSON NULL",
            "ALTER TABLE featured_projects ADD COLUMN logo_size INT DEFAULT 100",
            "ALTER TABLE featured_properties ADD COLUMN whatsapp_number VARCHAR(30) DEFAULT ''",
            "ALTER TABLE localities ADD COLUMN image_urls JSON NULL",
            "ALTER TABLE new_launch_projects ADD COLUMN developer_logo_size INT DEFAULT 125",
            "ALTER TABLE properties ADD COLUMN developer_logo_size INT DEFAULT 100",
            "ALTER TABLE properties ADD COLUMN card_images LONGTEXT NULL",
            "ALTER TABLE properties ADD COLUMN floor_plans LONGTEXT NULL",
            "ALTER TABLE properties ADD COLUMN details_meta LONGTEXT NULL",
            "ALTER TABLE properties ADD COLUMN is_visible TINYINT(1) DEFAULT 1",
            "ALTER TABLE properties ADD COLUMN display_order INT DEFAULT 0",
            "ALTER TABLE jobs ADD COLUMN department VARCHAR(120) NULL",
            "ALTER TABLE jobs ADD COLUMN gender_criteria VARCHAR(255) NULL",
            "ALTER TABLE jobs ADD COLUMN salary VARCHAR(150) NULL",
            "ALTER TABLE jobs ADD COLUMN image TEXT NULL",
            "ALTER TABLE jobs ADD COLUMN image_adjustment TEXT NULL",
            "ALTER TABLE jobs ADD COLUMN requirements TEXT NULL",
            "ALTER TABLE jobs ADD COLUMN is_visible TINYINT(1) DEFAULT 1",
            "ALTER TABLE jobs ADD COLUMN display_order INT DEFAULT 0",
            "ALTER TABLE enquiries ADD COLUMN crm_lead_id VARCHAR(120) NULL",
            "ALTER TABLE enquiries ADD COLUMN crm_sync_status VARCHAR(32) DEFAULT 'pending'",
            "ALTER TABLE enquiries ADD COLUMN crm_synced_at TIMESTAMP NULL",
            "ALTER TABLE enquiries ADD COLUMN crm_last_error TEXT NULL",
            "ALTER TABLE enquiries ADD COLUMN source_form VARCHAR(100) NULL",
            "ALTER TABLE enquiries ADD COLUMN source_url VARCHAR(255) NULL",
            "ALTER TABLE enquiries ADD COLUMN source_type VARCHAR(32) DEFAULT 'website'",
            "ALTER TABLE enquiries ADD COLUMN partner_id VARCHAR(64) NULL",
            "ALTER TABLE enquiries ADD COLUMN external_id VARCHAR(128) NULL",
            "ALTER TABLE enquiries ADD COLUMN consent_given TINYINT(1) DEFAULT 0",
            "ALTER TABLE enquiries ADD COLUMN consent_timestamp TIMESTAMP NULL",
            "ALTER TABLE enquiries ADD COLUMN consent_source VARCHAR(120) NULL",
            "ALTER TABLE enquiries ADD COLUMN sharing_purpose VARCHAR(255) NULL",
            "ALTER TABLE enquiries ADD COLUMN consent_withdrawn_at TIMESTAMP NULL",
            "CREATE INDEX idx_properties_created ON properties (created_at)",
            "CREATE INDEX idx_properties_flags ON properties (is_featured, is_trending, is_new_launch)",
            "CREATE INDEX idx_ads_active_order ON advertisements (is_active, display_order)",
            "CREATE INDEX idx_dev_active_order ON developers (is_active, display_order)",
            "CREATE INDEX idx_enquiries_phone ON enquiries (phone)",
            "CREATE INDEX idx_enquiries_crm_sync ON enquiries (crm_sync_status)",
            "CREATE UNIQUE INDEX uniq_enquiries_partner_external ON enquiries (partner_id, external_id)",
            "CREATE INDEX idx_enquiries_partner ON enquiries (partner_id)",
            "CREATE INDEX idx_enquiries_source_type ON enquiries (source_type)"
        ];
        for (const stmt of indexStatements) {
            try {
                await pool.execute(stmt);
            } catch (_) {
                // Index already exists or column absent in legacy schema; ignore safely
            }
        }

        // 27. CRM Sync Logs Table (Tracks simultaneous outbound pushes & CRM acknowledgements)
        await pool.execute(`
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
        `);

        // 28. Partner Lead Integration Tables (api_partners, api_keys, lead_partner_access, api_webhook_deliveries, api_request_logs)
        await pool.execute(`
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
        `);

        await pool.execute(`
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
        `);

        await pool.execute(`
            CREATE TABLE IF NOT EXISTS lead_partner_access (
                id BIGINT AUTO_INCREMENT PRIMARY KEY,
                lead_id VARCHAR(64) NOT NULL,
                partner_id VARCHAR(64) NOT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                UNIQUE KEY uniq_lead_partner (lead_id, partner_id),
                INDEX idx_lpa_partner_lead (partner_id, lead_id)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
        `);

        await pool.execute(`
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
        `);

        await pool.execute(`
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
        `);

        // 26. Media Library Table (Aligned with uploadController & Hostinger Media Storage)
        await pool.execute(`
            CREATE TABLE IF NOT EXISTS media (
                id VARCHAR(64) PRIMARY KEY,
                name VARCHAR(255) NOT NULL,
                original_name VARCHAR(255) NULL,
                url TEXT NOT NULL,
                type VARCHAR(50) DEFAULT 'image',
                mime_type VARCHAR(120) NULL,
                size VARCHAR(50),
                file_size_bytes BIGINT DEFAULT 0,
                developer_slug VARCHAR(150) NULL,
                project_id VARCHAR(64) NULL,
                project_slug VARCHAR(191) NULL,
                folder_path VARCHAR(255) NULL,
                storage_path TEXT NULL,
                width INT NULL,
                height INT NULL,
                deleted_at TIMESTAMP NULL DEFAULT NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
        `);

        const mediaMigrations = [
            "ALTER TABLE media ADD COLUMN original_name VARCHAR(255) NULL",
            "ALTER TABLE media ADD COLUMN mime_type VARCHAR(120) NULL",
            "ALTER TABLE media ADD COLUMN file_size_bytes BIGINT DEFAULT 0",
            "ALTER TABLE media ADD COLUMN developer_slug VARCHAR(150) NULL",
            "ALTER TABLE media ADD COLUMN project_id VARCHAR(64) NULL",
            "ALTER TABLE media ADD COLUMN project_slug VARCHAR(191) NULL",
            "ALTER TABLE media ADD COLUMN folder_path VARCHAR(255) NULL",
            "ALTER TABLE media ADD COLUMN storage_path TEXT NULL",
            "ALTER TABLE media ADD COLUMN width INT NULL",
            "ALTER TABLE media ADD COLUMN height INT NULL",
            "ALTER TABLE media ADD COLUMN updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP",
            "ALTER TABLE media ADD COLUMN deleted_at TIMESTAMP NULL DEFAULT NULL",
            "CREATE INDEX idx_media_type ON media (type)",
            "CREATE INDEX idx_media_folder ON media (developer_slug, project_slug)",
            "CREATE INDEX idx_media_project ON media (project_id)",
            "CREATE INDEX idx_media_deleted ON media (deleted_at)"
        ];
        for (const stmt of mediaMigrations) {
            try {
                await pool.execute(stmt);
            } catch (_) {
                // Column or index already exists; ignore safely
            }
        }

        await pool.execute(`
            CREATE TABLE IF NOT EXISTS trash_bin (
                id INT AUTO_INCREMENT PRIMARY KEY,
                module_key VARCHAR(80) NOT NULL,
                module_label VARCHAR(120) NOT NULL,
                original_id VARCHAR(120) NOT NULL,
                record_name VARCHAR(255) NOT NULL,
                record_slug VARCHAR(255) NULL,
                publication_status VARCHAR(60) NULL,
                table_name VARCHAR(100) NOT NULL,
                payload_json LONGTEXT NOT NULL,
                relations_json LONGTEXT NULL,
                delete_reason VARCHAR(500) NULL,
                deleted_by_id INT NULL,
                deleted_by_name VARCHAR(160) NULL,
                deleted_by_role VARCHAR(60) NULL,
                deleted_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
                purge_at DATETIME NOT NULL,
                restored_at DATETIME NULL,
                purged_at DATETIME NULL,
                status ENUM('TRASHED', 'RESTORED', 'PURGED') NOT NULL DEFAULT 'TRASHED',
                INDEX idx_trash_status_purge (status, purge_at),
                INDEX idx_trash_module_status (module_key, status),
                INDEX idx_trash_deleted_at (deleted_at),
                INDEX idx_trash_deleted_by (deleted_by_id)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
        `);

        await pool.execute(`
            CREATE TABLE IF NOT EXISTS trash_audit_logs (
                id INT AUTO_INCREMENT PRIMARY KEY,
                trash_id INT NULL,
                action VARCHAR(60) NOT NULL,
                module_key VARCHAR(80) NOT NULL,
                original_id VARCHAR(120) NULL,
                record_name VARCHAR(255) NULL,
                actor_id INT NULL,
                actor_name VARCHAR(160) NULL,
                actor_role VARCHAR(60) NULL,
                result VARCHAR(32) NOT NULL DEFAULT 'SUCCESS',
                details TEXT NULL,
                created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
                INDEX idx_audit_action_created (action, created_at),
                INDEX idx_audit_module_created (module_key, created_at),
                INDEX idx_audit_trash_id (trash_id)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
        `);

        await pool.execute(`
            CREATE TABLE IF NOT EXISTS admin_activity_logs (
                id INT AUTO_INCREMENT PRIMARY KEY,
                actor_id INT NULL,
                actor_name VARCHAR(160) NOT NULL,
                actor_email VARCHAR(190) NULL,
                actor_role VARCHAR(60) NULL,
                method VARCHAR(12) NOT NULL,
                path VARCHAR(255) NOT NULL,
                resource VARCHAR(80) NOT NULL,
                action VARCHAR(255) NOT NULL,
                created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
                INDEX idx_admin_act_created (created_at),
                INDEX idx_admin_act_actor (actor_id, created_at)
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
        `);

        await initializeSeoSchema(pool);

        // Google Sheets Job Applications Sync tables (matches migration 010)
        await pool.execute(`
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
                credentials_encrypted LONGTEXT NULL,
                updated_by VARCHAR(120) NULL,
                created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
                updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
            ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
        `);

        try {
            await pool.execute("ALTER TABLE google_sheets_integrations ADD COLUMN credentials_encrypted LONGTEXT NULL");
        } catch (_) {
            // Column already exists
        }

        await pool.execute(`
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
        `);

        await pool.execute(`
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
        `);

        await pool.execute(`
            INSERT INTO google_sheets_integrations (
                integration_key, display_name, is_enabled, auto_sync, retry_failed,
                worksheet_name, header_row, data_start_row, timezone, connection_status
            ) VALUES (
                'job_applications', 'Job Applications', 0, 1, 1,
                'Job Applications', 1, 2, 'Asia/Kolkata', 'not_configured'
            )
            ON DUPLICATE KEY UPDATE integration_key = VALUES(integration_key)
        `);

        await pool.execute(`
            INSERT INTO google_sheets_integrations (
                integration_key, display_name, is_enabled, auto_sync, retry_failed,
                spreadsheet_url, spreadsheet_id, worksheet_name, header_row, data_start_row, timezone, connection_status
            ) VALUES (
                'property_leads', 'Property Leads', 0, 1, 1,
                NULL, NULL, 'Property Leads', 1, 2, 'Asia/Kolkata', 'not_configured'
            )
            ON DUPLICATE KEY UPDATE integration_key = VALUES(integration_key)
        `);

        console.log("🛡️ MySQL schema verified (all required tables ready, no auto-seeding).");
    } catch (err) {
        console.error("❌ Schema initialization error:", err.message);
        throw err;
    }
}
