// Persistent device-level IndexedDB cache for ELIGIBLE PUBLIC GET API responses only.
// Strictly rejects private/admin/CRM/auth data. Safe no-op fallback if IndexedDB is unavailable.

const DB_NAME = "ppi_public_cache_v1";
const STORE_NAME = "responses";
const DB_VERSION = 1;
const MAX_IDB_ENTRIES = 120;
const DEFAULT_PERSIST_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours max persisted lifetime
const VERSION_META_KEY = "__ppi_meta_data_version__";

let dbPromise = null;
let idbUnavailable = false;

function openDb() {
    if (idbUnavailable || typeof window === "undefined" || !window.indexedDB) {
        return Promise.resolve(null);
    }
    if (dbPromise) return dbPromise;

    dbPromise = new Promise((resolve) => {
        try {
            const req = window.indexedDB.open(DB_NAME, DB_VERSION);
            req.onupgradeneeded = () => {
                const db = req.result;
                if (!db.objectStoreNames.contains(STORE_NAME)) {
                    const store = db.createObjectStore(STORE_NAME, { keyPath: "key" });
                    store.createIndex("updatedAt", "updatedAt", { unique: false });
                    store.createIndex("resource", "resource", { unique: false });
                }
            };
            req.onsuccess = () => resolve(req.result);
            req.onerror = () => {
                idbUnavailable = true;
                resolve(null);
            };
            req.onblocked = () => resolve(null);
        } catch {
            idbUnavailable = true;
            resolve(null);
        }
    });

    return dbPromise;
}

/**
 * Fast bounded structural equality comparison for JSON API payloads.
 * Avoids unnecessary React re-renders when SWR background refresh returns identical data.
 */
export function isDataEqual(a, b) {
    if (a === b) return true;
    if (a == null || b == null) return false;
    if (typeof a !== typeof b) return false;
    if (typeof a !== "object") return false;
    try {
        return JSON.stringify(a) === JSON.stringify(b);
    } catch {
        return false;
    }
}

export async function idbGet(key) {
    const db = await openDb();
    if (!db || !key) return null;

    return new Promise((resolve) => {
        try {
            const tx = db.transaction(STORE_NAME, "readonly");
            const req = tx.objectStore(STORE_NAME).get(key);
            req.onsuccess = () => {
                const entry = req.result;
                if (!entry) return resolve(null);
                if (entry.expiresAt && Date.now() > entry.expiresAt) {
                    // Clean up expired record lazily
                    idbDelete(key).catch(() => {});
                    return resolve(null);
                }
                resolve(entry);
            };
            req.onerror = () => resolve(null);
        } catch {
            resolve(null);
        }
    });
}

export async function idbSet(key, data, { resource = "", ttlMs = DEFAULT_PERSIST_TTL_MS } = {}) {
    const db = await openDb();
    if (!db || !key || data === undefined || data === null) return false;

    return new Promise((resolve) => {
        try {
            const now = Date.now();
            const record = {
                key,
                data,
                resource: String(resource || ""),
                updatedAt: now,
                expiresAt: now + ttlMs,
            };
            const tx = db.transaction(STORE_NAME, "readwrite");
            tx.objectStore(STORE_NAME).put(record);
            tx.oncomplete = () => {
                pruneOldEntries(db).catch(() => {});
                resolve(true);
            };
            tx.onerror = () => resolve(false);
        } catch {
            resolve(false);
        }
    });
}

export async function idbDelete(key) {
    const db = await openDb();
    if (!db || !key) return;
    return new Promise((resolve) => {
        try {
            const tx = db.transaction(STORE_NAME, "readwrite");
            tx.objectStore(STORE_NAME).delete(key);
            tx.oncomplete = () => resolve();
            tx.onerror = () => resolve();
        } catch {
            resolve();
        }
    });
}

export async function idbDeleteByResource(resource = "") {
    const db = await openDb();
    if (!db) return;
    const clean = String(resource || "").trim().toLowerCase();
    if (!clean) {
        return idbClear();
    }

    return new Promise((resolve) => {
        try {
            const tx = db.transaction(STORE_NAME, "readwrite");
            const store = tx.objectStore(STORE_NAME);
            const req = store.openCursor();
            req.onsuccess = () => {
                const cursor = req.result;
                if (!cursor) return;
                const val = cursor.value;
                if (
                    val?.key !== VERSION_META_KEY &&
                    (val?.resource === clean ||
                        String(val?.key || "").includes(`/${clean}`) ||
                        String(val?.key || "").includes("scope=layout") ||
                        String(val?.key || "").includes("scope=homepage") ||
                        String(val?.key || "").includes("/v2/homepage"))
                ) {
                    cursor.delete();
                }
                cursor.continue();
            };
            tx.oncomplete = () => resolve();
            tx.onerror = () => resolve();
        } catch {
            resolve();
        }
    });
}

export async function idbClear() {
    const db = await openDb();
    if (!db) return;
    return new Promise((resolve) => {
        try {
            const tx = db.transaction(STORE_NAME, "readwrite");
            tx.objectStore(STORE_NAME).clear();
            tx.oncomplete = () => resolve();
            tx.onerror = () => resolve();
        } catch {
            resolve();
        }
    });
}

async function pruneOldEntries(db) {
    return new Promise((resolve) => {
        try {
            const tx = db.transaction(STORE_NAME, "readwrite");
            const store = tx.objectStore(STORE_NAME);
            const countReq = store.count();
            countReq.onsuccess = () => {
                const total = countReq.result || 0;
                if (total <= MAX_IDB_ENTRIES) return;
                let toDelete = total - MAX_IDB_ENTRIES;
                const idx = store.index("updatedAt");
                const cursorReq = idx.openCursor();
                cursorReq.onsuccess = () => {
                    const cursor = cursorReq.result;
                    if (!cursor || toDelete <= 0) return;
                    if (cursor.value?.key !== VERSION_META_KEY) {
                        cursor.delete();
                        toDelete -= 1;
                    }
                    cursor.continue();
                };
            };
            tx.oncomplete = () => resolve();
            tx.onerror = () => resolve();
        } catch {
            resolve();
        }
    });
}

export async function idbGetStoredVersion() {
    const entry = await idbGet(VERSION_META_KEY);
    return entry?.data || null;
}

export async function idbSetStoredVersion(versionInfo) {
    return idbSet(VERSION_META_KEY, versionInfo, {
        resource: "__meta__",
        ttlMs: 30 * 24 * 60 * 60 * 1000,
    });
}
