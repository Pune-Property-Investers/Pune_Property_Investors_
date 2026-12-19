import { Router } from "express";
import { query } from "../config/db.js";
import { verifyToken, requireAdmin } from "../middlewares/authMiddleware.js";
import { renderSuccess, renderError } from "../views/responseView.js";

const router = Router();

// ALL staging enrichment routes are strictly Admin-only.
// Unapproved staging data NEVER reaches any public endpoint.
router.use(verifyToken, requireAdmin);

router.get("/summary", async (req, res, next) => {
    try {
        const [props, reras, towers, variants, evidence, approvedVariants] = await Promise.all([
            query("SELECT COUNT(*) AS c FROM staging_property_enrichment"),
            query("SELECT COUNT(*) AS c FROM staging_rera_registrations"),
            query("SELECT COUNT(*) AS c FROM staging_towers"),
            query("SELECT COUNT(*) AS c FROM staging_unit_variants"),
            query("SELECT COUNT(*) AS c FROM staging_property_evidence"),
            query("SELECT COUNT(*) AS c FROM staging_unit_variants WHERE verification_status = 'VERIFIED_APPROVED'"),
        ]);
        return renderSuccess(res, {
            stagingProperties: Number(props?.[0]?.c || 0),
            stagingReraRegistrations: Number(reras?.[0]?.c || 0),
            stagingTowers: Number(towers?.[0]?.c || 0),
            stagingUnitVariants: Number(variants?.[0]?.c || 0),
            stagingEvidenceRows: Number(evidence?.[0]?.c || 0),
            verifiedApprovedVariants: Number(approvedVariants?.[0]?.c || 0),
            publicationPolicy: "REVIEW_ONLY_DO_NOT_PUBLISH",
        }, "Enrichment staging summary retrieved");
    } catch (err) {
        next(err);
    }
});

router.get("/properties", async (req, res, next) => {
    try {
        const { status, search } = req.query;
        const where = [];
        const params = [];
        if (status) {
            where.push("publication_status = ?");
            params.push(status);
        }
        if (search) {
            where.push("(property_id LIKE ? OR property_name LIKE ? OR locality_from_input LIKE ?)");
            const like = `%${search}%`;
            params.push(like, like, like);
        }
        const sql = `SELECT * FROM staging_property_enrichment ${where.length ? `WHERE ${where.join(" AND ")}` : ""} ORDER BY \`row_number\` ASC`;
        const rows = await query(sql, params);
        return renderSuccess(res, rows, "Staged properties retrieved");
    } catch (err) {
        next(err);
    }
});

router.get("/properties/:propertyId", async (req, res, next) => {
    try {
        const { propertyId } = req.params;
        const [propRows, reras, towers, variants, evidence] = await Promise.all([
            query("SELECT * FROM staging_property_enrichment WHERE property_id = ? LIMIT 1", [propertyId]),
            query("SELECT * FROM staging_rera_registrations WHERE property_id = ? ORDER BY id ASC", [propertyId]),
            query("SELECT * FROM staging_towers WHERE property_id = ? ORDER BY id ASC", [propertyId]),
            query("SELECT * FROM staging_unit_variants WHERE property_id = ? ORDER BY configuration_label, carpet_area_sqft ASC", [propertyId]),
            query("SELECT * FROM staging_property_evidence WHERE property_id = ? ORDER BY id ASC", [propertyId]),
        ]);
        if (!propRows || propRows.length === 0) {
            return renderError(res, "Staged property not found", 404);
        }
        return renderSuccess(res, {
            property: propRows[0],
            reraRegistrations: reras,
            towers,
            unitVariants: variants,
            evidence,
        }, "Staged property enrichment details retrieved");
    } catch (err) {
        next(err);
    }
});

export default router;
