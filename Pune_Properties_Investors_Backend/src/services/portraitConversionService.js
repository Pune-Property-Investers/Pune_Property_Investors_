import sharp from "sharp";

const WIDTH = 2160;
const HEIGHT = 3840;
const INPUT_LIMIT = 25 * 1024 * 1024;

export class PortraitConversionError extends Error {
    constructor(message, statusCode = 502) {
        super(message);
        this.statusCode = statusCode;
    }
}

export async function convertPortrait(buffer, fileName, mimeType) {
    if (buffer.length > INPUT_LIMIT) {
        throw new PortraitConversionError("Choose a photo no larger than 25 MB.", 413);
    }

    const origin = process.env.PORTRAIT_CONVERTER_URL?.trim() ||
        (process.env.NODE_ENV === "production" ? "" : "http://127.0.0.1:5050");
    if (!origin) {
        throw new PortraitConversionError("The portrait converter is unavailable on this server.", 503);
    }

    const form = new FormData();
    form.append("photo", new Blob([buffer], { type: mimeType }), fileName);
    const timeout = AbortSignal.timeout(255_000);
    let png;
    try {
        const result = await fetch(new URL("/api/convert", origin), {
            method: "POST",
            body: form,
            redirect: "error",
            signal: timeout,
        });
        if (!result.ok) {
            const error = await result.json().catch(() => null);
            const message = typeof error?.error === "string" ? error.error : "The portrait converter failed. Try again.";
            throw new PortraitConversionError(message, result.status);
        }
        if (result.headers.get("content-type") !== "image/png") {
            throw new PortraitConversionError("The portrait converter returned an unexpected file type.");
        }
        png = Buffer.from(await result.arrayBuffer());
    } catch (error) {
        if (error instanceof PortraitConversionError) throw error;
        const message = timeout.aborted
            ? "Portrait conversion timed out. Try again."
            : "The portrait converter is unreachable. Try again when it is running.";
        throw new PortraitConversionError(message, timeout.aborted ? 504 : 502);
    }

    const output = await sharp(png).metadata().catch(() => null);
    if (output?.format !== "png" || output.width !== WIDTH || output.height !== HEIGHT) {
        throw new PortraitConversionError("The portrait converter returned an invalid 4K PNG.");
    }
    return { buffer: png, ext: ".png", mimeType: "image/png", width: WIDTH, height: HEIGHT };
}
