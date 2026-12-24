"use client";

import { useEffect, useImperativeHandle, useRef, forwardRef } from "react";

const INTENSITY_COUNTS = {
    low: { desktop: 26, mobile: 14 },
    medium: { desktop: 46, mobile: 22 },
    high: { desktop: 78, mobile: 36 },
};

const GIFT_PALETTES = [
    { box: "#dc2626", ribbon: "#facc15" },
    { box: "#16a34a", ribbon: "#fef08a" },
    { box: "#2563eb", ribbon: "#e2e8f0" },
    { box: "#b91c1c", ribbon: "#fde047" },
    { box: "#0d9488", ribbon: "#fde68a" },
    { box: "#d97706", ribbon: "#fffbeb" },
];

const MAX_GIFTS = 24;
const MAX_SPARKLES = 70;
const MAX_CURSOR_PARTICLES = 60;
const CURSOR_COOLDOWN_MS = 160;

/**
 * Single unified Canvas + single requestAnimationFrame loop for:
 * - 3-layer Snowfall (using pre-rendered sprite for blurred flakes)
 * - Falling Christmas Gifts & Golden Sleigh Sparkles
 * - Interactive Cursor Snowball Burst
 */
const FestivalOverlayCanvas = forwardRef(function FestivalOverlayCanvas(
    { snowfallConfig, giftConfig, cursorConfig, contained = false },
    ref
) {
    const canvasRef = useRef(null);
    const giftsRef = useRef([]);
    const sparklesRef = useRef([]);
    const snowballsRef = useRef([]);
    const cursorParticlesRef = useRef([]);
    const lastBurstRef = useRef(0);

    useImperativeHandle(ref, () => ({
        spawnGift(x, y, vx = 0, vy = 0) {
            if (!giftConfig?.enabled) return;
            if (giftsRef.current.length >= MAX_GIFTS) giftsRef.current.shift();
            const baseSize = Number(giftConfig.size) || 24;
            const size = baseSize * (0.78 + Math.random() * 0.44);
            const palette = GIFT_PALETTES[Math.floor(Math.random() * GIFT_PALETTES.length)];
            giftsRef.current.push({
                x,
                y,
                vx: vx + (Math.random() - 0.5) * 65,
                vy: vy - 28 - Math.random() * 40,
                size,
                angle: (Math.random() - 0.5) * 0.5,
                spin: (Math.random() - 0.5) * 2.6,
                palette,
                alpha: 1,
            });

            const sparkleCount = Math.min(8, Math.round(6 * (Number(giftConfig.sparkleIntensity) || 1)));
            for (let i = 0; i < sparkleCount; i++) {
                if (sparklesRef.current.length >= MAX_SPARKLES) sparklesRef.current.shift();
                const ang = Math.random() * Math.PI * 2;
                const spd = 24 + Math.random() * 68;
                sparklesRef.current.push({
                    x,
                    y,
                    vx: Math.cos(ang) * spd,
                    vy: Math.sin(ang) * spd,
                    r: 1.4 + Math.random() * 1.8,
                    life: 0,
                    maxLife: 0.4 + Math.random() * 0.3,
                    color: i % 2 === 0 ? "253, 224, 71" : "255, 255, 255",
                });
            }
        },
        spawnTrailSparkle(x, y, intensity = 1) {
            if (sparklesRef.current.length >= MAX_SPARKLES) sparklesRef.current.shift();
            sparklesRef.current.push({
                x: x + (Math.random() - 0.5) * 12,
                y: y + (Math.random() - 0.5) * 8,
                vx: (Math.random() - 0.5) * 16,
                vy: 10 + Math.random() * 20,
                r: (1.2 + Math.random() * 1.7) * Math.min(1.4, Math.max(0.6, intensity)),
                life: 0,
                maxLife: 0.45 + Math.random() * 0.35,
                color: Math.random() > 0.25 ? "250, 204, 21" : "254, 240, 138",
            });
        },
    }));

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas) return;
        const ctx = canvas.getContext("2d", { alpha: true });
        if (!ctx) return;

        let rafId = null;
        let width = 0;
        let height = 0;
        let dpr = 1;
        let isPaused = typeof document !== "undefined" ? document.hidden : false;
        let pointerDownPos = null;
        let didScrollSinceDown = false;

        // Pre-render a soft blurred snowflake sprite once (eliminates per-frame createRadialGradient)
        const spriteSize = 24;
        const spriteCanvas = document.createElement("canvas");
        spriteCanvas.width = spriteSize;
        spriteCanvas.height = spriteSize;
        const sCtx = spriteCanvas.getContext("2d");
        if (sCtx) {
            const half = spriteSize / 2;
            const grad = sCtx.createRadialGradient(half, half, 0, half, half, half);
            grad.addColorStop(0, "rgba(255, 255, 255, 1)");
            grad.addColorStop(0.5, "rgba(241, 245, 249, 0.55)");
            grad.addColorStop(1, "rgba(255, 255, 255, 0)");
            sCtx.fillStyle = grad;
            sCtx.fillRect(0, 0, spriteSize, spriteSize);
        }

        const measure = () => {
            const parent = contained ? canvas.parentElement : null;
            width = parent ? parent.clientWidth : window.innerWidth;
            height = parent ? parent.clientHeight : window.innerHeight;
            const isMobile = width < 768;
            dpr = isMobile ? 1 : Math.min(window.devicePixelRatio || 1, 1.25);
            canvas.width = Math.max(1, Math.floor(width * dpr));
            canvas.height = Math.max(1, Math.floor(height * dpr));
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        };
        measure();

        // Build snowfall particles
        const snowEnabled = Boolean(snowfallConfig?.enabled);
        const intensity = INTENSITY_COUNTS[snowfallConfig?.intensity] || INTENSITY_COUNTS.medium;
        const sizeScale = Number(snowfallConfig?.flakeSize) || 1;
        const snowSpeedScale = Number(snowfallConfig?.fallingSpeed) || 1;
        const windScale = Number(snowfallConfig?.windIntensity) || 1;
        const isMobile = width < 768;
        const maxFlakes = !snowEnabled
            ? 0
            : contained
                ? Math.min(28, intensity.mobile)
                : isMobile
                    ? intensity.mobile
                    : intensity.desktop;

        const flakes = Array.from({ length: maxFlakes }, (_, i) => {
            const layer = i % 3;
            const baseRadius =
                layer === 0 ? 1.1 + Math.random() * 0.8 : layer === 1 ? 1.8 + Math.random() * 1.2 : 2.8 + Math.random() * 1.8;
            return {
                x: Math.random() * width,
                y: Math.random() * height,
                r: baseRadius * sizeScale,
                layer,
                vy: (layer === 0 ? 22 : layer === 1 ? 38 : 54) * (0.75 + Math.random() * 0.5) * snowSpeedScale,
                vxBase: (Math.random() - 0.35) * 14 * windScale,
                phase: Math.random() * Math.PI * 2,
                swayAmp: (7 + Math.random() * 12) * windScale,
                swayFreq: 0.6 + Math.random() * 0.7,
                alpha: layer === 0 ? 0.35 + Math.random() * 0.25 : layer === 1 ? 0.55 + Math.random() * 0.25 : 0.75 + Math.random() * 0.2,
            };
        });

        // Cursor snowball burst handler
        const triggerBurst = (x, y) => {
            if (!cursorConfig?.enabled) return;
            const now = performance.now();
            if (now - lastBurstRef.current < CURSOR_COOLDOWN_MS) return;
            lastBurstRef.current = now;

            const ballSize = Number(cursorConfig.size) || 14;
            const totalDurationSec = Math.min(1.0, Math.max(0.35, (Number(cursorConfig.durationMs) || 600) / 1000));
            const count = Math.min(16, Math.max(6, Number(cursorConfig.particleCount) || 11));

            snowballsRef.current.push({
                x,
                y,
                r: ballSize * 0.45,
                maxR: ballSize * 0.85,
                life: 0,
                maxLife: Math.min(0.16, totalDurationSec * 0.25),
            });

            for (let i = 0; i < count; i++) {
                if (cursorParticlesRef.current.length >= MAX_CURSOR_PARTICLES) {
                    cursorParticlesRef.current.shift();
                }
                const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
                const speed = 55 + Math.random() * 90;
                cursorParticlesRef.current.push({
                    x,
                    y,
                    vx: Math.cos(angle) * speed,
                    vy: Math.sin(angle) * speed - 25,
                    r: 1.6 + Math.random() * 2.2,
                    life: 0,
                    maxLife: totalDurationSec * (0.75 + Math.random() * 0.3),
                });
            }
        };

        const targetEl = contained ? canvas.parentElement : window;
        const onPointerDown = (e) => {
            if (!cursorConfig?.enabled) return;
            if (e.pointerType === "touch" && cursorConfig.mobileTouch === false) return;
            if (e.button !== undefined && e.button !== 0 && e.pointerType === "mouse") return;
            pointerDownPos = { x: e.clientX, y: e.clientY };
            didScrollSinceDown = false;
        };
        const onScroll = () => {
            didScrollSinceDown = true;
        };
        const onPointerUp = (e) => {
            if (!cursorConfig?.enabled || !pointerDownPos || didScrollSinceDown) {
                pointerDownPos = null;
                return;
            }
            if (e.pointerType === "touch" && cursorConfig.mobileTouch === false) {
                pointerDownPos = null;
                return;
            }
            const dx = e.clientX - pointerDownPos.x;
            const dy = e.clientY - pointerDownPos.y;
            pointerDownPos = null;
            if (dx * dx + dy * dy > 64) return;
            const sel = typeof window !== "undefined" ? window.getSelection?.() : null;
            if (sel && sel.type === "Range" && sel.toString().length > 0) return;

            if (contained && canvas.parentElement) {
                const rect = canvas.parentElement.getBoundingClientRect();
                triggerBurst(e.clientX - rect.left, e.clientY - rect.top);
            } else {
                triggerBurst(e.clientX, e.clientY);
            }
        };

        let lastTime = performance.now();
        const giftGravity = 220 * (Number(giftConfig?.fallingSpeed) || 1);

        const tick = (now) => {
            rafId = requestAnimationFrame(tick);
            if (isPaused) {
                lastTime = now;
                return;
            }

            // Cap at ~33ms min frame step? No, smooth 60fps or 30fps: skip frame if < 22ms (~45fps cap) to keep CPU cool
            const elapsedMs = now - lastTime;
            if (elapsedMs < 22) return;
            const dt = Math.min(elapsedMs / 1000, 0.05);
            lastTime = now;
            const tSec = now * 0.001;

            const gifts = giftsRef.current;
            const sparkles = sparklesRef.current;
            const balls = snowballsRef.current;
            const cParticles = cursorParticlesRef.current;

            if (
                flakes.length === 0 &&
                gifts.length === 0 &&
                sparkles.length === 0 &&
                balls.length === 0 &&
                cParticles.length === 0
            ) {
                ctx.clearRect(0, 0, width, height);
                return;
            }

            ctx.clearRect(0, 0, width, height);

            // 1. Snowfall
            for (let i = 0; i < flakes.length; i++) {
                const f = flakes[i];
                const windDrift = Math.sin(tSec * f.swayFreq + f.phase) * f.swayAmp;
                f.x += (f.vxBase + windDrift) * dt;
                f.y += f.vy * dt;

                if (f.y - f.r > height) {
                    f.y = -f.r - Math.random() * 12;
                    f.x = Math.random() * width;
                }
                if (f.x - f.r > width) f.x = -f.r;
                else if (f.x + f.r < 0) f.x = width + f.r;

                if (f.layer === 2) {
                    const drawSize = f.r * 2.9;
                    ctx.globalAlpha = f.alpha;
                    ctx.drawImage(spriteCanvas, f.x - drawSize * 0.5, f.y - drawSize * 0.5, drawSize, drawSize);
                } else {
                    ctx.globalAlpha = f.alpha;
                    ctx.fillStyle = "#ffffff";
                    ctx.beginPath();
                    ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
                    ctx.fill();
                }
            }
            ctx.globalAlpha = 1;

            // 2. Sparkles (gift release + sleigh trail)
            for (let i = sparkles.length - 1; i >= 0; i--) {
                const s = sparkles[i];
                s.life += dt;
                if (s.life >= s.maxLife) {
                    sparkles.splice(i, 1);
                    continue;
                }
                s.x += s.vx * dt;
                s.y += s.vy * dt;
                ctx.fillStyle = `rgba(${s.color}, ${(1 - s.life / s.maxLife).toFixed(2)})`;
                ctx.beginPath();
                ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
                ctx.fill();
            }

            // 3. Falling Gifts
            for (let i = gifts.length - 1; i >= 0; i--) {
                const g = gifts[i];
                g.vy += giftGravity * dt;
                g.vx *= 0.992;
                g.x += g.vx * dt;
                g.y += g.vy * dt;
                g.angle += g.spin * dt;

                if (g.y > height - 90) {
                    g.alpha = Math.max(0, (height - g.y) / 90);
                }
                if (g.y > height + 30 || g.alpha <= 0.01) {
                    gifts.splice(i, 1);
                    continue;
                }

                ctx.save();
                ctx.globalAlpha = g.alpha;
                ctx.translate(g.x, g.y);
                ctx.rotate(g.angle);

                const half = g.size / 2;
                ctx.fillStyle = g.palette.box;
                ctx.fillRect(-half, -half, g.size, g.size);

                ctx.fillStyle = g.palette.ribbon;
                const rw = Math.max(3, g.size * 0.18);
                ctx.fillRect(-rw / 2, -half, rw, g.size);
                ctx.fillRect(-half, -rw / 2, g.size, rw);

                ctx.restore();
            }

            // 4. Cursor Snowball & Burst Particles
            for (let i = balls.length - 1; i >= 0; i--) {
                const b = balls[i];
                b.life += dt;
                if (b.life >= b.maxLife) {
                    balls.splice(i, 1);
                    continue;
                }
                const p = b.life / b.maxLife;
                ctx.fillStyle = `rgba(255, 255, 255, ${(0.88 * (1 - p * 0.5)).toFixed(2)})`;
                ctx.beginPath();
                ctx.arc(b.x, b.y, b.r + (b.maxR - b.r) * p, 0, Math.PI * 2);
                ctx.fill();
            }

            for (let i = cParticles.length - 1; i >= 0; i--) {
                const pt = cParticles[i];
                pt.life += dt;
                if (pt.life >= pt.maxLife) {
                    cParticles.splice(i, 1);
                    continue;
                }
                pt.vy += 175 * dt;
                pt.vx *= 0.96;
                pt.x += pt.vx * dt;
                pt.y += pt.vy * dt;
                ctx.fillStyle = `rgba(255, 255, 255, ${((1 - pt.life / pt.maxLife) * 0.95).toFixed(2)})`;
                ctx.beginPath();
                ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
                ctx.fill();
            }
        };

        const handleVisibility = () => {
            isPaused = document.hidden;
            if (!isPaused) lastTime = performance.now();
        };

        targetEl?.addEventListener("pointerdown", onPointerDown, { passive: true });
        targetEl?.addEventListener("pointerup", onPointerUp, { passive: true });
        window.addEventListener("scroll", onScroll, { passive: true });
        window.addEventListener("resize", measure, { passive: true });
        document.addEventListener("visibilitychange", handleVisibility);
        rafId = requestAnimationFrame(tick);

        return () => {
            if (rafId) cancelAnimationFrame(rafId);
            targetEl?.removeEventListener("pointerdown", onPointerDown);
            targetEl?.removeEventListener("pointerup", onPointerUp);
            window.removeEventListener("scroll", onScroll);
            window.removeEventListener("resize", measure);
            document.removeEventListener("visibilitychange", handleVisibility);
        };
    }, [
        snowfallConfig?.enabled,
        snowfallConfig?.intensity,
        snowfallConfig?.flakeSize,
        snowfallConfig?.fallingSpeed,
        snowfallConfig?.windIntensity,
        giftConfig?.enabled,
        giftConfig?.size,
        giftConfig?.fallingSpeed,
        giftConfig?.sparkleIntensity,
        cursorConfig?.enabled,
        cursorConfig?.size,
        cursorConfig?.particleCount,
        cursorConfig?.durationMs,
        cursorConfig?.mobileTouch,
        contained,
    ]);

    return (
        <canvas
            ref={canvasRef}
            className="ppi-festival-layer ppi-festival-layer--snow"
            style={contained ? { position: "absolute" } : undefined}
            aria-hidden="true"
        />
    );
});

export default FestivalOverlayCanvas;
