import fs from "fs";
import path from "path";
import { query, withTransaction } from "../config/db.js";
import { cache } from "../utils/cache.js";
import { MEDIA_STORAGE_DIR, deleteTrashedFile, restoreStoredFileFromTrash, safeUnlinkStoredFile } from "../config/mediaStorage.js";
import { PropertyLeadsSheetsService } from "./propertyLeadsSheetsService.js";
import { GoogleSheetsSyncService } from "./googleSheetsSyncService.js";

export const TRASH_RETENTION_DAYS = 15;

export const TRASH_MODULES = {
    properties: {
        key: "properties",
        label: "Properties",
        tableName: "properties",
        idColumn: "id",
        slugColumn: "slug",
        nameFields: ["title", "name", "project_name"],
        statusFields: ["status"],
    },
    developers: {
        key: "developers",
        label: "Developers",
        tableName: "developers",
        idColumn: "id",
        slugColumn: "slug",
        nameFields: ["name"],
        statusFields: [],
    },
    locations: {
        key: "locations",
        label: "Locations",
        tableName: "localities",
        idColumn: "id",
        slugColumn: "slug",
        nameFields: ["name"],
        statusFields: [],
    },
    amenities: {
        key: "amenities",
        label: "Amenities",
        tableName: "amenities",
        idColumn: "id",
        slugColumn: null,
        nameFields: ["name", "title"],
        statusFields: [],
    },
    leads: {
        key: "leads",
        label: "Leads & Enquiries",
        tableName: "enquiries",
        idColumn: "id",
        slugColumn: null,
        nameFields: ["name", "email", "phone"],
        statusFields: ["status"],
    },
    career_applications: {
        key: "career_applications",
        label: "Career Leads",
        tableName: "settings:career_applications",
        idColumn: "id",
        slugColumn: null,
        nameFields: ["name", "email", "jobTitle"],
        statusFields: ["status"],
    },
    blogs: {
        key: "blogs",
        label: "Blogs",
        tableName: "articles",
        idColumn: "id",
        slugColumn: "slug",
        nameFields: ["title"],
        statusFields: ["status"],
    },
    jobs: {
        key: "jobs",
        label: "Jobs & Careers",
        tableName: "jobs",
        idColumn: "id",
        slugColumn: null,
        nameFields: ["title"],
        statusFields: ["status"],
    },
    media: {
        key: "media",
        label: "Media & Documents",
        tableName: "media",
        idColumn: "id",
        slugColumn: null,
        nameFields: ["name", "original_name"],
        statusFields: [],
    },
    seo_redirects: {
        key: "seo_redirects",
        label: "SEO Data",
        tableName: "seo_redirects",
        idColumn: "id",
        slugColumn: null,
        nameFields: ["old_url", "destination_url", "source_path", "target_path"],
        statusFields: [],
    },
    featured_projects: {
        key: "featured_projects",
        label: "Featured Projects",
        tableName: "featured_projects",
        idColumn: "id",
        slugColumn: "slug",
        nameFields: ["name", "title"],
        statusFields: ["publication_status"],
    },
    featured_properties: {
        key: "featured_properties",
        label: "Featured Properties",
        tableName: "featured_properties",
        idColumn: "id",
        slugColumn: "slug",
        nameFields: ["name", "title"],
        statusFields: ["publication_status"],
    },
    new_launches: {
        key: "new_launches",
        label: "New Launches",
        tableName: "new_launch_projects",
        idColumn: "id",
        slugColumn: "slug",
        nameFields: ["name", "title"],
        statusFields: ["publication_status"],
    },
    upcoming_projects: {
        key: "upcoming_projects",
        label: "Upcoming Pre-Launches",
        tableName: "upcoming_projects",
        idColumn: "id",
        slugColumn: "slug",
        nameFields: ["name", "title"],
        statusFields: ["publication_status"],
    },
    property_shorts: {
        key: "property_shorts",
        label: "PPI Reels & Shorts",
        tableName: "property_shorts",
        idColumn: "id",
        slugColumn: null,
        nameFields: ["title", "property_name"],
        statusFields: [],
    },
    testimonials: {
        key: "testimonials",
        label: "Testimonials",
        tableName: "testimonials",
        idColumn: "id",
        slugColumn: null,
        nameFields: ["name", "project_name"],
        statusFields: [],
    },
    advertisements: {
        key: "advertisements",
        label: "Advertisements",
        tableName: "advertisements",
        idColumn: "id",
        slugColumn: null,
        nameFields: ["title", "builder_name"],
        statusFields: [],
    },
    projects: {
        key: "projects",
        label: "Projects",
        tableName: "projects",
        idColumn: "id",
        slugColumn: "slug",
        nameFields: ["name", "title"],
        statusFields: ["status"],
    },
    workflow_steps: {
        key: "workflow_steps",
        label: "Workflow Steps",
        tableName: "workflow_steps",
        idColumn: "id",
        slugColumn: null,
        nameFields: ["title"],
        statusFields: [],
    },
    trust_stats: {
        key: "trust_stats",
        label: "Trust Stats",
        tableName: "trust_stats",
        idColumn: "id",
        slugColumn: null,
        nameFields: ["label", "value"],
        statusFields: [],
    },
    trust_highlights: {
        key: "trust_highlights",
        label: "Trust Highlights",
        tableName: "trust_highlights",
        idColumn: "id",
        slugColumn: null,
        nameFields: ["title"],
        statusFields: [],
    },
    hero_trust_badges: {
        key: "hero_trust_badges",
        label: "Hero Trust Badges",
        tableName: "hero_trust_badges",
        idColumn: "id",
        slugColumn: null,
        nameFields: ["text"],
        statusFields: [],
    },
};

