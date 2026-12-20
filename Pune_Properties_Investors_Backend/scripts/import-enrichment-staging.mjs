/**
 * Safe Staging Import Utility for PPI Property Enrichment Review Data
 *
 * Strictly writes ONLY to `staging_*` tables with `REVIEW_ONLY_DO_NOT_PUBLISH` /
 * `BLOCKED_PENDING_PRIMARY_SOURCE_REVIEW`.
 * NEVER modifies live `properties`, `floor_plans`, `media`, SEO, prices, slugs, or IDs.
 *
 * Usage:
 *   node scripts/import-enrichment-staging.mjs --dry-run
 *   node scripts/import-enrichment-staging.mjs --apply
 *
 * Optional flags:
 *   --review-json=<path>
 *   --dev-json=<path>
 *   --report=<path>
 */
import crypto from "crypto";
import fs from "fs";
import path from "path";
import { query } from "../src/config/db.js";

const SQM_TO_SQFT = 10.7639104167;

const args = Object.fromEntries(
    process.argv.slice(2).map((a) => {
        if (!a.startsWith("--")) return [a, true];
        const idx = a.indexOf("=");
        if (idx === -1) return [a.slice(2), true];
        return [a.slice(2, idx), a.slice(idx + 1)];
    })
);

const IS_APPLY = Boolean(args.apply);
const REVIEW_JSON =
    args["review-json"] ||
    "C:/Users/tanma/.gemini/antigravity/brain/824e3e4f-9973-4c68-9ad9-77c34428e6ca/scratch/PPI_Property_Data_215_Review.json";
const DEV_JSON =
    args["dev-json"] ||
    "C:/Users/tanma/.gemini/antigravity/brain/824e3e4f-9973-4c68-9ad9-77c34428e6ca/scratch/PPI_Developer_Evidence_39.json";
const REPORT_PATH =
    args.report || path.resolve(process.cwd(), "scripts", "enrichment-validation-report.json");

function toNullNum(val) {
    if (val === null || val === undefined || val === "") return null;
    const n = Number(val);
    return Number.isFinite(n) ? n : null;
}

function toNullStr(val) {
    if (val === null || val === undefined) return null;
    const s = String(val).trim();
    return s === "" ? null : s;
}

function sha256(str) {
    return crypto.createHash("sha256").update(str).digest("hex");
}

function isCommercialType(type) {
    const t = String(type || "").toLowerCase();
    return t.includes("commercial") || t.includes("office") || t.includes("shop") || t.includes("showroom");
}

async function applyMigrationIfNeeded() {
    const sqlPath = path.resolve(process.cwd(), "migrations", "008_create_enrichment_staging_tables.sql");
    const sql = fs.readFileSync(sqlPath, "utf8");
    const statements = sql
        .split(/;\s*\r?\n/)
        .map((s) => s.replace(/^--.*$/gm, "").trim())
        .filter(Boolean);
    for (const stmt of statements) {
        await query(stmt);
    }
}

