/**
 * PPI SEO Workspace - Extensible Role-Based Permission Matrix
 */

export const SEO_ROLES = {
    SUPER_ADMIN: "SUPER_ADMIN",
    ADMIN: "ADMIN",
    SEO_MANAGER: "SEO_MANAGER",
    SEO_EXECUTIVE: "SEO_EXECUTIVE",
};

export const ALL_SEO_PERMISSIONS = [
    "seo.dashboard.view",
    "seo.pages.view",
    "seo.pages.edit_draft",
    "seo.pages.edit_url_canonical",
    "seo.pages.edit_indexing",
    "seo.pages.submit",
    "seo.pages.approve",
    "seo.pages.publish",
    "seo.pages.restore_revision",
    "seo.content.edit",
    "seo.keywords.manage",
    "seo.blogs.edit_draft",
    "seo.blogs.publish",
    "seo.media.edit",
    "seo.templates.manage",
    "seo.bulk.execute",
    "seo.internal_links.manage",
    "seo.audits.run",
    "seo.audits.view",
    "seo.redirects.manage",
    "seo.sitemap.manage",
    "seo.robots.manage",
    "seo.schema.manage",
    "seo.analytics.view",
    "seo.leads_aggregate.view",
    "seo.tasks.view",
    "seo.tasks.manage",
    "seo.team.view",
    "seo.team.manage",
    "seo.integrations.manage",
    "seo.settings.manage",
    "seo.reports.export",
];

export const ROLE_PERMISSION_DEFAULTS = {
    SUPER_ADMIN: [...ALL_SEO_PERMISSIONS],
    ADMIN: [...ALL_SEO_PERMISSIONS],
    SEO_MANAGER: [
        "seo.dashboard.view",
        "seo.pages.view",
        "seo.pages.edit_draft",
        "seo.pages.edit_url_canonical",
        "seo.pages.edit_indexing",
        "seo.pages.submit",
        "seo.pages.approve",
        "seo.pages.publish",
        "seo.pages.restore_revision",
        "seo.content.edit",
        "seo.keywords.manage",
        "seo.blogs.edit_draft",
        "seo.blogs.publish",
        "seo.media.edit",
        "seo.templates.manage",
        "seo.bulk.execute",
        "seo.internal_links.manage",
        "seo.audits.run",
        "seo.audits.view",
        "seo.redirects.manage",
        "seo.sitemap.manage",
        "seo.schema.manage",
        "seo.analytics.view",
        "seo.leads_aggregate.view",
        "seo.tasks.view",
        "seo.tasks.manage",
        "seo.team.view",
        "seo.reports.export",
    ],
    SEO_EXECUTIVE: [
        "seo.dashboard.view",
        "seo.pages.view",
        "seo.pages.edit_draft",
        "seo.pages.submit",
        "seo.content.edit",
        "seo.keywords.manage",
        "seo.blogs.edit_draft",
        "seo.media.edit",
        "seo.internal_links.manage",
        "seo.audits.view",
        "seo.analytics.view",
        "seo.tasks.view",
    ],
};

export function resolveUserPermissions(role, customPermissions = null) {
    const base = new Set(ROLE_PERMISSION_DEFAULTS[role] || []);
    if (customPermissions && typeof customPermissions === "object") {
        if (Array.isArray(customPermissions)) {
            customPermissions.forEach((p) => base.add(p));
        } else {
            for (const [perm, allowed] of Object.entries(customPermissions)) {
                if (allowed === true) base.add(perm);
                if (allowed === false) base.delete(perm);
            }
        }
    }
    return Array.from(base);
}

export function hasSeoPermission(user, permission) {
    if (!user) return false;
    if (user.role === SEO_ROLES.SUPER_ADMIN || user.role === SEO_ROLES.ADMIN) return true;
    const perms = Array.isArray(user.permissions)
        ? user.permissions
        : resolveUserPermissions(user.role, user.permissions);
    return perms.includes(permission);
}
