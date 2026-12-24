"use client";

import { useEffect, useRef } from "react";

const MAX_ACTIVE_PARTICLES = 90;
const COOLDOWN_MS = 140;

export default function CursorSnowballEffect({ config, contained = false }) {
    const canvasRef = useRef(null);
    const particlesRef = useRef([]);
    const snowballsRef = useRef([]);
    const lastBurstRef = useRef(0);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas || !config?.enabled) return;

        const ctx = canvas.getContext("2d", { alpha: true });
        if (!ctx) return;

        let rafId = null;
        let width = 0;
        let height = 0;
        let dpr = 1;
        let isPaused = typeof document !== "undefined" ? document.hidden : false;
        let pointerDownPos = null;
        let didScrollSinceDown = false;

        const measure = () => {
            const parent = contained ? canvas.parentElement : null;
            width = parent ? parent.clientWidth : window.innerWidth;
            height = parent ? parent.clientHeight : window.innerHeight;
            dpr = Math.min(window.devicePixelRatio || 1, 1.5);
            canvas.width = Math.max(1, Math.floor(width * dpr));
            canvas.height = Math.max(1, Math.floor(height * dpr));
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        };
        measure();

        const triggerBurst = (x, y) => {
            const now = performance.now();
            if (now - lastBurstRef.current < COOLDOWN_MS) return;
            lastBurstRef.current = now;

            const ballSize = Number(config.size) || 14;
            const totalDurationSec = Math.min(1.0, Math.max(0.35, (Number(config.durationMs) || 600) / 1000));
            const count = Math.min(20, Math.max(6, Number(config.particleCount) || 11));

            snowballsRef.current.push({
                x,
                y,
                r: ballSize * 0.45,
                maxR: ballSize * 0.85,
                life: 0,
                maxLife: Math.min(0.16, totalDurationSec * 0.25),
            });

            for (let i = 0; i < count; i++) {
                if (particlesRef.current.length >= MAX_ACTIVE_PARTICLES) {
                    particlesRef.current.shift();
                }
                const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.45;
                const speed = 55 + Math.random() * 95;
                particlesRef.current.push({
                    x,
                    y,
                    vx: Math.cos(angle) * speed,
                    vy: Math.sin(angle) * speed - 25,
                    r: 1.6 + Math.random() * 2.4,
                    life: 0,
                    maxLife: totalDurationSec * (0.75 + Math.random() * 0.3),
                });
            }
        };

        const targetEl = contained ? canvas.parentElement : window;

        const onPointerDown = (e) => {
            if (e.pointerType === "touch" && config.mobileTouch === false) return;
            if (e.button !== undefined && e.button !== 0 && e.pointerType === "mouse") return;
            pointerDownPos = { x: e.clientX, y: e.clientY };
            didScrollSinceDown = false;
        };

        const onScroll = () => {
            didScrollSinceDown = true;
        };

        const onPointerUp = (e) => {
            if (e.pointerType === "touch" && config.mobileTouch === false) return;
            if (!pointerDownPos || didScrollSinceDown) {
                pointerDownPos = null;
                return;
            }
            const dx = e.clientX - pointerDownPos.x;
            const dy = e.clientY - pointerDownPos.y;
            pointerDownPos = null;

            // Skip drag or text selection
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

        const tick = (now) => {
            rafId = requestAnimationFrame(tick);
            if (isPaused) {
                lastTime = now;
                return;
            }
            const dt = Math.min((now - lastTime) / 1000, 0.05);
            lastTime = now;

            const balls = snowballsRef.current;
            const particles = particlesRef.current;
            if (balls.length === 0 && particles.length === 0) {
                ctx.clearRect(0, 0, width, height);
                return;
            }

            ctx.clearRect(0, 0, width, height);

            for (let i = balls.length - 1; i >= 0; i--) {
                const b = balls[i];
                b.life += dt;
                if (b.life >= b.maxLife) {
                    balls.splice(i, 1);
                    continue;
                }
                const p = b.life / b.maxLife;
                const radius = b.r + (b.maxR - b.r) * p;
                const alpha = 0.88 * (1 - p * 0.5);
                ctx.fillStyle = `rgba(255, 255, 255, ${alpha.toFixed(3)})`;
                ctx.beginPath();
                ctx.arc(b.x, b.y, radius, 0, Math.PI * 2);
                ctx.fill();
            }

            for (let i = particles.length - 1; i >= 0; i--) {
                const pt = particles[i];
                pt.life += dt;
                if (pt.life >= pt.maxLife) {
                    particles.splice(i, 1);
                    continue;
                }
                pt.vy += 175 * dt; // gentle fall
                pt.vx *= 0.96;
                pt.x += pt.vx * dt;
                pt.y += pt.vy * dt;
                const alpha = (1 - pt.life / pt.maxLife) * 0.95;
                ctx.fillStyle = `rgba(255, 255, 255, ${alpha.toFixed(3)})`;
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
        config?.enabled,
        config?.size,
        config?.particleCount,
        config?.durationMs,
        config?.mobileTouch,
        contained,
    ]);

    if (!config?.enabled) return null;

    return (
        <canvas
            ref={canvasRef}
            className="ppi-festival-layer ppi-festival-layer--cursor"
            style={contained ? { position: "absolute" } : undefined}
            aria-hidden="true"
        />
    );
}
