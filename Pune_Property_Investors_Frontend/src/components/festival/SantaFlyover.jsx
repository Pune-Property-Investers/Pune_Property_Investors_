"use client";

import { useEffect, useRef, useState } from "react";
import { resolveFestivalAssetUrl } from "./festivalConfig";

const TRAJECTORIES = [
    // 0: bottom-right -> top-left
    (w, h, pad) => ({
        sx: w + pad,
        sy: h * 0.82,
        cx: w * 0.48,
        cy: h * 0.34,
        ex: -pad,
        ey: h * 0.12,
        dir: -1,
    }),
    // 1: bottom-left -> top-right
    (w, h, pad) => ({
        sx: -pad,
        sy: h * 0.82,
        cx: w * 0.52,
        cy: h * 0.34,
        ex: w + pad,
        ey: h * 0.12,
        dir: 1,
    }),
    // 2: top-right -> bottom-left
    (w, h, pad) => ({
        sx: w + pad,
        sy: h * 0.15,
        cx: w * 0.5,
        cy: h * 0.38,
        ex: -pad,
        ey: h * 0.78,
        dir: -1,
    }),
    // 3: top-left -> bottom-right
    (w, h, pad) => ({
        sx: -pad,
        sy: h * 0.15,
        cx: w * 0.5,
        cy: h * 0.38,
        ex: w + pad,
        ey: h * 0.78,
        dir: 1,
    }),
    // 4: middle-right -> middle-left
    (w, h, pad) => ({
        sx: w + pad,
        sy: h * 0.44,
        cx: w * 0.5,
        cy: h * 0.24,
        ex: -pad,
        ey: h * 0.42,
        dir: -1,
    }),
    // 5: middle-left -> middle-right
    (w, h, pad) => ({
        sx: -pad,
        sy: h * 0.44,
        cx: w * 0.5,
        cy: h * 0.24,
        ex: w + pad,
        ey: h * 0.42,
        dir: 1,
    }),
];

function getResponsiveSantaWidth(viewportWidth, santaConfig) {
    if (viewportWidth < 640) return Number(santaConfig?.mobileWidth) || 130;
    if (viewportWidth < 1024) return Number(santaConfig?.tabletWidth) || 175;
    return Number(santaConfig?.desktopWidth) || 220;
}

