/**
 * In-memory TTL cache with in-flight request coalescing (stampede protection)
 * and monotonic data-version tracking so returning browsers know exactly which
 * public resources changed after any admin mutation.
 */

const store = new Map();
const inFlight = new Map();

let dataVersion = 1;
let lastUpdatedAt = new Date().toISOString();
const recentResources = []; // Bounded ring buffer of recently mutated resource names
const MAX_RECENT_RESOURCES = 25;

function recordMutation(resource) {
    dataVersion += 1;
    lastUpdatedAt = new Date().toISOString();
    const clean = String(resource || "").trim().toLowerCase().replace(/^\/+|\/+$/g, "");
    if (!clean) return;
    const existingIdx = recentResources.indexOf(clean);
    if (existingIdx >= 0) recentResources.splice(existingIdx, 1);
    recentResources.push(clean);
    if (recentResources.length > MAX_RECENT_RESOURCES) {
        recentResources.splice(0, recentResources.length - MAX_RECENT_RESOURCES);
    }
}

export const cache = {
    get(key) {
        const entry = store.get(key);
        if (!entry) return undefined;
        if (Date.now() >= entry.expiresAt) {
            store.delete(key);
            return undefined;
        }
        return entry.value;
    },

    set(key, value, ttlMs = 60_000) {
        store.set(key, {
            value,
            expiresAt: Date.now() + ttlMs,
        });
    },

    async getOrSet(key, ttlMs, fetcher) {
        const cached = this.get(key);
        if (cached !== undefined) {
            return cached;
        }

        if (inFlight.has(key)) {
            return inFlight.get(key);
        }

        const promise = Promise.resolve()
            .then(fetcher)
            .then((result) => {
                if (ttlMs > 0 && inFlight.get(key) === promise && result !== null && result !== undefined) {
                    this.set(key, result, ttlMs);
                }
                return result;
            })
            .finally(() => {
                if (inFlight.get(key) === promise) inFlight.delete(key);
            });

        inFlight.set(key, promise);
        return promise;
    },

    invalidate(keyOrPrefix) {
        recordMutation(keyOrPrefix);
        if (!keyOrPrefix) {
            store.clear();
            inFlight.clear();
            return;
        }
        for (const key of store.keys()) {
            if (key === keyOrPrefix || key.startsWith(keyOrPrefix) || key.startsWith("v2:homepage:") || key.startsWith("content:public:")) {
                store.delete(key);
            }
        }
        for (const key of inFlight.keys()) {
            if (key.startsWith(keyOrPrefix) || key.startsWith("v2:homepage:") || key.startsWith("content:public:")) {
                inFlight.delete(key);
            }
        }
    },

    getVersionInfo() {
        return {
            version: dataVersion,
            updatedAt: lastUpdatedAt,
            recentResources: [...recentResources],
        };
    },

    getVersion() {
        return dataVersion;
    },

    stats() {
        return {
            entries: store.size,
            inFlight: inFlight.size,
            version: dataVersion,
        };
    },
};
