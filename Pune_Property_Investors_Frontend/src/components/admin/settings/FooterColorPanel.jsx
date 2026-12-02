"use client";

import { useState, useRef, useEffect, useCallback } from "react";
import { Pipette, ChevronsUpDown, ChevronDown, ChevronUp, RotateCcw, Check, Home, Film, Menu } from "lucide-react";
import { FaWhatsapp } from "react-icons/fa";

const PRESET_SWATCHES = [
    { name: "Sapphire Ocean (Default)", color: "#1b4263" },
    { name: "Midnight Navy", color: "#0f172a" },
    { name: "Slate Steel", color: "#475569" },
    { name: "Royal Charcoal", color: "#18181b" },
    { name: "Deep Emerald", color: "#064e3b" },
    { name: "Forest Teal", color: "#0e948a" },
    { name: "Imperial Plum", color: "#2e1065" },
    { name: "Rich Espresso", color: "#2c1810" },
    { name: "Burgundy Wine", color: "#4c0519" },
    { name: "Ocean Teal", color: "#0e7490" },
    { name: "Cobalt Blue", color: "#1e3a8a" },
    { name: "Obsidian Black", color: "#09090b" },
];

function clamp(val, min, max) {
    return Math.max(min, Math.min(max, val));
}

function hsvToRgb(h, s, v) {
    const sNorm = s / 100;
    const vNorm = v / 100;
    const c = vNorm * sNorm;
    const x = c * (1 - Math.abs(((h / 60) % 2) - 1));
    const m = vNorm - c;

    let r1 = 0, g1 = 0, b1 = 0;
    if (h >= 0 && h < 60) { r1 = c; g1 = x; b1 = 0; }
    else if (h >= 60 && h < 120) { r1 = x; g1 = c; b1 = 0; }
    else if (h >= 120 && h < 180) { r1 = 0; g1 = c; b1 = x; }
    else if (h >= 180 && h < 240) { r1 = 0; g1 = x; b1 = c; }
    else if (h >= 240 && h < 300) { r1 = x; g1 = 0; b1 = c; }
    else { r1 = c; g1 = 0; b1 = x; }

    return {
        r: Math.round((r1 + m) * 255),
        g: Math.round((g1 + m) * 255),
        b: Math.round((b1 + m) * 255),
    };
}

function rgbToHsv(r, g, b) {
    const rN = r / 255;
    const gN = g / 255;
    const bN = b / 255;
    const max = Math.max(rN, gN, bN);
    const min = Math.min(rN, gN, bN);
    const d = max - min;

    let h = 0;
    if (d !== 0) {
        if (max === rN) h = ((gN - bN) / d) % 6;
        else if (max === gN) h = (bN - rN) / d + 2;
        else h = (rN - gN) / d + 4;
        h = Math.round(h * 60);
        if (h < 0) h += 360;
    }

    const s = max === 0 ? 0 : Math.round((d / max) * 100);
    const v = Math.round(max * 100);
    return { h, s, v };
}

function rgbToHsl(r, g, b) {
    const rN = r / 255;
    const gN = g / 255;
    const bN = b / 255;
    const max = Math.max(rN, gN, bN);
    const min = Math.min(rN, gN, bN);
    const l = (max + min) / 2;
    let h = 0;
    let s = 0;

    if (max !== min) {
        const d = max - min;
        s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
        if (max === rN) h = (gN - bN) / d + (gN < bN ? 6 : 0);
        else if (max === gN) h = (bN - rN) / d + 2;
        else h = (rN - gN) / d + 4;
        h /= 6;
    }
    return {
        h: Math.round(h * 360),
        s: Math.round(s * 100),
        l: Math.round(l * 100),
    };
}

function rgbToHex(r, g, b, a = 1) {
    const base =
        "#" +
        [r, g, b]
            .map((v) => clamp(Math.round(v), 0, 255).toString(16).padStart(2, "0"))
            .join("");
    if (a < 0.999) {
        const alphaHex = clamp(Math.round(a * 255), 0, 255)
            .toString(16)
            .padStart(2, "0");
        return `${base}${alphaHex}`;
    }
    return base;
}

