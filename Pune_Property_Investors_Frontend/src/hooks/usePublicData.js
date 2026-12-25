"use client";

import { useEffect, useReducer, useState } from "react";
import { onContentChange } from "../services/api";

// Use stable service functions. Never render data belonging to a previous route.
export function usePublicData(load, key, resources) {
    const [version, retry] = useReducer(value => value + 1, 0);
    const [state, setState] = useState(null);
    useEffect(() => onContentChange(resource => {
        if (!resource || resources.split(",").includes(resource)) retry();
    }), [resources]);

    useEffect(() => {
        if (key == null) return;
        let active = true;
        load(key).then(data => {
            if (active) setState({ key, version, data, error: null });
        }).catch(error => {
            if (active) setState({ key, version, data: null, error });
        });
        return () => { active = false; };
    }, [load, key, version]);

    const current = state?.key === key ? state : null;
    const loading = key != null && current?.version !== version;
    return { data: current?.data, error: loading ? null : current?.error, loading, retry };
}
