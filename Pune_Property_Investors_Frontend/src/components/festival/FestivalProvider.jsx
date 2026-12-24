"use client";

import { Component, createContext, useContext, useEffect, useMemo, useState } from "react";
import { contentService } from "../../services/content.service";
import { isBackendConfigured } from "../../services/api";
import FestivalAnimationController from "./FestivalAnimationController";
import {
    DEFAULT_FESTIVAL_CONFIG,
    isFestivalScheduleActive,
    mergeFestivalConfig,
} from "./festivalConfig";

const FestivalContext = createContext({
    config: DEFAULT_FESTIVAL_CONFIG,
    isActive: false,
});

class FestivalErrorBoundary extends Component {
    constructor(props) {
        super(props);
        this.state = { hasError: false };
    }
    static getDerivedStateFromError() {
        return { hasError: true };
    }
    componentDidCatch() {
        // Never allow decorative festival effects to crash the host page
    }
    render() {
        if (this.state.hasError) return null;
        return this.props.children;
    }
}

export function useFestival() {
    return useContext(FestivalContext);
}

export default function FestivalProvider({ children }) {
    const [config, setConfig] = useState(DEFAULT_FESTIVAL_CONFIG);
    const [ready, setReady] = useState(false);
    const [previewForced, setPreviewForced] = useState(false);
    const [nowMs, setNowMs] = useState(() => Date.now());

    useEffect(() => {
        if (typeof window !== "undefined") {
            const params = new URLSearchParams(window.location.search);
            const qp = params.get("festivalPreview");
            if (qp === "1" || qp === "true") {
                try { sessionStorage.setItem("ppi_festival_preview", "1"); } catch {}
                setPreviewForced(true);
            } else if (qp === "0" || qp === "false") {
                try { sessionStorage.removeItem("ppi_festival_preview"); } catch {}
                setPreviewForced(false);
            } else {
                try {
                    if (sessionStorage.getItem("ppi_festival_preview") === "1") {
                        setPreviewForced(true);
                    }
                } catch {}
            }
        }

        let cancelled = false;

        const loadConfig = async () => {
            if (!isBackendConfigured()) {
                if (!cancelled) setReady(true);
                return;
            }
            try {
                const res = await contentService.getFestivalCelebration();
                const data = res?.data || res;
                if (!cancelled && data && typeof data === "object") {
                    setConfig(mergeFestivalConfig(data));
                }
            } catch {
                // Keep default schedule/config if API is temporarily unavailable
            } finally {
                if (!cancelled) setReady(true);
            }
        };

        // Load celebration assets & config asynchronously after initial paint
        let idleId = null;
        let timerId = null;
        if (typeof window !== "undefined" && "requestIdleCallback" in window) {
            idleId = window.requestIdleCallback(() => loadConfig(), { timeout: 1200 });
        } else {
            timerId = setTimeout(loadConfig, 250);
        }

        const handleUpdated = (e) => {
            if (e?.detail && typeof e.detail === "object") {
                setConfig(mergeFestivalConfig(e.detail));
            } else {
                loadConfig();
            }
        };
        window.addEventListener("ppi:festival-updated", handleUpdated);

        // Re-evaluate IST schedule every 30s so start/end transitions happen automatically
        const scheduleInterval = setInterval(() => {
            setNowMs(Date.now());
        }, 30_000);

        return () => {
            cancelled = true;
            if (idleId !== null && typeof window !== "undefined" && "cancelIdleCallback" in window) {
                window.cancelIdleCallback(idleId);
            }
            if (timerId !== null) clearTimeout(timerId);
            clearInterval(scheduleInterval);
            window.removeEventListener("ppi:festival-updated", handleUpdated);
        };
    }, []);

    const isActive = useMemo(() => {
        if (!ready) return false;
        if (previewForced) return true;
        return isFestivalScheduleActive(config, nowMs);
    }, [ready, config, nowMs, previewForced]);

    const contextValue = useMemo(() => ({ config, isActive }), [config, isActive]);

    return (
        <FestivalContext.Provider value={contextValue}>
            {children}
            <FestivalErrorBoundary>
                <FestivalAnimationController
                    config={config}
                    isActive={isActive}
                    immediatePreview={previewForced || Boolean(config.forceActive)}
                />
            </FestivalErrorBoundary>
        </FestivalContext.Provider>
    );
}
