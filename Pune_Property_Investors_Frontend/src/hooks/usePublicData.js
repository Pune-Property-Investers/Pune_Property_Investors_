"use client";

import { useEffect, useReducer, useRef, useState } from "react";
import { onContentChange } from "../services/api";
import { isDataEqual } from "../services/persistentCache";

// Use stable service functions.
// Preserves previously rendered data during background refreshes to avoid layout flashes.
// Never renders data belonging to a previous route key.
export function usePublicData(load, key, resources) {
    const [version, retry] = useReducer(value => value + 1, 0);
    const [state, setState] = useState(null);
    const reqIdRef = useRef(0);

    useEffect(() => onContentChange(resource => {
        if (!resource || resources.split(",").includes(resource)) retry();
    }), [resources]);

    useEffect(() => {
        if (typeof window === "undefined" || !resources) return undefined;
        const allowed = new Set(resources.split(",").map((s) => s.trim()).filter(Boolean));
        const onBgRefresh = (e) => {
            const refreshedRes = e?.detail?.resource;
            if (!refreshedRes || allowed.has(refreshedRes)) retry();
        };
        window.addEventListener("ppi:cache-refreshed", onBgRefresh);
        return () => window.removeEventListener("ppi:cache-refreshed", onBgRefresh);
    }, [resources]);

    useEffect(() => {
        if (key == null) return;
        let active = true;
        const reqId = ++reqIdRef.current;

        Promise.resolve()
            .then(() => load(key))
            .then(data => {
                if (active && reqId === reqIdRef.current) {
                    setState(prev => {
                        // Skip state replacement if refreshed payload is structurally identical
                        // (prevents flickering, unnecessary re-renders, and carousel resets)
                        if (prev?.key === key && !prev.error && isDataEqual(prev.data, data)) {
                            return prev.version === version ? prev : { ...prev, version };
                        }
                        return { key, version, data, error: null };
                    });
                }
            })
            .catch(error => {
                if (active && reqId === reqIdRef.current && error?.name !== "AbortError") {
                    setState(prev => ({
                        key,
                        version,
                        data: prev?.key === key ? prev.data : null,
                        error,
                    }));
                }
            });

        return () => { active = false; };
    }, [load, key, version]);

    const current = state?.key === key ? state : null;
    const isValidating = key != null && current?.version !== version;
    const hasData = current?.data !== undefined && current?.data !== null;
    // Keep already-displayed data visible during background revalidation
    const loading = isValidating && !hasData;
    return {
        data: current?.data,
        error: isValidating && !hasData ? null : current?.error,
        loading,
        isValidating,
        retry,
    };
}
