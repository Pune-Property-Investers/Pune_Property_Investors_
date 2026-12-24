"use client";

import { useEffect, useRef } from "react";

const INTENSITY_COUNTS = {
    low: { desktop: 45, mobile: 22 },
    medium: { desktop: 85, mobile: 40 },
    high: { desktop: 135, mobile: 60 },
};

export default function SnowfallCanvas({ config, contained = false }) {
    const canvasRef = useRef(null);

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

        const intensity = INTENSITY_COUNTS[config.intensity] || INTENSITY_COUNTS.medium;
        const sizeScale = Number(config.flakeSize) || 1;
        const speedScale = Number(config.fallingSpeed) || 1;
        const windScale = Number(config.windIntensity) || 1;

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

        const isMobile = (contained ? width : window.innerWidth) < 768;
        const maxFlakes = contained
            ? Math.min(40, intensity.mobile)
            : isMobile
                ? intensity.mobile
                : intensity.desktop;

        // 3 depth layers: 0 = distant sharp, 1 = mid, 2 = foreground soft
        const flakes = Array.from({ length: maxFlakes }, (_, i) => {
            const layer = i % 3;
            const baseRadius =
                layer === 0 ? 1.1 + Math.random() * 0.9 : layer === 1 ? 1.8 + Math.random() * 1.4 : 2.8 + Math.random() * 2.0;
            return {
                x: Math.random() * width,
                y: Math.random() * height,
                r: baseRadius * sizeScale,
                layer,
                vy: (layer === 0 ? 22 : layer === 1 ? 38 : 56) * (0.75 + Math.random() * 0.5) * speedScale,
                vxBase: (Math.random() - 0.35) * 14 * windScale,
                phase: Math.random() * Math.PI * 2,
                swayAmp: (8 + Math.random() * 14) * windScale,
                swayFreq: 0.6 + Math.random() * 0.8,
                alpha: layer === 0 ? 0.35 + Math.random() * 0.25 : layer === 1 ? 0.55 + Math.random() * 0.25 : 0.72 + Math.random() * 0.23,
            };
        });

        let lastTime = performance.now();

        const tick = (now) => {
            rafId = requestAnimationFrame(tick);
            if (isPaused) {
                lastTime = now;
                return;
            }
            const dt = Math.min((now - lastTime) / 1000, 0.05);
            lastTime = now;
            const tSec = now * 0.001;

            ctx.clearRect(0, 0, width, height);

            for (let i = 0; i < flakes.length; i++) {
                const f = flakes[i];
                const windDrift = Math.sin(tSec * f.swayFreq + f.phase) * f.swayAmp;
                f.x += (f.vxBase + windDrift) * dt;
                f.y += f.vy * dt;

                if (f.y - f.r > height) {
                    f.y = -f.r - Math.random() * 12;
                    f.x = Math.random() * width;
                }
                if (f.x - f.r > width) {
                    f.x = -f.r;
                } else if (f.x + f.r < 0) {
                    f.x = width + f.r;
                }

                if (f.layer === 2) {
                    // Soft blurred foreground flake via radial gradient (fast on Canvas)
                    const grad = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.r * 1.45);
                    grad.addColorStop(0, `rgba(255, 255, 255, ${f.alpha})`);
                    grad.addColorStop(0.55, `rgba(241, 245, 249, ${f.alpha * 0.55})`);
                    grad.addColorStop(1, "rgba(255, 255, 255, 0)");
                    ctx.fillStyle = grad;
                    ctx.beginPath();
                    ctx.arc(f.x, f.y, f.r * 1.45, 0, Math.PI * 2);
                    ctx.fill();
                } else {
                    ctx.fillStyle = `rgba(255, 255, 255, ${f.alpha})`;
                    ctx.beginPath();
                    ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2);
                    ctx.fill();
                }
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
    }, [
        config?.enabled,
        config?.intensity,
        config?.flakeSize,
        config?.fallingSpeed,
        config?.windIntensity,
        contained,
    ]);

    if (!config?.enabled) return null;

    return (
        <canvas
            ref={canvasRef}
            className="ppi-festival-layer ppi-festival-layer--snow"
            style={contained ? { position: "absolute" } : undefined}
            aria-hidden="true"
        />
    );
}
