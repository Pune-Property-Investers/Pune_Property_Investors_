"use client";

import { Sparkles } from "lucide-react";
import "./HomeSectionHeader.css";

/**
 * Splits a plain-text heading so its last word renders in italic gold accent,
 * matching the "Properties in *Pune*" editorial style.
 */
function formatAccentHeading(heading, accentWord) {
    if (typeof heading !== "string") return heading;
    const trimmed = heading.trim();
    if (!trimmed) return null;

    if (accentWord && trimmed.endsWith(accentWord)) {
        const prefix = trimmed.slice(0, trimmed.length - accentWord.length);
        return (
            <>
                {prefix}
                <span>{accentWord}</span>
            </>
        );
    }

    const lastSpaceIdx = trimmed.lastIndexOf(" ");
    if (lastSpaceIdx === -1) {
        return <span>{trimmed}</span>;
    }

    return (
        <>
            {trimmed.slice(0, lastSpaceIdx + 1)}
            <span>{trimmed.slice(lastSpaceIdx + 1)}</span>
        </>
    );
}

export default function HomeSectionHeader({
    eyebrow,
    heading,
    accentWord,
    subtitle,
    className = "",
    children,
}) {
    return (
        <div className={`ppi-section-header ${className}`.trim()}>
            {eyebrow && (
                <div className="ppi-section-eyebrow-wrap">
                    <span className="ppi-section-eyebrow-line" aria-hidden="true" />
                    <span className="ppi-section-eyebrow">
                        <Sparkles size={13} strokeWidth={2} className="ppi-section-eyebrow-icon" aria-hidden="true" />
                        <span>{eyebrow}</span>
                    </span>
                    <span className="ppi-section-eyebrow-line ppi-section-eyebrow-line--right" aria-hidden="true" />
                </div>
            )}

            {heading && (
                <h2 className="ppi-section-title">
                    {formatAccentHeading(heading, accentWord)}
                </h2>
            )}

            {subtitle && <p className="ppi-section-subtitle">{subtitle}</p>}

            {children}
        </div>
    );
}
