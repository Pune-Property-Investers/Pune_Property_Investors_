import assert from "node:assert/strict";
import { mock, test, afterEach } from "node:test";
import { apiRequest, clearApiCache } from "../Pune_Property_Investors_Frontend/src/services/api.js";
import { propertyService } from "../Pune_Property_Investors_Frontend/src/services/property.service.js";
import { priceText, possessionText, configurationText, areaText, reraText } from "../Pune_Property_Investors_Frontend/src/lib/propertyDisplay.js";
import { homeSections } from "../Pune_Property_Investors_Frontend/src/lib/homeLayout.js";
import { getPropertyPriceRange } from "../Pune_Property_Investors_Frontend/src/lib/propertyPrice.js";
import { validatePropertyDTO } from "../Pune_Properties_Investors_Backend/src/dtos/PropertyDTO.js";
import { cache } from "../Pune_Properties_Investors_Backend/src/utils/cache.js";

// Deliberately fail any SQL not handled by a test. Never open a database connection.
let query;
mock.module("../Pune_Properties_Investors_Backend/src/config/db.js", {
    exports: { query: (...args) => query(...args), isDBConnected: () => true },
});
const { PropertyModel } = await import("../Pune_Properties_Investors_Backend/src/models/PropertyModel.js");
const { PropertyService } = await import("../Pune_Properties_Investors_Backend/src/services/propertyService.js");
const { ContentModel } = await import("../Pune_Properties_Investors_Backend/src/models/ContentModel.js");
const { generateJsonLd } = await import("../Pune_Properties_Investors_Backend/src/services/seoCoreService.js");
const originalFetch = globalThis.fetch;
process.env.NEXT_PUBLIC_API_URL = "https://audit.invalid";
afterEach(() => {
    globalThis.fetch = originalFetch;
    clearApiCache();
    cache.invalidate();
    query = undefined;
});

test("missing, empty, zero and false survive property validation", () => {
    const item = validatePropertyDTO({ title: "Test", location: "Locality" });
    assert.equal(item.numericPrice, null);
    assert.equal(item.possession, "");
    assert.equal(item.status, "");
    assert.deepEqual(validatePropertyDTO({ isVisible: "false", area: 0, possession: "", isFeatured: false }, true),
        { isVisible: false, area: "0", possession: "", isFeatured: false });
    assert.equal(validatePropertyDTO({ price: 0 }, true).numericPrice, 0);
    assert.equal(validatePropertyDTO({ numericPrice: null }, true).numericPrice, null);
    assert.throws(() => validatePropertyDTO({ numericPrice: -1 }, true));
});

test("display uses authored prices and dates without changing units or inventing RERA", () => {
    assert.equal(priceText({ price: 0 }), "₹0");
    assert.equal(priceText({}), "");
    assert.equal(areaText(0), "0 sq.ft");
    assert.equal(possessionText({ possession: "  May 2031 " }), "May 2031");
    assert.equal(possessionText({ possession: "", possessionDate: "old" }), "");
    assert.equal(configurationText({ bhk: [2, 3] }), "2, 3 BHK");
    assert.equal(reraText({}), "");
    assert.equal(reraText({ reraId: "RERA Approved" }), "");
    const listing = { priceLabel: "₹71 Lac - 1.07 Cr", price: 8500000 };
    assert.equal(priceText(listing), listing.priceLabel);
    assert.deepEqual(getPropertyPriceRange(listing), { min: 7100000, max: 10700000 });
    assert.deepEqual(getPropertyPriceRange({priceLabel: "0", price: 10}), {min: 0, max: 0});
    assert.equal(getPropertyPriceRange({numericPrice: ""}).min, null);
});

test("only absent homepage layouts use the default section order", () => {
    assert.ok(homeSections(null).length);
    assert.deepEqual(homeSections({ sections: [] }), []);
    const sections = [{ type: "hero", enabled: false }];
    assert.deepEqual(homeSections({ sections }), sections);
});

test("empty publish requests cannot overwrite a homepage with a missing draft", async () => {
    const writes = [];
    query = async (sql, values) => sql.startsWith("SELECT") ? [] : writes.push(values);
    await assert.rejects(ContentModel.publishHomepage({}), {statusCode: 400});
    assert.equal(writes.length, 0);
    await ContentModel.publishHomepage({ sections: [] });
    assert.equal(writes.length, 2);
    assert.deepEqual(JSON.parse(writes[0][1]).sections, []);
});

test("visibility and draft edits only touch supplied columns and merge metadata", async () => {
    const writes = [];
    query = async (sql, args) => {
        if (sql.startsWith("SELECT")) return [];
        writes.push([sql, args]);
    };
    await PropertyModel.update("4", { isVisible: false, publicationStatus: "Draft" });
    assert.equal(writes.length, 1);
    const [sql, args] = writes[0];
    assert.match(sql, /is_visible = \?/);
    assert.match(sql, /JSON_MERGE_PATCH/);
    assert.doesNotMatch(sql, /price|images|floor_plans|possession/);
    assert.equal(args[0], false);
    assert.equal(JSON.parse(args[1]).publicationStatus, "Draft");
});