function parseColor(input) {
    const fallback = { r: 27, g: 66, b: 99, a: 1 };
    if (typeof input !== "string") return fallback;
    const str = input.trim();

    const hexMatch = str.match(/^#?([0-9a-fA-F]{3,8})$/);
    if (hexMatch) {
        const h = hexMatch[1];
        if (h.length === 3) {
            return {
                r: parseInt(h[0] + h[0], 16),
                g: parseInt(h[1] + h[1], 16),
                b: parseInt(h[2] + h[2], 16),
                a: 1,
            };
        }
        if (h.length === 6 || h.length === 8) {
            return {
                r: parseInt(h.slice(0, 2), 16),
                g: parseInt(h.slice(2, 4), 16),
                b: parseInt(h.slice(4, 6), 16),
                a: h.length === 8 ? Number((parseInt(h.slice(6, 8), 16) / 255).toFixed(2)) : 1,
            };
        }
    }

    const rgbMatch = str.match(/^rgba?\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})(?:\s*,\s*([\d.]+))?\s*\)$/i);
    if (rgbMatch) {
        return {
            r: clamp(Number(rgbMatch[1]), 0, 255),
            g: clamp(Number(rgbMatch[2]), 0, 255),
            b: clamp(Number(rgbMatch[3]), 0, 255),
            a: rgbMatch[4] !== undefined ? clamp(Number(rgbMatch[4]), 0, 1) : 1,
        };
    }

    return fallback;
}

function relativeLuminance({ r, g, b }) {
    const toLinear = (c) => {
        const s = c / 255;
        return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
    };
    return 0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
}

function getContrastRatio(bgRgb, previewType = "footer") {
    const fgRgb =
        previewType === "mobileNav"
            ? relativeLuminance(bgRgb) > 0.45
                ? { r: 30, g: 41, b: 59 }
                : { r: 248, g: 250, b: 252 }
            : previewType === "header"
                ? { r: 255, g: 255, b: 255 }
                : { r: 241, g: 247, b: 252 };
    const fgLum = relativeLuminance(fgRgb);
    const bgLum = relativeLuminance(bgRgb);
    const lighter = Math.max(fgLum, bgLum);
    const darker = Math.min(fgLum, bgLum);
    return (lighter + 0.05) / (darker + 0.05);
}

const FORMATS = ["HEX", "RGBA", "HSLA"];

