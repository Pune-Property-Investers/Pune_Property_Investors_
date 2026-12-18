import dns from "dns/promises";
import net from "net";

/**
 * Checks whether an IPv4 or IPv6 address belongs to a private, loopback,
 * link-local, multicast, or unspecified range (SSRF protection).
 */
export function isRestrictedIp(ip) {
    if (!ip || typeof ip !== "string") return true;
    const clean = ip.replace(/^::ffff:/i, "").trim().toLowerCase();

    if (clean === "::1" || clean === "::" || clean === "localhost") return true;

    if (net.isIPv4(clean)) {
        const octets = clean.split(".").map(Number);
        const [a, b] = octets;
        if (a === 0) return true; // 0.0.0.0/8
        if (a === 10) return true; // 10.0.0.0/8
        if (a === 127) return true; // 127.0.0.0/8 (loopback)
        if (a === 169 && b === 254) return true; // 169.254.0.0/16 (link-local / cloud metadata)
        if (a === 172 && b >= 16 && b <= 31) return true; // 172.16.0.0/12
        if (a === 192 && b === 168) return true; // 192.168.0.0/16
        if (a === 100 && b >= 64 && b <= 127) return true; // 100.64.0.0/10 (CGNAT)
        if (a >= 224) return true; // Multicast / reserved
        return false;
    }

    if (net.isIPv6(clean)) {
        if (clean === "::1" || clean === "::") return true;
        if (clean.startsWith("fe80:") || clean.startsWith("fc") || clean.startsWith("fd")) return true;
        if (clean.startsWith("ff")) return true; // Multicast
        return false;
    }

    return true;
}

/**
 * Validates that a webhook URL is HTTPS-only and resolves strictly to public IPs.
 */
export async function validateSafeWebhookUrl(rawUrl, { lookupFn = dns.lookup } = {}) {
    if (!rawUrl || typeof rawUrl !== "string") {
        throw new Error("Webhook URL is required");
    }

    let parsed;
    try {
        parsed = new URL(rawUrl.trim());
    } catch {
        throw new Error("Invalid webhook URL format");
    }

    if (parsed.protocol !== "https:") {
        throw new Error("Webhook URL must use HTTPS");
    }

    if (parsed.username || parsed.password) {
        throw new Error("Webhook URL must not embed credentials");
    }

    const hostname = parsed.hostname.toLowerCase();
    if (!hostname || hostname === "localhost" || hostname.endsWith(".local") || hostname.endsWith(".internal")) {
        throw new Error("Webhook host is not allowed (private/local hostname)");
    }

    if (net.isIP(hostname)) {
        if (isRestrictedIp(hostname)) {
            throw new Error("Webhook IP address is restricted");
        }
        return parsed.toString();
    }

    const records = await lookupFn(hostname, { all: true });
    if (!Array.isArray(records) || records.length === 0) {
        throw new Error("Webhook hostname could not be resolved");
    }

    for (const rec of records) {
        if (isRestrictedIp(rec.address)) {
            throw new Error("Webhook hostname resolves to a restricted IP address");
        }
    }

    return parsed.toString();
}
