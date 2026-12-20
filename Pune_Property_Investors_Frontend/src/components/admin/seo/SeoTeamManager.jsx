"use client";

import { useEffect, useState } from "react";
import { Plus, Shield, KeyRound, Power, LogOut, Copy } from "lucide-react";
import { adminSeoTeamService } from "../../../services/seo.service";
import { useToast } from "../../../context/ToastContext";

export default function SeoTeamManager() {
    const { showToast } = useToast();
    const [members, setMembers] = useState([]);
    const [availablePermissions, setAvailablePermissions] = useState([]);
    const [loading, setLoading] = useState(true);
    const [showCreate, setShowCreate] = useState(false);
    const [resetInfo, setResetInfo] = useState(null);
    const [editingPerms, setEditingPerms] = useState(null);

    const [form, setForm] = useState({
        name: "",
        email: "",
        password: "",
        role: "SEO_EXECUTIVE",
        dailyTarget: 5,
        assignedLocations: "Kharadi, Wakad, Baner",
    });

    async function load() {
        setLoading(true);
        try {
            const res = await adminSeoTeamService.list();
            setMembers(res?.members || []);
            setAvailablePermissions(res?.availablePermissions || []);
        } catch (err) {
            showToast(err.message || "Failed to load SEO team", "error");
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => { load(); }, []);

    const handleCreate = async (e) => {
        e.preventDefault();
        try {
            await adminSeoTeamService.create({
                name: form.name,
                email: form.email,
                password: form.password,
                role: form.role,
                dailyTarget: Number(form.dailyTarget || 5),
                assignedLocations: form.assignedLocations.split(",").map((s) => s.trim()).filter(Boolean),
            });
            showToast("SEO team member created", "success");
            setShowCreate(false);
            setForm({ name: "", email: "", password: "", role: "SEO_EXECUTIVE", dailyTarget: 5, assignedLocations: "Kharadi, Wakad, Baner" });
            load();
        } catch (err) {
            showToast(err.message || "Failed to create member", "error");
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

    const handleRevoke = async (m) => {
        try {
            await adminSeoTeamService.revokeSessions(m.id);
            showToast(`Active sessions revoked for ${m.name}`, "success");
        } catch (err) {
            showToast(err.message || "Revoke failed", "error");
        }
    };

    const handleGenerateReset = async (m) => {
        try {
            const res = await adminSeoTeamService.generateResetToken(m.id);
            setResetInfo({ name: m.name, email: m.email, ...res });
            showToast("One-time reset token generated", "success");
        } catch (err) {
            showToast(err.message || "Failed to generate reset token", "error");
        }
    };

    const saveCustomPermissions = async () => {
        if (!editingPerms) return;
        try {
            await adminSeoTeamService.update(editingPerms.id, { permissions: editingPerms.customPermissions });
            showToast("Permissions updated", "success");
            setEditingPerms(null);
            load();
        } catch (err) {
            showToast(err.message || "Failed to update permissions", "error");
        }
    };

    return (
        <div>
            <div className="admin-page-header">
                <div>
                    <h1 className="admin-page-title">SEO Team Management</h1>
                    <p className="admin-page-subtitle">
                        Create SEO Managers &amp; Executives, customize permissions, assign locations, set daily targets, and revoke sessions.
                    </p>
                </div>
                <button type="button" className="admin-btn admin-btn--primary" onClick={() => setShowCreate((s) => !s)}>
                    <Plus size={16} /> Add SEO Team Member
                </button>
            </div>

            {resetInfo && (
                <div className="admin-card" style={{ marginBottom: 16, borderColor: "#93c5fd", background: "#eff6ff" }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center" }}>
                        <div>
                            <strong>Password Reset Link for {resetInfo.name} ({resetInfo.email})</strong>
                            <div style={{ fontSize: 12.5, marginTop: 4 }}>
                                Path: <code>{resetInfo.resetPath}</code> (expires {new Date(resetInfo.expiresAt).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" })})
                            </div>
                        </div>
                        <button
                            type="button"
                            className="admin-btn admin-btn--outline admin-btn--sm"
                            onClick={() => {
                                navigator.clipboard?.writeText(resetInfo.resetToken);
                                showToast("Reset token copied", "success");
                            }}
                        >
                            <Copy size={13} /> Copy Token
                        </button>
                    </div>
                </div>
            )}

            {showCreate && (
                <form className="admin-card" style={{ marginBottom: 18 }} onSubmit={handleCreate}>
                    <div className="admin-card__header">
                        <h3 className="admin-card__title">Create SEO Team Account</h3>
                    </div>
                    <div className="admin-form-grid">
                        <div className="admin-field">
                            <label className="admin-label">Full Name *</label>
                            <input className="admin-input" value={form.name} onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))} required />
                        </div>
                        <div className="admin-field">
                            <label className="admin-label">Work Email *</label>
                            <input type="email" className="admin-input" value={form.email} onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))} required />
                        </div>
                        <div className="admin-field">
                            <label className="admin-label">Temporary Password (min 8 chars) *</label>
                            <input type="password" className="admin-input" minLength={8} value={form.password} onChange={(e) => setForm((f) => ({ ...f, password: e.target.value }))} required />
                        </div>
                        <div className="admin-field">
                            <label className="admin-label">Role *</label>
                            <select className="admin-input" value={form.role} onChange={(e) => setForm((f) => ({ ...f, role: e.target.value }))}>
                                <option value="SEO_EXECUTIVE">SEO Executive</option>
                                <option value="SEO_MANAGER">SEO Manager</option>
                                <option value="ADMIN">Admin</option>
                            </select>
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
                        <button type="submit" className="admin-btn admin-btn--primary">Create Account</button>
                    </div>
                </form>
            )}

            {editingPerms && (
                <div className="admin-card" style={{ marginBottom: 18 }}>
                    <div className="admin-card__header">
                        <h3 className="admin-card__title">Customize Permissions: {editingPerms.name} ({editingPerms.role})</h3>
                    </div>
                    <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))", gap: 8, padding: "8px 0" }}>
                        {availablePermissions.map((perm) => {
                            const override = editingPerms.customPermissions?.[perm];
                            const checked = override !== undefined ? Boolean(override) : editingPerms.permissions.includes(perm);
                            return (
                                <label key={perm} style={{ display: "flex", alignItems: "center", gap: 6, fontSize: 12.5 }}>
                                    <input
                                        type="checkbox"
                                        checked={checked}
                                        onChange={(e) =>
                                            setEditingPerms((prev) => ({
                                                ...prev,
                                                customPermissions: { ...(prev.customPermissions || {}), [perm]: e.target.checked },
                                            }))
                                        }
                                    />
                                    <span>{perm}</span>
                                </label>
                            );
                        })}
                    </div>
                    <div className="admin-card__footer" style={{ display: "flex", justifyContent: "flex-end", gap: 10 }}>
                        <button type="button" className="admin-btn admin-btn--outline" onClick={() => setEditingPerms(null)}>Cancel</button>
                        <button type="button" className="admin-btn admin-btn--primary" onClick={saveCustomPermissions}>Save Permissions</button>
                    </div>
                </div>
            )}

            <div className="admin-card" style={{ padding: 0, overflowX: "auto" }}>
                <table className="admin-table" style={{ width: "100%", borderCollapse: "collapse" }}>
                    <thead>
                        <tr>
                            <th>Member</th>
                            <th>Role</th>
                            <th>Status</th>
                            <th>Tasks (Done/Total)</th>
                            <th>Target/Day</th>
                            <th>Last Login</th>
                            <th style={{ textAlign: "right" }}>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {loading ? (
                            <tr><td colSpan={7} style={{ padding: 16 }}>Loading SEO team...</td></tr>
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
                                    <td>{m.completedTasksCount} / {m.assignedTasksCount}</td>
                                    <td>{m.dailyTarget}</td>
                                    <td>{m.lastLoginAt ? new Date(m.lastLoginAt).toLocaleString("en-IN", { timeZone: "Asia/Kolkata" }) : "Never"}</td>
                                    <td style={{ textAlign: "right" }}>
                                        <div style={{ display: "inline-flex", gap: 6, flexWrap: "wrap", justifyContent: "flex-end" }}>
                                            <button type="button" className="admin-btn admin-btn--outline admin-btn--sm" onClick={() => setEditingPerms(m)} title="Customize Permissions">
                                                <Shield size={13} /> Perms
                                            </button>
                                            <button type="button" className="admin-btn admin-btn--outline admin-btn--sm" onClick={() => handleGenerateReset(m)} title="Generate Password Reset Token">
                                                <KeyRound size={13} /> Reset
                                            </button>
                                            <button type="button" className="admin-btn admin-btn--outline admin-btn--sm" onClick={() => handleRevoke(m)} title="Revoke Active Sessions">
                                                <LogOut size={13} /> Revoke
                                            </button>
                                            <button type="button" className="admin-btn admin-btn--outline admin-btn--sm" onClick={() => toggleStatus(m)} title="Activate / Deactivate">
                                                <Power size={13} /> {m.status === "active" ? "Deactivate" : "Activate"}
                                            </button>
                                        </div>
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
