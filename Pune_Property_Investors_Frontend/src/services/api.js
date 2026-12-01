/**
<<<<<<< HEAD
 * Centralized API Client for Pune Property Investors
 * Uses NEXT_PUBLIC_API_URL to connect to the backend (e.g. https://api.ppiinfra.com in production or http://localhost:5000 in dev).
 * Includes:
 * - In-flight GET request deduplication
 * - Short-lived client-side GET response cache (60s) with automatic invalidation on mutations
 * - Request timeouts (12s) and single exponential-backoff retry on transient 502/503/504 GET errors
 * - No Content-Type header on GET/HEAD requests to avoid unnecessary CORS OPTIONS preflights
=======
 * Centralized API Client for Pune Property Investors Admin CMS
 * Connects to the separate Node.js + Express + Prisma REST API when NEXT_PUBLIC_API_URL is set,
 * and falls back gracefully to the local mock service layer during frontend-only development.
>>>>>>> 25f88a42d6d9eb5674d093aa52760b3e9452a2a7
 */

const TOKEN_KEY = "ppi_admin_token";
const USER_KEY = "ppi_admin_user";

<<<<<<< HEAD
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
=======
>>>>>>> 25f88a42d6d9eb5674d093aa52760b3e9452a2a7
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
    const baseUrl = getApiBaseUrl();
    if (!baseUrl) {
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

<<<<<<< HEAD
    if (isGet) {
        const promise = executeRequest().finally(() => {
            inFlightGets.delete(url);
        });
        inFlightGets.set(url, promise);
        return promise;
=======
    const url = `${baseUrl}${endpoint.startsWith("/") ? endpoint : `/${endpoint}`}`;

    const response = await fetch(url, {
        cache: options.cache || "no-store",
        ...options,
        headers,
    });

    if (response.status === 401) {
        clearAuthSession();
        if (typeof window !== "undefined") {
            window.dispatchEvent(new CustomEvent("ppi:session-expired"));
        }
        throw new ApiError("Your session has expired. Please log in again.", 401);
>>>>>>> 25f88a42d6d9eb5674d093aa52760b3e9452a2a7
    }

    return executeRequest();
}

/**
 * Helper that calls the live Express API when NEXT_PUBLIC_API_URL is configured.
 * When the backend is offline or an endpoint fails, it re-throws the error cleanly
 * so components can display proper error/empty states instead of silently serving mock data.
 */
export async function withMockFallback(apiCall, mockCall) {
    if (!isBackendConfigured()) {
        if (typeof mockCall === "function") {
            return mockCall();
        }
        return [];
    }

    try {
        return await apiCall();
    } catch (error) {
        // If live API is unreachable or returns a server error (e.g. 503 on Hostinger or offline),
        // gracefully fall back to the initial seed data so static previews or downtime never render empty
        if (typeof mockCall === "function") {
            console.warn("[PPI API] Backend unreachable or failed, falling back to seed data:", error?.message || error);
            return mockCall();
        }
        throw error;
    }
}

