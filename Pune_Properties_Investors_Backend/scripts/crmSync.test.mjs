import test, { mock } from "node:test";
import assert from "node:assert/strict";
import { validateEnquiryDTO } from "../src/dtos/EnquiryDTO.js";
import { buildCrmLeadPayload } from "../src/services/crmSyncService.js";
import { verifyCrmOrAdmin } from "../src/middlewares/crmAuthMiddleware.js";

test("validateEnquiryDTO preserves locality, budget, type, and source metadata", () => {
    const dto = validateEnquiryDTO({
        name: "Aarav Kulkarni",
        phone: "9876543210",
        email: "Aarav@Example.com",
        propertyId: "922",
        propertyTitle: "Shriram Nysa",
        locality: "Dhanori, Pune",
        budget: "₹71 Lac - 1.07 Cr",
        type: "property",
        sourceForm: "property_detail_sidebar",
        sourceUrl: "/properties/shriram-nysa-dhanori",
        message: "Share brochure"
    });

    assert.equal(dto.name, "Aarav Kulkarni");
    assert.equal(dto.phone, "9876543210");
    assert.equal(dto.email, "aarav@example.com");
    assert.equal(dto.locality, "Dhanori, Pune");
    assert.equal(dto.budget, "₹71 Lac - 1.07 Cr");
    assert.equal(dto.type, "property");
    assert.equal(dto.sourceForm, "property_detail_sidebar");
    assert.equal(dto.sourceUrl, "/properties/shriram-nysa-dhanori");
});

test("buildCrmLeadPayload formats standardized CRM payload", () => {
    const payload = buildCrmLeadPayload(
        {
            id: "1700000000001",
            name: "Neha Joshi",
            phone: "9823012345",
            email: "neha@example.com",
            type: "whatsapp",
            status: "New",
            propertyId: "922",
            propertyTitle: "Shriram Nysa",
            locality: "Dhanori",
            budget: "₹75 Lac",
            message: "Floor plan request",
            sourceForm: "floor_plan_modal"
        },
        { source: "Website Floor Plan", floorPlan: { planName: "2 BHK Optima" } }
    );

    assert.equal(payload.leadId, "1700000000001");
    assert.equal(payload.locality, "Dhanori");
    assert.equal(payload.budget, "₹75 Lac");
    assert.equal(payload.source, "Website Floor Plan");
    assert.equal(payload.floorPlan.planName, "2 BHK Optima");
});

test("verifyCrmOrAdmin accepts valid CRM_INBOUND_API_KEY and rejects missing auth", () => {
    const prevKey = process.env.CRM_INBOUND_API_KEY;
    process.env.CRM_INBOUND_API_KEY = "test-crm-secret-key";

    try {
        let nextCalled = false;
        verifyCrmOrAdmin(
            { headers: { "x-api-key": "test-crm-secret-key" } },
            { status: () => ({ json: () => {} }) },
            () => { nextCalled = true; }
        );
        assert.equal(nextCalled, true);

        let statusCode = null;
        verifyCrmOrAdmin(
            { headers: {} },
            {
                status(code) {
                    statusCode = code;
                    return { json: () => {} };
                }
            },
            () => {}
        );
        assert.equal(statusCode, 401);
    } finally {
        if (prevKey === undefined) delete process.env.CRM_INBOUND_API_KEY;
        else process.env.CRM_INBOUND_API_KEY = prevKey;
    }
});
