"use client";

import { useEffect, useState } from "react";
import SeoWorkspaceShell from "../../../components/seo/SeoWorkspaceShell";
import { seoService } from "../../../services/seo.service";
import { useToast } from "../../../context/ToastContext";

export default function SeoNotificationsPage() {
    const { showToast } = useToast();
    const [items, setItems] = useState([]);

    async function load() {
        try {
            const list = await seoService.listNotifications();
            setItems(Array.isArray(list) ? list : []);
        } catch (err) {
            showToast(err.message || "Failed to load notifications", "error");
        }
    }

    useEffect(() => { load(); }, []);

    const markRead = async (id) => {
        await seoService.markNotificationRead(id);
        load();
    };

    return (
        <SeoWorkspaceShell>
            <div className="seo-page-header">
                <div>
                    <h1 className="seo-page-title">Notifications</h1>
                    <p className="seo-page-subtitle">Task assignments, approval requests, audit alerts, and publishing updates.</p>
                </div>
            </div>

            <div style={{ display: "grid", gap: 10 }}>
                {items.length === 0 ? (
                    <div className="seo-card" style={{ color: "#64748b" }}>No notifications yet.</div>
                ) : (
                    items.map((n) => (
                        <div key={n.id} className="seo-card" style={{ display: "flex", justifyContent: "space-between", alignItems: "center", opacity: n.is_read ? 0.7 : 1 }}>
                            <div>
                                <div style={{ fontWeight: 700 }}>{n.title}</div>
                                <div style={{ fontSize: 13, color: "#64748b" }}>{n.message}</div>
                            </div>
                            {!n.is_read && (
                                <button type="button" className="seo-btn seo-btn--outline seo-btn--sm" onClick={() => markRead(n.id)}>
                                    Mark Read
                                </button>
                            )}
                        </div>
                    ))
                )}
            </div>
        </SeoWorkspaceShell>
    );
}
