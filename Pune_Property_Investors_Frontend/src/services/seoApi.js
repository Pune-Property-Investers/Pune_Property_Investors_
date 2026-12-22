import { getApiBaseUrl, ApiError } from "./api.js";

const SEO_TOKEN_KEY = "ppi_seo_token";
const SEO_USER_KEY = "ppi_seo_user";

export function getSeoAuthToken() {
    if (typeof window === "undefined") return null;
    try {
        return localStorage.getItem(SEO_TOKEN_KEY) || sessionStorage.getItem(SEO_TOKEN_KEY);
    } catch {
        return null;
    }
}

export function setSeoAuthSession(token, user, remember = true) {
    if (typeof window === "undefined") return;
    try {
        const primary = remember ? localStorage : sessionStorage;
        const secondary = remember ? sessionStorage : localStorage;
        secondary.removeItem(SEO_TOKEN_KEY);
        secondary.removeItem(SEO_USER_KEY);
        if (token) primary.setItem(SEO_TOKEN_KEY, token);
        if (user) primary.setItem(SEO_USER_KEY, JSON.stringify(user));
    } catch {
        // Ignore storage quota errors
    }
}

export function clearSeoAuthSession() {
    if (typeof window === "undefined") return;
    try {
        localStorage.removeItem(SEO_TOKEN_KEY);
        localStorage.removeItem(SEO_USER_KEY);
        sessionStorage.removeItem(SEO_TOKEN_KEY);
        sessionStorage.removeItem(SEO_USER_KEY);
    } catch {
        // Ignore
    }
}

export function getStoredSeoUser() {
    if (typeof window === "undefined") return null;
    try {
        const raw = localStorage.getItem(SEO_USER_KEY) || sessionStorage.getItem(SEO_USER_KEY);
        return raw ? JSON.parse(raw) : null;
    } catch {
        return null;
    }
}

export async function seoApiRequest(endpoint, options = {}) {
    const baseUrl = getApiBaseUrl();
    if (!baseUrl) {
        throw new ApiError("Backend API URL is not configured (NEXT_PUBLIC_API_URL).", 503);
    }

    const method = (options.method || "GET").toUpperCase();
    const isGet = method === "GET" || method === "HEAD";
    const token = getSeoAuthToken();
    const url = `${baseUrl}${endpoint.startsWith("/") ? endpoint : `/${endpoint}`}`;

    const headers = {
        ...(!isGet ? { "Content-Type": "application/json" } : {}),
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(options.headers || {}),
    };

    const response = await fetch(url, {
        ...options,
        method,
        headers,
    });

    if (response.status === 401) {
        clearSeoAuthSession();
        if (typeof window !== "undefined") {
            window.dispatchEvent(new CustomEvent("ppi:seo-session-expired"));
        }
        throw new ApiError("Your SEO Workspace session has expired. Please sign in again.", 401);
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