function getModuleMeta(moduleKey, fallbackTable = null) {
    if (TRASH_MODULES[moduleKey]) return TRASH_MODULES[moduleKey];
    return {
        key: moduleKey,
        label: String(moduleKey || "Other")
            .replace(/[_-]+/g, " ")
            .replace(/\b\w/g, (c) => c.toUpperCase()),
        tableName: fallbackTable || moduleKey,
        idColumn: "id",
        slugColumn: null,
        nameFields: ["title", "name", "label"],
        statusFields: ["status"],
    };
}

function extractRecordName(row, meta) {
    for (const field of meta.nameFields || ["title", "name"]) {
        if (row && row[field] !== undefined && row[field] !== null && String(row[field]).trim() !== "") {
            return String(row[field]).trim().slice(0, 250);
        }
    }
    return `${meta.label} #${row?.id ?? "unknown"}`;
}

function extractPublicationStatus(row, meta) {
    if (!row) return null;
    for (const field of meta.statusFields || []) {
        if (row[field]) return String(row[field]);
    }
    if (row.details_meta) {
        try {
            const parsed = typeof row.details_meta === "string" ? JSON.parse(row.details_meta) : row.details_meta;
            if (parsed?.publicationStatus) return String(parsed.publicationStatus);
        } catch (_) {
            // ignore
        }
    }
    return null;
}

function normalizeValueForMysqlInsert(val) {
    if (val === undefined || val === null) return null;
    if (typeof val === "string") {
        if (/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d{1,6})?Z$/.test(val)) {
            const d = new Date(val);
            if (!Number.isNaN(d.getTime())) return d;
        }
        return val;
    }
    if (typeof val === "object" && !(val instanceof Date) && !Buffer.isBuffer(val)) {
        return JSON.stringify(val);
    }
    return val;
}

function computeUrgency(purgeAt) {
    const nowMs = Date.now();
    const purgeMs = new Date(purgeAt).getTime();
    const diffMs = purgeMs - nowMs;
    const remainingDays = Math.max(0, Math.ceil(diffMs / (24 * 60 * 60 * 1000)));
    const urgency = remainingDays <= 3 ? "red" : remainingDays <= 7 ? "orange" : "green";
    return { remainingDays, urgency };
}

function formatTrashRow(row) {
    if (!row) return null;
    const { remainingDays, urgency } = computeUrgency(row.purge_at);
    let payload = null;
    let relations = null;
    try {
        payload = typeof row.payload_json === "string" ? JSON.parse(row.payload_json) : row.payload_json;
    } catch (_) {
        payload = null;
    }
    try {
        relations = row.relations_json
            ? (typeof row.relations_json === "string" ? JSON.parse(row.relations_json) : row.relations_json)
            : null;
    } catch (_) {
        relations = null;
    }

    return {
        id: row.id,
        moduleKey: row.module_key,
        moduleLabel: row.module_label,
        originalId: row.original_id,
        recordName: row.record_name,
        recordSlug: row.record_slug,
        publicationStatus: row.publication_status,
        tableName: row.table_name,
        payload,
        relations,
        deleteReason: row.delete_reason || "",
        deletedById: row.deleted_by_id,
        deletedByName: row.deleted_by_name || "Admin",
        deletedByRole: row.deleted_by_role || "ADMIN",
        deletedAt: row.deleted_at,
        purgeAt: row.purge_at,
        restoredAt: row.restored_at,
        purgedAt: row.purged_at,
        status: row.status,
        remainingDays,
        urgency,
    };
}

