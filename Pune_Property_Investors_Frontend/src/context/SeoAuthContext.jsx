"use client";

import { createContext, useContext, useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { seoService } from "../services/seo.service";
import { getSeoAuthToken, getStoredSeoUser, clearSeoAuthSession } from "../services/seoApi";

const SeoAuthContext = createContext(null);

export function SeoAuthProvider({ children }) {
    const router = useRouter();
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);
    const [sessionExpired, setSessionExpired] = useState(false);

    useEffect(() => {
        let mounted = true;
        async function hydrate() {
            const token = getSeoAuthToken();
            const stored = getStoredSeoUser();
            if (!token || !stored) {
                if (mounted) {
                    setUser(null);
                    setLoading(false);
                }
                return;
            }
            if (mounted) setUser(stored);
            try {
                const profile = await seoService.getProfile();
                if (mounted && profile) setUser(profile);
            } catch {
                if (mounted) setUser(null);
            } finally {
                if (mounted) setLoading(false);
            }
        }
        hydrate();

        const handleExpiry = () => {
            clearSeoAuthSession();
            setUser(null);
            setSessionExpired(true);
            router.replace("/seo/login");
        };

        window.addEventListener("ppi:seo-session-expired", handleExpiry);
        return () => {
            mounted = false;
            window.removeEventListener("ppi:seo-session-expired", handleExpiry);
        };
    }, [router]);

    const login = useCallback(async (credentials) => {
        setSessionExpired(false);
        const result = await seoService.login(credentials);
        setUser(result.user);
        return result;
    }, []);

    const logout = useCallback(async () => {
        await seoService.logout();
        setUser(null);
        router.replace("/seo/login");
    }, [router]);

    const hasPermission = useCallback(
        (perm) => {
            if (!user) return false;
            if (user.role === "SUPER_ADMIN" || user.role === "ADMIN") return true;
            return Array.isArray(user.permissions) && user.permissions.includes(perm);
        },
        [user]
    );

    return (
        <SeoAuthContext.Provider
            value={{
                user,
                loading,
                isAuthenticated: Boolean(user),
                sessionExpired,
                login,
                logout,
                hasPermission,
                isAdminOrManager: Boolean(user && ["SUPER_ADMIN", "ADMIN", "SEO_MANAGER"].includes(user.role)),
                isExecutive: Boolean(user && user.role === "SEO_EXECUTIVE"),
            }}
        >
            {children}
        </SeoAuthContext.Provider>
    );
}

export function useSeoAuth() {
    const ctx = useContext(SeoAuthContext);
    if (!ctx) throw new Error("useSeoAuth must be used inside SeoAuthProvider");
    return ctx;
}
