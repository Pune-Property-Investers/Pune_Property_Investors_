// Coalesce pending reads only. Do not persist API responses.
const TOKEN_KEY = "ppi_admin_token";
const USER_KEY = "ppi_admin_user";

const inFlightGets = new Map();
const CHANGE = "ppi:content-change";

export function clearApiCache() {
    inFlightGets.clear();
}

function publishChange(endpoint) {
    clearApiCache();
    if (typeof window === "undefined") return;
    const resource = endpoint.split(/[/?]/).find(Boolean);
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
        for (let attempt = 0; ; attempt++) {
            const retry = isRead && attempt === 0;
            let response;
            try {
                // Next static export rejects explicit no-store during prerendering.
                // Browser reads always recheck the API, including after navigation.
                const cache = typeof window === "undefined" ? undefined : "no-store";
                response = await fetch(url, { ...init, cache, signal: controller.signal });
            } catch (error) {
                if (!retry || controller.signal.aborted) throw error;
            }
            if (retry && (!response || [502, 503, 504].includes(response.status))) {
                await response?.body?.cancel();
                await new Promise(resolve => setTimeout(resolve, 250));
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
    const share = isRead && !options.signal && !options.skipCache;
    const key = share && JSON.stringify([url, method, [...headers], options.timeoutMs, options.credentials, session?.scope]);
    if (share && inFlightGets.has(key)) return inFlightGets.get(key);
    const pending = request(url, { ...options, method, headers }, isRead, expireSession)
        .then(result => {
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
