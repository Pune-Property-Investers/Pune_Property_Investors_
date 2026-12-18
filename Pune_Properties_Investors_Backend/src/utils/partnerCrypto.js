import crypto from "crypto";

const KEY_PREFIX_LABEL = "ppi_live_";

function getEncryptionKey() {
    const rawSecret =
        process.env.WEBHOOK_ENCRYPTION_KEY ||
        process.env.JWT_SECRET ||
        "ppi_secure_jwt_secret_key_2026_super_safe";
    return crypto.createHash("sha256").update(String(rawSecret)).digest();
}

export function generateApiKey() {
    const randomToken = crypto.randomBytes(24).toString("hex");
    const plaintext = `${KEY_PREFIX_LABEL}${randomToken}`;
    const keyPrefix = plaintext.slice(0, 17); // "ppi_live_" + 8 chars
    const keyHash = hashApiKey(plaintext);
    return { plaintext, keyPrefix, keyHash };
}

export function hashApiKey(plaintextKey) {
    return crypto
        .createHash("sha256")
        .update(String(plaintextKey || "").trim())
        .digest("hex");
}

export function encryptWebhookSecret(plaintextSecret) {
    if (!plaintextSecret) return null;
    const key = getEncryptionKey();
    const iv = crypto.randomBytes(12);
    const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
    const encrypted = Buffer.concat([
        cipher.update(String(plaintextSecret), "utf8"),
        cipher.final()
    ]);
    const tag = cipher.getAuthTag();
    return `v1:${iv.toString("hex")}:${tag.toString("hex")}:${encrypted.toString("hex")}`;
}

export function decryptWebhookSecret(storedValue) {
    if (!storedValue) return null;
    const str = String(storedValue);
    if (!str.startsWith("v1:")) {
        return str;
    }
    const parts = str.split(":");
    if (parts.length !== 4) return null;
    const [, ivHex, tagHex, dataHex] = parts;
    const key = getEncryptionKey();
    const decipher = crypto.createDecipheriv("aes-256-gcm", key, Buffer.from(ivHex, "hex"));
    decipher.setAuthTag(Buffer.from(tagHex, "hex"));
    const decrypted = Buffer.concat([
        decipher.update(Buffer.from(dataHex, "hex")),
        decipher.final()
    ]);
    return decrypted.toString("utf8");
}

export function signWebhookPayload(serializedBody, secret) {
    const hmac = crypto
        .createHmac("sha256", String(secret || ""))
        .update(String(serializedBody), "utf8")
        .digest("hex");
    return `sha256=${hmac}`;
}

export function generateWebhookSecret() {
    return `whsec_${crypto.randomBytes(24).toString("hex")}`;
}