async function main() {
    console.log(`\n=== PPI Property Enrichment Staging Import (${IS_APPLY ? "APPLY MODE" : "DRY RUN"}) ===\n`);

    if (!fs.existsSync(REVIEW_JSON)) {
        throw new Error(`Review JSON not found: ${REVIEW_JSON}`);
    }
    const reviewData = JSON.parse(fs.readFileSync(REVIEW_JSON, "utf8"));
    const devData = fs.existsSync(DEV_JSON) ? JSON.parse(fs.readFileSync(DEV_JSON, "utf8")) : { properties: [] };

    const devById = new Map();
    for (const item of devData.properties || []) {
        devById.set(String(item.property_id), item);
    }

    // Load canonical live property IDs (read-only!)
    const liveRows = await query("SELECT id, title, locality, property_type FROM properties");
    const liveIds = new Map(liveRows.map((r) => [String(r.id), r]));

    const report = {
        mode: IS_APPLY ? "APPLY" : "DRY_RUN",
        timestamp: new Date().toISOString(),
        source_schema_version: reviewData.schema_version || null,
        total_review_records: (reviewData.properties || []).length,
        developer_evidence_records: (devData.properties || []).length,
        matched_live_ids: 0,
        unmatched_ids: [],
        duplicate_property_ids_in_source: [],
        registrations_staged: 0,
        towers_staged: 0,
        exact_variants_staged: 0,
        evidence_rows_staged: 0,
        deduplicated_variants_skipped: 0,
        conflicts_flagged: [],
        missing_primary_fields: 0,
        failed_rows: [],
    };

    const seenPropIds = new Set();
    const seenVariantHashes = new Set();
    const stagedEnrichment = [];
    const stagedReras = [];
    const stagedTowers = [];
    const stagedVariants = [];
    const stagedEvidence = [];

    for (const prop of reviewData.properties || []) {
        const propertyId = String(prop.property_id);
        if (seenPropIds.has(propertyId)) {
            report.duplicate_property_ids_in_source.push(propertyId);
            continue;
        }
        seenPropIds.add(propertyId);

        const live = liveIds.get(propertyId);
        const matchedLive = Boolean(live);
        if (matchedLive) report.matched_live_ids += 1;
        else report.unmatched_ids.push({ property_id: propertyId, property_name: prop.property_name });

        const isCommercial = isCommercialType(prop.property_type_from_input || live?.property_type);
        const devRecord = devById.get(propertyId);
        const allDevEvidence = [
            ...(Array.isArray(prop.developer_published_evidence) ? prop.developer_published_evidence : []),
            ...(devRecord && Array.isArray(devRecord.developer_published_evidence) ? devRecord.developer_published_evidence : []),
        ];

        // Deduplicate identical developer evidence entries by source_url + field_values JSON
        const uniqueDevEv = [];
        const seenEvKey = new Set();
        for (const ev of allDevEvidence) {
            const k = `${ev.source_url}|${JSON.stringify(ev.field_values || {})}`;
            if (!seenEvKey.has(k)) {
                seenEvKey.add(k);
                uniqueDevEv.push(ev);
            }
        }

        // Extract nullable developer-marketed overview numbers ONLY where explicitly provided
        let marketedLandAcres = null;
        let totalPlannedTowers = null;
        let totalResidences = null;
        let totalVillas = null;

        for (const ev of uniqueDevEv) {
            const fv = ev.field_values || {};
            if (marketedLandAcres === null) {
                marketedLandAcres = toNullNum(fv.developer_project_land_acres ?? fv.developer_project_extent_acres ?? fv.developer_project_extent_approx_acres);
            }
            if (totalPlannedTowers === null) {
                totalPlannedTowers = toNullNum(fv.developer_tower_count ?? fv.developer_planned_tower_count);
            }
            if (totalResidences === null) {
                totalResidences = toNullNum(fv.developer_total_residences ?? fv.developer_total_apartments);
            }
            if (totalVillas === null) {
                totalVillas = toNullNum(fv.developer_total_villas);
            }

            // Record every developer-published field assertion in evidence table
            for (const [fieldName, fieldValue] of Object.entries(fv)) {
                stagedEvidence.push({
                    property_id: propertyId,
                    source_url: String(ev.source_url || ""),
                    source_category: ev.source_kind || "DEVELOPER_OFFICIAL_WEB_PAGE",
                    checked_date: toNullStr(ev.checked_date),
                    field_name: fieldName,
                    field_value: JSON.stringify(fieldValue),
                    source_subsection: ev.source_url?.includes("#") ? ev.source_url.split("#")[1] : null,
                    notes: toNullStr(ev.notes),
                    approval_status: "REVIEW_ONLY_DO_NOT_PUBLISH",
                });
            }

            // Stage explicit developer-published exact unit variants ONLY (never ranges!)
            if (Array.isArray(fv.developer_exact_unit_variants)) {
                for (const v of fv.developer_exact_unit_variants) {
                    const sqm = toNullNum(v.carpet_area_sqm);
                    let sqft = toNullNum(v.carpet_area_sqft);
                    let sqftConverted = Boolean(v.sqft_is_converted);
                    if (sqft === null && sqm !== null) {
                        sqft = Number((sqm * SQM_TO_SQFT).toFixed(2));
                        sqftConverted = true;
                    }
                    const configLabel = isCommercial ? null : toNullStr(v.configuration);
                    const variantName = toNullStr(v.variant_name);
                    const blockLabel = toNullStr(v.block);
                    const dedupHash = sha256(
                        [propertyId, "DEV", blockLabel || "", variantName || "", configLabel || "", sqm ?? "", sqft ?? ""].join("|")
                    );
                    if (seenVariantHashes.has(dedupHash)) {
                        report.deduplicated_variants_skipped += 1;
                        continue;
                    }
                    seenVariantHashes.add(dedupHash);
                    stagedVariants.push({
                        property_id: propertyId,
                        rera_number: Array.isArray(fv.rera_numbers_as_listed) && fv.rera_numbers_as_listed.length === 1
                            ? fv.rera_numbers_as_listed[0]
                            : null,
                        block_label: blockLabel,
                        configuration_label: configLabel,
                        source_unit_type: toNullStr(v.configuration),
                        variant_name: variantName,
                        variant_reference: toNullStr(v.variant_reference),
                        carpet_area_sqm: sqm,
                        carpet_area_sqft: sqft,
                        sqft_is_converted: sqftConverted ? 1 : 0,
                        balcony_area_sqft: toNullNum(v.balcony_sqft),
                        open_balcony_sqft: toNullNum(v.open_balcony_sqft),
                        dry_balcony_sqft: toNullNum(v.dry_balcony_sqft),
                        deck_area_sqft: toNullNum(v.deck_sqft),
                        terrace_area_sqft: toNullNum(v.terrace_sqft),
                        garden_area_sqft: toNullNum(v.garden_sqft),
                        plot_area_sqft: toNullNum(v.plot_sqft),
                        gross_usable_area_sqft: toNullNum(v.gross_usable_area_sqft),
                        combined_area_sqft: toNullNum(v.combined_area_sqft),
                        area_basis: v.area_basis || "CARPET_AREA_AS_EXPLICITLY_LABELLED_BY_DEVELOPER",
                        floor_plan_image_ref: null,
                        source_kind: ev.source_kind || "DEVELOPER_OFFICIAL_WEB_PAGE",
                        source_url: toNullStr(ev.source_url),
                        verification_status: "REVIEW_ONLY_DO_NOT_PUBLISH",
                        dedup_hash: dedupHash,
                    });
                }
            }

            // Stage developer-listed RERA phase numbers as unverified review candidates
            if (Array.isArray(fv.rera_numbers_as_listed)) {
                for (const reraNo of fv.rera_numbers_as_listed) {
                    if (!reraNo) continue;
                    stagedReras.push({
                        property_id: propertyId,
                        rera_number: String(reraNo).trim(),
                        registered_project_name: null,
                        registration_type: null,
                        registered_location: null,
                        survey_number: null,
                        registered_land_area_sqm: null,
                        converted_land_area_acres: null,
                        registered_buildings_count: null,
                        original_completion_reported: null,
                        revised_completion_reported: null,
                        source_kind: ev.source_kind || "DEVELOPER_OFFICIAL_WEB_PAGE",
                        source_url: toNullStr(ev.source_url),
                        coverage_note: "DEVELOPER_LISTED_RERA_REFERENCE",
                        verification_status: "REVIEW_ONLY_DO_NOT_PUBLISH",
                        source_capture_date: toNullStr(ev.checked_date),
                    });
                }
            }
        }

        // Secondary MahaRERA phase candidates
        for (const phase of prop.secondary_rera_phase_candidates || []) {
            const reraNo = toNullStr(phase.rera_number);
            if (!reraNo) continue;
            const landSqm = toNullNum(phase.registered_plot_area_sqm);
            const landAcres = toNullNum(phase.registered_plot_area_acres) ?? (landSqm ? Number((landSqm / 4046.8564224).toFixed(4)) : null);

            stagedReras.push({
                property_id: propertyId,
                rera_number: reraNo,
                registered_project_name: toNullStr(phase.registered_project_name),
                registration_type: toNullStr(phase.registration_type),
                registered_location: toNullStr(phase.registered_village),
                survey_number: toNullStr(phase.survey_number),
                registered_land_area_sqm: landSqm,
                converted_land_area_acres: landAcres,
                registered_buildings_count: toNullNum(phase.registered_buildings_count),
                original_completion_reported: toNullStr(phase.original_completion_reported),
                revised_completion_reported: toNullStr(phase.revised_completion_reported),
                source_kind: phase.source_kind || "SECONDARY_MAHARERA_MIRROR",
                source_url: toNullStr(phase.source_url),
                coverage_note: toNullStr(phase.coverage),
                verification_status: "BLOCKED_PENDING_PRIMARY_SOURCE_REVIEW",
                source_capture_date: toNullStr(phase.source_capture_date),
            });

            // Buildings / towers under this phase
            for (const b of phase.buildings || []) {
                const towerName = toNullStr(b.building_name) || toNullStr(b.wing_name);
                if (!towerName) continue;
                stagedTowers.push({
                    property_id: propertyId,
                    rera_number: reraNo,
                    tower_name: towerName,
                    wing_name: toNullStr(b.wing_name),
                    sanctioned_floor_count: toNullNum(b.total_floors_reported),
                    habitable_floors: toNullNum(b.habitable_floors_reported),
                    podium_levels: toNullNum(b.podium_levels_reported),
                    parking_levels: toNullNum(b.parking_levels_reported),
                    basement_levels: toNullNum(b.basement_levels_reported),
                    open_parking_spaces: toNullNum(b.open_parking_spaces_reported),
                    closed_parking_spaces: toNullNum(b.closed_parking_spaces_reported),
                    total_apartments: toNullNum(b.sanctioned_apartments_reported),
                    commencement_certificate: toNullStr(b.commencement_certificate_as_reported),
                    source_kind: phase.source_kind || "SECONDARY_MAHARERA_MIRROR",
                    source_url: toNullStr(phase.source_url),
                    verification_status: "BLOCKED_PENDING_PRIMARY_SOURCE_REVIEW",
                });
            }

            // Explicit exact unit variants under this phase
            for (const v of phase.unit_variants || []) {
                const sqm = toNullNum(v.carpet_area_sqm);
                if (sqm === null && toNullNum(v.carpet_area_sqft) === null) continue;
                const sqft = toNullNum(v.carpet_area_sqft) ?? (sqm !== null ? Number((sqm * SQM_TO_SQFT).toFixed(2)) : null);
                const sqftConverted = toNullNum(v.carpet_area_sqft) === null && sqm !== null;
                const configLabel = isCommercial ? null : toNullStr(v.configuration);
                const dedupHash = sha256(
                    [propertyId, reraNo, "", "", configLabel || "", toNullStr(v.source_unit_type) || "", sqm ?? "", sqft ?? ""].join("|")
                );
                if (seenVariantHashes.has(dedupHash)) {
                    report.deduplicated_variants_skipped += 1;
                    continue;
                }
                seenVariantHashes.add(dedupHash);
                stagedVariants.push({
                    property_id: propertyId,
                    rera_number: reraNo,
                    block_label: null,
                    configuration_label: configLabel,
                    source_unit_type: toNullStr(v.source_unit_type),
                    variant_name: null,
                    variant_reference: null,
                    carpet_area_sqm: sqm,
                    carpet_area_sqft: sqft,
                    sqft_is_converted: sqftConverted ? 1 : 0,
                    balcony_area_sqft: null,
                    open_balcony_sqft: null,
                    dry_balcony_sqft: null,
                    deck_area_sqft: null,
                    terrace_area_sqft: null,
                    garden_area_sqft: null,
                    plot_area_sqft: null,
                    gross_usable_area_sqft: null,
                    combined_area_sqft: null,
                    area_basis: v.area_basis || "RERA_CARPET_REPORTED_BY_SECONDARY",
                    floor_plan_image_ref: null,
                    source_kind: phase.source_kind || "SECONDARY_MAHARERA_MIRROR",
                    source_url: toNullStr(phase.source_url),
                    verification_status: "BLOCKED_PENDING_PRIMARY_SOURCE_REVIEW",
                    dedup_hash: dedupHash,
                });
            }
        }

        // Supplemental PDF unit schedules (e.g., third-party-hosted developer brochures)
        for (const sched of prop.supplemental_unit_schedule_candidates || []) {
            const reraNo = toNullStr(sched.rera_number);
            for (const v of sched.unit_variants || []) {
                const sqm = toNullNum(v.carpet_area_sqm);
                if (sqm === null && toNullNum(v.carpet_area_sqft) === null) continue;
                const sqft = toNullNum(v.carpet_area_sqft) ?? (sqm !== null ? Number((sqm * SQM_TO_SQFT).toFixed(2)) : null);
                const sqftConverted = toNullNum(v.carpet_area_sqft) === null && sqm !== null;
                const configLabel = isCommercial ? null : toNullStr(v.configuration);
                const dedupHash = sha256(
                    [propertyId, reraNo || "SUPP", "", "", configLabel || "", sqm ?? "", sqft ?? ""].join("|")
                );
                if (seenVariantHashes.has(dedupHash)) {
                    report.deduplicated_variants_skipped += 1;
                    continue;
                }
                seenVariantHashes.add(dedupHash);
                stagedVariants.push({
                    property_id: propertyId,
                    rera_number: reraNo,
                    block_label: null,
                    configuration_label: configLabel,
                    source_unit_type: toNullStr(v.configuration),
                    variant_name: null,
                    variant_reference: null,
                    carpet_area_sqm: sqm,
                    carpet_area_sqft: sqft,
                    sqft_is_converted: sqftConverted ? 1 : 0,
                    balcony_area_sqft: null,
                    open_balcony_sqft: null,
                    dry_balcony_sqft: null,
                    deck_area_sqft: null,
                    terrace_area_sqft: null,
                    garden_area_sqft: null,
                    plot_area_sqft: null,
                    gross_usable_area_sqft: null,
                    combined_area_sqft: null,
                    area_basis: "CARPET_AREA_FROM_SUPPLEMENTAL_PDF",
                    floor_plan_image_ref: null,
                    source_kind: sched.source_kind || "DEVELOPER_BRANDED_DOCUMENT_HOSTED_BY_THIRD_PARTY",
                    source_url: toNullStr(sched.source_url),
                    verification_status: "BLOCKED_PENDING_PRIMARY_SOURCE_REVIEW",
                    dedup_hash: dedupHash,
                });
            }
        }

        const issues = Array.from(
            new Set([
                ...(Array.isArray(prop.issues_to_resolve) ? prop.issues_to_resolve : []),
                ...(devRecord && Array.isArray(devRecord.issues_to_resolve) ? devRecord.issues_to_resolve : []),
            ])
        );

        if (issues.some((i) => /conflict|discrepancy|incorrectly|unknown/i.test(i))) {
            report.conflicts_flagged.push({
                property_id: propertyId,
                property_name: prop.property_name,
                issues,
            });
        }
        if (marketedLandAcres === null && totalPlannedTowers === null && (prop.secondary_rera_phase_candidates || []).length === 0) {
            report.missing_primary_fields += 1;
        }

        stagedEnrichment.push({
            property_id: propertyId,
            row_number: toNullNum(prop.row_number),
            property_name: String(prop.property_name || live?.title || propertyId),
            matched_live_property: matchedLive ? 1 : 0,
            developer_from_input: toNullStr(prop.developer_from_input),
            locality_from_input: toNullStr(prop.locality_from_input),
            property_type_from_input: toNullStr(prop.property_type_from_input),
            marketed_land_acres: marketedLandAcres,
            total_planned_towers: totalPlannedTowers,
            total_residences: totalResidences,
            total_villas: totalVillas,
            complete_inventory_verified: 0,
            issues_to_resolve: JSON.stringify(issues),
            publication_status: "REVIEW_ONLY_DO_NOT_PUBLISH",
            source_schema_version: toNullStr(reviewData.schema_version),
        });
    }

    report.registrations_staged = stagedReras.length;
    report.towers_staged = stagedTowers.length;
    report.exact_variants_staged = stagedVariants.length;
    report.evidence_rows_staged = stagedEvidence.length;

    if (IS_APPLY) {
        console.log("Applying migration 008 (staging tables only)...");
        await applyMigrationIfNeeded();

        // Clear staging tables so re-runs are 100% idempotent (NEVER touches live tables!)
        await query("DELETE FROM staging_property_evidence");
        await query("DELETE FROM staging_unit_variants");
        await query("DELETE FROM staging_towers");
        await query("DELETE FROM staging_rera_registrations");
        await query("DELETE FROM staging_property_enrichment");

        for (const r of stagedEnrichment) {
            await query(
                `INSERT INTO staging_property_enrichment (
                    property_id, \`row_number\`, property_name, matched_live_property,
                    developer_from_input, locality_from_input, property_type_from_input,
                    marketed_land_acres, total_planned_towers, total_residences, total_villas,
                    complete_inventory_verified, issues_to_resolve, publication_status, source_schema_version
                 ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                [
                    r.property_id, r.row_number, r.property_name, r.matched_live_property,
                    r.developer_from_input, r.locality_from_input, r.property_type_from_input,
                    r.marketed_land_acres, r.total_planned_towers, r.total_residences, r.total_villas,
                    r.complete_inventory_verified, r.issues_to_resolve, r.publication_status, r.source_schema_version,
                ]
            );
        }

        const phaseIdMap = new Map();
        for (const rr of stagedReras) {
            const res = await query(
                `INSERT INTO staging_rera_registrations (
                    property_id, rera_number, registered_project_name, registration_type,
                    registered_location, survey_number, registered_land_area_sqm, converted_land_area_acres,
                    registered_buildings_count, original_completion_reported, revised_completion_reported,
                    source_kind, source_url, coverage_note, verification_status, source_capture_date
                 ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
                 ON DUPLICATE KEY UPDATE
                    registered_project_name = COALESCE(VALUES(registered_project_name), registered_project_name),
                    source_url = COALESCE(VALUES(source_url), source_url)`,
                [
                    rr.property_id, rr.rera_number, rr.registered_project_name, rr.registration_type,
                    rr.registered_location, rr.survey_number, rr.registered_land_area_sqm, rr.converted_land_area_acres,
                    rr.registered_buildings_count, rr.original_completion_reported, rr.revised_completion_reported,
                    rr.source_kind, rr.source_url, rr.coverage_note, rr.verification_status, rr.source_capture_date,
                ]
            );
            const mapKey = `${rr.property_id}|${rr.rera_number}`;
            if (!phaseIdMap.has(mapKey) && res?.insertId) {
                phaseIdMap.set(mapKey, res.insertId);
            }
        }

        // Resolve full phase registration IDs from DB for linking towers & variants
        const allPhaseRows = await query("SELECT id, property_id, rera_number FROM staging_rera_registrations");
        for (const row of allPhaseRows) {
            const mapKey = `${row.property_id}|${row.rera_number}`;
            if (!phaseIdMap.has(mapKey)) phaseIdMap.set(mapKey, row.id);
        }

        for (const t of stagedTowers) {
            const phaseId = t.rera_number ? (phaseIdMap.get(`${t.property_id}|${t.rera_number}`) || null) : null;
            await query(
                `INSERT INTO staging_towers (
                    property_id, phase_registration_id, rera_number, tower_name, wing_name,
                    sanctioned_floor_count, habitable_floors, podium_levels, parking_levels,
                    basement_levels, open_parking_spaces, closed_parking_spaces, total_apartments,
                    commencement_certificate, source_kind, source_url, verification_status
                 ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                [
                    t.property_id, phaseId, t.rera_number, t.tower_name, t.wing_name,
                    t.sanctioned_floor_count, t.habitable_floors, t.podium_levels, t.parking_levels,
                    t.basement_levels, t.open_parking_spaces, t.closed_parking_spaces, t.total_apartments,
                    t.commencement_certificate, t.source_kind, t.source_url, t.verification_status,
                ]
            );
        }

        for (const v of stagedVariants) {
            const phaseId = v.rera_number ? (phaseIdMap.get(`${v.property_id}|${v.rera_number}`) || null) : null;
            await query(
                `INSERT INTO staging_unit_variants (
                    property_id, phase_registration_id, rera_number, block_label,
                    configuration_label, source_unit_type, variant_name, variant_reference,
                    carpet_area_sqm, carpet_area_sqft, sqft_is_converted,
                    balcony_area_sqft, open_balcony_sqft, dry_balcony_sqft,
                    deck_area_sqft, terrace_area_sqft, garden_area_sqft, plot_area_sqft,
                    gross_usable_area_sqft, combined_area_sqft, area_basis, floor_plan_image_ref,
                    source_kind, source_url, verification_status, dedup_hash
                 ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                [
                    v.property_id, phaseId, v.rera_number, v.block_label,
                    v.configuration_label, v.source_unit_type, v.variant_name, v.variant_reference,
                    v.carpet_area_sqm, v.carpet_area_sqft, v.sqft_is_converted,
                    v.balcony_area_sqft, v.open_balcony_sqft, v.dry_balcony_sqft,
                    v.deck_area_sqft, v.terrace_area_sqft, v.garden_area_sqft, v.plot_area_sqft,
                    v.gross_usable_area_sqft, v.combined_area_sqft, v.area_basis, v.floor_plan_image_ref,
                    v.source_kind, v.source_url, v.verification_status, v.dedup_hash,
                ]
            );
        }

        for (const ev of stagedEvidence) {
            await query(
                `INSERT INTO staging_property_evidence (
                    property_id, source_url, source_category, checked_date, field_name,
                    field_value, source_subsection, notes, approval_status
                 ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
                [
                    ev.property_id, ev.source_url, ev.source_category, ev.checked_date, ev.field_name,
                    ev.field_value, ev.source_subsection, ev.notes, ev.approval_status,
                ]
            );
        }

        console.log("Staging tables populated cleanly. Zero live tables modified.");
    }

    fs.writeFileSync(REPORT_PATH, JSON.stringify(report, null, 2), "utf8");
    console.log("\n--- Validation Report ---");
    console.log(JSON.stringify({
        mode: report.mode,
        total_review_records: report.total_review_records,
        matched_live_ids: report.matched_live_ids,
        unmatched_ids_count: report.unmatched_ids.length,
        duplicate_property_ids_in_source: report.duplicate_property_ids_in_source.length,
        registrations_staged: report.registrations_staged,
        towers_staged: report.towers_staged,
        exact_variants_staged: report.exact_variants_staged,
        evidence_rows_staged: report.evidence_rows_staged,
        deduplicated_variants_skipped: report.deduplicated_variants_skipped,
        conflicts_flagged_count: report.conflicts_flagged.length,
        missing_primary_fields: report.missing_primary_fields,
        failed_rows: report.failed_rows.length,
        report_saved_to: REPORT_PATH,
    }, null, 2));

    process.exit(0);
}

main().catch((err) => {
    console.error("Staging import failed:", err);
    process.exit(1);
});
