/**
 * In-memory TTL cache with in-flight request coalescing (stampede protection).
 * Prevents concurrent identical requests from exhausting the MySQL connection pool.
 */

const store = new Map();
const inFlight = new Map();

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
        if (!keyOrPrefix) {
            store.clear();
            inFlight.clear();
            return;
        }
        for (const key of store.keys()) {
            if (key === keyOrPrefix || key.startsWith(keyOrPrefix)) {
                store.delete(key);
            }
        }
        for (const key of inFlight.keys()) {
            if (key.startsWith(keyOrPrefix)) inFlight.delete(key);
        }
    },

    stats() {
        return {
            entries: store.size,
            inFlight: inFlight.size,
        };
    },
};