export default function SantaFlyover({
    santaConfig,
    giftConfig,
    giftSystemRef,
    contained = false,
    immediatePreview = false,
}) {
    const containerRef = useRef(null);
    const carrierRef = useRef(null);
    const imgRef = useRef(null);
    const [assetSrc, setAssetSrc] = useState(() =>
        resolveFestivalAssetUrl(santaConfig?.assetUrl, "/images/festival/Christmas.gif")
    );
    const [santaWidth, setSantaWidth] = useState(220);

    useEffect(() => {
        setAssetSrc(resolveFestivalAssetUrl(santaConfig?.assetUrl, "/images/festival/Christmas.gif"));
    }, [santaConfig?.assetUrl]);

    useEffect(() => {
        if (!santaConfig?.enabled) return;

        let rafId = null;
        let delayTimer = null;
        let isUnmounted = false;
        let isPaused = typeof document !== "undefined" ? document.hidden : false;
        let lastIdx = -1;

        const getBounds = () => {
            const parent = contained ? containerRef.current : null;
            const w = parent ? parent.clientWidth : window.innerWidth;
            const h = parent ? parent.clientHeight : window.innerHeight;
            return { w, h };
        };

        const updateWidth = () => {
            const { w } = getBounds();
            const width = contained ? Math.min(180, getResponsiveSantaWidth(w, santaConfig)) : getResponsiveSantaWidth(w, santaConfig);
            setSantaWidth(width);
        };
        updateWidth();

        const scheduleNextFlight = (initial = false) => {
            if (isUnmounted) return;
            const minD = Math.max(1, Number(santaConfig?.minDelaySec) || 20);
            const maxD = Math.max(minD, Number(santaConfig?.maxDelaySec) || 45);
            const delayMs = immediatePreview && initial
                ? 400
                : initial
                    ? (3 + Math.random() * 6) * 1000
                    : (minD + Math.random() * (maxD - minD)) * 1000;

            delayTimer = setTimeout(startFlight, delayMs);
        };

        let loadRetries = 0;
        const startFlight = () => {
            if (isUnmounted) return;
            const carrier = carrierRef.current;
            const imgEl = imgRef.current;
            if (!carrier) {
                scheduleNextFlight(false);
                return;
            }
            if (imgEl && (!imgEl.complete || imgEl.naturalWidth === 0)) {
                if (loadRetries < 25) {
                    loadRetries++;
                    delayTimer = setTimeout(startFlight, 350);
                }
                return;
            }
            loadRetries = 0;

            const { w, h } = getBounds();
            const currentWidth = contained
                ? Math.min(180, getResponsiveSantaWidth(w, santaConfig))
                : getResponsiveSantaWidth(w, santaConfig);
            const pad = currentWidth + 40;

            let idx = 4;
            if (santaConfig?.randomDirection !== false) {
                do {
                    idx = Math.floor(Math.random() * TRAJECTORIES.length);
                } while (idx === lastIdx && TRAJECTORIES.length > 1);
            } else {
                idx = lastIdx === 4 ? 5 : 4;
            }
            lastIdx = idx;

            const path = TRAJECTORIES[idx](w, h, pad);
            const baseDurationSec = 10 + Math.random() * 5; // 10–15s
            const speedMult = Math.max(0.4, Number(santaConfig?.flightSpeed) || 1);
            const durationMs = (baseDurationSec / speedMult) * 1000;

            // Schedule 5–10 random gift drops across t in [0.14, 0.86]
            const targetGifts = giftConfig?.enabled
                ? Math.max(
                      1,
                      Math.min(
                          12,
                          Math.round((Number(giftConfig?.countPerFlight) || 7) * (0.75 + Math.random() * 0.5))
                      )
                  )
                : 0;
            const dropProgresses = Array.from({ length: targetGifts }, () => 0.14 + Math.random() * 0.72).sort(
                (a, b) => a - b
            );
            let nextDropIdx = 0;

            let startTime = performance.now();
            let lastTime = startTime;
            let trailAccumulator = 0;

            carrier.style.visibility = "visible";
            carrier.style.opacity = "1";

            const step = (now) => {
                if (isUnmounted) return;
                if (isPaused) {
                    startTime += now - lastTime;
                    lastTime = now;
                    rafId = requestAnimationFrame(step);
                    return;
                }
                const rawElapsed = now - lastTime;
                if (rawElapsed < 30) {
                    rafId = requestAnimationFrame(step);
                    return;
                }
                const dt = Math.min(rawElapsed / 1000, 0.05);
                lastTime = now;

                const t = Math.min(1, (now - startTime) / durationMs);
                const oneMinusT = 1 - t;

                // Quadratic Bezier position
                const x =
                    oneMinusT * oneMinusT * path.sx +
                    2 * oneMinusT * t * path.cx +
                    t * t * path.ex;
                const baseY =
                    oneMinusT * oneMinusT * path.sy +
                    2 * oneMinusT * t * path.cy +
                    t * t * path.ey;

                // Subtle floating/bouncing sleigh motion
                const floatAmp = 6 * (Number(santaConfig?.floatingIntensity) ?? 1);
                const bobY = Math.sin(t * Math.PI * 10) * floatAmp;
                const y = baseY + bobY;

                // Tangent for subtle pitch tilt
                const tx = 2 * oneMinusT * (path.cx - path.sx) + 2 * t * (path.ex - path.cx);
                const ty = 2 * oneMinusT * (path.cy - path.sy) + 2 * t * (path.ey - path.cy);
                const rawTilt = Math.atan2(ty, Math.abs(tx)) * (180 / Math.PI) * 0.32;
                const tiltDeg = Math.max(-10, Math.min(10, rawTilt));

                // Asset naturally faces LEFT (reindeer on left, sleigh on right).
                // dir === -1 (moving left) => scaleX(1), dir === 1 (moving right) => scaleX(-1)
                const scaleX = path.dir === -1 ? 1 : -1;
                const halfW = currentWidth / 2;
                const estHeight = currentWidth * 0.56;
                const halfH = estHeight / 2;

                carrier.style.transform = `translate3d(${(x - halfW).toFixed(1)}px, ${(y - halfH).toFixed(1)}px, 0) scaleX(${scaleX}) rotate(${tiltDeg.toFixed(2)}deg)`;

                // Rear sleigh / gift basket position in viewport coordinates
                const rearOffsetX = path.dir === -1 ? currentWidth * 0.34 : -currentWidth * 0.34;
                const basketX = x + rearOffsetX;
                const basketY = y + estHeight * 0.04;

                // Golden sparkling trail behind sleigh
                if (santaConfig?.goldenTrail !== false && giftSystemRef?.current && t > 0.05 && t < 0.95) {
                    trailAccumulator += dt;
                    if (trailAccumulator >= 0.045) {
                        trailAccumulator = 0;
                        giftSystemRef.current.spawnTrailSparkle(basketX, basketY + 6, 1);
                    }
                }

                // Release gifts from basket
                if (
                    giftConfig?.enabled &&
                    giftSystemRef?.current &&
                    nextDropIdx < dropProgresses.length &&
                    t >= dropProgresses[nextDropIdx]
                ) {
                    nextDropIdx++;
                    const vx = (tx / (durationMs / 1000)) * 0.28;
                    giftSystemRef.current.spawnGift(basketX, basketY, vx, 10);
                }

                if (t < 1) {
                    rafId = requestAnimationFrame(step);
                } else {
                    carrier.style.opacity = "0";
                    carrier.style.visibility = "hidden";
                    scheduleNextFlight(false);
                }
            };

            rafId = requestAnimationFrame(step);
        };

        const handleVisibility = () => {
            isPaused = document.hidden;
        };
        const handleResize = () => updateWidth();

        document.addEventListener("visibilitychange", handleVisibility);
        window.addEventListener("resize", handleResize, { passive: true });
        if (carrierRef.current) {
            carrierRef.current.style.opacity = "0";
            carrierRef.current.style.visibility = "hidden";
        }
        scheduleNextFlight(true);

        return () => {
            isUnmounted = true;
            if (rafId) cancelAnimationFrame(rafId);
            if (delayTimer) clearTimeout(delayTimer);
            document.removeEventListener("visibilitychange", handleVisibility);
            window.removeEventListener("resize", handleResize);
        };
    }, [
        santaConfig?.enabled,
        santaConfig?.desktopWidth,
        santaConfig?.tabletWidth,
        santaConfig?.mobileWidth,
        santaConfig?.flightSpeed,
        santaConfig?.minDelaySec,
        santaConfig?.maxDelaySec,
        santaConfig?.randomDirection,
        santaConfig?.floatingIntensity,
        santaConfig?.goldenTrail,
        giftConfig?.enabled,
        giftConfig?.countPerFlight,
        giftSystemRef,
        contained,
        immediatePreview,
    ]);

    if (!santaConfig?.enabled) return null;

    return (
        <div
            ref={containerRef}
            className="ppi-festival-layer ppi-festival-layer--santa"
            style={contained ? { position: "absolute" } : undefined}
            aria-hidden="true"
        >
            <div
                ref={carrierRef}
                className="ppi-santa-carrier"
                style={{
                    position: contained ? "absolute" : "fixed",
                    width: `${santaWidth}px`,
                }}
            >
                <img
                    ref={imgRef}
                    src={assetSrc}
                    alt=""
                    className="ppi-santa-sprite"
                    draggable={false}
                    onError={() => {
                        const fallback = resolveFestivalAssetUrl("/images/festival/Christmas.gif");
                        if (fallback && assetSrc !== fallback) {
                            setAssetSrc(fallback);
                        }
                    }}
                />
            </div>
        </div>
    );
}
