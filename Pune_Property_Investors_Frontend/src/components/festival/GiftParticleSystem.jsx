"use client";

import { useEffect, useImperativeHandle, useRef, forwardRef } from "react";

const GIFT_PALETTES = [
    { box: "#dc2626", ribbon: "#facc15" },
    { box: "#16a34a", ribbon: "#fef08a" },
    { box: "#2563eb", ribbon: "#e2e8f0" },
    { box: "#b91c1c", ribbon: "#fde047" },
    { box: "#0d9488", ribbon: "#fde68a" },
    { box: "#d97706", ribbon: "#fffbeb" },
];

const MAX_GIFTS = 30;
const MAX_SPARKLES = 120;

const GiftParticleSystem = forwardRef(function GiftParticleSystem({ config, contained = false }, ref) {
    const canvasRef = useRef(null);
    const giftsRef = useRef([]);
    const sparklesRef = useRef([]);

    useImperativeHandle(ref, () => ({
        spawnGift(x, y, vx = 0, vy = 0) {
            if (!config?.enabled) return;
            if (giftsRef.current.length >= MAX_GIFTS) {
                giftsRef.current.shift();
            }
            const baseSize = Number(config.size) || 24;
            const size = baseSize * (0.78 + Math.random() * 0.44);
            const palette = GIFT_PALETTES[Math.floor(Math.random() * GIFT_PALETTES.length)];
            giftsRef.current.push({
                x,
                y,
                vx: vx + (Math.random() - 0.5) * 70,
                vy: vy - 30 - Math.random() * 45,
                size,
                angle: (Math.random() - 0.5) * 0.5,
                spin: (Math.random() - 0.5) * 2.8,
                palette,
                alpha: 1,
            });

            const sparkleCount = Math.round(8 * (Number(config.sparkleIntensity) || 1));
            for (let i = 0; i < sparkleCount; i++) {
                if (sparklesRef.current.length >= MAX_SPARKLES) {
                    sparklesRef.current.shift();
                }
                const ang = Math.random() * Math.PI * 2;
                const spd = 25 + Math.random() * 75;
                sparklesRef.current.push({
                    x,
                    y,
                    vx: Math.cos(ang) * spd,
                    vy: Math.sin(ang) * spd,
                    r: 1.5 + Math.random() * 2.2,
                    life: 0,
                    maxLife: 0.45 + Math.random() * 0.35,
                    color: i % 2 === 0 ? "253, 224, 71" : "255, 255, 255",
                });
            }
        },
        spawnTrailSparkle(x, y, intensity = 1) {
            if (sparklesRef.current.length >= MAX_SPARKLES) {
                sparklesRef.current.shift();
            }
            sparklesRef.current.push({
                x: x + (Math.random() - 0.5) * 14,
                y: y + (Math.random() - 0.5) * 10,
                vx: (Math.random() - 0.5) * 18,
                vy: 10 + Math.random() * 22,
                r: (1.3 + Math.random() * 2.0) * Math.min(1.5, Math.max(0.6, intensity)),
                life: 0,
                maxLife: 0.55 + Math.random() * 0.45,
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

        let lastTime = performance.now();

        const tick = (now) => {
            rafId = requestAnimationFrame(tick);
            if (isPaused) {
                lastTime = now;
                return;
            }
            const dt = Math.min((now - lastTime) / 1000, 0.05);
            lastTime = now;

            const gifts = giftsRef.current;
            const sparkles = sparklesRef.current;

            if (gifts.length === 0 && sparkles.length === 0) {
                ctx.clearRect(0, 0, width, height);
                return;
            }

            ctx.clearRect(0, 0, width, height);
            const gravity = 220 * (Number(config?.fallingSpeed) || 1);

            // Update & draw sparkles
            for (let i = sparkles.length - 1; i >= 0; i--) {
                const s = sparkles[i];
                s.life += dt;
                if (s.life >= s.maxLife) {
                    sparkles.splice(i, 1);
                    continue;
                }
                s.x += s.vx * dt;
                s.y += s.vy * dt;
                const alpha = 1 - s.life / s.maxLife;
                ctx.fillStyle = `rgba(${s.color}, ${alpha.toFixed(3)})`;
                ctx.beginPath();
                ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
                ctx.fill();
            }

            // Update & draw gifts
            for (let i = gifts.length - 1; i >= 0; i--) {
                const g = gifts[i];
                g.vy += gravity * dt;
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
                // Box body
                ctx.fillStyle = g.palette.box;
                ctx.beginPath();
                ctx.roundRect(-half, -half, g.size, g.size, 3);
                ctx.fill();

                // Vertical & horizontal ribbon
                ctx.fillStyle = g.palette.ribbon;
                const rw = Math.max(3, g.size * 0.18);
                ctx.fillRect(-rw / 2, -half, rw, g.size);
                ctx.fillRect(-half, -rw / 2, g.size, rw);

                // Top bow loops
                ctx.strokeStyle = g.palette.ribbon;
                ctx.lineWidth = Math.max(1.5, g.size * 0.09);
                ctx.beginPath();
                ctx.ellipse(-g.size * 0.16, -half - 2, g.size * 0.14, g.size * 0.09, -0.35, 0, Math.PI * 2);
                ctx.ellipse(g.size * 0.16, -half - 2, g.size * 0.14, g.size * 0.09, 0.35, 0, Math.PI * 2);
                ctx.stroke();

                ctx.restore();
            }
        };

        const handleVisibility = () => {
            isPaused = document.hidden;
            if (!isPaused) lastTime = performance.now();
        };
        const handleResize = () => measure();

        document.addEventListener("visibilitychange", handleVisibility);
        window.addEventListener("resize", handleResize, { passive: true });
        rafId = requestAnimationFrame(tick);

        return () => {
            if (rafId) cancelAnimationFrame(rafId);
            document.removeEventListener("visibilitychange", handleVisibility);
            window.removeEventListener("resize", handleResize);
        };
    }, [config?.fallingSpeed, contained]);

    return (
        <canvas
            ref={canvasRef}
            className="ppi-festival-layer ppi-festival-layer--gifts"
            style={contained ? { position: "absolute" } : undefined}
            aria-hidden="true"
        />
    );
});

export default GiftParticleSystem;
