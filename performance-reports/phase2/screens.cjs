const fs = require("node:fs");
const path = require("node:path");
const [modulePath, executablePath, port, phase] = process.argv.slice(2);
const puppeteer = require(modulePath);
const output = path.join(__dirname, phase);
const base = `http://127.0.0.1:${port}`;
const widths = [320, 360, 375, 390, 414, 430, 768, 1024, 1280, 1440, 1920];

async function capture() {
    fs.mkdirSync(output, { recursive: true });
    const browser = await puppeteer.launch({ executablePath, headless: true });
    try {
        const page = await browser.newPage();
        // Compare the initial HTML and local art at an identical animation time.
        // Live CMS, autoplay and analytics are exercised separately by the hydrated runs.
        await page.setRequestInterception(true);
        page.on("request", request => {
            const allow = request.url().startsWith(base + "/") || request.url().startsWith("data:");
            if (allow && request.resourceType() !== "script") return request.continue();
            return request.abort();
        });
        for (const width of widths) {
            await page.setViewport({ width, height: width <= 768 ? 840 : 900, deviceScaleFactor: 1 });
            await page.goto(base, { waitUntil: "load" });
            await page.evaluate(async () => {
                await document.fonts.ready;
                await document.querySelector(".hero-oyo-poster").decode();
                for (const animation of document.getAnimations()) {
                    animation.pause();
                    animation.currentTime = 1200;
                }
                await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
            });
            await page.screenshot({ path: path.join(output, width + ".png") });
        }
        const livePage = await browser.newPage();
        await livePage.setViewport({ width: 412, height: 823, deviceScaleFactor: 1.75, isMobile: true });
        await livePage.evaluateOnNewDocument(() => {
            window.paintCandidates = [];
            new PerformanceObserver(list => {
                for (const entry of list.getEntries()) {
                    window.paintCandidates.push({
                        time: entry.startTime, size: entry.size, element: entry.element?.tagName,
                        class: entry.element?.className, url: entry.url, text: entry.element?.textContent?.slice(0, 90)
                    });
                }
            }).observe({ type: "largest-contentful-paint", buffered: true });
        });
        const errors = [];
        livePage.on("pageerror", error => errors.push(error.message));
        livePage.on("console", msg => { if (msg.type() === "error") errors.push(msg.text()); });
        await livePage.goto(base, { waitUntil: "domcontentloaded" });
        await new Promise(resolve => setTimeout(resolve, 6500));
        const paints = await livePage.evaluate(() => window.paintCandidates);
        fs.writeFileSync(path.join(output, "browser.json"), JSON.stringify({ paints, errors }, null, 2));
    } finally {
        await browser.close();
    }
}

capture().catch(error => { console.error(error); process.exitCode = 1; });
