import { createHash } from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { randomUUID } from "node:crypto";
import { RESPONSIVE_WIDTHS, writeImageVariants } from "../src/utils/imageVariants.js";

const [sourcePath, outputPath, preset = "general"] = process.argv.slice(2);
const widths = RESPONSIVE_WIDTHS[preset];
if (!sourcePath || !outputPath || !Array.isArray(widths)) {
    console.error("Usage: node scripts/optimize-media.mjs <source-dir> <output-dir> [logo|thumbnail|card|gallery|hero|general]");
    process.exit(1);
}

const source = await fs.realpath(sourcePath);
await fs.mkdir(outputPath, { recursive: true });
const output = await fs.realpath(outputPath);
const relativeToSource = path.relative(source, output);
const relativeToOutput = path.relative(output, source);
const overlaps = (relative) => !relative || (
    !path.isAbsolute(relative) && relative !== ".." && !relative.startsWith(`..${path.sep}`)
);
if (overlaps(relativeToSource) || overlaps(relativeToOutput)) {
    throw new Error("Use separate source and output directories");
}

const extensions = new Set([".jpg", ".jpeg", ".png", ".webp", ".avif"]);
const manifest = [];
let errors = 0;

async function visit(directory) {
    const entries = await fs.readdir(directory, { withFileTypes: true });
    for (const entry of entries) {
        const file = path.join(directory, entry.name);
        if (entry.isDirectory()) {
            if (!entry.name.startsWith(".")) await visit(file);
            continue;
        }
        if (!entry.isFile() || !extensions.has(path.extname(entry.name).toLowerCase())) continue;

        const original = path.relative(source, file).split(path.sep).join("/");
        try {
            const buffer = await fs.readFile(file);
            const hash = createHash("sha256").update("ppi-webp-v1").update(buffer).digest("hex").slice(0, 24);
            const variants = await writeImageVariants(buffer, widths, async (width, render) => {
                const filename = `${hash}-${width}.webp`;
                const target = path.join(output, filename);
                try {
                    const previous = await fs.stat(target);
                    if (previous.isFile() && previous.size > 0) return { file: filename, bytes: previous.size };
                } catch (error) {
                    if (error.code !== "ENOENT") throw error;
                }
                const image = await render();
                const temporary = `${target}.${randomUUID()}.tmp`;
                try {
                    await fs.writeFile(temporary, image, { flag: "wx" });
                    await fs.rename(temporary, target);
                } finally {
                    await fs.rm(temporary, { force: true });
                }
                return { file: filename, bytes: image.length };
            });
            manifest.push({ original, originalBytes: buffer.length, variants });
        } catch (error) {
            errors++;
            console.error(`${original}: ${error.message}`);
        }
    }
}

await visit(source);
const manifestPath = path.join(output, `manifest-${preset}.json`);
await fs.writeFile(manifestPath, JSON.stringify(manifest, null, 2));
console.log(`Processed ${manifest.length} images with ${errors} errors. Manifest: ${manifestPath}`);
process.exitCode = errors ? 1 : 0;
