"use client";

import { useEffect, useState } from "react";
import { Plus, Power, ShieldAlert } from "lucide-react";
import { adminSeoTeamService } from "../../../services/seo.service";
import { useAdminAuth } from "../../../context/AdminAuthContext";
import { useToast } from "../../../context/ToastContext";

export default function SeoTeamManager() {
    const { user, loading: authLoading } = useAdminAuth();
    const isSuperAdmin = String(user?.role || "").trim().toUpperCase().replace(/[\s-]+/g, "_") === "SUPER_ADMIN";
    const { showToast } = useToast();
    const [members, setMembers] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showCreate, setShowCreate] = useState(false);

    const [form, setForm] = useState({
        name: "",
        email: "",
        password: "",
        dailyTarget: 5,
        assignedLocations: "Kharadi, Wakad, Baner",
    });

    async function load() {
        setLoading(true);
        try {
            const res = await adminSeoTeamService.list();
            setMembers(res?.members || []);
        } catch (err) {
            showToast(err.message || "Failed to load SEO accounts", "error");
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        if (!authLoading && isSuperAdmin) {
            load();
        }
    }, [authLoading, isSuperAdmin]);

    if (!authLoading && !isSuperAdmin) {
        return (
            <div style={{ padding: 48, textAlign: "center", maxWidth: 520, margin: "40px auto", background: "#fff", borderRadius: 16, border: "1px solid #fee2e2" }}>
                <ShieldAlert size={44} style={{ color: "#dc2626", margin: "0 auto 12px" }} />
                <h2 style={{ margin: "0 0 8px", color: "#0f172a" }}>403 — Super Admin Access Only</h2>
                <p style={{ margin: 0, color: "#64748b", fontSize: 14 }}>
                    SEO Team Management is strictly restricted to Super Admin accounts.
                </p>
            </div>
        );
    }

    const handleCreate = async (e) => {
        e.preventDefault();
        try {
            await adminSeoTeamService.create({
                name: form.name,
                email: form.email,
                password: form.password,
                role: "SEO",
                dailyTarget: Number(form.dailyTarget || 5),
                assignedLocations: form.assignedLocations.split(",").map((s) => s.trim()).filter(Boolean),
            });
            showToast("SEO account created", "success");
            setShowCreate(false);
            setForm({ name: "", email: "", password: "", dailyTarget: 5, assignedLocations: "Kharadi, Wakad, Baner" });
            load();
        } catch (err) {
            showToast(err.message || "Failed to create SEO account", "error");
        }
    };

    const toggleStatus = async (m) => {
        const nextStatus = m.status === "active" ? "inactive" : "active";
        try {
            await adminSeoTeamService.update(m.id, { status: nextStatus });
            showToast(`${m.name} is now ${nextStatus}${nextStatus === "inactive" ? " (sessions revoked)" : ""}`, "success");
            load();
        } catch (err) {
            showToast(err.message || "Update failed", "error");
        }
    };

    return (
        <div>
            <div className="admin-page-header">
                <div>
                    <h1 className="admin-page-title">SEO Team Management</h1>
                    <p className="admin-page-subtitle">
                        Manage SEO accounts with full SEO Workspace access. Activate or deactivate accounts anytime.
                    </p>
                </div>
                <button type="button" className="admin-btn admin-btn--primary" onClick={() => setShowCreate((s) => !s)}>
                    <Plus size={16} /> Add SEO Account
                </button>
            </div>

            {showCreate && (
                <form className="admin-card" style={{ marginBottom: 18 }} onSubmit={handleCreate}>
                    <div className="admin-card__header">
                        <h3 className="admin-card__title">Create SEO Account</h3>
                    </div>
                    <div className="admin-form-grid">
                        <div className="admin-field">
                            <label className="admin-label">Full Name *</label>
                            <input className="admin-input" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} required />
                        </div>
                        <div className="admin-field">
                            <label className="admin-label">Email *</label>
                            <input type="email" className="admin-input" value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} required />
                        </div>
                        <div className="admin-field">
                            <label className="admin-label">Password (min 8 chars) *</label>
                            <input type="password" className="admin-input" minLength={8} value={form.password} onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))} required />
                        </div>
                        <div className="admin-field">
                            <label className="admin-label">Assigned Locations (comma-separated)</label>
                            <input className="admin-input" value={form.assignedLocations} onChange={(e) => setForm((f) => ({ ...f, assignedLocations: e.target.value }))} />
                        </div>
                        <div className="admin-field">
                            <label className="admin-label">Daily Work Target</label>
                            <input type="number" min={1} className="admin-input" value={form.dailyTarget} onChange={(e) => setForm((f) => ({ ...f, dailyTarget: e.target.value }))} />
                        </div>
                    </div>
                    <div className="admin-card__footer" style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
                        <button type="button" className="admin-btn admin-btn--outline" onClick={() => setShowCreate(false)}>Cancel</button>
                        <button type="submit" className="admin-btn admin-btn--primary">Create SEO Account</button>
                    </div>
                </form>
            )}

            <div className="admin-card" style={{ padding: 0, overflowX: "auto" }}>
                <table className="admin-table" style={{ width: "100%", borderCollapse: "collapse" }}>
                    <thead>
                        <tr>
                            <th>Account</th>
                            <th>Role</th>
                            <th>Status</th>
                            <th>Last Login</th>
                            <th style={{ textAlign: "right" }}>Action</th>
                        </tr>
                    </thead>
                    <tbody>
                        {loading ? (
                            <tr><td colSpan={5} style={{ padding: 16 }}>Loading SEO accounts...</td></tr>
                        ) : members.length === 0 ? (
                            <tr><td colSpan={5} style={{ padding: 20, color: "var(--admin-muted)", textAlign: "center" }}>No SEO accounts yet. Add one above or insert a row with role = &apos;SEO&apos; in the admins table.</td></tr>
                        ) : (
                            members.map((m) => (
                                <tr key={m.id}>
                                    <td>
                                        <div style={{ fontWeight: 600 }}>{m.name}</div>
                                        <div style={{ fontSize: 12, color: "var(--admin-muted)" }}>{m.email}</div>
                                    </td>
                                    <td><span className="admin-badge admin-badge--info">{m.role}</span></td>
                                    <td>
                                        <span className={`admin-badge ${m.status === "active" ? "admin-badge--success" : "admin-badge--danger"}`}>
                                            {m.status}
                                        </span>
                                    </td>
                                    <td>{m.lastLoginAt ? new Date(m.lastLoginAt).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" }) : "Never"}</td>
                                    <td style={{ textAlign: "right" }}>
                                        <button type="button" className="admin-btn admin-btn--outline admin-btn--sm" onClick={() => toggleStatus(m)}>
                                            <Power size={13} /> {m.status === "active" ? "Deactivate" : "Activate"}
                                        </button>
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>
        </div>
    );
}
