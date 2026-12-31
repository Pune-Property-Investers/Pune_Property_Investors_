"use client";

import Link from "next/link";
import { ImageIcon, ArrowLeft } from "lucide-react";

export default function AdminImageStudioPage() {
    return (
        <div className="admin-card" style={{ padding: 32, textAlign: "center", maxWidth: 640, margin: "40px auto" }}>
            <div style={{ display: "inline-flex", padding: 14, borderRadius: 14, background: "#fefce8", color: "#c39742", marginBottom: 14 }}>
                <ImageIcon size={28} />
            </div>
            <h1 className="admin-page-title" style={{ marginBottom: 8 }}>Image Studio</h1>
            <p className="admin-page-subtitle" style={{ marginBottom: 20 }}>
                Use the Media Library to manage and upload property images, or restore the full Image Studio module before running bulk 4K conversions.
            </p>
            <div style={{ display: "flex", gap: 10, justifyContent: "center", flexWrap: "wrap" }}>
                <Link href="/admin/media" className="admin-btn admin-btn--primary">
                    Open Media Library
                </Link>
                <Link href="/admin" className="admin-btn admin-btn--outline">
                    <ArrowLeft size={14} /> Back to Dashboard
                </Link>
            </div>
        </div>
    );
}

