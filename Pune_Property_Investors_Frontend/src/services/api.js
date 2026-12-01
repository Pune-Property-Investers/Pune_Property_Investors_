/**
 * Centralized API Client for Pune Property Investors
 * Uses NEXT_PUBLIC_API_URL to connect to the backend (e.g. https://api.ppiinfra.com in production or http://localhost:5000 in dev).
 * Includes:
 * - In-flight GET request deduplication
 * - Short-lived client-side GET response cache (60s) with automatic invalidation on mutations
 * - Request timeouts (12s) and single exponential-backoff retry on transient 502/503/504 GET errors
 * - No Content-Type header on GET/HEAD requests to avoid unnecessary CORS OPTIONS preflights
 */

const TOKEN_KEY = "ppi_admin_token";
const USER_KEY = "ppi_admin_user";

const GET_CACHE_TTL_MS = 60_000;
const DEFAULT_TIMEOUT_MS = 12_000;

const inFlightGets = new Map();
const getCache = new Map();

const PRIVATE_ENDPOINTS = ["/auth", "/enquiries", "/leads", "/dashboard", "/uploads", "/floor-plans/enquiries"];

export function clearApiCache(prefix = "") {
    if (!prefix) {
        getCache.clear();
        return;
    }
    for (const key of getCache.keys()) {
        if (key.includes(prefix)) {
            getCache.delete(key);
        }
    }
}

/**
 * Returns the raw base URL from process.env.NEXT_PUBLIC_API_URL normalized without trailing slashes.
 */
export function getApiBaseUrl() {
    const raw = process.env.NEXT_PUBLIC_API_URL || (typeof window !== "undefined" ? window.location.origin : "");
    return raw.trim().replace(/\/+$/, "");
}

/**
 * Normalizes an API route into a full URL:
 * e.g. buildApiUrl("/properties") -> "https://api.ppiinfra.com/api/properties"
 * Handles trailing slashes, leading slashes, and avoids duplicate /api/api segments.
 */
export function buildApiUrl(endpoint = "") {
    const baseUrl = getApiBaseUrl();
    if (!endpoint) return baseUrl;

    let path = endpoint.trim();
    if (!path.startsWith("/")) {
        path = `/${path}`;
    }

    // Check if baseUrl already includes /api
    const hasApiInBase = /\/api\/?$/i.test(baseUrl);
    const hasApiInPath = /^\/api(\/|$)/i.test(path);

    if (hasApiInBase && hasApiInPath) {
        // Strip duplicate /api from path
        path = path.replace(/^\/api/i, "");
    } else if (!hasApiInBase && !hasApiInPath) {
        // Prepend /api for backend route mounting
        path = `/api${path}`;
    }

    return `${baseUrl}${path}`;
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

async function fetchWithTimeout(url, fetchOptions, timeoutMs = DEFAULT_TIMEOUT_MS) {
    const controller = typeof AbortController !== "undefined" ? new AbortController() : null;
    const timeoutId = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;
    try {
        return await fetch(url, {
            ...fetchOptions,
            signal: fetchOptions.signal || (controller ? controller.signal : undefined),
        });
    } finally {
        if (timeoutId) clearTimeout(timeoutId);
    }
}

/**
 * Core fetch wrapper with JSON parsing, Bearer auth, deduplication, caching, and session-expiry event dispatch.
 */
export async function apiRequest(endpoint, options = {}) {
    const url = buildApiUrl(endpoint);
    if (!url) {
        throw new ApiError("Backend API URL is not configured (NEXT_PUBLIC_API_URL).", 503);
    }

    const method = (options.method || "GET").toUpperCase();
    const isGet = method === "GET" || method === "HEAD";
    const isPrivate = PRIVATE_ENDPOINTS.some((prefix) => endpoint.startsWith(prefix));
    const useCache = isGet && !isPrivate && options.cache !== "no-store" && !options.skipCache;

    // 1. Return from short-lived client cache if fresh
    if (useCache) {
        const cached = getCache.get(url);
        if (cached && Date.now() < cached.expiresAt) {
            return cached.data;
        }
    }

    // 2. Deduplicate identical concurrent GET requests
    if (isGet && inFlightGets.has(url)) {
        return inFlightGets.get(url);
    }

    const executeRequest = async () => {
        const token = getAuthToken();
        const isFormData = typeof FormData !== "undefined" && options.body instanceof FormData;

        // Only attach Content-Type on requests with a body (avoids CORS OPTIONS preflight on GETs)
        const headers = {
            ...(!isGet && !isFormData ? { "Content-Type": "application/json" } : {}),
            ...(token ? { Authorization: `Bearer ${token}` } : {}),
            ...(options.headers || {}),
        };

        const fetchOptions = {
            ...options,
            method,
            headers,
        };

        let response;
        try {
            response = await fetchWithTimeout(url, fetchOptions);
            // Single exponential-backoff retry for idempotent GETs on transient 502/503/504
            if (isGet && [502, 503, 504].includes(response.status)) {
                await new Promise((r) => setTimeout(r, 500));
                response = await fetchWithTimeout(url, fetchOptions);
            }
        } catch (networkErr) {
            if (isGet && networkErr?.name !== "AbortError") {
                await new Promise((r) => setTimeout(r, 500));
                response = await fetchWithTimeout(url, fetchOptions);
            } else {
                throw new ApiError(
                    networkErr?.name === "AbortError" ? "Request timed out" : (networkErr?.message || "Network error"),
                    503
                );
            }
        }

        if (response.status === 401) {
            clearAuthSession();
            if (typeof window !== "undefined") {
                window.dispatchEvent(new CustomEvent("ppi:session-expired"));
            }
            throw new ApiError("Your session has expired. Please log in again.", 401);
        }

        const contentType = response.headers.get("content-type") || "";
        const payload = contentType.includes("application/json")
            ? await response.json().catch(() => null)
            : await response.text().catch(() => null);

        if (!response.ok) {
            const msg =
                (payload && typeof payload === "object" && (payload.message || payload.error)) ||
                `Request failed with status ${response.status}`;
            throw new ApiError(msg, response.status, payload);
        }

        const result = payload?.data !== undefined ? payload.data : payload;

        if (useCache) {
            getCache.set(url, { data: result, expiresAt: Date.now() + GET_CACHE_TTL_MS });
        } else if (!isGet) {
            clearApiCache();
        }

        return result;
    };

    if (isGet) {
        const promise = executeRequest().finally(() => {
            inFlightGets.delete(url);
        });
        inFlightGets.set(url, promise);
        return promise;
    }

    return executeRequest();
}

/**
 * Helper that calls the live Express API.
 * When database/backend is not connected or returns an error, it safely falls back to local data store
 * so the user interface NEVER crashes or renders blank.
 */
export async function withMockFallback(apiCall, mockCall) {
    try {
        const res = await apiCall();
        if (res !== null && res !== undefined) {
            return res;
        }
    } catch (err) {
        console.warn("Live API call error, using local data store:", err?.message || err);
    }
    return typeof mockCall === "function" ? await mockCall() : mockCall;
}