async function logAudit(executor, {
    trashId = null,
    action,
    moduleKey,
    originalId = null,
    recordName = null,
    actor = null,
    result = "SUCCESS",
    details = null,
}) {
    const sql = `
        INSERT INTO trash_audit_logs (
            trash_id, action, module_key, original_id, record_name,
            actor_id, actor_name, actor_role, result, details
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `;
    const params = [
        trashId,
        action,
        moduleKey,
        originalId != null ? String(originalId) : null,
        recordName ? String(recordName).slice(0, 255) : null,
        actor?.id ?? null,
        actor?.name ? String(actor.name).slice(0, 160) : (actor ? "Admin" : "System Cron"),
        actor?.role ? String(actor.role).slice(0, 60) : (actor ? "ADMIN" : "SYSTEM"),
        result,
        details ? String(details).slice(0, 2000) : null,
    ];
    if (executor && typeof executor.execute === "function") {
        await executor.execute(sql, params);
    } else {
        await query(sql, params);
    }
}

async function isMediaPathStillReferenced(conn, storagePath, excludeTrashId = null) {
    if (!storagePath) return false;
    const needle = `%${storagePath}%`;
    const [activeMedia] = await conn.execute(
        "SELECT id FROM media WHERE storage_path = ? AND deleted_at IS NULL LIMIT 1",
        [storagePath]
    );
    if (activeMedia && activeMedia.length > 0) return true;

    const [activeProps] = await conn.execute(
        "SELECT id FROM properties WHERE images LIKE ? OR image LIKE ? LIMIT 1",
        [needle, needle]
    );
    if (activeProps && activeProps.length > 0) return true;

    const [otherTrash] = await conn.execute(
        "SELECT id FROM trash_bin WHERE status = 'TRASHED' AND id <> ? AND payload_json LIKE ? LIMIT 1",
        [excludeTrashId || 0, needle]
    );
    return Boolean(otherTrash && otherTrash.length > 0);
}

