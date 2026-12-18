import test from "node:test";
import assert from "node:assert/strict";
import {
    generateApiKey,
    hashApiKey,
    encryptWebhookSecret,
    decryptWebhookSecret,
    signWebhookPayload
} from "../src/utils/partnerCrypto.js";
import { isRestrictedIp, validateSafeWebhookUrl } from "../src/utils/ssrfGuard.js";
import { validatePartnerLeadDTO, validatePartnerRegisterDTO } from "../src/dtos/PartnerDTO.js";
import {
    requireScope,
    createPartnerRateLimiter
} from "../src/middlewares/partnerAuthMiddleware.js";

test("Partner crypto generates ppi_live_ key, SHA-256 hash, AES-GCM secret, and HMAC signature", () => {
    const { plaintext, keyPrefix, keyHash } = generateApiKey();
    assert.ok(plaintext.startsWith("ppi_live_"));
    assert.equal(keyPrefix, plaintext.slice(0, 17));
    assert.equal(hashApiKey(plaintext), keyHash);
    assert.equal(keyHash.length, 64);

    const secret = "whsec_test_12345";
    const encrypted = encryptWebhookSecret(secret);
    assert.notEqual(encrypted, secret);
    assert.ok(encrypted.startsWith("v1:"));
    assert.equal(decryptWebhookSecret(encrypted), secret);

    const sig = signWebhookPayload('{"event":"lead.created"}', secret);
    assert.ok(sig.startsWith("sha256="));
    assert.equal(sig.length, 7 + 64);
});

test("SSRF guard blocks HTTP, localhost, private, and link-local IPs and allows public HTTPS", async () => {
    assert.equal(isRestrictedIp("127.0.0.1"), true);
    assert.equal(isRestrictedIp("10.0.0.5"), true);
    assert.equal(isRestrictedIp("172.16.0.1"), true);
    assert.equal(isRestrictedIp("192.168.1.10"), true);
    assert.equal(isRestrictedIp("169.254.169.254"), true);
    assert.equal(isRestrictedIp("::1"), true);
    assert.equal(isRestrictedIp("52.66.120.10"), false);

    await assert.rejects(() => validateSafeWebhookUrl("http://example.com/hook"), /HTTPS/);
    await assert.rejects(() => validateSafeWebhookUrl("https://localhost/hook"), /private\/local/);
    await assert.rejects(
        () => validateSafeWebhookUrl("https://internal.test/hook", {
            lookupFn: async () => [{ address: "127.0.0.1", family: 4 }]
        }),
        /restricted/
    );

    const okUrl = await validateSafeWebhookUrl("https://crm.partner.com/webhook", {
        lookupFn: async () => [{ address: "52.66.120.10", family: 4 }]
    });
    assert.equal(okUrl, "https://crm.partner.com/webhook");
});

test("PartnerDTO validates lead fields, phone, email, and affirmative consent", () => {
    const valid = validatePartnerLeadDTO({
        external_id: "PARTNER-10001",
        name: "Rahul Sharma",
        phone: "+919876543210",
        email: "Rahul@Example.com",
        property_interest: "2 BHK",
        location: "Baner, Pune",
        message: "Interested in property details",
        consent: true
    });
    assert.equal(valid.externalId, "PARTNER-10001");
    assert.equal(valid.phone, "9876543210");
    assert.equal(valid.email, "rahul@example.com");
    assert.equal(valid.consent, true);

    assert.throws(() => validatePartnerLeadDTO({ name: "Rahul", phone: "12345", consent: true }), (err) => err.statusCode === 422);
    assert.throws(() => validatePartnerLeadDTO({ name: "Rahul", phone: "9876543210", email: "bad-email", consent: true }), (err) => err.statusCode === 422);
    assert.throws(() => validatePartnerLeadDTO({ name: "Rahul", phone: "9876543210", consent: false }), (err) => err.statusCode === 422);

    assert.throws(() => validatePartnerRegisterDTO({ partner_name: "A" }), (err) => err.statusCode === 422);
});

test("requireScope and partnerRateLimiter enforce 403 and 429 properly", () => {
    let statusCode = null;
    const mockRes = {
        headers: {},
        setHeader(k, v) { this.headers[k] = v; },
        status(code) { statusCode = code; return { json: () => {} }; }
    };

    let nextCalled = false;
    requireScope("leads:write")({ partner: { scopes: ["leads:read"] } }, mockRes, () => { nextCalled = true; });
    assert.equal(nextCalled, false);
    assert.equal(statusCode, 403);

    requireScope("leads:read")({ partner: { scopes: ["leads:read"] } }, mockRes, () => { nextCalled = true; });
    assert.equal(nextCalled, true);

    const limiter = createPartnerRateLimiter(2, 60000);
    let passed = 0;
    limiter({ partner: { id: "ptr_1" } }, mockRes, () => { passed++; });
    limiter({ partner: { id: "ptr_1" } }, mockRes, () => { passed++; });
    limiter({ partner: { id: "ptr_1" } }, mockRes, () => { passed++; });
    assert.equal(passed, 2);
    assert.equal(statusCode, 429);
    assert.ok(mockRes.headers["Retry-After"]);
});
