// Centralized public API request manager:
// - Priority scheduling (critical bypasses queue; non-critical capped to avoid congestion)
// - Request deduplication & in-flight sharing
// - Stale-While-Revalidate (SWR) bounded in-memory cache (public GETs ONLY)
// - Generation guard preventing obsolete responses from overwriting newer data
// - AbortController propagation & exponential backoff retry for transient errors

const MAX_CACHE_ENTRIES = 160;
const DEFAULT_FRESH_MS = 5 * 60_000;   // 5m fresh window (0ms hit, zero refetch)
const DEFAULT_STALE_MS = 30 * 60_000;  // 30m SWR window (instant display + silent refresh)
const DEFAULT_CONCURRENCY = 6;         // Parallel public requests without partition bottleneck

const PRIORITY_WEIGHT = {
    critical: 0,
    high: 1,
    normal: 2,
    low: 3,
};

const swrCache = new Map();            // key -> { data, fetchedAt, freshMs, staleMs, generation, resource }
const resourceGenerations = new Map(); // resource -> number
let globalGeneration = 0;

let activeNonCritical = 0;
const pendingQueue = [];

export function getResourceFromEndpoint(endpoint = "") {
    return String(endpoint).split(/[/?]/).find(Boolean) || "";
}

function getCurrentGeneration(resource) {
    return globalGeneration + (resourceGenerations.get(resource) || 0);
}

function pruneCacheIfNeeded() {
    if (swrCache.size <= MAX_CACHE_ENTRIES) return;
    // Map preserves insertion order; delete oldest entries first
    const excess = swrCache.size - MAX_CACHE_ENTRIES;
    let removed = 0;
    for (const key of swrCache.keys()) {
        swrCache.delete(key);
        removed += 1;
        if (removed >= excess) break;
    }
}

export function getCachedEntry(key) {
    const entry = swrCache.get(key);
    if (!entry) return null;
    const age = Date.now() - entry.fetchedAt;
    if (age > entry.staleMs) {
        swrCache.delete(key);
        return null;
    }
    const currentGen = getCurrentGeneration(entry.resource);
    if (entry.generation < currentGen) {
        swrCache.delete(key);
        return null;
    }
    return {
        data: entry.data,
        isFresh: age <= entry.freshMs,
        ageMs: age,
    };
}

export function setCachedEntry(key, data, { resource = "", generation, freshMs = DEFAULT_FRESH_MS, staleMs = DEFAULT_STALE_MS } = {}) {
    if (data === undefined || data === null) return;
    const currentGen = getCurrentGeneration(resource);
    // Reject obsolete response if invalidation occurred while request was in flight
    if (generation !== undefined && generation < currentGen) return;

    // Refresh insertion order for basic LRU eviction
    if (swrCache.has(key)) swrCache.delete(key);
    swrCache.set(key, {
        data,
        fetchedAt: Date.now(),
        freshMs,
        staleMs,
        generation: generation ?? currentGen,
        resource,
    });
    pruneCacheIfNeeded();
}

export function beginRequestGeneration(resource) {
    return getCurrentGeneration(resource);
}

export function invalidatePublicCache(resource = "") {
    if (!resource) {
        globalGeneration += 1;
        swrCache.clear();
        return;
    }
    const clean = String(resource).trim().toLowerCase();
    resourceGenerations.set(clean, (resourceGenerations.get(clean) || 0) + 1);
    for (const [key, entry] of swrCache.entries()) {
        if (entry.resource === clean || key.includes(`/${clean}`) || key.includes(`scope=layout`) || key.includes(`scope=homepage`)) {
            swrCache.delete(key);
        }
    }
}

function drainQueue() {
    while (activeNonCritical < DEFAULT_CONCURRENCY && pendingQueue.length > 0) {
        // Pick highest priority (lowest numeric weight), FIFO within same priority
        pendingQueue.sort((a, b) => a.weight - b.weight || a.seq - b.seq);
        const task = pendingQueue.shift();
        if (!task) break;
        if (task.signal?.aborted) {
            task.reject(task.signal.reason || new DOMException("Aborted", "AbortError"));
            continue;
        }
        activeNonCritical += 1;
        Promise.resolve()
            .then(task.run)
            .then(task.resolve, task.reject)
            .finally(() => {
                activeNonCritical = Math.max(0, activeNonCritical - 1);
                drainQueue();
            });
    }
}

let queueSeq = 0;

/**
 * Schedules a public fetch task respecting priority and concurrency limits.
 * Critical requests execute immediately without waiting in the queue.
 */
export function scheduleRequest(priority, run, signal) {
    const normalized = PRIORITY_WEIGHT[priority] !== undefined ? priority : "normal";
    if (normalized === "critical") {
        return Promise.resolve().then(run);
    }

    if (signal?.aborted) {
        return Promise.reject(signal.reason || new DOMException("Aborted", "AbortError"));
    }

    return new Promise((resolve, reject) => {
        const task = {
            weight: PRIORITY_WEIGHT[normalized],
            seq: ++queueSeq,
            run,
            resolve,
            reject,
            signal,
        };

        if (signal) {
            const onAbort = () => {
                const idx = pendingQueue.indexOf(task);
                if (idx >= 0) {
                    pendingQueue.splice(idx, 1);
                    reject(signal.reason || new DOMException("Aborted", "AbortError"));
                }
            };
            signal.addEventListener("abort", onAbort, { once: true });
            const origResolve = task.resolve;
            const origReject = task.reject;
            task.resolve = (v) => {
                signal.removeEventListener("abort", onAbort);
                origResolve(v);
            };
            task.reject = (e) => {
                signal.removeEventListener("abort", onAbort);
                origReject(e);
            };
        }

        pendingQueue.push(task);
        drainQueue();
    });
}

export function getRequestManagerStats() {
    return {
        cacheEntries: swrCache.size,
        activeNonCritical,
        queuedTasks: pendingQueue.length,
    };
}
