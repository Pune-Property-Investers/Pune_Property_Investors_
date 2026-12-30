import assert from "node:assert/strict";
import { once } from "node:events";
import fs from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { test } from "node:test";
import sharp from "sharp";

// Run with node --experimental-test-module-mocks --test scripts/performance.test.mjs.
test("scoped CMS, private API caching and responsive media", async (context) => {
    const fixture = await fs.mkdtemp(path.join(tmpdir(), "ppi-performance-"));
    process.env.NODE_ENV = "test";
    process.env.USE_IN_MEMORY_DB = "true";
    process.env.MEDIA_STORAGE_DIR = path.join(fixture, "public");
    process.env.MEDIA_ORIGINALS_DIR = path.join(fixture, "originals");
    context.mock.module(new URL("../src/config/db.js", import.meta.url), {
        namedExports: {
            query: async () => [],
            isDBConnected: () => false,
            pingDB: async () => ({ connected: false }),
            withTransaction: async (fn) => fn({ execute: async () => [[]] }),
            connectDB: async () => null,
            closeDB: async () => {},
            getPool: () => null,
        },
    });

    const { default: app } = await import("../src/app.js");
    const { archiveImageOriginal, storeResponsiveMedia } = await import("../src/config/mediaStorage.js");
    const server = app.listen(0, "127.0.0.1");
    await once(server, "listening");
    const base = `http://127.0.0.1:${server.address().port}`;

    try {
        for (const [scope, fields] of Object.entries({
            homepage: ["homepage", "shorts", "testimonials", "advertisements", "locations", "projects", "developers"],
            about: ["homepage"],
            buy: ["properties", "locations", "developers"],
            shorts: ["shorts"],
            shell: ["festivalPopup"],
        })) {
            const response = await fetch(`${base}/api/content/public?scope=${scope}`);
            assert.equal(response.status, 200);
            assert.match(response.headers.get("cache-control"), /^public,/);
            assert.deepEqual(Object.keys((await response.json()).data).sort(), fields.sort());
        }

        const auth = await fetch(`${base}/api/careers/applications`);
        assert.equal(auth.status, 401);
        assert.match(auth.headers.get("cache-control"), /no-store/);
        await auth.arrayBuffer();

        const image = await sharp({
            create: { width: 1000, height: 600, channels: 3, background: "#425068" },
        }).png().toBuffer();
        const version = "abcdef0123456789abcdef01";
        await archiveImageOriginal(image, version, ".png");
        assert.deepEqual(await fs.readFile(path.join(fixture, "originals", `${version}.png`)), image);
        const variants = await storeResponsiveMedia(image, version);
        assert.deepEqual(variants.map(({ width }) => width), [320, 640, 960]);
        await fs.writeFile(path.join(fixture, "public", "legacy.png"), image);

        const response = await fetch(`${base}/media/_responsive/${version}/640--v${version}.webp`);
        assert.equal(response.status, 200);
        assert.equal(response.headers.get("content-type"), "image/webp");
        assert.equal(response.headers.get("cache-control"), "public, max-age=31536000, immutable");
        const metadata = await sharp(Buffer.from(await response.arrayBuffer())).metadata();
        assert.equal(metadata.width, 640);
        assert.equal(metadata.height, 384);

        const legacy = await fetch(`${base}/uploads/legacy.png`, { method: "HEAD" });
        assert.equal(legacy.status, 200);
        assert.equal(legacy.headers.get("cache-control"), "public, max-age=3600, must-revalidate");

        const privateFile = await fetch(`${base}/media/originals/${version}.png`);
        assert.equal(privateFile.status, 404);
        await privateFile.arrayBuffer();
    } finally {
        await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
        await fs.rm(fixture, { recursive: true, force: true });
    }
});
