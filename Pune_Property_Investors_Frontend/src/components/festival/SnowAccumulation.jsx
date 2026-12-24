"use client";

import { useEffect } from "react";

const TARGET_SELECTORS = [
    ".property-card",
    ".property-listing-card",
    ".new-launch-project-card",
    ".pune-project-container",
    ".locality-card",
    ".career-culture-img-wrap",
    ".about-card",
    ".site-header",
    ".buy-properties-search-filter-box",
    '[data-festival-snow="true"]',
].join(", ");

const EXCLUDED_TAGS = new Set(["INPUT", "SELECT", "TEXTAREA", "BUTTON", "A", "LABEL", "OPTION"]);

export default function SnowAccumulation({ config, pathname }) {
    useEffect(() => {
        if (!config?.enabled || !config?.containerAccumulation) return;

        const applied = new Set();
        let intersectionObs = null;
        let scanTimer1 = null;
        let scanTimer2 = null;

        const decorate = (el) => {
            if (!el || applied.has(el) || EXCLUDED_TAGS.has(el.tagName)) return;
            if (el.closest(".admin-shell, .seo-shell")) return;

            applied.add(el);
            const h = 3.5 + Math.random() * 4;
            el.classList.add("ppi-snow-cap");
            el.style.setProperty("--ppi-snow-height", `${h.toFixed(1)}px`);
            el.style.setProperty("--ppi-snow-opacity", "0.92");

            if (intersectionObs) {
                intersectionObs.observe(el);
            } else {
                el.classList.add("ppi-snow-cap--settled");
            }
        };

        const scan = () => {
            document.querySelectorAll(TARGET_SELECTORS).forEach((node) => decorate(node));
        };

        if (typeof IntersectionObserver !== "undefined") {
            intersectionObs = new IntersectionObserver(
                (entries) => {
                    entries.forEach((entry) => {
                        if (entry.isIntersecting) {
                            entry.target.classList.add("ppi-snow-cap--settled");
                            intersectionObs?.unobserve(entry.target);
                        }
                    });
                },
                { threshold: 0.05 }
            );
        }

        // Scan after initial render and once more after async cards load (no continuous MutationObserver)
        scanTimer1 = setTimeout(scan, 400);
        scanTimer2 = setTimeout(scan, 1600);

        return () => {
            if (scanTimer1) clearTimeout(scanTimer1);
            if (scanTimer2) clearTimeout(scanTimer2);
            if (intersectionObs) intersectionObs.disconnect();
            applied.forEach((el) => {
                el.classList.remove("ppi-snow-cap", "ppi-snow-cap--settled");
                el.style.removeProperty("--ppi-snow-height");
                el.style.removeProperty("--ppi-snow-opacity");
            });
            applied.clear();
        };
    }, [config?.enabled, config?.containerAccumulation, pathname]);

    return null;
}
