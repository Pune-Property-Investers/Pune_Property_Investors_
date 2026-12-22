import assert from "node:assert/strict";
import { test } from "node:test";
import { hasSeoPermission, resolveUserPermissions, SEO_ROLES } from "../src/config/seoPermissions.js";

test("RBAC permission matrix enforces role boundaries and custom overrides", () => {
    const execUser = {
        role: SEO_ROLES.SEO_EXECUTIVE,
        permissions: resolveUserPermissions(SEO_ROLES.SEO_EXECUTIVE),
    };
    assert.equal(hasSeoPermission(execUser, "seo.pages.edit_draft"), true);
    assert.equal(hasSeoPermission(execUser, "seo.pages.submit"), true);
    assert.equal(hasSeoPermission(execUser, "seo.pages.publish"), false);
    assert.equal(hasSeoPermission(execUser, "seo.robots.manage"), false);
    assert.equal(hasSeoPermission(execUser, "seo.integrations.manage"), false);

    const managerUser = {
        role: SEO_ROLES.SEO_MANAGER,
        permissions: resolveUserPermissions(SEO_ROLES.SEO_MANAGER),
    };
    assert.equal(hasSeoPermission(managerUser, "seo.pages.publish"), true);
    assert.equal(hasSeoPermission(managerUser, "seo.bulk.execute"), true);
    assert.equal(hasSeoPermission(managerUser, "seo.robots.manage"), false);

    const customExec = {
        role: SEO_ROLES.SEO_EXECUTIVE,
        permissions: resolveUserPermissions(SEO_ROLES.SEO_EXECUTIVE, { "seo.pages.publish": true }),
    };
    assert.equal(hasSeoPermission(customExec, "seo.pages.publish"), true);
});

test("SEO template engine, XSS sanitizer, health score, and JSON-LD schema generator", async (context) => {
    context.mock.module(new URL("../src/config/db.js", import.meta.url), {
        namedExports: {
            query: async () => [],
            isDBConnected: () => false,
            getPool: () => null,
            pingDB: async () => ({ connected: false }),
        },
    });

    const { computeHealthScore, generateJsonLd, resolveTemplateString, sanitizeRichHtml } = await import("../src/services/seoCoreService.js");

    const tpl = "{{property_name}} {{location}} | {{bhk_types}} Flats in {{city}}";
    assert.equal(
        resolveTemplateString(tpl, { property_name: "Panchshil Towers", location: "Kharadi", bhk_types: "3 & 4 BHK", city: "Pune" }),
        "Panchshil Towers Kharadi | 3 & 4 BHK Flats in Pune"
    );
    assert.equal(
        resolveTemplateString(tpl, { property_name: "Skyline Commercial", location: "", bhk_types: "", city: "Pune" }),
        "Skyline Commercial | Flats in Pune"
    );

    const clean = sanitizeRichHtml(`<p onclick="alert(1)">Overview</p><script>steal()</script><a href="javascript:alert(2)">Click</a>`);
    assert.equal(clean.includes("<script"), false);
    assert.equal(clean.includes("onclick"), false);
    assert.equal(clean.includes("javascript:"), false);
    assert.equal(clean.includes("<p>Overview</p>"), true);

    const health = computeHealthScore({
        metaTitle: "Panchshil Towers Kharadi | 3 & 4 BHK Luxury Flats in Pune",
        metaDescription: "Explore Panchshil Towers in Kharadi, Pune. Discover spacious 3 & 4 BHK residences, verified pricing, carpet areas, amenities and floor plans.",
        h1: "Panchshil Towers in Kharadi, Pune",
        canonicalUrl: "/properties/panchshil-towers",
        urlPath: "/properties/panchshil-towers",
        focusKeyword: "Panchshil Towers",
        contentWordCount: 350,
        internalLinksCount: 3,
        totalImages: 4,
        imagesWithAlt: 4,
        hasSchema: true,
        indexability: "index",
        performanceScore: 90,
    });
    assert.equal(health.score >= 95 && health.score <= 100, true);
    assert.equal(health.checks.length, 9);

    const schemas = generateJsonLd({
        page: { resource_type: "property", url_path: "/properties/panchshil-towers", title: "Panchshil Towers" },
        metadata: { h1: "Panchshil Towers", metaDescription: "Luxury 3 BHK flats in Kharadi" },
        resource: { title: "Panchshil Towers", locality: "Kharadi", price: "2.5 Cr", numeric_price: 25000000 },
        faqs: [{ question: "Is it RERA registered?", answer: "Yes, verified MahaRERA project.", is_published: 1 }],
    });
    assert.equal(schemas.length, 3);
    assert.equal(schemas[0]["@type"], "RealEstateListing");
    assert.equal(schemas[1]["@type"], "BreadcrumbList");
    assert.equal(schemas[2]["@type"], "FAQPage");
});
