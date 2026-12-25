"use client";

import { useEffect } from "react";

export default function FooterSnowLayer({ config, pathname }) {
    useEffect(() => {
        if (!config?.enabled || !config?.footerAccumulation) return;

        let canvas = null;
        let rafId = null;
        let observer = null;
        let attachedFooter = null;
        let isUnmounted = false;
        let isPaused = typeof document !== "undefined" ? document.hidden : false;

        const maxHeightDesktop = Math.min(35, Math.max(18, Number(config.maxAccumulationHeight) || 28));
        const meltSpeed = Math.max(0.2, Number(config.meltingSpeed) || 1);
        const intensityMult = config.intensity === "high" ? 1.5 : config.intensity === "low" ? 0.6 : 1;

        const COLS = 96;
        const heights = new Float32Array(COLS);
        // Seed a subtle initial contour so the pile looks organic right away
        for (let i = 0; i < COLS; i++) {
            heights[i] = 2 + Math.sin(i * 0.28) * 1.2 + Math.random() * 1.4;
        }

        const attachToFooter = () => {
            if (isUnmounted) return;
            const footer = document.querySelector("footer");
            if (!footer || footer === attachedFooter) return;

            if (canvas && canvas.parentNode) {
                canvas.parentNode.removeChild(canvas);
            }

            attachedFooter = footer;
            const computedPos = window.getComputedStyle(footer).position;
            if (computedPos === "static") {
                footer.style.position = "relative";
            }

            canvas = document.createElement("canvas");
            canvas.className = "ppi-footer-snow-canvas";
            canvas.setAttribute("aria-hidden", "true");
            footer.appendChild(canvas);
        };

        attachToFooter();

        observer = new MutationObserver(() => {
            if (!attachedFooter || !document.body.contains(attachedFooter)) {
                attachedFooter = null;
                attachToFooter();
            }
        });
        observer.observe(document.body, { childList: true, subtree: true });

        let lastTime = performance.now();

        const tick = (now) => {
            rafId = requestAnimationFrame(tick);
            if (isPaused || !canvas || !attachedFooter) {
                lastTime = now;
                return;
            }
            const dt = Math.min((now - lastTime) / 1000, 0.08);
            lastTime = now;

            const width = attachedFooter.clientWidth || window.innerWidth;
            const isMobile = width < 768;
            const capHeight = isMobile ? Math.min(18, Math.max(10, maxHeightDesktop * 0.55)) : maxHeightDesktop;
            const canvasH = 44;
            const dpr = Math.min(window.devicePixelRatio || 1, 1.5);

            const targetW = Math.max(1, Math.floor(width * dpr));
            const targetH = Math.floor(canvasH * dpr);
            if (canvas.width !== targetW || canvas.height !== targetH) {
                canvas.width = targetW;
                canvas.height = targetH;
            }

            const ctx = canvas.getContext("2d", { alpha: true });
            if (!ctx) return;
            ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

            // Accumulate snowflakes & gradually melt when reaching max height
            const dropsPerFrame = Math.max(1, Math.round(2 * intensityMult));
            for (let d = 0; d < dropsPerFrame; d++) {
                const idx = Math.floor(Math.random() * COLS);
                if (heights[idx] < capHeight) {
                    heights[idx] = Math.min(capHeight, heights[idx] + (0.28 + Math.random() * 0.35) * dt * 10);
                }
            }

            for (let i = 0; i < COLS; i++) {
                // Smooth neighboring columns for soft organic mounds
                const left = heights[(i - 1 + COLS) % COLS];
                const right = heights[(i + 1) % COLS];
                heights[i] = heights[i] * 0.94 + ((left + right) * 0.5) * 0.06;

                // Gradual melt when near max accumulation
                if (heights[i] > capHeight * 0.85) {
                    heights[i] = Math.max(capHeight * 0.55, heights[i] - 0.55 * meltSpeed * dt);
                }
            }

            ctx.clearRect(0, 0, width, canvasH);

            // Draw soft top shadow & snow body
            const stepX = width / (COLS - 1);
            ctx.beginPath();
            ctx.moveTo(0, canvasH);
            for (let i = 0; i < COLS; i++) {
                const x = i * stepX;
                const y = canvasH - heights[i];
                if (i === 0) {
                    ctx.lineTo(x, y);
                } else {
                    const prevX = (i - 1) * stepX;
                    const prevY = canvasH - heights[i - 1];
                    const midX = (prevX + x) * 0.5;
                    const midY = (prevY + y) * 0.5;
                    ctx.quadraticCurveTo(prevX, prevY, midX, midY);
                }
            }
            ctx.lineTo(width, canvasH);
            ctx.closePath();

            const grad = ctx.createLinearGradient(0, canvasH - capHeight, 0, canvasH);
            grad.addColorStop(0, "rgba(255, 255, 255, 0.96)");
            grad.addColorStop(0.55, "rgba(241, 245, 249, 0.92)");
            grad.addColorStop(1, "rgba(226, 232, 240, 0.88)");

            ctx.save();
            ctx.shadowColor = "rgba(15, 23, 42, 0.16)";
            ctx.shadowBlur = 5;
            ctx.shadowOffsetY = -2;
            ctx.fillStyle = grad;
            ctx.fill();
            ctx.restore();
        };

        const handleVisibility = () => {
            isPaused = document.hidden;
            if (!isPaused) lastTime = performance.now();
        };

        document.addEventListener("visibilitychange", handleVisibility);
        rafId = requestAnimationFrame(tick);

        return () => {
            isUnmounted = true;
            if (rafId) cancelAnimationFrame(rafId);
            if (observer) observer.disconnect();
            document.removeEventListener("visibilitychange", handleVisibility);
            if (canvas && canvas.parentNode) {
                canvas.parentNode.removeChild(canvas);
            }
        };
    }, [
        config?.enabled,
        config?.footerAccumulation,
        config?.maxAccumulationHeight,
        config?.meltingSpeed,
        config?.intensity,
        pathname,
    ]);

    return null;
}
