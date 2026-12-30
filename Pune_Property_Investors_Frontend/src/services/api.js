import {
    beginRequestGeneration,
    getCachedEntry,
    getResourceFromEndpoint,
    invalidatePublicCache,
    scheduleRequest,
    setCachedEntry,
} from "./requestManager";
import {
    idbDeleteByResource,
    idbGet,
    idbSet,
    isDataEqual,
} from "./persistentCache";

// Coalesce pending reads & SWR-cache public unauthenticated GETs only.
// Never cache authenticated, admin, CRM, or private endpoints.
const TOKEN_KEY = "ppi_admin_token";
const USER_KEY = "ppi_admin_user";

const PRIVATE_ENDPOINT_PREFIXES = [
    "/auth",
    "/admin",
    "/enquiries",
    "/leads",
    "/dashboard",
    "/uploads",
    "/floor-plans/enquiries",
    "/careers/applications",
    "/crm",
    "/v1/partner",
];

const inFlightGets = new Map();
const CHANGE = "ppi:content-change";

export function clearApiCache(resource = "") {
    if (!resource) {
        inFlightGets.clear();
        invalidatePublicCache();
        if (typeof window !== "undefined") {
            idbDeleteByResource("").catch(() => {});
        }
        return;
    }
    invalidatePublicCache(resource);
    if (typeof window !== "undefined") {
        idbDeleteByResource(resource).catch(() => {});
    }
    const clean = `/${String(resource).trim().toLowerCase()}`;
    for (const key of inFlightGets.keys()) {
        if (key.toLowerCase().includes(clean)) inFlightGets.delete(key);
    }
}

function isPrivateEndpoint(endpoint = "") {
    const clean = String(endpoint || "").split("?")[0].toLowerCase();
    return PRIVATE_ENDPOINT_PREFIXES.some(
        (prefix) => clean === prefix || clean.startsWith(`${prefix}/`)
    );
}

function publishChange(endpoint) {
    const resource = getResourceFromEndpoint(endpoint);
    clearApiCache();
    if (typeof window === "undefined") return;
    window.dispatchEvent(new CustomEvent(CHANGE, { detail: resource }));
    try {
        localStorage.setItem(CHANGE, JSON.stringify({ resource, time: Date.now() }));
    } catch {
        // Same-tab updates still work with storage disabled.
    }
}

export function onContentChange(callback) {
    const receive = event => callback(event.detail);
    const storage = event => {
        if (event.key !== CHANGE || !event.newValue) return;
        clearApiCache();
        try { callback(JSON.parse(event.newValue).resource); }
        catch (error) { console.warn("Invalid content change event", error); }
    };
    const restore = event => {
        if (event.persisted) {
            clearApiCache();
            callback();
        }
    };
    window.addEventListener(CHANGE, receive);
    window.addEventListener("storage", storage);
    window.addEventListener("pageshow", restore);
    return () => {
        window.removeEventListener(CHANGE, receive);
        window.removeEventListener("storage", storage);
        window.removeEventListener("pageshow", restore);
    };
}

export function getApiBaseUrl() {
    const url = (process.env.NEXT_PUBLIC_API_URL || "").trim().replace(/\/+$/, "");
    if (!url) return "";
    return url.endsWith("/api") ? url : `${url}/api`;
}

export function buildApiUrl(path = "") {
    const base = getApiBaseUrl();
    if (!path) return base;
    const cleanPath = path.startsWith("/") ? path : `/${path}`;
    return `${base}${cleanPath}`;
}

export function isBackendConfigured() {
    return Boolean(getApiBaseUrl());
}

export function getAuthToken() {
    if (typeof window === "undefined") return null;
    try {
        return localStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(TOKEN_KEY);
    } catch {
        return null;
    }
}

export function setAuthSession(token, user, remember = true) {
    if (typeof window === "undefined") return;
    try {
        const primary = remember ? localStorage : sessionStorage;
        const secondary = remember ? sessionStorage : localStorage;
        secondary.removeItem(TOKEN_KEY);
        secondary.removeItem(USER_KEY);
        if (token) primary.setItem(TOKEN_KEY, token);
        if (user) primary.setItem(USER_KEY, JSON.stringify(user));
    } catch {
        // Ignore storage quota errors
    }
}

