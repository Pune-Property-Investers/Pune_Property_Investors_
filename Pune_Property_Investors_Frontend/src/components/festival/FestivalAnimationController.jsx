"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import FestivalOverlayCanvas from "./FestivalOverlayCanvas";
import SantaFlyover from "./SantaFlyover";
import FooterSnowLayer from "./FooterSnowLayer";
import SnowAccumulation from "./SnowAccumulation";
import { shouldRenderFestivalOnRoute } from "./festivalConfig";
import "./festival.css";

export default function FestivalAnimationController({
    config,
    isActive,
    contained = false,
    immediatePreview = false,
}) {
    const pathname = usePathname();
    const overlayCanvasRef = useRef(null);
    const [isMobileViewport, setIsMobileViewport] = useState(false);
    const [prefersReducedMotion, setPrefersReducedMotion] = useState(false);

    useEffect(() => {
        if (typeof window === "undefined") return;
        const checkMobile = () => setIsMobileViewport(window.innerWidth < 768);
        checkMobile();
        window.addEventListener("resize", checkMobile, { passive: true });

        const mq = window.matchMedia?.("(prefers-reduced-motion: reduce)");
        const updateMotion = () => setPrefersReducedMotion(Boolean(mq?.matches));
        updateMotion();
        mq?.addEventListener?.("change", updateMotion);

        return () => {
            window.removeEventListener("resize", checkMobile);
            mq?.removeEventListener?.("change", updateMotion);
        };
    }, []);

    if (!isActive || !config || prefersReducedMotion) return null;

    if (!contained && !shouldRenderFestivalOnRoute(pathname, config)) {
        return null;
    }

    if (isMobileViewport && config.mobileAnimations === false && !contained) {
        return null;
    }

    return (
        <>
            <FestivalOverlayCanvas
                ref={overlayCanvasRef}
                snowfallConfig={config.snowfall}
                giftConfig={config.gifts}
                cursorConfig={config.cursorSnowball}
                contained={contained}
            />
            <SantaFlyover
                santaConfig={config.santa}
                giftConfig={config.gifts}
                giftSystemRef={overlayCanvasRef}
                contained={contained}
                immediatePreview={immediatePreview}
            />
            {!contained && <FooterSnowLayer config={config.snowfall} pathname={pathname} />}
            {!contained && <SnowAccumulation config={config.snowfall} pathname={pathname} />}
        </>
    );
}
