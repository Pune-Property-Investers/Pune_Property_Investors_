"use client";

import ImageUploader, { resolveAssetUrl } from "./ImageUploader";

const DEFAULT_ADJ = { zoom: 100, posX: 50, posY: 50 };

export default function ThumbnailAdjusterCard({
    label = "Thumbnail Image",
    value = "",
    adjustment = DEFAULT_ADJ,
    onChangeUrl,
    onChangeAdjustment,
    fallbackThumbnail = "",
    fallbackAdjustment = DEFAULT_ADJ,
    previewTitle = "9:16 Thumbnail Preview",
}) {
    const adj = {
        zoom: Number(adjustment?.zoom ?? 100),
        posX: Number(adjustment?.posX ?? 50),
        posY: Number(adjustment?.posY ?? 50),
    };
    const isModified = adj.zoom !== 100 || adj.posX !== 50 || adj.posY !== 50;

    const effectiveUrl = value?.trim() ? value : fallbackThumbnail;
    const effectiveAdj = value?.trim() ? adj : { ...DEFAULT_ADJ, ...(fallbackAdjustment || {}) };
    const zoomScale = Math.min(200, Math.max(50, Number(effectiveAdj.zoom) || 100)) / 100;
    const posX = effectiveAdj.posX !== undefined ? Number(effectiveAdj.posX) : 50;
    const posY = effectiveAdj.posY !== undefined ? Number(effectiveAdj.posY) : 50;

    const updateField = (field, val) => {
        onChangeAdjustment?.({
            ...adj,
            [field]: val,
        });
    };

    return (
        <div
            style={{
                padding: 12,
                borderRadius: 10,
                background: "#f8fafc",
                border: "1px solid #e2e8f0",
                marginBottom: 14,
            }}
        >
            <ImageUploader
                label={label}
                value={value || ""}
                onChange={(url) => onChangeUrl?.(url)}
                helperText="Recommended 9:16 vertical thumbnail (e.g. 720x1280px)."
            />

            <div
                style={{
                    display: "grid",
                    gridTemplateColumns: "minmax(0, 1fr) 128px",
                    gap: 14,
                    alignItems: "start",
                    marginTop: 10,
                }}
            >
                <div
                    style={{
                        padding: "10px 12px",
                        borderRadius: 8,
                        background: "#ffffff",
                        border: "1px solid #e2e8f0",
                    }}
                >
                    <div
                        style={{
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                            marginBottom: 8,
                        }}
                    >
                        <span style={{ fontSize: "0.75rem", fontWeight: 700, color: "#334155" }}>
                            Thumbnail Image Adjuster
                        </span>
                        {isModified && (
                            <button
                                type="button"
                                onClick={() => onChangeAdjustment?.({ ...DEFAULT_ADJ })}
                                style={{
                                    background: "transparent",
                                    border: "none",
                                    color: "#b45309",
                                    fontSize: "0.72rem",
                                    fontWeight: 700,
                                    cursor: "pointer",
                                    padding: 0,
                                }}
                            >
                                Reset
                            </button>
                        )}
                    </div>

                    <div style={{ display: "grid", gap: 8 }}>
                        <label style={{ fontSize: "0.72rem", color: "#475569", display: "grid", gap: 3 }}>
                            <span>Zoom: {adj.zoom}%</span>
                            <input
                                type="range"
                                min={50}
                                max={200}
                                value={adj.zoom}
                                onChange={(e) => updateField("zoom", Number(e.target.value))}
                            />
                        </label>

                        <label style={{ fontSize: "0.72rem", color: "#475569", display: "grid", gap: 3 }}>
                            <span>Horizontal Position (X): {adj.posX}%</span>
                            <input
                                type="range"
                                min={0}
                                max={100}
                                value={adj.posX}
                                onChange={(e) => updateField("posX", Number(e.target.value))}
                            />
                        </label>

                        <label style={{ fontSize: "0.72rem", color: "#475569", display: "grid", gap: 3 }}>
                            <span>Vertical Position (Y): {adj.posY}%</span>
                            <input
                                type="range"
                                min={0}
                                max={100}
                                value={adj.posY}
                                onChange={(e) => updateField("posY", Number(e.target.value))}
                            />
                        </label>
                    </div>
                </div>

                <div>
                    <div
                        style={{
                            fontSize: "0.7rem",
                            fontWeight: 700,
                            color: "#475569",
                            marginBottom: 4,
                            textAlign: "center",
                        }}
                    >
                        {previewTitle}
                    </div>
                    <div
                        style={{
                            position: "relative",
                            width: "100%",
                            aspectRatio: "9 / 16",
                            borderRadius: 12,
                            overflow: "hidden",
                            background: "#0f172a",
                            border: "1px solid #cbd5e1",
                        }}
                    >
                        {effectiveUrl ? (
                            <>
                                {zoomScale < 1 && (
                                    <img
                                        src={resolveAssetUrl(effectiveUrl)}
                                        alt=""
                                        aria-hidden="true"
                                        style={{
                                            position: "absolute",
                                            inset: 0,
                                            width: "100%",
                                            height: "100%",
                                            objectFit: "cover",
                                            objectPosition: `${posX}% ${posY}%`,
                                            filter: "blur(12px) brightness(0.75)",
                                            transform: "scale(1.15)",
                                        }}
                                    />
                                )}
                                <img
                                    src={resolveAssetUrl(effectiveUrl)}
                                    alt="Thumbnail preview"
                                    style={{
                                        position: "relative",
                                        width: "100%",
                                        height: "100%",
                                        objectFit: zoomScale < 1 ? "contain" : "cover",
                                        objectPosition: `${posX}% ${posY}%`,
                                        transform: zoomScale !== 1 ? `scale(${zoomScale})` : undefined,
                                        transformOrigin: `${posX}% ${posY}%`,
                                        display: "block",
                                    }}
                                />
                            </>
                        ) : (
                            <div
                                style={{
                                    width: "100%",
                                    height: "100%",
                                    display: "grid",
                                    placeItems: "center",
                                    color: "#94a3b8",
                                    fontSize: "0.7rem",
                                    textAlign: "center",
                                    padding: 8,
                                }}
                            >
                                No thumbnail
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </div>
    );
}
