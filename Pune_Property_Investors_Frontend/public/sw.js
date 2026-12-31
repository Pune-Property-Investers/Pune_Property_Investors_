/* ============================================================================
 * Pune Property Investors — Production Service Worker (v1)
 * Strategies:
 *   - Cache First: immutable static assets (JS/CSS chunks, fonts, icons, logos, images)
 *   - Stale-While-Revalidate: eligible public CMS / reference API GETs
 *   - Network First: freshness-sensitive public property listings & details
 *   - Network Only: auth, admin, CRM, leads, uploads, career apps, videos & non-GETs
 * Never reloads active user tabs automatically.
 * ============================================================================ */

const CACHE_VERSION = "v2";
const SHELL_CACHE = `ppi-shell-${CACHE_VERSION}`;
const STATIC_CACHE = `ppi-static-${CACHE_VERSION}`;
const MEDIA_CACHE = `ppi-media-${CACHE_VERSION}`;
const API_CACHE = `ppi-api-${CACHE_VERSION}`;
const ACTIVE_CACHES = new Set([SHELL_CACHE, STATIC_CACHE, MEDIA_CACHE, API_CACHE]);

const MAX_MEDIA_ENTRIES = 80;
const MAX_API_ENTRIES = 50;

// Strictly bypassed (NEVER cached in Service Worker)
const NETWORK_ONLY_API_PREFIXES = [
    "/api/auth",
    "/api/admin",
    "/api/enquiries",
    "/api/leads",
    "/api/dashboard",
    "/api/uploads",
    "/api/floor-plans/enquiries",
    "/api/careers/applications",
    "/api/crm",
    "/api/v1/partner",
    "/api/v2/cache-version",
];

const NETWORK_FIRST_API_PREFIXES = [
    "/api/properties",
    "/api/floor-plans",
    "/api/articles",
    "/api/careers/jobs",
];

const SWR_API_PREFIXES = [
    "/api/content/public",
    "/api/content/testimonials",
    "/api/content/advertisements",
    "/api/content/festival-celebration",
    "/api/hero-settings",
    "/api/locations",
    "/api/developers",
    "/api/trust-stats",
    "/api/trust-highlights",
    "/api/workflow-steps",
    "/api/featured-projects",
    "/api/featured-properties",
    "/api/new-launches",
    "/api/upcoming-projects",
    "/api/property-shorts",
    "/api/v2/homepage",
    "/api/seo/public",
];

const SHELL_PRECACHE = [
    "/fonts/inter-latin.woff2",
    "/fonts/playfair-display-latin.woff2",
    "/images/hero-poster-1280.webp",
    "/images/hero-mobile-poster.webp",
    "/images/logo.webp",
    "/favicon-48x48.png",
    "/icon-192x192.png",
];

self.addEventListener("install", (event) => {
    event.waitUntil(
        caches
            .open(SHELL_CACHE)
            .then((cache) =>
                Promise.allSettled(
                    SHELL_PRECACHE.map((url) =>
                        fetch(url, { cache: "no-cache" }).then((resp) => {
                            if (resp.ok) return cache.put(url, resp);
                        })
                    )
                )
            )
            // Keep existing SW active until safe or user requests SKIP_WAITING
            .then(() => undefined)
    );
});

self.addEventListener("activate", (event) => {
    event.waitUntil(
        caches
            .keys()
            .then((keys) =>
                Promise.all(
                    keys
                        .filter((key) => key.startsWith("ppi-") && !ACTIVE_CACHES.has(key))
                        .map((key) => caches.delete(key))
                )
            )
            .then(() => self.clients.claim())
    );
});

self.addEventListener("message", (event) => {
    const data = event.data || {};
    if (data.type === "SKIP_WAITING") {
        self.skipWaiting();
    } else if (data.type === "INVALIDATE_API_CACHE") {
        event.waitUntil(invalidateApiEntries(data.resource || ""));
    } else if (data.type === "CLEAR_ALL_PUBLIC_CACHES") {
        event.waitUntil(caches.delete(API_CACHE).then(() => caches.delete(MEDIA_CACHE)));
    }
});

async function invalidateApiEntries(resource) {
    const cache = await caches.open(API_CACHE);
    const clean = String(resource || "").trim().toLowerCase();
    if (!clean) {
        await caches.delete(API_CACHE);
        return;
    }
    const keys = await cache.keys();
    await Promise.all(
        keys.map((req) => {
            const url = req.url.toLowerCase();
            if (
                url.includes(`/api/${clean}`) ||
                url.includes("scope=layout") ||
                url.includes("scope=homepage") ||
                url.includes("/api/v2/homepage")
            ) {
                return cache.delete(req);
            }
            return Promise.resolve(false);
        })
    );
}

async function trimCache(cacheName, maxEntries) {
    const cache = await caches.open(cacheName);
    const keys = await cache.keys();
    if (keys.length <= maxEntries) return;
    const deleteCount = keys.length - maxEntries;
    await Promise.all(keys.slice(0, deleteCount).map((req) => cache.delete(req)));
}

function isVideoOrStreamRequest(url, request) {
    if (request.headers.get("range")) return true;
    const host = url.hostname.toLowerCase();
    if (host.includes("gumlet.io") || host.includes("youtube.com") || host.includes("youtube-nocookie.com") || host.includes("googlevideo.com")) {
        return true;
    }
    return /\.(mp4|webm|ogg|mov|m3u8|ts)(\?|$)/i.test(url.pathname);
}

