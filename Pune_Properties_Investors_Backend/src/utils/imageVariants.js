import sharp from "sharp";

export const RESPONSIVE_WIDTHS = Object.freeze({
    logo: [150, 300],
    thumbnail: [320, 480],
    card: [640, 800],
    gallery: [960, 1280],
    hero: [768, 1280, 1920],
    general: [320, 640, 960, 1280, 1920],
});

export async function writeImageVariants(buffer, widths, writeVariant) {
    const source = sharp(buffer);
    const metadata = await source.metadata();
    if ((metadata.pages || 1) > 1) return [];

    const width = metadata.orientation >= 5 ? metadata.height : metadata.width;
    if (!width) return [];

    const variants = [];
    for (const targetWidth of [...new Set(widths.filter((size) => size <= width))]) {
        const saved = await writeVariant(targetWidth, () => source.clone()
            .autoOrient()
            .resize({ width: targetWidth, withoutEnlargement: true })
            .webp({ quality: 82, effort: 4 })
            .toBuffer());
        variants.push({ width: targetWidth, ...saved });
    }
    return variants;
}
