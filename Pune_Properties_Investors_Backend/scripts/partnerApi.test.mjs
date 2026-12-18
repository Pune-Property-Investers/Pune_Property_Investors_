import test, { mock } from "node:test";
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

test("Partner API auth, idempotency, isolation, webhooks, and transaction rollback with mocked DB", async () => {
    const { plaintext: activeKey, keyHash: activeHash } = generateApiKey();
    const { plaintext: revokedKey, keyHash: revokedHash } = generateApiKey();
    const { plaintext: expiredKey, keyHash: expiredHash } = generateApiKey();

    const partnerBLead = {
        id: "lead_b_1",
        partner_id: "ptr_b",
        external_id: "B-1",
        name: "Partner B Lead",
        phone: "9811111111",
        email: "b@example.com",
        consent_given: 1,
        consent_withdrawn_at: null
    };
    const partnerALead = {
        id: "lead_a_1",
        partner_id: "ptr_a",
        external_id: "PARTNER-10001",
        name: "Rahul Sharma",
        phone: "9876543210",
        email: "rahul@example.com",
        property_title: "2 BHK",
        locality: "Baner, Pune",
        consent_given: 1,
        consent_withdrawn_at: null
    };

    const dbUpdates = [];
    let rollbackCalled = false;

    mock.module("../src/config/db.js", {
        namedExports: {
            connectDB: async () => ({
                getConnection: async () => ({
                    beginTransaction: async () => {},
                    execute: async (sql) => {
                        if (sql.includes("INSERT INTO lead_partner_access")) {
                            throw new Error("Simulated constraint failure");
                        }
                    },
                    commit: async () => {},
                    rollback: async () => { rollbackCalled = true; },
                    release: () => {}
                })
            }),
            pingDB: async () => ({ connected: true, latencyMs: 1 }),
            isDBConnected: () => true,
            query: async (sql, params = []) => {
                dbUpdates.push({ sql, params });

                if (sql.includes("FROM api_keys k") && sql.includes("WHERE k.key_hash = ?")) {
                    const h = params[0];
                    if (h === activeHash) {
                        return [{
                            key_id: "key_a",
                            partner_id: "ptr_a",
                            scopes: JSON.stringify(["leads:read", "leads:write", "webhooks:read", "webhooks:write"]),
                            key_active: 1,
                            expires_at: null,
                            partner_name: "Partner A",
                            partner_active: 1
                        }];
                    }
                    if (h === revokedHash) {
                        return [{ key_id: "key_rev", partner_id: "ptr_a", scopes: "[]", key_active: 0, expires_at: null, partner_active: 1 }];
                    }
                    if (h === expiredHash) {
                        return [{ key_id: "key_exp", partner_id: "ptr_a", scopes: "[]", key_active: 1, expires_at: "2020-01-01T00:00:00Z", partner_active: 1 }];
                    }
                    return [];
                }

                // Idempotency lookup
                if (sql.includes("WHERE e.partner_id = ? AND e.external_id = ?")) {
                    if (params[1] === "ptr_a" && params[2] === "PARTNER-10001") return [partnerALead];
                    return [];
                }

                // Partner-isolated single lead lookup
                if (sql.includes("FROM enquiries e") && sql.includes("lpa.partner_id = ?") && sql.includes("WHERE e.id = ?")) {
                    if (params[0] === "ptr_a" && params[1] === "lead_a_1") return [partnerALead];
                    return []; // Partner A cannot access Partner B's lead_b_1
                }

                // Webhook delivery partner lookup
                if (sql.includes("FROM api_partners WHERE id = ?")) {
                    return [{
                        id: "ptr_a",
                        is_active: 1,
                        webhook_url: "https://crm.partner.com/webhook",
                        encrypted_webhook_secret: encryptWebhookSecret("whsec_live_abc")
                    }];
                }

                // Consent recheck before webhook delivery
                if (sql.includes("SELECT e.consent_given, e.consent_withdrawn_at")) {
                    if (params[1] === "lead_withdrawn") {
                        return [{ consent_given: 0, consent_withdrawn_at: "2026-12-18T00:00:00Z" }];
                    }
                    return [{ consent_given: 1, consent_withdrawn_at: null }];
                }

                // Concurrent queue claiming simulation
                if (sql.includes("FROM api_webhook_deliveries") && sql.includes("LIMIT 1") && !sql.includes("WHERE id = ?")) {
                    return [{ id: "whd_1" }];
                }
                if (sql.includes("UPDATE api_webhook_deliveries") && sql.includes("SET locked_by = ?")) {
                    return { affectedRows: params[0] === "worker_winner" ? 1 : 0 };
                }
                if (sql.includes("SELECT * FROM api_webhook_deliveries WHERE id = ?")) {
                    return [{
                        id: "whd_1",
                        partner_id: "ptr_a",
                        event_type: "lead.created",
                        lead_id: "lead_a_1",
                        payload: JSON.stringify({ event: "lead.created", data: { id: "lead_a_1" } }),
                        attempts: 0,
                        max_attempts: 5
                    }];
                }

                return [];
            }
        }
    });

    const { authenticateApiKey } = await import("../src/middlewares/partnerAuthMiddleware.js");
    const { PartnerLeadModel } = await import("../src/models/PartnerLeadModel.js");
    const { PartnerWebhookService } = await import("../src/services/partnerWebhookService.js");

    // Auth tests: valid, missing, invalid, revoked, expired
    const runAuth = async (key) => {
        let code = 200;
        const req = { headers: key ? { "x-api-key": key } : {} };
        const res = { status(c) { code = c; return { json: () => {} }; } };
        await authenticateApiKey(req, res, () => {});
        return { code, partner: req.partner };
    };

    assert.equal((await runAuth(null)).code, 401);
    assert.equal((await runAuth("ppi_live_invalid_000")).code, 401);
    assert.equal((await runAuth(revokedKey)).code, 401);
    assert.equal((await runAuth(expiredKey)).code, 401);
    const okAuth = await runAuth(activeKey);
    assert.equal(okAuth.code, 200);
    assert.equal(okAuth.partner.id, "ptr_a");

    // Duplicate external_id idempotency test
    const dupRes = await PartnerLeadModel.createExternalLead({
        partnerId: "ptr_a",
        externalId: "PARTNER-10001",
        name: "Rahul Sharma",
        phone: "9876543210",
        consent: true,
        consentSource: "partner_form",
        sharingPurpose: "consultation"
    });
    assert.equal(dupRes.duplicate, true);
    assert.equal(dupRes.lead.id, "lead_a_1");

    // Cross-partner access prevention
    assert.equal(await PartnerLeadModel.getAuthorizedLeadById("ptr_a", partnerBLead.id), null);
    assert.equal((await PartnerLeadModel.getAuthorizedLeadById("ptr_a", "lead_a_1")).id, "lead_a_1");

    // Transaction rollback when second insert fails
    await assert.rejects(() =>
        PartnerLeadModel.createExternalLead({
            partnerId: "ptr_a",
            externalId: "NEW-999",
            name: "Rollback Test",
            phone: "9876543210",
            consent: true,
            consentSource: "partner_form",
            sharingPurpose: "consultation"
        })
    );
    assert.equal(rollbackCalled, true);

    // Webhook delivery success + HMAC header + failure retry + consent withdrawal + concurrent claim
    let capturedHeaders = null;
    const delivered = await PartnerWebhookService.deliverSingleJob(
        {
            id: "whd_ok",
            partner_id: "ptr_a",
            event_type: "lead.created",
            lead_id: "lead_a_1",
            payload: '{"event":"lead.created"}',
            attempts: 0,
            max_attempts: 5
        },
        {
            lookupFn: async () => [{ address: "52.66.120.10", family: 4 }],
            fetchFn: async (_url, opts) => {
                capturedHeaders = opts.headers;
                return new Response("accepted", { status: 200 });
            }
        }
    );
    assert.equal(delivered.status, "delivered");
    assert.equal(capturedHeaders["X-PPI-Event"], "lead.created");
    assert.equal(capturedHeaders["X-PPI-Signature"], signWebhookPayload('{"event":"lead.created"}', "whsec_live_abc"));

    const retried = await PartnerWebhookService.deliverSingleJob(
        {
            id: "whd_fail",
            partner_id: "ptr_a",
            event_type: "lead.created",
            lead_id: "lead_a_1",
            payload: '{"event":"lead.created"}',
            attempts: 0,
            max_attempts: 5
        },
        {
            lookupFn: async () => [{ address: "52.66.120.10", family: 4 }],
            fetchFn: async () => new Response("upstream error", { status: 500 })
        }
    );
    assert.equal(retried.status, "retry");

    const withdrawn = await PartnerWebhookService.deliverSingleJob(
        {
            id: "whd_wd",
            partner_id: "ptr_a",
            event_type: "lead.created",
            lead_id: "lead_withdrawn",
            payload: '{"event":"lead.created"}',
            attempts: 0,
            max_attempts: 5
        },
        { lookupFn: async () => [{ address: "52.66.120.10", family: 4 }] }
    );
    assert.equal(withdrawn.status, "cancelled");

    // Concurrent worker claiming: losing worker processes 0 jobs
    const loserProcessed = await PartnerWebhookService.processDueDeliveries({
        workerId: "worker_loser",
        batchSize: 1
    });
    assert.equal(loserProcessed.length, 0);
});
