/**
 * Centralized API Client for Pune Property Investors
 * Uses NEXT_PUBLIC_API_URL to connect to the backend (e.g. https://api.ppiinfra.com in production or http://localhost:5000 in dev).
 */

const TOKEN_KEY = "ppi_admin_token";
const USER_KEY = "ppi_admin_user";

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

/**
 * Core fetch wrapper with JSON parsing, Bearer auth, and session-expiry event dispatch.
 */
export async function apiRequest(endpoint, options = {}) {
    const url = buildApiUrl(endpoint);
    if (!url) {
        throw new ApiError("Backend API URL is not configured (NEXT_PUBLIC_API_URL).", 503);
    }

    const token = getAuthToken();
    const isFormData = typeof FormData !== "undefined" && options.body instanceof FormData;

    const headers = {
        ...(isFormData ? {} : { "Content-Type": "application/json" }),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(options.headers || {}),
    };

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

    return payload?.data !== undefined ? payload.data : payload;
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