export default function FooterColorPanel({
    value = "#1b4263",
    onChange,
    defaultColor = "#1b4263",
    presets = PRESET_SWATCHES,
    previewType = "footer",
}) {
    const parsedInitial = parseColor(value);
    const initialHsv = rgbToHsv(parsedInitial.r, parsedInitial.g, parsedInitial.b);

    const [hsv, setHsv] = useState(initialHsv);
    const [alpha, setAlpha] = useState(parsedInitial.a);
    const [formatIdx, setFormatIdx] = useState(0);
    const [textDraft, setTextDraft] = useState(value || "#1b4263");
    const [showContrast, setShowContrast] = useState(true);

    const svRef = useRef(null);
    const hueRef = useRef(null);
    const alphaRef = useRef(null);

    // Sync external value changes (e.g. Reset or initial load)
    useEffect(() => {
        const p = parseColor(value);
        const nextHsv = rgbToHsv(p.r, p.g, p.b);
        setHsv((prev) => {
            const prevRgb = hsvToRgb(prev.h, prev.s, prev.v);
            if (prevRgb.r === p.r && prevRgb.g === p.g && prevRgb.b === p.b) return prev;
            return nextHsv;
        });
        setAlpha(p.a);
        setTextDraft(value || "#1b4263");
    }, [value]);

    const currentRgb = hsvToRgb(hsv.h, hsv.s, hsv.v);
    const currentHsl = rgbToHsl(currentRgb.r, currentRgb.g, currentRgb.b);
    const currentHex = rgbToHex(currentRgb.r, currentRgb.g, currentRgb.b, alpha);

    const formatColorOutput = useCallback(
        (r, g, b, a, idx = formatIdx) => {
            const fmt = FORMATS[idx];
            if (fmt === "RGBA") {
                return a < 0.999 ? `rgba(${r}, ${g}, ${b}, ${a})` : `rgb(${r}, ${g}, ${b})`;
            }
            if (fmt === "HSLA") {
                const hsl = rgbToHsl(r, g, b);
                return a < 0.999
                    ? `hsla(${hsl.h}, ${hsl.s}%, ${hsl.l}%, ${a})`
                    : `hsl(${hsl.h}, ${hsl.s}%, ${hsl.l}%)`;
            }
            return rgbToHex(r, g, b, a);
        },
        [formatIdx]
    );

    const emitColor = useCallback(
        (nextHsv, nextAlpha, nextFmtIdx = formatIdx) => {
            const rgb = hsvToRgb(nextHsv.h, nextHsv.s, nextHsv.v);
            const hexOut = rgbToHex(rgb.r, rgb.g, rgb.b, nextAlpha);
            const displayOut = formatColorOutput(rgb.r, rgb.g, rgb.b, nextAlpha, nextFmtIdx);
            setTextDraft(displayOut);
            // Persist standard hex/rgba for CSS compatibility
            const persisted =
                nextAlpha < 0.999
                    ? `rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${nextAlpha})`
                    : hexOut;
            onChange?.(persisted);
        },
        [formatColorOutput, formatIdx, onChange]
    );

    const handleSvDrag = (e) => {
        const el = svRef.current;
        if (!el) return;
        const updateFromEvent = (ev) => {
            const rect = el.getBoundingClientRect();
            const x = clamp((ev.clientX - rect.left) / rect.width, 0, 1);
            const y = clamp((ev.clientY - rect.top) / rect.height, 0, 1);
            const next = { h: hsv.h, s: Math.round(x * 100), v: Math.round((1 - y) * 100) };
            setHsv(next);
            emitColor(next, alpha);
        };
        updateFromEvent(e);
        const onMove = (ev) => updateFromEvent(ev);
        const onUp = () => {
            window.removeEventListener("pointermove", onMove);
            window.removeEventListener("pointerup", onUp);
        };
        window.addEventListener("pointermove", onMove);
        window.addEventListener("pointerup", onUp);
    };

    const handleHueDrag = (e) => {
        const el = hueRef.current;
        if (!el) return;
        const updateFromEvent = (ev) => {
            const rect = el.getBoundingClientRect();
            const x = clamp((ev.clientX - rect.left) / rect.width, 0, 1);
            const next = { ...hsv, h: Math.round(x * 360) };
            setHsv(next);
            emitColor(next, alpha);
        };
        updateFromEvent(e);
        const onMove = (ev) => updateFromEvent(ev);
        const onUp = () => {
            window.removeEventListener("pointermove", onMove);
            window.removeEventListener("pointerup", onUp);
        };
        window.addEventListener("pointermove", onMove);
        window.addEventListener("pointerup", onUp);
    };

    const handleAlphaDrag = (e) => {
        const el = alphaRef.current;
        if (!el) return;
        const updateFromEvent = (ev) => {
            const rect = el.getBoundingClientRect();
            const x = clamp((ev.clientX - rect.left) / rect.width, 0, 1);
            const nextA = Number(x.toFixed(2));
            setAlpha(nextA);
            emitColor(hsv, nextA);
        };
        updateFromEvent(e);
        const onMove = (ev) => updateFromEvent(ev);
        const onUp = () => {
            window.removeEventListener("pointermove", onMove);
            window.removeEventListener("pointerup", onUp);
        };
        window.addEventListener("pointermove", onMove);
        window.addEventListener("pointerup", onUp);
    };

    const handleEyeDropper = async () => {
        if (typeof window !== "undefined" && "EyeDropper" in window) {
            try {
                const dropper = new window.EyeDropper();
                const res = await dropper.open();
                if (res?.sRGBHex) {
                    const p = parseColor(res.sRGBHex);
                    const nextHsv = rgbToHsv(p.r, p.g, p.b);
                    setHsv(nextHsv);
                    setAlpha(1);
                    emitColor(nextHsv, 1);
                }
            } catch {
                // User cancelled eyedropper
            }
        }
    };

    const handleTextChange = (raw) => {
        setTextDraft(raw);
        const trimmed = raw.trim();
        if (
            /^#?[0-9a-fA-F]{3}$|^#?[0-9a-fA-F]{6}$|^#?[0-9a-fA-F]{8}$/.test(trimmed) ||
            /^rgba?\(\s*\d{1,3}\s*,\s*\d{1,3}\s*,\s*\d{1,3}(?:\s*,\s*[\d.]+)?\s*\)$/i.test(trimmed)
        ) {
            const p = parseColor(trimmed);
            const nextHsv = rgbToHsv(p.r, p.g, p.b);
            setHsv(nextHsv);
            setAlpha(p.a);
            const normalized = trimmed.startsWith("#") || trimmed.startsWith("rgb") ? trimmed : `#${trimmed}`;
            onChange?.(normalized);
        } else if (/^(linear|radial)-gradient\(/i.test(trimmed)) {
            onChange?.(trimmed);
        }
    };

    const cycleFormat = () => {
        const nextIdx = (formatIdx + 1) % FORMATS.length;
        setFormatIdx(nextIdx);
        setTextDraft(formatColorOutput(currentRgb.r, currentRgb.g, currentRgb.b, alpha, nextIdx));
    };

    const ratio = getContrastRatio(currentRgb, previewType);
    const contrastLabel = ratio >= 7 ? "AAA Pass" : ratio >= 4.5 ? "AA Pass" : "Low Contrast";
    const contrastColor = ratio >= 4.5 ? "#34d399" : "#fbbf24";
    const isLightMobileNav = previewType === "mobileNav" && relativeLuminance(currentRgb) > 0.45;

    const pureHueCss = `hsl(${hsv.h}, 100%, 50%)`;
    const previewRgbaCss = `rgba(${currentRgb.r}, ${currentRgb.g}, ${currentRgb.b}, ${alpha})`;
    const checkerboardBg =
        "linear-gradient(45deg, #94a3b8 25%, transparent 25%), linear-gradient(-45deg, #94a3b8 25%, transparent 25%), linear-gradient(45deg, transparent 75%, #94a3b8 75%), linear-gradient(-45deg, transparent 75%, #94a3b8 75%)";

    return (
        <div
            style={{
                display: "grid",
                gridTemplateColumns: "minmax(280px, 340px) minmax(240px, 1fr)",
                gap: 18,
                alignItems: "start",
            }}
        >
            {/* Left: Chrome-DevTools Style Color Picker Panel */}
            <div
                style={{
                    background: "#20242c",
                    border: "1px solid rgba(255, 255, 255, 0.12)",
                    borderRadius: 12,
                    overflow: "hidden",
                    boxShadow: "0 16px 36px rgba(0, 0, 0, 0.38)",
                    userSelect: "none",
                }}
            >
                {/* 1. 2D Saturation / Brightness Canvas */}
                <div
                    ref={svRef}
                    onPointerDown={handleSvDrag}
                    style={{
                        position: "relative",
                        width: "100%",
                        height: 155,
                        backgroundColor: pureHueCss,
                        backgroundImage:
                            "linear-gradient(to top, #000000, transparent), linear-gradient(to right, #ffffff, transparent)",
                        cursor: "crosshair",
                    }}
                >
                    <div
                        style={{
                            position: "absolute",
                            left: `${hsv.s}%`,
                            top: `${100 - hsv.v}%`,
                            width: 14,
                            height: 14,
                            borderRadius: "50%",
                            border: "2px solid #ffffff",
                            boxShadow: "0 0 0 1px rgba(0,0,0,0.6), 0 2px 6px rgba(0,0,0,0.45)",
                            transform: "translate(-50%, -50%)",
                            pointerEvents: "none",
                        }}
                    />
                </div>

                {/* 2. Eyedropper + Swatch + Hue/Alpha Sliders */}
                <div style={{ padding: "14px 14px 12px" }}>
                    <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 14 }}>
                        <button
                            type="button"
                            onClick={handleEyeDropper}
                            title={
                                typeof window !== "undefined" && "EyeDropper" in window
                                    ? "Pick color from screen"
                                    : "Eyedropper not supported in this browser"
                            }
                            style={{
                                width: 30,
                                height: 30,
                                borderRadius: 8,
                                border: "1px solid rgba(255,255,255,0.12)",
                                background: "rgba(255,255,255,0.05)",
                                color: "#cbd5e1",
                                display: "grid",
                                placeItems: "center",
                                cursor: "pointer",
                                flexShrink: 0,
                            }}
                        >
                            <Pipette size={15} />
                        </button>

                        {/* Circular Active Swatch */}
                        <div
                            style={{
                                width: 32,
                                height: 32,
                                borderRadius: "50%",
                                backgroundImage: checkerboardBg,
                                backgroundSize: "8px 8px",
                                backgroundPosition: "0 0, 0 4px, 4px -4px, -4px 0px",
                                border: "2px solid rgba(255,255,255,0.22)",
                                overflow: "hidden",
                                flexShrink: 0,
                            }}
                        >
                            <div style={{ width: "100%", height: "100%", background: previewRgbaCss }} />
                        </div>

                        {/* Hue & Alpha Sliders */}
                        <div style={{ flex: 1, display: "flex", flexDirection: "column", gap: 10 }}>
                            {/* Hue Track */}
                            <div
                                ref={hueRef}
                                onPointerDown={handleHueDrag}
                                style={{
                                    position: "relative",
                                    height: 11,
                                    borderRadius: 999,
                                    background:
                                        "linear-gradient(to right, #ff0000 0%, #ffff00 17%, #00ff00 33%, #00ffff 50%, #0000ff 67%, #ff00ff 83%, #ff0000 100%)",
                                    cursor: "pointer",
                                }}
                            >
                                <div
                                    style={{
                                        position: "absolute",
                                        left: `${(hsv.h / 360) * 100}%`,
                                        top: "50%",
                                        width: 15,
                                        height: 15,
                                        borderRadius: "50%",
                                        background: "#20242c",
                                        border: "2.5px solid #e2e8f0",
                                        boxShadow: "0 1px 4px rgba(0,0,0,0.5)",
                                        transform: "translate(-50%, -50%)",
                                        pointerEvents: "none",
                                    }}
                                />
                            </div>

                            {/* Alpha Track */}
                            <div
                                ref={alphaRef}
                                onPointerDown={handleAlphaDrag}
                                style={{
                                    position: "relative",
                                    height: 11,
                                    borderRadius: 999,
                                    backgroundImage: checkerboardBg,
                                    backgroundSize: "8px 8px",
                                    backgroundPosition: "0 0, 0 4px, 4px -4px, -4px 0px",
                                    overflow: "visible",
                                    cursor: "pointer",
                                }}
                            >
                                <div
                                    style={{
                                        position: "absolute",
                                        inset: 0,
                                        borderRadius: 999,
                                        background: `linear-gradient(to right, transparent, rgb(${currentRgb.r}, ${currentRgb.g}, ${currentRgb.b}))`,
                                    }}
                                />
                                <div
                                    style={{
                                        position: "absolute",
                                        left: `${alpha * 100}%`,
                                        top: "50%",
                                        width: 15,
                                        height: 15,
                                        borderRadius: "50%",
                                        background: "#20242c",
                                        border: "2.5px solid #e2e8f0",
                                        boxShadow: "0 1px 4px rgba(0,0,0,0.5)",
                                        transform: "translate(-50%, -50%)",
                                        pointerEvents: "none",
                                    }}
                                />
                            </div>
                        </div>
                    </div>

                    {/* 3. Format Input Row (HEX / RGBA / HSLA) */}
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                        <div style={{ flex: 1 }}>
                            <input
                                type="text"
                                value={textDraft}
                                onChange={(e) => handleTextChange(e.target.value)}
                                aria-label="Footer color code"
                                style={{
                                    width: "100%",
                                    background: "#2c313c",
                                    border: "1px solid rgba(255,255,255,0.16)",
                                    borderRadius: 6,
                                    padding: "6px 10px",
                                    color: "#f8fafc",
                                    fontSize: "0.84rem",
                                    textAlign: "center",
                                    fontFamily: "monospace",
                                    outline: "none",
                                }}
                            />
                            <div
                                style={{
                                    textAlign: "center",
                                    fontSize: "0.7rem",
                                    color: "#94a3b8",
                                    marginTop: 4,
                                    letterSpacing: "0.8px",
                                }}
                            >
                                {FORMATS[formatIdx]}
                            </div>
                        </div>
                        <button
                            type="button"
                            onClick={cycleFormat}
                            title="Switch format (HEX / RGBA / HSLA)"
                            style={{
                                width: 30,
                                height: 32,
                                marginBottom: 16,
                                borderRadius: 6,
                                border: "1px solid rgba(255,255,255,0.12)",
                                background: "rgba(255,255,255,0.05)",
                                color: "#cbd5e1",
                                display: "grid",
                                placeItems: "center",
                                cursor: "pointer",
                            }}
                        >
                            <ChevronsUpDown size={14} />
                        </button>
                    </div>
                </div>

                {/* 4. Contrast Ratio Bar */}
                <div
                    style={{
                        borderTop: "1px solid rgba(255,255,255,0.08)",
                        borderBottom: "1px solid rgba(255,255,255,0.08)",
                        padding: "8px 14px",
                    }}
                >
                    <button
                        type="button"
                        onClick={() => setShowContrast((s) => !s)}
                        style={{
                            width: "100%",
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "space-between",
                            background: "transparent",
                            border: "none",
                            color: "#e2e8f0",
                            fontSize: "0.8rem",
                            fontWeight: 500,
                            cursor: "pointer",
                            padding: 0,
                        }}
                    >
                        <span>
                            {previewType === "mobileNav"
                                ? "Contrast ratio (vs Nav Icons)"
                                : previewType === "header"
                                    ? "Contrast ratio (vs Header Text)"
                                    : "Contrast ratio (vs Footer Text)"}
                        </span>
                        <span style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                            <span style={{ color: contrastColor, fontWeight: 600 }}>
                                {ratio.toFixed(2)}:1
                            </span>
                            {showContrast ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                        </span>
                    </button>
                    {showContrast && (
                        <div
                            style={{
                                marginTop: 6,
                                display: "flex",
                                justifyContent: "space-between",
                                fontSize: "0.74rem",
                                color: "#94a3b8",
                            }}
                        >
                            <span>WCAG Readability:</span>
                            <span style={{ color: contrastColor, fontWeight: 600 }}>{contrastLabel}</span>
                        </div>
                    )}
                </div>

                {/* 5. Swatch Palette Grid */}
                <div style={{ padding: "12px 14px" }}>
                    <div
                        style={{
                            display: "grid",
                            gridTemplateColumns: "repeat(6, 1fr)",
                            gap: 8,
                        }}
                    >
                        {presets.map((swatch) => {
                            const isSelected = currentHex.toLowerCase() === swatch.color.toLowerCase();
                            return (
                                <button
                                    key={swatch.color}
                                    type="button"
                                    title={`${swatch.name} (${swatch.color})`}
                                    onClick={() => {
                                        const p = parseColor(swatch.color);
                                        const nextHsv = rgbToHsv(p.r, p.g, p.b);
                                        setHsv(nextHsv);
                                        setAlpha(1);
                                        emitColor(nextHsv, 1);
                                    }}
                                    style={{
                                        height: 24,
                                        borderRadius: 5,
                                        background: swatch.color,
                                        border: isSelected
                                            ? "2px solid #f0d078"
                                            : "1px solid rgba(255,255,255,0.22)",
                                        cursor: "pointer",
                                        display: "grid",
                                        placeItems: "center",
                                        color: "#ffffff",
                                    }}
                                >
                                    {isSelected && <Check size={12} />}
                                </button>
                            );
                        })}
                    </div>
                </div>
            </div>

            {/* Right: Live Preview & Details */}
            <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                {previewType === "header" ? (
                    <div
                        style={{
                            borderRadius: 12,
                            overflow: "hidden",
                            border: "1px solid rgba(214, 179, 106, 0.35)",
                            background: value || currentHex,
                            color: "#ffffff",
                            boxShadow: "0 12px 28px rgba(0, 0, 0, 0.35)",
                        }}
                    >
                        <div
                            style={{
                                padding: "10px 18px 4px",
                                fontSize: "0.68rem",
                                color: "#e5c285",
                                fontWeight: 700,
                                letterSpacing: 1.5,
                                textTransform: "uppercase",
                            }}
                        >
                            Live Header Preview
                        </div>
                        <div
                            style={{
                                padding: "10px 18px 14px",
                                borderBottom: "1px solid rgba(214, 179, 106, 0.28)",
                                display: "flex",
                                alignItems: "center",
                                justifyContent: "space-between",
                                gap: 12,
                                flexWrap: "wrap",
                            }}
                        >
                            <div style={{ lineHeight: 1.15 }}>
                                <div style={{ fontSize: "0.95rem", fontWeight: 800, letterSpacing: "0.5px" }}>
                                    PUNE PROPERTY
                                </div>
                                <div style={{ fontSize: "0.65rem", color: "#d4af37", letterSpacing: "3px", fontWeight: 700 }}>
                                    INVESTOR
                                </div>
                            </div>
                            <div style={{ display: "flex", alignItems: "center", gap: 14, fontSize: "0.78rem", color: "#e2e8f0" }}>
                                <span>Buy</span>
                                <span>Projects</span>
                                <span>Blog</span>
                                <span
                                    style={{
                                        padding: "5px 12px",
                                        borderRadius: 999,
                                        background: "linear-gradient(135deg, #E8D5A3 0%, #C9A961 100%)",
                                        color: "#101010",
                                        fontWeight: 700,
                                        fontSize: "0.74rem",
                                    }}
                                >
                                    Contact Us
                                </span>
                            </div>
                        </div>
                    </div>
                ) : previewType === "mobileNav" ? (
                    <div
                        style={{
                            borderRadius: 12,
                            padding: "26px 18px 14px",
                            background: "linear-gradient(180deg, #0f172a 0%, #1e293b 100%)",
                            border: "1px solid rgba(255, 255, 255, 0.1)",
                            boxShadow: "0 12px 28px rgba(0, 0, 0, 0.25)",
                        }}
                    >
                        <div
                            style={{
                                fontSize: "0.72rem",
                                color: "#e5c285",
                                fontWeight: 700,
                                letterSpacing: 1.5,
                                textTransform: "uppercase",
                                marginBottom: 18,
                                textAlign: "center",
                            }}
                        >
                            Live Mobile Bottom Nav Preview
                        </div>
                        <div
                            style={{
                                position: "relative",
                                borderRadius: "18px 18px 8px 8px",
                                border: "2px solid #D4AF37",
                                background: value || currentHex,
                                padding: "12px 10px 10px",
                                display: "grid",
                                gridTemplateColumns: "repeat(4, 1fr)",
                                alignItems: "center",
                                textAlign: "center",
                                color: isLightMobileNav ? "#334155" : "#f8fafc",
                            }}
                        >
                            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 3 }}>
                                <div
                                    style={{
                                        width: 32,
                                        height: 32,
                                        borderRadius: "50%",
                                        background: "linear-gradient(135deg, #2dd4bf 0%, #0E948A 100%)",
                                        border: "2px solid #D4AF37",
                                        color: "#ffffff",
                                        display: "grid",
                                        placeItems: "center",
                                        marginTop: -22,
                                    }}
                                >
                                    <Home size={15} />
                                </div>
                                <span style={{ fontSize: "0.68rem", fontWeight: 700, color: "#0E948A" }}>Home</span>
                            </div>
                            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 3 }}>
                                <Film size={16} />
                                <span style={{ fontSize: "0.68rem", fontWeight: 600 }}>Shorts</span>
                            </div>
                            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 3 }}>
                                <FaWhatsapp size={16} color="#16a34a" />
                                <span style={{ fontSize: "0.68rem", fontWeight: 600 }}>WhatsApp</span>
                            </div>
                            <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 3 }}>
                                <Menu size={16} />
                                <span style={{ fontSize: "0.68rem", fontWeight: 600 }}>Menu</span>
                            </div>
                        </div>
                    </div>
                ) : (
                    <div
                        style={{
                            borderRadius: 12,
                            overflow: "hidden",
                            border: "1px solid rgba(217, 180, 119, 0.35)",
                            background: value || currentHex,
                            color: "#f1f7fc",
                            boxShadow: "0 12px 28px rgba(0, 0, 0, 0.25)",
                        }}
                    >
                        <div
                            style={{
                                padding: "18px 20px",
                                background:
                                    "radial-gradient(circle at 10% 15%, rgba(217, 180, 119, 0.14), transparent 40%)",
                            }}
                        >
                            <div style={{ fontSize: "0.72rem", color: "#e5c285", fontWeight: 700, letterSpacing: 1.5, textTransform: "uppercase" }}>
                                Live Footer Preview
                            </div>
                            <div style={{ fontSize: "1.05rem", fontWeight: 700, marginTop: 4 }}>
                                PUNE PROPERTY INVESTOR
                            </div>
                            <p style={{ fontSize: "0.8rem", color: "#cddfe9", margin: "6px 0 0", lineHeight: 1.5 }}>
                                Your trusted partner for discovering the right property in Pune.
                            </p>
                        </div>
                        <div
                            style={{
                                padding: "10px 20px",
                                background: "rgba(0, 0, 0, 0.22)",
                                borderTop: "1px solid rgba(255, 255, 255, 0.12)",
                                display: "flex",
                                justifyContent: "space-between",
                                fontSize: "0.75rem",
                                color: "#9cbacf",
                            }}
                        >
                            <span>© {new Date().getFullYear()} Pune Property Investor</span>
                            <span style={{ color: "#e5c285", fontFamily: "monospace" }}>
                                {currentHex}
                            </span>
                        </div>
                    </div>
                )}

                <div
                    style={{
                        padding: "12px 14px",
                        borderRadius: 10,
                        background: "rgba(15, 23, 42, 0.45)",
                        border: "1px solid rgba(255, 255, 255, 0.1)",
                        fontSize: "0.78rem",
                        color: "#cbd5e1",
                        display: "flex",
                        flexDirection: "column",
                        gap: 6,
                    }}
                >
                    <div style={{ display: "flex", justifyContent: "space-between" }}>
                        <span style={{ color: "#94a3b8" }}>HEX:</span>
                        <code>{currentHex}</code>
                    </div>
                    <div style={{ display: "flex", justifyContent: "space-between" }}>
                        <span style={{ color: "#94a3b8" }}>RGB:</span>
                        <code>rgb({currentRgb.r}, {currentRgb.g}, {currentRgb.b})</code>
                    </div>
                    <div style={{ display: "flex", justifyContent: "space-between" }}>
                        <span style={{ color: "#94a3b8" }}>HSL:</span>
                        <code>hsl({currentHsl.h}, {currentHsl.s}%, {currentHsl.l}%)</code>
                    </div>
                    <button
                        type="button"
                        className="admin-btn admin-btn--outline"
                        style={{ marginTop: 6, justifyContent: "center", fontSize: "0.78rem" }}
                        onClick={() => {
                            const p = parseColor(defaultColor);
                            setHsv(rgbToHsv(p.r, p.g, p.b));
                            setAlpha(1);
                            setTextDraft(defaultColor);
                            onChange?.(defaultColor);
                        }}
                    >
                        <RotateCcw size={13} /> Reset to Default ({defaultColor})
                    </button>
                </div>
            </div>
        </div>
    );
}