function isPrivateApi(url, request) {
    if (request.headers.get("authorization")) return true;
    const path = url.pathname.toLowerCase();
    return NETWORK_ONLY_API_PREFIXES.some((prefix) => path === prefix || path.startsWith(`${prefix}/`));
}

function matchesPrefix(pathname, prefixes) {
    const path = pathname.toLowerCase();
    return prefixes.some((prefix) => path === prefix || path.startsWith(`${prefix}/`));
}

function isImmutableStaticAsset(url) {
    const path = url.pathname;
    if (path.startsWith("/_next/static/")) return true;
    if (path.startsWith("/fonts/")) return true;
    if (/\.(woff2?|ttf|otf|ico|svg)$/i.test(path)) return true;
    if (path.startsWith("/logo/") || path.startsWith("/developers/") || path.startsWith("/favicon") || path.startsWith("/icon-") || path.startsWith("/apple-touch-icon")) {
        return true;
    }
    return false;
}

function isCacheableImage(url) {
    if (!/\.(webp|avif|png|jpe?g|gif)(\?|$)/i.test(url.pathname)) return false;
    // Skip private resume downloads
    if (url.pathname.toLowerCase().includes("/careers/applications")) return false;
    return true;
}

async function cacheFirst(request, cacheName, maxEntries = 0) {
    const cache = await caches.open(cacheName);
    const cached = await cache.match(request);
    if (cached) return cached;

    try {
        const resp = await fetch(request);
        if (resp && resp.ok && (resp.type === "basic" || resp.type === "cors")) {
            cache.put(request, resp.clone()).then(() => {
                if (maxEntries > 0) trimCache(cacheName, maxEntries).catch(() => {});
            }).catch(() => {});
        }
        return resp;
    } catch {
        return new Response("", { status: 504, statusText: "Offline" });
    }
}

async function staleWhileRevalidate(request, cacheName, maxEntries = 0) {
    const cache = await caches.open(cacheName);
    const cached = await cache.match(request);

    const networkPromise = fetch(request)
        .then((resp) => {
            if (resp && resp.ok && !resp.headers.get("cache-control")?.includes("no-store")) {
                cache.put(request, resp.clone()).then(() => {
                    if (maxEntries > 0) trimCache(cacheName, maxEntries).catch(() => {});
                }).catch(() => {});
            }
            return resp;
        })
        .catch(() => null);

    if (cached) {
        networkPromise.catch(() => {});
        return cached;
    }

    const fresh = await networkPromise;
    return fresh || new Response(JSON.stringify({ success: false, message: "Offline" }), {
        status: 503,
        headers: { "Content-Type": "application/json" },
    });
}

async function networkFirst(request, cacheName, maxEntries = 0) {
    const cache = await caches.open(cacheName);
    try {
        const resp = await fetch(request);
        if (resp && resp.ok && !resp.headers.get("cache-control")?.includes("no-store")) {
            cache.put(request, resp.clone()).then(() => {
                if (maxEntries > 0) trimCache(cacheName, maxEntries).catch(() => {});
            }).catch(() => {});
        }
        return resp;
    } catch {
        const cached = await cache.match(request);
        if (cached) return cached;
        return new Response(JSON.stringify({ success: false, message: "Offline" }), {
            status: 503,
            headers: { "Content-Type": "application/json" },
        });
    }
}

self.addEventListener("fetch", (event) => {
    const { request } = event;
    if (request.method !== "GET") return;

    const url = new URL(request.url);

    // Never intercept video streams, range requests, admin/SEO panels, or dev HMR
    if (isVideoOrStreamRequest(url, request)) return;
    if (url.pathname.startsWith("/admin") || url.pathname.startsWith("/seo/") || url.pathname === "/seo") return;
    if (url.pathname.startsWith("/_next/webpack-hmr")) return;

    // API traffic handling
    if (url.pathname.startsWith("/api/")) {
        if (isPrivateApi(url, request)) return; // Network Only

        // Use SWR for property link lookups even though /api/properties is Network First
        if (url.pathname === "/api/properties" && url.searchParams.get("view") === "links") {
            event.respondWith(staleWhileRevalidate(request, API_CACHE, MAX_API_ENTRIES));
            return;
        }

        if (matchesPrefix(url.pathname, SWR_API_PREFIXES)) {
            event.respondWith(staleWhileRevalidate(request, API_CACHE, MAX_API_ENTRIES));
            return;
        }

        if (matchesPrefix(url.pathname, NETWORK_FIRST_API_PREFIXES)) {
            event.respondWith(networkFirst(request, API_CACHE, MAX_API_ENTRIES));
            return;
        }
        return; // Unclassified API endpoints default to Network Only for safety
    }

    // Same-origin immutable static bundles, fonts & logos -> Cache First
    if (url.origin === self.location.origin && isImmutableStaticAsset(url)) {
        event.respondWith(cacheFirst(request, STATIC_CACHE));
        return;
    }

    // Public images (same-origin or CORS image hosts like Unsplash / media backend) -> Cache First (capped)
    if (isCacheableImage(url)) {
        event.respondWith(cacheFirst(request, MEDIA_CACHE, MAX_MEDIA_ENTRIES));
        return;
    }
});