export const TrashService = {
    async softDelete({ moduleKey, id, actor = null, reason = null, tableNameOverride = null }) {
        const meta = getModuleMeta(moduleKey, tableNameOverride);
        const result = await withTransaction(async (conn) => {
            if (meta.tableName === "settings:career_applications") {
                const [rows] = await conn.execute(
                    "SELECT section_data FROM settings WHERE section_key = 'career_applications' LIMIT 1 FOR UPDATE"
                );
                const list = rows?.[0]?.section_data
                    ? (typeof rows[0].section_data === "string" ? JSON.parse(rows[0].section_data) : rows[0].section_data)
                    : [];
                const target = Array.isArray(list) ? list.find((item) => String(item.id) === String(id)) : null;
                if (!target) return null;

                const remaining = list.filter((item) => String(item.id) !== String(id));
                await conn.execute(
                    `INSERT INTO settings (section_key, section_data)
                     VALUES ('career_applications', ?)
                     ON DUPLICATE KEY UPDATE section_data = VALUES(section_data), updated_at = CURRENT_TIMESTAMP`,
                    [JSON.stringify(remaining)]
                );

                const recordName = extractRecordName(target, meta);
                const [insertRes] = await conn.execute(
                    `INSERT INTO trash_bin (
                        module_key, module_label, original_id, record_name, record_slug,
                        publication_status, table_name, payload_json, relations_json,
                        delete_reason, deleted_by_id, deleted_by_name, deleted_by_role,
                        deleted_at, purge_at, status
                    ) VALUES (?, ?, ?, ?, NULL, ?, ?, ?, NULL, ?, ?, ?, ?, NOW(), DATE_ADD(NOW(), INTERVAL ? DAY), 'TRASHED')`,
                    [
                        meta.key,
                        meta.label,
                        String(id),
                        recordName,
                        target.status || "New",
                        meta.tableName,
                        JSON.stringify({ row: target }),
                        reason || null,
                        actor?.id ?? null,
                        actor?.name || null,
                        actor?.role || null,
                        TRASH_RETENTION_DAYS,
                    ]
                );

                await logAudit(conn, {
                    trashId: insertRes.insertId,
                    action: "SOFT_DELETE",
                    moduleKey: meta.key,
                    originalId: String(id),
                    recordName,
                    actor,
                    result: "SUCCESS",
                    details: reason ? `Reason: ${reason}` : "Moved to Trash Bin (15-day retention)",
                });

                return { trashId: insertRes.insertId, originalId: String(id), recordName };
            }

            const [rows] = await conn.execute(
                `SELECT * FROM \`${meta.tableName}\` WHERE \`${meta.idColumn}\` = ? LIMIT 1 FOR UPDATE`,
                [id]
            );
            if (!rows || rows.length === 0) return null;
            const row = rows[0];

            const relations = {};
            const extraPayload = {};

            if (meta.key === "properties") {
                const [floorPlans] = await conn.execute(
                    "SELECT * FROM floor_plans WHERE property_id = ?",
                    [row.id]
                );
                if (floorPlans && floorPlans.length > 0) {
                    extraPayload.floorPlans = floorPlans;
                    relations.floorPlansCount = floorPlans.length;
                }
                if (row.developer) relations.developer = row.developer;
                if (row.locality || row.location) relations.location = row.locality || row.location;
            } else if (meta.key === "developers") {
                const [linkedProps] = await conn.execute(
                    "SELECT COUNT(*) AS cnt FROM properties WHERE LOWER(TRIM(developer)) = LOWER(TRIM(?))",
                    [row.name || ""]
                );
                relations.activePropertiesCount = Number(linkedProps?.[0]?.cnt || 0);
            } else if (meta.key === "locations") {
                const targetLoc = row.search_location || row.name || "";
                const [linkedProps] = await conn.execute(
                    "SELECT COUNT(*) AS cnt FROM properties WHERE LOWER(CONCAT_WS(' ', locality, location)) LIKE LOWER(?)",
                    [`%${targetLoc}%`]
                );
                relations.activePropertiesCount = Number(linkedProps?.[0]?.cnt || 0);
            }

            const recordName = extractRecordName(row, meta);
            const recordSlug = meta.slugColumn && row[meta.slugColumn] ? String(row[meta.slugColumn]) : null;
            const pubStatus = extractPublicationStatus(row, meta);

            const [insertRes] = await conn.execute(
                `INSERT INTO trash_bin (
                    module_key, module_label, original_id, record_name, record_slug,
                    publication_status, table_name, payload_json, relations_json,
                    delete_reason, deleted_by_id, deleted_by_name, deleted_by_role,
                    deleted_at, purge_at, status
                ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), DATE_ADD(NOW(), INTERVAL ? DAY), 'TRASHED')`,
                [
                    meta.key,
                    meta.label,
                    String(row[meta.idColumn]),
                    recordName,
                    recordSlug,
                    pubStatus,
                    meta.tableName,
                    JSON.stringify({ row, ...extraPayload }),
                    Object.keys(relations).length > 0 ? JSON.stringify(relations) : null,
                    reason || null,
                    actor?.id ?? null,
                    actor?.name || null,
                    actor?.role || null,
                    TRASH_RETENTION_DAYS,
                ]
            );

            if (meta.key === "properties") {
                await conn.execute("DELETE FROM floor_plans WHERE property_id = ?", [row.id]);
            }

            if (meta.key === "media") {
                await conn.execute("UPDATE media SET deleted_at = NOW() WHERE id = ?", [row.id]);
            } else {
                await conn.execute(`DELETE FROM \`${meta.tableName}\` WHERE \`${meta.idColumn}\` = ?`, [row[meta.idColumn]]);
            }

            await logAudit(conn, {
                trashId: insertRes.insertId,
                action: "SOFT_DELETE",
                moduleKey: meta.key,
                originalId: String(row[meta.idColumn]),
                recordName,
                actor,
                result: "SUCCESS",
                details: relations.activePropertiesCount
                    ? `Moved to Trash Bin (${relations.activePropertiesCount} active properties reference this record)`
                    : (reason ? `Reason: ${reason}` : "Moved to Trash Bin (15-day retention)"),
            });

            return {
                trashId: insertRes.insertId,
                originalId: String(row[meta.idColumn]),
                recordName,
                relations,
            };
        });

        if (result) {
            cache.invalidate();
            const actorLabel = actor?.email || actor?.name || "admin_delete";
            if (meta.key === "leads") {
                PropertyLeadsSheetsService.deleteLeadFromSheet(result.originalId, { actor: actorLabel }).catch(() => {});
            } else if (meta.key === "career_applications") {
                GoogleSheetsSyncService.deleteApplicationFromSheet(result.originalId, { actor: actorLabel }).catch(() => {});
            }
        }
        return result;
    },

    async getSummary() {
        const [totalsRows] = await Promise.all([
            query(`
                SELECT
                    COUNT(*) AS totalTrashed,
                    SUM(CASE WHEN purge_at <= DATE_ADD(NOW(), INTERVAL 3 DAY) THEN 1 ELSE 0 END) AS expiringSoon
                FROM trash_bin
                WHERE status = 'TRASHED'
            `),
        ]);
        const moduleRows = await query(`
            SELECT module_key AS moduleKey, module_label AS moduleLabel, COUNT(*) AS count
            FROM trash_bin
            WHERE status = 'TRASHED'
            GROUP BY module_key, module_label
            ORDER BY count DESC, module_label ASC
        `);

        return {
            totalTrashed: Number(totalsRows?.[0]?.totalTrashed || 0),
            expiringSoon: Number(totalsRows?.[0]?.expiringSoon || 0),
            byModule: (moduleRows || []).map((r) => ({
                moduleKey: r.moduleKey,
                moduleLabel: r.moduleLabel,
                count: Number(r.count || 0),
            })),
        };
    },

    async list({
        moduleKey = "all",
        search = "",
        deletedBy = "",
        dateFrom = "",
        dateTo = "",
        sortBy = "deleted_at",
        sortDir = "DESC",
        page = 1,
        limit = 20,
    } = {}) {
        const where = ["status = 'TRASHED'"];
        const params = [];

        if (moduleKey && moduleKey !== "all") {
            where.push("module_key = ?");
            params.push(moduleKey);
        }
        if (search && search.trim()) {
            const like = `%${search.trim()}%`;
            where.push("(record_name LIKE ? OR original_id LIKE ? OR module_label LIKE ? OR deleted_by_name LIKE ?)");
            params.push(like, like, like, like);
        }
        if (deletedBy && deletedBy.trim()) {
            where.push("(deleted_by_name = ? OR deleted_by_id = ?)");
            params.push(deletedBy.trim(), deletedBy.trim());
        }
        if (dateFrom) {
            where.push("deleted_at >= ?");
            params.push(`${dateFrom} 00:00:00`);
        }
        if (dateTo) {
            where.push("deleted_at <= ?");
            params.push(`${dateTo} 23:59:59`);
        }

        const allowedSort = {
            deleted_at: "deleted_at",
            purge_at: "purge_at",
            record_name: "record_name",
            module_label: "module_label",
        };
        const orderCol = allowedSort[sortBy] || "deleted_at";
        const dir = String(sortDir).toUpperCase() === "ASC" ? "ASC" : "DESC";

        const safeLimit = Math.min(100, Math.max(1, Number(limit) || 20));
        const safePage = Math.max(1, Number(page) || 1);
        const offset = (safePage - 1) * safeLimit;

        const whereSql = where.join(" AND ");
        const [countRows, rows, summary, actorRows] = await Promise.all([
            query(`SELECT COUNT(*) AS total FROM trash_bin WHERE ${whereSql}`, params),
            query(
                `SELECT * FROM trash_bin WHERE ${whereSql} ORDER BY ${orderCol} ${dir} LIMIT ${safeLimit} OFFSET ${offset}`,
                params
            ),
            this.getSummary(),
            query("SELECT DISTINCT deleted_by_name AS name FROM trash_bin WHERE status = 'TRASHED' AND deleted_by_name IS NOT NULL ORDER BY deleted_by_name ASC"),
        ]);

        const total = Number(countRows?.[0]?.total || 0);
        return {
            items: (rows || []).map(formatTrashRow),
            total,
            page: safePage,
            limit: safeLimit,
            totalPages: Math.max(1, Math.ceil(total / safeLimit)),
            summary,
            deletedByUsers: (actorRows || []).map((r) => r.name).filter(Boolean),
        };
    },

    async getById(id) {
        const rows = await query("SELECT * FROM trash_bin WHERE id = ? LIMIT 1", [id]);
        return rows && rows.length > 0 ? formatTrashRow(rows[0]) : null;
    },

    async restore(trashId, { actor = null } = {}) {
        const restored = await withTransaction(async (conn) => {
            const [rows] = await conn.execute(
                "SELECT * FROM trash_bin WHERE id = ? AND status = 'TRASHED' LIMIT 1 FOR UPDATE",
                [trashId]
            );
            if (!rows || rows.length === 0) {
                throw Object.assign(new Error("Trash record not found or already processed"), { statusCode: 404 });
            }
            const trashRow = rows[0];
            const meta = getModuleMeta(trashRow.module_key, trashRow.table_name);
            const parsed = typeof trashRow.payload_json === "string"
                ? JSON.parse(trashRow.payload_json)
                : trashRow.payload_json;
            const originalRow = parsed?.row || parsed;

            if (trashRow.table_name === "settings:career_applications") {
                const [settingsRows] = await conn.execute(
                    "SELECT section_data FROM settings WHERE section_key = 'career_applications' LIMIT 1 FOR UPDATE"
                );
                const list = settingsRows?.[0]?.section_data
                    ? (typeof settingsRows[0].section_data === "string" ? JSON.parse(settingsRows[0].section_data) : settingsRows[0].section_data)
                    : [];
                const duplicate = Array.isArray(list) && list.some((a) => String(a.id) === String(trashRow.original_id));
                if (duplicate) {
                    await logAudit(conn, {
                        trashId: trashRow.id,
                        action: "RESTORE_FAILED",
                        moduleKey: trashRow.module_key,
                        originalId: trashRow.original_id,
                        recordName: trashRow.record_name,
                        actor,
                        result: "CONFLICT",
                        details: `Active record with ID ${trashRow.original_id} already exists`,
                    });
                    throw Object.assign(new Error(`Conflict: Active record with ID ${trashRow.original_id} already exists`), { statusCode: 409 });
                }
                const updatedList = [originalRow, ...(Array.isArray(list) ? list : [])];
                await conn.execute(
                    `INSERT INTO settings (section_key, section_data)
                     VALUES ('career_applications', ?)
                     ON DUPLICATE KEY UPDATE section_data = VALUES(section_data), updated_at = CURRENT_TIMESTAMP`,
                    [JSON.stringify(updatedList)]
                );
            } else if (trashRow.module_key === "media") {
                if (originalRow?.storage_path) {
                    const restoredFile = restoreStoredFileFromTrash(originalRow.storage_path, trashRow.original_id);
                    const expectedPath = path.resolve(MEDIA_STORAGE_DIR, originalRow.storage_path);
                    if (!restoredFile && !fs.existsSync(expectedPath)) {
                        await logAudit(conn, {
                            trashId: trashRow.id,
                            action: "RESTORE_FAILED",
                            moduleKey: trashRow.module_key,
                            originalId: trashRow.original_id,
                            recordName: trashRow.record_name,
                            actor,
                            result: "FAILED",
                            details: "Stored media file missing from recovery folder",
                        });
                        throw Object.assign(new Error("Stored media file could not be found in recovery trash"), { statusCode: 404 });
                    }
                }
                await conn.execute("UPDATE media SET deleted_at = NULL WHERE id = ?", [trashRow.original_id]);
            } else {
                // Check ID conflict
                const [existingById] = await conn.execute(
                    `SELECT \`${meta.idColumn}\` FROM \`${trashRow.table_name}\` WHERE \`${meta.idColumn}\` = ? LIMIT 1`,
                    [originalRow[meta.idColumn]]
                );
                if (existingById && existingById.length > 0) {
                    await logAudit(conn, {
                        trashId: trashRow.id,
                        action: "RESTORE_FAILED",
                        moduleKey: trashRow.module_key,
                        originalId: trashRow.original_id,
                        recordName: trashRow.record_name,
                        actor,
                        result: "CONFLICT",
                        details: `Active record with ID ${trashRow.original_id} already exists`,
                    });
                    throw Object.assign(new Error(`Restore blocked: Active record with ID ${trashRow.original_id} already exists`), { statusCode: 409 });
                }

                // Check Slug conflict
                if (meta.slugColumn && originalRow[meta.slugColumn]) {
                    const [existingBySlug] = await conn.execute(
                        `SELECT \`${meta.idColumn}\` FROM \`${trashRow.table_name}\` WHERE \`${meta.slugColumn}\` = ? LIMIT 1`,
                        [originalRow[meta.slugColumn]]
                    );
                    if (existingBySlug && existingBySlug.length > 0) {
                        await logAudit(conn, {
                            trashId: trashRow.id,
                            action: "RESTORE_FAILED",
                            moduleKey: trashRow.module_key,
                            originalId: trashRow.original_id,
                            recordName: trashRow.record_name,
                            actor,
                            result: "CONFLICT",
                            details: `Active record with slug "${originalRow[meta.slugColumn]}" already exists`,
                        });
                        throw Object.assign(
                            new Error(`Restore blocked: Slug "${originalRow[meta.slugColumn]}" is already used by an active record`),
                            { statusCode: 409 }
                        );
                    }
                }

                const columns = Object.keys(originalRow);
                const placeholders = columns.map(() => "?").join(", ");
                const colSql = columns.map((c) => `\`${c}\``).join(", ");
                const values = columns.map((c) => normalizeValueForMysqlInsert(originalRow[c]));
                await conn.execute(
                    `INSERT INTO \`${trashRow.table_name}\` (${colSql}) VALUES (${placeholders})`,
                    values
                );

                // Restore child floor plans if restoring a property
                if (trashRow.module_key === "properties" && Array.isArray(parsed?.floorPlans) && parsed.floorPlans.length > 0) {
                    for (const fp of parsed.floorPlans) {
                        const fpCols = Object.keys(fp);
                        const fpPlaceholders = fpCols.map(() => "?").join(", ");
                        await conn.execute(
                            `INSERT INTO floor_plans (${fpCols.map((c) => `\`${c}\``).join(", ")}) VALUES (${fpPlaceholders})`,
                            fpCols.map((c) => normalizeValueForMysqlInsert(fp[c]))
                        );
                    }
                }
            }

            await conn.execute(
                "UPDATE trash_bin SET status = 'RESTORED', restored_at = NOW() WHERE id = ?",
                [trashRow.id]
            );

            await logAudit(conn, {
                trashId: trashRow.id,
                action: "RESTORE",
                moduleKey: trashRow.module_key,
                originalId: trashRow.original_id,
                recordName: trashRow.record_name,
                actor,
                result: "SUCCESS",
                details: "Restored record with original ID and metadata",
            });

            return formatTrashRow({ ...trashRow, status: "RESTORED" });
        });

        cache.invalidate();
        if (restored?.moduleKey === "leads" && restored?.payload?.row) {
            PropertyLeadsSheetsService.enqueueLeadSync({
                ...restored.payload.row,
                id: String(restored.originalId),
            }).catch(() => {});
        } else if (restored?.moduleKey === "career_applications" && restored?.payload?.row) {
            GoogleSheetsSyncService.enqueueApplicationSync({
                ...restored.payload.row,
                id: restored.originalId,
            }).catch(() => {});
        }
        return restored;
    },

    async bulkRestore(ids = [], { actor = null } = {}) {
        const results = { restored: [], failed: [] };
        for (const id of ids) {
            try {
                const item = await this.restore(id, { actor });
                results.restored.push(item.id);
            } catch (err) {
                results.failed.push({ id, reason: err.message });
            }
        }
        await logAudit(null, {
            action: "BULK_RESTORE",
            moduleKey: "bulk",
            actor,
            result: results.failed.length === 0 ? "SUCCESS" : "PARTIAL",
            details: `Restored ${results.restored.length} record(s); failed ${results.failed.length}`,
        });
        return results;
    },

    async restoreSection(moduleKey, { actor = null } = {}) {
        const rows = await query(
            "SELECT id FROM trash_bin WHERE status = 'TRASHED' AND module_key = ?",
            [moduleKey]
        );
        const ids = (rows || []).map((r) => r.id);
        return this.bulkRestore(ids, { actor });
    },

    async permanentDelete(trashId, { actor = null, isAutoPurge = false } = {}) {
        const purged = await withTransaction(async (conn) => {
            const [rows] = await conn.execute(
                "SELECT * FROM trash_bin WHERE id = ? AND status = 'TRASHED' LIMIT 1 FOR UPDATE",
                [trashId]
            );
            if (!rows || rows.length === 0) return null;
            const trashRow = rows[0];
            const parsed = typeof trashRow.payload_json === "string"
                ? JSON.parse(trashRow.payload_json)
                : trashRow.payload_json;
            const originalRow = parsed?.row || parsed;

            if (trashRow.module_key === "media") {
                const storagePath = originalRow?.storage_path;
                const stillReferenced = await isMediaPathStillReferenced(conn, storagePath, trashRow.id);
                if (!stillReferenced) {
                    if (storagePath) safeUnlinkStoredFile(storagePath);
                    deleteTrashedFile(trashRow.original_id);
                }
                await conn.execute("DELETE FROM media WHERE id = ?", [trashRow.original_id]);
            }

            // Strip PII from payload_json upon permanent deletion
            await conn.execute(
                "UPDATE trash_bin SET status = 'PURGED', purged_at = NOW(), payload_json = '{}', relations_json = NULL WHERE id = ?",
                [trashRow.id]
            );

            await logAudit(conn, {
                trashId: trashRow.id,
                action: isAutoPurge ? "AUTO_PURGE" : "PERMANENT_DELETE",
                moduleKey: trashRow.module_key,
                originalId: trashRow.original_id,
                recordName: trashRow.module_key === "leads" || trashRow.module_key === "career_applications"
                    ? `${trashRow.module_label} #${trashRow.original_id}`
                    : trashRow.record_name,
                actor,
                result: "SUCCESS",
                details: isAutoPurge ? "15-day retention expired; permanently purged" : "Manually permanently deleted by Super Admin",
            });

            return { id: trashRow.id, moduleKey: trashRow.module_key, originalId: trashRow.original_id };
        });

        if (purged) cache.invalidate();
        return purged;
    },

    async bulkPermanentDelete(ids = [], { actor = null } = {}) {
        const deleted = [];
        for (const id of ids) {
            const res = await this.permanentDelete(id, { actor });
            if (res) deleted.push(res.id);
        }
        await logAudit(null, {
            action: "BULK_PERMANENT_DELETE",
            moduleKey: "bulk",
            actor,
            result: "SUCCESS",
            details: `Permanently deleted ${deleted.length} record(s)`,
        });
        return { deletedCount: deleted.length, deletedIds: deleted };
    },

    async emptyTrash({ actor = null, moduleKey = null } = {}) {
        const sql = moduleKey && moduleKey !== "all"
            ? "SELECT id FROM trash_bin WHERE status = 'TRASHED' AND module_key = ?"
            : "SELECT id FROM trash_bin WHERE status = 'TRASHED'";
        const rows = await query(sql, moduleKey && moduleKey !== "all" ? [moduleKey] : []);
        const ids = (rows || []).map((r) => r.id);
        let count = 0;
        for (const id of ids) {
            const res = await this.permanentDelete(id, { actor });
            if (res) count += 1;
        }
        await logAudit(null, {
            action: "EMPTY_TRASH",
            moduleKey: moduleKey && moduleKey !== "all" ? moduleKey : "all",
            actor,
            result: "SUCCESS",
            details: `Emptied trash (${count} record(s) permanently purged)`,
        });
        return { purgedCount: count };
    },

    async purgeExpired({ batchSize = 50 } = {}) {
        const safeBatch = Math.min(200, Math.max(1, Number(batchSize) || 50));
        const rows = await query(
            `SELECT id FROM trash_bin WHERE status = 'TRASHED' AND purge_at <= NOW() ORDER BY purge_at ASC LIMIT ${safeBatch}`
        );
        let purgedCount = 0;
        for (const row of rows || []) {
            try {
                const res = await this.permanentDelete(row.id, { actor: null, isAutoPurge: true });
                if (res) purgedCount += 1;
            } catch (err) {
                await logAudit(null, {
                    trashId: row.id,
                    action: "AUTO_PURGE",
                    moduleKey: "system",
                    actor: null,
                    result: "FAILED",
                    details: err.message,
                }).catch(() => {});
            }
        }
        return { purgedCount };
    },

    async listAuditLogs({ page = 1, limit = 30, action = "", moduleKey = "" } = {}) {
        const where = ["1=1"];
        const params = [];
        if (action) {
            where.push("action = ?");
            params.push(action);
        }
        if (moduleKey && moduleKey !== "all") {
            where.push("module_key = ?");
            params.push(moduleKey);
        }
        const safeLimit = Math.min(100, Math.max(1, Number(limit) || 30));
        const safePage = Math.max(1, Number(page) || 1);
        const offset = (safePage - 1) * safeLimit;
        const whereSql = where.join(" AND ");

        const [countRows, rows] = await Promise.all([
            query(`SELECT COUNT(*) AS total FROM trash_audit_logs WHERE ${whereSql}`, params),
            query(
                `SELECT * FROM trash_audit_logs WHERE ${whereSql} ORDER BY created_at DESC, id DESC LIMIT ${safeLimit} OFFSET ${offset}`,
                params
            ),
        ]);
        const total = Number(countRows?.[0]?.total || 0);
        return {
            items: (rows || []).map((r) => ({
                id: r.id,
                trashId: r.trash_id,
                action: r.action,
                moduleKey: r.module_key,
                originalId: r.original_id,
                recordName: r.record_name,
                actorId: r.actor_id,
                actorName: r.actor_name,
                actorRole: r.actor_role,
                result: r.result,
                details: r.details,
                createdAt: r.created_at,
            })),
            total,
            page: safePage,
            limit: safeLimit,
            totalPages: Math.max(1, Math.ceil(total / safeLimit)),
        };
    },
};
