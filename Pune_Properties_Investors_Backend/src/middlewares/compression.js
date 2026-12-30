import zlib from "node:zlib";

const DEFAULT_THRESHOLD_BYTES = 1024;
const COMPRESSIBLE_CONTENT_TYPE = /^(text\/|application\/(json|javascript|xml|x-javascript|xhtml\+xml|rss\+xml|svg\+xml)|image\/svg\+xml)/i;

/**
 * Lightweight zero-dependency Express compression middleware using Node built-in zlib.
 * Supports Brotli (br) and Gzip with safe threshold and Vary: Accept-Encoding.
 * Skips HEAD requests, streaming responses, binary media, and already-encoded payloads.
 */
export function compressionMiddleware({ threshold = DEFAULT_THRESHOLD_BYTES } = {}) {
    return (req, res, next) => {
        if (req.method === "HEAD" || req.headers["x-no-compression"]) {
            return next();
        }

        const acceptEncoding = String(req.headers["accept-encoding"] || "").toLowerCase();
        const supportsBr = /\bbr\b/.test(acceptEncoding);
        const supportsGzip = /\bgzip\b/.test(acceptEncoding);
        if (!supportsBr && !supportsGzip) {
            return next();
        }

        const origJson = res.json.bind(res);
        const origSend = res.send.bind(res);

        const compressAndSend = (body, contentType) => {
            if (
                res.headersSent ||
                res.getHeader("Content-Encoding") ||
                res.statusCode === 204 ||
                res.statusCode === 304
            ) {
                return origSend(body);
            }

            const buf = Buffer.isBuffer(body) ? body : Buffer.from(String(body ?? ""), "utf8");
            if (buf.length < threshold) {
                return origSend(buf);
            }

            const effectiveType = contentType || String(res.getHeader("Content-Type") || "");
            if (!COMPRESSIBLE_CONTENT_TYPE.test(effectiveType)) {
                return origSend(buf);
            }

            // Always advertise Vary: Accept-Encoding for correct CDN/proxy caching
            const existingVary = res.getHeader("Vary");
            if (!existingVary) {
                res.setHeader("Vary", "Accept-Encoding");
            } else if (!String(existingVary).toLowerCase().includes("accept-encoding")) {
                res.setHeader("Vary", `${existingVary}, Accept-Encoding`);
            }

            const useBrotli = supportsBr;
            const encoding = useBrotli ? "br" : "gzip";
            const compressFn = useBrotli
                ? (input, cb) => zlib.brotliCompress(input, {
                    params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 4 },
                }, cb)
                : (input, cb) => zlib.gzip(input, { level: 6 }, cb);

            compressFn(buf, (err, compressed) => {
                if (err || res.headersSent || compressed.length >= buf.length) {
                    if (!res.headersSent) origSend(buf);
                    return;
                }
                if (contentType && !res.getHeader("Content-Type")) {
                    res.setHeader("Content-Type", contentType);
                }
                res.setHeader("Content-Encoding", encoding);
                res.setHeader("Content-Length", String(compressed.length));
                origSend(compressed);
            });
            return res;
        };

        res.json = (payload) => {
            if (res.headersSent || res.getHeader("Content-Encoding")) {
                return origJson(payload);
            }
            let serialized;
            try {
                serialized = JSON.stringify(payload);
            } catch {
                return origJson(payload);
            }
            if (Buffer.byteLength(serialized, "utf8") < threshold) {
                return origJson(payload);
            }
            res.setHeader("Content-Type", "application/json; charset=utf-8");
            return compressAndSend(serialized, "application/json; charset=utf-8");
        };

        res.send = (body) => {
            if (
                res.headersSent ||
                res.getHeader("Content-Encoding") ||
                (typeof body !== "string" && !Buffer.isBuffer(body))
            ) {
                return origSend(body);
            }
            const ct = String(res.getHeader("Content-Type") || "");
            if (!COMPRESSIBLE_CONTENT_TYPE.test(ct)) {
                return origSend(body);
            }
            return compressAndSend(body, ct);
        };

        next();
    };
}