export function clearAuthSession() {
    if (typeof window === "undefined") return;
    try {
        localStorage.removeItem(TOKEN_KEY);
        localStorage.removeItem(USER_KEY);
        sessionStorage.removeItem(TOKEN_KEY);
        sessionStorage.removeItem(USER_KEY);
    } catch {
        // Ignore
    }
}

export function getStoredUser() {
    if (typeof window === "undefined") return null;
    try {
        const raw = localStorage.getItem(USER_KEY) || sessionStorage.getItem(USER_KEY);
        return raw ? JSON.parse(raw) : null;
    } catch {
        return null;
    }
}

export class ApiError extends Error {
    constructor(message, status = 500, data = null) {
        super(message);
        this.name = "ApiError";
        this.status = status;
        this.data = data;
    }
}

async function request(url, options, isRead, expireSession) {
    const { timeoutMs = 12000, signal, ...init } = options;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), timeoutMs);
    const cancel = () => controller.abort();
    if (signal?.aborted) cancel();
    signal?.addEventListener("abort", cancel, { once: true });
    try {
        const maxRetries = isRead ? 2 : 0;
        for (let attempt = 0; ; attempt++) {
            const retry = attempt < maxRetries;
            let response;
            try {
                // Public reads allow short browser/SWR reuse via requestManager while
                // private/authenticated reads always bypass HTTP cache.
                const cache = typeof window === "undefined" ? undefined : "no-store";
                response = await fetch(url, { ...init, cache, signal: controller.signal });
            } catch (error) {
                if (!retry || controller.signal.aborted) throw error;
            }
            if (retry && (!response || [502, 503, 504].includes(response.status))) {
                await response?.body?.cancel();
                const backoffMs = Math.min(1200, 250 * Math.pow(2, attempt));
                await new Promise(resolve => setTimeout(resolve, backoffMs));
                continue;
            }
            if (response.status === 401 && expireSession) expireSession();
            if (response.status === 204 || response.status === 205 || init.method === "HEAD") {
                if (!response.ok) throw new ApiError("Request failed", response.status);
                return null;
            }
            const json = response.headers.get("content-type")?.includes("json");
            const text = await response.text();
            let payload;
            if (json) {
                try { payload = JSON.parse(text); }
                catch { throw new ApiError("Invalid API response", response.ok ? 502 : response.status); }
            }
            if (!response.ok || payload?.success === false) {
                throw new ApiError(payload?.message || payload?.error || "Request failed", response.ok ? 502 : response.status, payload);
            }
            if (!json) throw new ApiError("Expected a JSON response", 502);
            return payload?.data !== undefined ? payload.data : payload;
        }
    } catch (error) {
        if (signal?.aborted) throw error;
        if (controller.signal.aborted) throw new ApiError("Request timed out", 503);
        if (error instanceof ApiError) throw error;
        throw new ApiError(error.message || "Network error", 503);
    } finally {
        clearTimeout(timer);
        signal?.removeEventListener("abort", cancel);
    }
}

