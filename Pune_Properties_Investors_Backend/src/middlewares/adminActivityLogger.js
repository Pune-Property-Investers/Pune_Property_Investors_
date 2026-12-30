import { isDBConnected, query } from "../config/db.js";

const WRITE_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);

const RESOURCE_LABELS = {
    properties: "property",
    projects: "project",
    "featured-projects": "featured project",
    "featured-properties": "featured property",
    "new-launches": "new launch",
    "upcoming-projects": "upcoming project",
    "property-shorts": "property short",
    locations: "location",
    developers: "developer",
    articles: "insight",
    testimonials: "testimonial",
    advertisements: "advertisement",
    "advertisement-popups": "popup ad",
    "hero-settings": "hero settings",
    "hero-trust-badges": "hero trust badge",
    "contact-settings": "contact settings",
    "trust-stats": "trust stat",
    "trust-highlights": "trust highlight",
    workflow: "workflow",
    careers: "career",
    leads: "lead",
    enquiries: "enquiry",
    "floor-plans": "floor plan",
    settings: "settings",
    content: "website content",
    trash: "trash bin",
    "google-sheets": "Google Sheets integration",
};

function extractTargetLabel(req, cleanPath) {
    const body = req.body && typeof req.body === "object" ? req.body : {};
    const candidate =
        body.title ||
        body.name ||
        body.projectName ||
        body.heading ||
        body.label ||
        body.section ||
        body.slug ||
        body.email;
    if (candidate && typeof candidate === "string") {
        return candidate.trim().slice(0, 90);
    }
    const parts = cleanPath.replace(/^\/api\//, "").split("/").filter(Boolean);
    if (parts.length > 1) {
        const last = parts[parts.length - 1];
        if (last && !["restore", "empty", "bulk", "publish", "revert"].includes(last)) {
            return decodeURIComponent(last).slice(0, 90);
        }
    }
    return "";
}

function buildActivitySummary(req) {
    const cleanPath = String(req.originalUrl || req.url || "").split("?")[0];
    if (!cleanPath || cleanPath.startsWith("/api/auth/") || cleanPath.startsWith("/api/upload")) {
        return null;
    }

    const segments = cleanPath.replace(/^\/api\//, "").split("/").filter(Boolean);
    const resource = (segments[0] || "admin").toLowerCase();
    const label = RESOURCE_LABELS[resource] || resource.replace(/-/g, " ");
    const target = extractTargetLabel(req, cleanPath);

    let verb = "Updated";
    if (cleanPath.includes("/restore")) verb = "Restored";
    else if (cleanPath.includes("/publish")) verb = "Published";
    else if (cleanPath.includes("/revert")) verb = "Reverted";
    else if (req.method === "POST") verb = "Added";
    else if (req.method === "DELETE") verb = "Deleted";

    const action = target ? `${verb} ${label}: ${target}` : `${verb} ${label}`;
    return { cleanPath: cleanPath.slice(0, 255), resource: resource.slice(0, 80), action: action.slice(0, 255) };
}

/**
 * Records authenticated admin/staff write operations so Recent Activities
 * reflects which logged-in admin made each change.
 */
export function adminActivityLogger(req, res, next) {
    if (!WRITE_METHODS.has(req.method)) return next();

    res.on("finish", () => {
        if (res.statusCode < 200 || res.statusCode >= 300) return;
        if (!req.user || !isDBConnected()) return;

        const summary = buildActivitySummary(req);
        if (!summary) return;

        const actorId = req.user.id ? Number(req.user.id) : null;
        const actorName = String(req.user.name || req.user.email || "Admin").trim().slice(0, 160);
        const actorEmail = req.user.email ? String(req.user.email).trim().slice(0, 190) : null;
        const actorRole = req.user.role ? String(req.user.role).trim().slice(0, 60) : null;

        query(
            `INSERT INTO admin_activity_logs (actor_id, actor_name, actor_email, actor_role, method, path, resource, action)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
            [actorId, actorName, actorEmail, actorRole, req.method, summary.cleanPath, summary.resource, summary.action]
        ).catch(() => {});
    });

    return next();
}
