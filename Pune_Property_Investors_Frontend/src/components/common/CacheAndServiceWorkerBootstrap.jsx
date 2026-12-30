"use client";

import { useEffect } from "react";
import { buildApiUrl, clearApiCache, isBackendConfigured } from "../../services/api";
import {
    idbDeleteByResource,
    idbGetStoredVersion,
    idbSetStoredVersion,
} from "../../services/persistentCache";

const basePath = process.env.NEXT_PUBLIC_BASE_PATH || "";

/**
 * Registers the intelligent production Service Worker without ever force-reloading
 * active sessions, and silently reconciles cached public data against the server's
 * lightweight /api/v2/cache-version epoch (~90 bytes).
 */
export default function CacheAndServiceWorkerBootstrap() {
    useEffect(() => {
        if (typeof window === "undefined") return;

        // 1. Register Service Worker safely in production (skip on /admin & /seo or ?nosw=1)
        const skipSw =
            window.location.search.includes("nosw=1") ||
            process.env.NODE_ENV !== "production";

        if (!skipSw && "serviceWorker" in navigator) {
            const registerSw = () => {
                navigator.serviceWorker
                    .register(`${basePath}/sw.js`, { scope: `${basePath}/` })
                    .then((registration) => {
                        // Notify app gently if an updated SW is waiting; never force reload mid-session
                        registration.addEventListener("updatefound", () => {
                            const worker = registration.installing;
                            if (!worker) return;
                            worker.addEventListener("statechange", () => {
                                if (worker.state === "installed" && navigator.serviceWorker.controller) {
                                    window.dispatchEvent(new CustomEvent("ppi:sw-update-available"));
                                }
                            });
                        });
                    })
                    .catch(() => {
                        // Ignore registration failure cleanly (e.g. restricted webview)
                    });
            };

            if ("requestIdleCallback" in window) {
                window.requestIdleCallback(registerSw, { timeout: 2500 });
            } else {
                setTimeout(registerSw, 1200);
            }
        }

        // 2. Check lightweight backend cache version on idle to invalidate changed resources only
        if (!isBackendConfigured()) return;
        const checkVersion = async () => {
            try {
                const resp = await fetch(buildApiUrl("/v2/cache-version"), {
                    cache: "no-store",
                });
                if (!resp.ok) return;
                const payload = await resp.json();
                const remote = payload?.data;
                if (!remote || typeof remote.version !== "number") return;

                const local = await idbGetStoredVersion();
                if (!local || local.version !== remote.version) {
                    const changedList = Array.isArray(remote.recentResources)
                        ? remote.recentResources
                        : [];

                    if (!local || remote.version - (local.version || 0) > 25 || changedList.length === 0) {
                        clearApiCache();
                        await idbDeleteByResource("");
                        navigator.serviceWorker?.controller?.postMessage({
                            type: "INVALIDATE_API_CACHE",
                            resource: "",
                        });
                    } else {
                        for (const res of changedList) {
                            clearApiCache(res);
                            await idbDeleteByResource(res);
                            navigator.serviceWorker?.controller?.postMessage({
                                type: "INVALIDATE_API_CACHE",
                                resource: res,
                            });
                        }
                    }

                    await idbSetStoredVersion({
                        version: remote.version,
                        updatedAt: remote.updatedAt,
                    });
                }
            } catch {
                // Offline or transient error — keep existing cached data
            }
        };

        const timer = setTimeout(() => {
            if ("requestIdleCallback" in window) {
                window.requestIdleCallback(checkVersion, { timeout: 3000 });
            } else {
                checkVersion();
            }
        }, 800);

        return () => clearTimeout(timer);
    }, []);

    return null;
}