export async function apiRequest(endpoint, options = {}, session) {
    const url = buildApiUrl(endpoint);
    if (!isBackendConfigured()) {
        console.error("Missing NEXT_PUBLIC_API_URL");
        throw new ApiError("Backend API URL is not configured.", 503);
    }
    const token = session ? session.token : getAuthToken();
    const expireSession = session ? session.expire : () => {
        if (!token || getAuthToken() !== token) return;
        clearAuthSession();
        window.dispatchEvent(new CustomEvent("ppi:session-expired"));
    };
    const method = (options.method ?? "GET").toUpperCase();
    const isRead = method === "GET" || method === "HEAD";
    const headers = new Headers(options.headers);
    if (token && !headers.has("Authorization")) headers.set("Authorization", "Bearer " + token);
    if (!isRead && !(options.body instanceof FormData) && !headers.has("Content-Type")) {
        headers.set("Content-Type", "application/json");
    }

    // Only public, unauthenticated browser GETs participate in SWR cache & concurrency queue.
    const isBrowser = typeof window !== "undefined";
    const isPublicGet = isBrowser && isRead && !headers.has("Authorization") && !isPrivateEndpoint(endpoint) && !options.skipCache;
    const priority = options.priority || (isPublicGet ? "normal" : "critical");
    const resource = getResourceFromEndpoint(endpoint);
    const cacheKey = isPublicGet ? `${method}:${url}` : null;

    const share = isRead && !options.signal && !options.skipCache;
    const key = cacheKey || (share && JSON.stringify([url, method, [...headers], options.timeoutMs, options.credentials, session?.scope]));
    if (share && inFlightGets.has(key)) return inFlightGets.get(key);

    if (cacheKey && !options.forceRefresh) {
        const triggerBgRefresh = (previousData) => {
            if (inFlightGets.has(cacheKey)) return;
            const bgGen = beginRequestGeneration(resource);
            const bgPromise = scheduleRequest("low", () =>
                request(url, { ...options, method, headers, signal: undefined }, isRead, expireSession)
            )
                .then((freshData) => {
                    setCachedEntry(cacheKey, freshData, { resource, generation: bgGen });
                    idbSet(cacheKey, freshData, { resource }).catch(() => {});
                    if (!isDataEqual(previousData, freshData) && typeof window !== "undefined") {
                        window.dispatchEvent(new CustomEvent("ppi:cache-refreshed", { detail: { endpoint, resource } }));
                    }
                    return freshData;
                })
                .catch(() => {})
                .finally(() => {
                    if (inFlightGets.get(cacheKey) === bgPromise) inFlightGets.delete(cacheKey);
                });
            inFlightGets.set(cacheKey, bgPromise);
        };

        const cached = getCachedEntry(cacheKey);
        if (cached) {
            if (cached.isFresh) return cached.data;
            triggerBgRefresh(cached.data);
            return cached.data;
        }

        // Hydrate from IndexedDB inside a shared in-flight promise so simultaneous callers NEVER duplicate fetches!
        const reqGen = beginRequestGeneration(resource);
        const runner = () => request(url, { ...options, method, headers }, isRead, expireSession);
        const idbCoalesced = (async () => {
            const persisted = await idbGet(cacheKey);
            if (persisted?.data !== undefined && persisted?.data !== null) {
                setCachedEntry(cacheKey, persisted.data, { resource, generation: beginRequestGeneration(resource) });
                if (inFlightGets.get(cacheKey) === idbCoalesced) inFlightGets.delete(cacheKey);
                triggerBgRefresh(persisted.data);
                return persisted.data;
            }
            const fresh = await scheduleRequest(priority, runner, options.signal);
            setCachedEntry(cacheKey, fresh, { resource, generation: reqGen });
            idbSet(cacheKey, fresh, { resource }).catch(() => {});
            return fresh;
        })()
            .catch(error => {
                if (!options.signal?.aborted) console.error("API request failed", method, endpoint.split("?")[0], error.status);
                throw error;
            })
            .finally(() => {
                if (inFlightGets.get(cacheKey) === idbCoalesced) inFlightGets.delete(cacheKey);
            });
        if (share) inFlightGets.set(cacheKey, idbCoalesced);
        return idbCoalesced;
    }

    const reqGen = isPublicGet ? beginRequestGeneration(resource) : undefined;
    const runner = () => request(url, { ...options, method, headers }, isRead, expireSession);
    const pending = (isPublicGet ? scheduleRequest(priority, runner, options.signal) : runner())
        .then(result => {
            if (isPublicGet && cacheKey) {
                setCachedEntry(cacheKey, result, { resource, generation: reqGen });
                idbSet(cacheKey, result, { resource }).catch(() => {});
            }
            if (!isRead) publishChange(endpoint);
            return result;
        })
        .catch(error => {
            if (!options.signal?.aborted) console.error("API request failed", method, endpoint.split("?")[0], error.status);
            throw error;
        })
        .finally(() => {
            if (share && inFlightGets.get(key) === pending) inFlightGets.delete(key);
        });
    if (share) inFlightGets.set(key, pending);
    return pending;
}
