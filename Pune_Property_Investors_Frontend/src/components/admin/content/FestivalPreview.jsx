"use client";

import { useState } from "react";
import { RotateCcw } from "lucide-react";
import FestivalAnimationController from "../../festival/FestivalAnimationController";

export default function FestivalPreview({ config }) {
    const [resetKey, setResetKey] = useState(0);

    return (
        <div className="admin-card" style={{ marginBottom: 18 }}>
            <div
                className="admin-card__header"
                style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap" }}
            >
                <div>
                    <h3 className="admin-card__title" style={{ margin: 0 }}>
                        Live Celebration Preview
                    </h3>
                    <p style={{ fontSize: 12, color: "var(--admin-muted)", margin: "4px 0 0" }}>
                        Click anywhere inside the preview to test the snowball burst. Santa launches immediately in preview mode.
                    </p>
                </div>
                <button
                    type="button"
                    className="admin-btn admin-btn--outline admin-btn--sm"
                    onClick={() => setResetKey((k) => k + 1)}
                >
                    <RotateCcw size={13} /> Replay Santa Flight
                </button>
            </div>

            <div
                key={resetKey}
                style={{
                    position: "relative",
                    height: 320,
                    borderRadius: 14,
                    overflow: "hidden",
                    background: "linear-gradient(160deg, #0b192c 0%, #16324f 55%, #1b4263 100%)",
                    border: "1px solid rgba(255,255,255,0.14)",
                    userSelect: "none",
                }}
            >
                <div
                    style={{
                        position: "relative",
                        zIndex: 2,
                        padding: 20,
                        display: "flex",
                        flexDirection: "column",
                        justifyContent: "space-between",
                        height: "100%",
                    }}
                >
                    <div
                        className="ppi-snow-cap ppi-snow-cap--settled"
                        style={{
                            maxWidth: 280,
                            padding: "14px 16px",
                            borderRadius: 12,
                            background: "rgba(255,255,255,0.94)",
                            color: "#0f172a",
                            "--ppi-snow-height": "6px",
                            "--ppi-snow-opacity": "0.95",
                        }}
                    >
                        <div style={{ fontSize: 11, fontWeight: 700, color: "#0d9488", letterSpacing: "0.06em" }}>
                            {config?.festivalName || "Christmas Celebration"}
                        </div>
                        <div style={{ fontSize: 15, fontWeight: 700, marginTop: 4 }}>
                            Sample Property Card
                        </div>
                        <div style={{ fontSize: 12, color: "#475569", marginTop: 2 }}>
                            Kharadi, Pune • ₹1.20 Cr onwards
                        </div>
                    </div>

                    <div
                        style={{
                            padding: "10px 14px",
                            borderRadius: 10,
                            background: "rgba(15, 23, 42, 0.55)",
                            color: "#e2e8f0",
                            fontSize: 12,
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                        }}
                    >
                        <span>Pune Property Investors — Preview Stage</span>
                        <span style={{ color: "#fde047", fontWeight: 600 }}>
                            {config?.enabled ? "Active" : "Paused"}
                        </span>
                    </div>
                </div>

                <FestivalAnimationController
                    config={{ ...config, enabled: true }}
                    isActive={true}
                    contained={true}
                    immediatePreview={true}
                />
            </div>
        </div>
    );
}