test("public property lists and details both exclude hidden and draft records", async () => {
    const rows = [{id: 1, is_visible: 0}, {id: 2, status: "Draft"},
        {id: 3, details_meta: JSON.stringify({publicationStatus:"Draft"})}, {id: 4, numeric_price: 0}];
    query = async (_, args) => args ? rows.filter(row => row.id === args[0]) : rows;
    assert.deepEqual((await PropertyService.getProperties({maxPrice:0})).map(p => p.id), ["4"]);
    assert.equal((await PropertyService.getProperties({includeHidden:true})).length, 4);
    for (const id of [1,2,3]) await assert.rejects(PropertyService.getPropertyBySlugOrId(id), {statusCode:404});
    assert.equal((await PropertyService.getPropertyBySlugOrId(4)).numericPrice, 0);
});

test("structured data omits conflicting offers and absent addresses", () => {
    const page = {resource_type:"property", url_path:"/properties/a"};
    const [schema] = generateJsonLd({page, resource:{title:"A",priceLabel:"71 Lac - 1 Cr",price:8500000}});
    assert.equal(schema.offers, undefined);
    assert.equal(schema.address, undefined);
    assert.equal(generateJsonLd({page, resource:{price:0}})[0].offers.price, "0");
});

test("two reads share a request, but later reads fetch again", async () => {
    let n = 0;
    globalThis.fetch = async () => Response.json({data: ++n});
    assert.deepEqual(await Promise.all([apiRequest("/a"), apiRequest("/a")]), [1, 1]);
    assert.equal(await apiRequest("/a"), 2);
    await Promise.all(["first","second"].map(token => apiRequest("/a", {}, {token})));
    assert.equal(n, 4);
});

test("edits detach older pending GETs without deleting the replacement request", async () => {
    const reads = [];
    globalThis.fetch = async (_, options) => options.method === "PATCH"
        ? new Response(null, {status:204}) : new Promise(resolve => reads.push(resolve));
    const old = apiRequest("/properties");
    assert.equal(await apiRequest("/properties/1", {method:"PATCH"}), null);
    const current = apiRequest("/properties");
    reads[0](Response.json({data: "old"}));
    await old;
    const joined = apiRequest("/properties");
    assert.equal(reads.length, 2);
    reads[1](Response.json({data: "current"}));
    assert.deepEqual(await Promise.all([current, joined]), ["current", "current"]);
});

test("an invalidated backend read cannot repopulate the cache", async () => {
    const slow = Promise.withResolvers();
    const old = cache.getOrSet("properties:all", 5000, () => slow.promise);
    cache.invalidate("properties:");
    await cache.getOrSet("properties:all", 5000, () => false);
    slow.resolve("old");
    await old;
    assert.equal(cache.get("properties:all"), false);
    await cache.getOrSet("public", 0, () => 1);
    assert.equal(cache.get("public"), undefined);
});

test("transient GET retries once, mutations never retry", async () => {
    let calls = 0;
    globalThis.fetch = async () => {
        calls++;
        return Response.json({}, {status:503});
    };
    await assert.rejects(apiRequest("/test"), {status:503});
    assert.equal(calls, 2);
    await assert.rejects(apiRequest("/test", {method:"POST"}), {status:503});
    assert.equal(calls, 3);
});

test("timeout also covers a stalled response body", async () => {
    globalThis.fetch = async (_, {signal}) => ({
        ok: true, status: 200, headers: new Headers({"content-type":"application/json"}),
        text: () => new Promise((_, reject) => signal.addEventListener("abort", () => reject(signal.reason))),
    });
    await assert.rejects(apiRequest("/test", {timeoutMs:30}), {status:503, message:"Request timed out"});
});

test("broken payloads fail, falsy payloads and empty arrays are valid", async () => {
    for (const data of [0, false, "", null, []]) {
        globalThis.fetch = async () => Response.json({data});
        assert.deepEqual(await apiRequest("/test"), data);
    }
    globalThis.fetch = async () => new Response("<html>");
    await assert.rejects(apiRequest("/test"), {status:502});
    globalThis.fetch = async () => new Response("{", {headers:{"content-type":"application/json"}});
    await assert.rejects(apiRequest("/test"), {status:502});
    globalThis.fetch = async () => Response.json({data:{id:"wrong",slug:"different"}});
    await assert.rejects(propertyService.getById("wanted"), /Unexpected property/);
    await assert.rejects(propertyService.list(), /Invalid property list/);
});
