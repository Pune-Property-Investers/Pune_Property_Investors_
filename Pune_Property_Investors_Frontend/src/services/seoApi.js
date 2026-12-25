import { apiRequest } from "./api.js";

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
    const token = getSeoAuthToken();
    return apiRequest(endpoint, options, {
        scope: "seo",
        token,
        expire() {
            if (!token || token !== getSeoAuthToken()) return;
            clearSeoAuthSession();
            window.dispatchEvent(new CustomEvent("ppi:seo-session-expired"));
        },
    });
}
