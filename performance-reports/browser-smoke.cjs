// Usage: node browser-smoke.cjs <path-to-puppeteer-core> <path-to-chrome>
const assert = require("node:assert/strict");
const [puppeteerPath, executablePath] = process.argv.slice(2);
const puppeteer = require(puppeteerPath);
const base = process.env.PPI_SMOKE_URL || "http://127.0.0.1:4173";

async function run() {
    const browser = await puppeteer.launch({ executablePath, headless: true, args: ["--no-sandbox"] });
    try {
        const mobile = await browser.newPage();
        await mobile.setViewport({ width: 412, height: 823, isMobile: true, hasTouch: true });
        await mobile.emulateMediaFeatures([{ name: "prefers-reduced-motion", value: "reduce" }]);
        await mobile.goto(base, { waitUntil: "domcontentloaded" });
        assert.match(await mobile.$eval("h1", (node) => node.textContent), /Find Your Dream Home/i);
        assert.equal(await mobile.$eval(".mobile-drawer", (node) => node.inert), true);
        await mobile.evaluate(() => window.scrollTo({ top: 250, behavior: "instant" }));
        await mobile.locator(".mobile-bottom-nav--visible button[aria-label='Open menu']").click();
        await mobile.waitForFunction(() => document.querySelector(".mobile-drawer")?.inert === false);
        await mobile.locator(".mobile-drawer button[aria-label='Close navigation drawer']").click();
        await mobile.waitForFunction(() => document.querySelector(".mobile-drawer")?.inert === true);
        assert.equal(await mobile.$(".hero-oyo-video--player"), null);
        console.log("PASS mobile menu open/close, closed drawer inert and reduced-motion poster");

        const desktop = await browser.newPage();
        await desktop.setViewport({ width: 1440, height: 900 });
        await desktop.goto(base, { waitUntil: "domcontentloaded" });
        assert.equal(await desktop.$(".hero-oyo-video--player"), null);
        await desktop.click(".hero-oyo-section h1");
        await desktop.waitForSelector(".hero-oyo-video--player");
        console.log("PASS desktop hero player mounts after trusted input");

        await desktop.goto(`${base}/`, { waitUntil: "domcontentloaded" });
        await desktop.waitForSelector(".hero-oyo-section button[aria-label='Search properties']", { visible: true });
        await desktop.click(".hero-oyo-section button[aria-label='Search properties']");
        await desktop.waitForFunction(() => ["/buy", "/search"].includes(location.pathname.replace(/\/$/, "")));
        console.log("PASS homepage search navigates to a listing route");

        const contact = await desktop.goto(`${base}/contact/`, { waitUntil: "domcontentloaded" });
        assert.equal(contact.status(), 200);
        assert.ok(await desktop.$("form"));
        const admin = await desktop.goto(`${base}/admin/login/`, { waitUntil: "domcontentloaded" });
        assert.equal(admin.status(), 200);
        await desktop.waitForSelector("input[type='password']");
        console.log("PASS contact and admin sign-in forms render");
    } finally {
        await browser.close();
    }
}

run().catch((error) => {
    console.error(error);
    process.exitCode = 1;
});
