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
        if (Date.now() > entry.expiresAt) {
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
                if (result !== null && result !== undefined) {
                    this.set(key, result, ttlMs);
                }
                return result;
            })
            .finally(() => {
                inFlight.delete(key);
            });

        inFlight.set(key, promise);
        return promise;
    },

    invalidate(keyOrPrefix) {
        if (!keyOrPrefix) {
            store.clear();
            return;
        }
        for (const key of store.keys()) {
            if (key === keyOrPrefix || key.startsWith(keyOrPrefix)) {
                store.delete(key);
            }
        }
    },

    stats() {
        return {
            entries: store.size,
            inFlight: inFlight.size,
        };
    },
};
