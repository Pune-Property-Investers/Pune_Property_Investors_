const UPLOAD_WIDTHS = [320, 640, 960, 1280, 1920];
const CDN_WIDTHS = [320, 480, 640, 800, 960, 1280];

export function responsiveMedia(src, sizes) {
    if (typeof src !== "string" || !src) return {};

    // Uploads keep their existing base URL and publish only the sizes generated
    // below the original width encoded in the versioned filename.
    const upload = src.match(/^(.*?\/(?:media|uploads)\/)?.*?--w(\d+)--v([\da-f]{24})\.webp$/i);
    if (upload?.[1]) {
        const [, base, originalWidth, version] = upload;
        const width = Number(originalWidth);
        const variants = UPLOAD_WIDTHS.filter((size) => size < width).map(
            (size) => `${base}_responsive/${version}/${size}--v${version}.webp ${size}w`,
        );
        if (variants.length) return { srcSet: [...variants, `${src} ${width}w`].join(", "), sizes };
    }

    if (!src.startsWith("https://images.unsplash.com/")) return {};
    const url = new URL(src);
    const originalWidth = Number(url.searchParams.get("w"));
    if (!originalWidth || url.searchParams.has("h")) return {};

    const variants = CDN_WIDTHS.filter((size) => size < originalWidth).map((width) => {
        url.searchParams.set("w", String(width));
        return `${url.href} ${width}w`;
    });
    if (!variants.length) return {};
    return { srcSet: [...variants, `${src} ${originalWidth}w`].join(", "), sizes };
}
