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
    const contextValue = useMemo(
        () => ({ config: DEFAULT_FESTIVAL_CONFIG, isActive: false }),
        []
    );

    return (
        <FestivalContext.Provider value={contextValue}>
            {children}
        </FestivalContext.Provider>
    );
}
