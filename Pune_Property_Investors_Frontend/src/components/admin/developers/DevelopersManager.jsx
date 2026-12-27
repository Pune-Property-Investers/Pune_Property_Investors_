"use client";

import { useEffect, useMemo, useState } from "react";
import { Plus, Pencil, Trash2, Building2, Globe, Phone, Mail } from "lucide-react";
import { developerService } from "../../../services/developer.service";
import { propertyService } from "../../../services/property.service";
import { projectService } from "../../../services/project.service";
import { useToast } from "../../../context/ToastContext";
import DataTable from "../common/DataTable";
import AdminModal from "../common/AdminModal";
import ConfirmModal from "../common/ConfirmModal";
import SectionSyncBar from "../common/SectionSyncBar";
import ImageUploader from "../content/ImageUploader";
import { LOCAL_DEVELOPER_LOGOS, resolveDeveloperLogoUrl } from "../../../lib/developerLogos";

const EMPTY_DEVELOPER = {
    name: "",
    logo: "",
    domain: "",
    website: "",
    phone: "",
    email: "",
    description: "",
};

function normalizeBuilderKey(name) {
    return String(name || "")
        .toLowerCase()
        .replace(/[^a-z0-9\s]/g, " ")
        .replace(/\b(group|realty|reality|developers?|development|developments|properties|property|builders?|buildcon|buildtech|constructions?|construction|limited|ltd|llp|pvt|private|india|inc|corp|corporation|macrotech|associates|housing|spaces|landmarks?|ventures?|infratech|infrastructure|estates?|homes?)\b/g, " ")
        .replace(/\s+/g, " ")
        .trim();
}

function isSameBuilder(candidateDev, targetDev) {
    const rawC = String(candidateDev || "").trim().toLowerCase();
    const rawT = String(targetDev || "").trim().toLowerCase();
    if (!rawC || !rawT) return false;
    if (rawC === rawT) return true;

    const normC = normalizeBuilderKey(rawC);
    const normT = normalizeBuilderKey(rawT);
    if (!normC || !normT) return false;
    if (normC === normT) return true;

    if (normT.length >= 4 && normC.includes(normT)) return true;
    if (normC.length >= 4 && normT.includes(normC)) return true;
    return false;
}

export default function DevelopersManager() {
    const { showToast } = useToast();
    const [developers, setDevelopers] = useState([]);
    const [properties, setProperties] = useState([]);
    const [projects, setProjects] = useState([]);
    const [loading, setLoading] = useState(true);
    const [search, setSearch] = useState("");

    const [modalOpen, setModalOpen] = useState(false);
    const [editingId, setEditingId] = useState(null);
    const [form, setForm] = useState(EMPTY_DEVELOPER);
    const [saving, setSaving] = useState(false);

    const [deleteTarget, setDeleteTarget] = useState(null);
    const [deleting, setDeleting] = useState(false);

    const load = async () => {
        setLoading(true);
        try {
            const [devList, propList, projList] = await Promise.all([
                developerService.list(),
                propertyService.list().catch(() => []),
                projectService.list({ includeHidden: true }).catch(() => []),
            ]);
            setDevelopers(Array.isArray(devList) ? devList : []);
            const resolvedProps = Array.isArray(propList) ? propList : propList?.data || [];
            setProperties(Array.isArray(resolvedProps) ? resolvedProps : []);
            setProjects(Array.isArray(projList) ? projList : projList?.data || []);
        } catch (err) {
            showToast(err.message || "Failed to load developers", "error");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        load();
    }, []);

    const projectCountByDeveloper = useMemo(() => {
        // Combine real properties + projects (deduplicated by title)
        const seen = new Set();
        const combined = [];
        const pushUnique = (item) => {
            const dev = (item?.developer || item?.builder || "").trim();
            if (!dev) return;
            const titleKey = String(item?.title || item?.name || item?.id || "").trim().toLowerCase();
            const key = `${titleKey}::${normalizeBuilderKey(dev) || dev.toLowerCase()}`;
            if (titleKey && seen.has(key)) return;
            if (titleKey) seen.add(key);
            combined.push({ developer: dev });
        };

        properties.forEach(pushUnique);
        projects.forEach(pushUnique);

        const map = {};
        developers.forEach((d) => {
            const devKey = (d.name || "").trim().toLowerCase();
            if (!devKey) return;
            map[devKey] = combined.filter((item) => isSameBuilder(item.developer, d.name)).length;
        });
        return map;
    }, [developers, properties, projects]);

    const filteredDevelopers = useMemo(() => {
        if (!search.trim()) return developers;
        const q = search.toLowerCase();
        return developers.filter((d) =>
            [d.name, d.domain, d.email, d.description].filter(Boolean).join(" ").toLowerCase().includes(q)
        );
    }, [developers, search]);

    const openCreate = () => {
        setEditingId(null);
        setForm({ ...EMPTY_DEVELOPER });
        setModalOpen(true);
    };

    const openEdit = (dev) => {
        setEditingId(dev.id);
        setForm({ ...EMPTY_DEVELOPER, ...dev, logo: dev.logo || dev.logoUrl || "" });
        setModalOpen(true);
    };

    const handleSave = async (e) => {
        e?.preventDefault();
        if (!form.name.trim()) {
            showToast("Developer name is required", "warning");
            return;
        }
        setSaving(true);
        try {
            const payload = { ...form, logoUrl: form.logo || form.logoUrl || "" };
            if (editingId) {
                const updated = await developerService.update(editingId, payload);
                setDevelopers((prev) => prev.map((d) => (String(d.id) === String(editingId) ? updated : d)));
                showToast("Developer updated", "success");
            } else {
                const created = await developerService.create(payload);
                setDevelopers((prev) => [created, ...prev]);
                showToast("Developer added", "success");
            }
            setModalOpen(false);
        } catch (err) {
            showToast(err.message || "Failed to save developer", "error");
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async () => {
        if (!deleteTarget) return;
        setDeleting(true);
        try {
            await developerService.remove(deleteTarget.id);
            setDevelopers((prev) => prev.filter((d) => String(d.id) !== String(deleteTarget.id)));
            showToast("Developer removed", "success");
            setDeleteTarget(null);
        } catch (err) {
            showToast(err.message || "Failed to delete developer", "error");
        } finally {
            setDeleting(false);
        }
    };

    const columns = [
        {
            key: "name",
            label: "Developer",
            render: (row) => {
                const resolvedLogo = resolveDeveloperLogoUrl(row.logo || row.logoUrl, row.name);
                return (
                    <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                        {resolvedLogo ? (
                            <img
                                src={resolvedLogo}
                                alt={row.name}
                                className="admin-thumb"
                                style={{ objectFit: "contain", background: "#fff", padding: 3 }}
                                onError={(e) => {
                                    e.currentTarget.style.display = "none";
                                }}
                            />
                        ) : (
                            <div className="admin-thumb" style={{ display: "grid", placeItems: "center", color: "#94a3b8" }}>
                                <Building2 size={16} />
                            </div>
                        )}
                        <div>
                            <div style={{ fontWeight: 600, color: "#0f172a" }}>{row.name}</div>
                            <div style={{ fontSize: 12, color: "#64748b" }}>{row.domain || row.website || "—"}</div>
                        </div>
                    </div>
                );
            },
        },
        {
            key: "contact",
            label: "Contact Details",
            render: (row) => (
                <div style={{ fontSize: 12.5, color: "#475569", display: "flex", flexDirection: "column", gap: 2 }}>
                    {row.phone && (
                        <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
                            <Phone size={12} /> {row.phone}
                        </span>
                    )}
                    {row.email && (
                        <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
                            <Mail size={12} /> {row.email}
                        </span>
                    )}
                    {!row.phone && !row.email && <span style={{ color: "#94a3b8" }}>No contact info</span>}
                </div>
            ),
        },
        {
            key: "projectsCount",
            label: "Associated Projects",
            render: (row) => {
                const count = projectCountByDeveloper[(row.name || "").trim().toLowerCase()] || 0;
                return (
                    <span className={`admin-badge ${count > 0 ? "admin-badge--blue" : "admin-badge--slate"}`}>
                        {count} {count === 1 ? "Project" : "Projects"}
                    </span>
                );
            },
        },
        {
            key: "actions",
            label: "Actions",
            render: (row) => (
                <div style={{ display: "flex", gap: 6 }}>
                    <button
                        type="button"
                        className="admin-btn admin-btn--outline admin-btn--sm"
                        onClick={() => openEdit(row)}
                    >
                        <Pencil size={13} /> Edit
                    </button>
                    <button
                        type="button"
                        className="admin-btn admin-btn--danger admin-btn--sm"
                        onClick={() => setDeleteTarget(row)}
                    >
                        <Trash2 size={13} />
                    </button>
                </div>
            ),
        },
    ];

    return (
        <div>
            <div className="admin-page-header">
                <div>
                    <div style={{ display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap" }}>
                        <h1 className="admin-page-title" style={{ margin: 0 }}>Developer Management</h1>
                        <span
                            style={{
                                display: "inline-flex",
                                alignItems: "center",
                                gap: 6,
                                padding: "4px 12px",
                                borderRadius: 999,
                                fontSize: "0.78rem",
                                fontWeight: 700,
                                background: "rgba(212, 175, 55, 0.16)",
                                color: "#facc15",
                                border: "1px solid rgba(212, 175, 55, 0.35)",
                            }}
                        >
                            <Building2 size={13} />
                            Total Developers: {developers.length}
                        </span>
                    </div>
                    <p className="admin-page-subtitle">
                        Manage real-estate builder partners, brand logos, contact details, and linked project counts.
                    </p>
                </div>
                <div className="admin-page-actions">
                    <SectionSyncBar sectionKey="developers" label="Developers" onRetrieved={load} />
                    <button type="button" className="admin-btn admin-btn--gold" onClick={openCreate}>
                        <Plus size={16} /> Add Developer
                    </button>
                </div>
            </div>

            <div
                style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))",
                    gap: 12,
                    marginBottom: 16,
                }}
            >
                <div className="admin-card" style={{ padding: "12px 16px" }}>
                    <div style={{ fontSize: "0.72rem", textTransform: "uppercase", letterSpacing: 0.8, color: "#94a3b8", fontWeight: 600 }}>
                        Overall Developers
                    </div>
                    <div style={{ fontSize: "1.45rem", fontWeight: 700, color: "#f8fafc", marginTop: 2 }}>
                        {developers.length}
                    </div>
                </div>
                <div className="admin-card" style={{ padding: "12px 16px" }}>
                    <div style={{ fontSize: "0.72rem", textTransform: "uppercase", letterSpacing: 0.8, color: "#94a3b8", fontWeight: 600 }}>
                        With Brand Logos
                    </div>
                    <div style={{ fontSize: "1.45rem", fontWeight: 700, color: "#34d399", marginTop: 2 }}>
                        {developers.filter((d) => Boolean(resolveDeveloperLogoUrl(d.logo || d.logoUrl, d.name))).length}
                    </div>
                </div>
                <div className="admin-card" style={{ padding: "12px 16px" }}>
                    <div style={{ fontSize: "0.72rem", textTransform: "uppercase", letterSpacing: 0.8, color: "#94a3b8", fontWeight: 600 }}>
                        Showing Now
                    </div>
                    <div style={{ fontSize: "1.45rem", fontWeight: 700, color: "#60a5fa", marginTop: 2 }}>
                        {filteredDevelopers.length}
                    </div>
                </div>
            </div>

            <DataTable
                columns={columns}
                rows={filteredDevelopers}
                loading={loading}
                searchValue={search}
                onSearchChange={setSearch}
                searchPlaceholder="Search developers by name or domain..."
                emptyTitle="No developers found"
                emptyDescription="Add a builder partner to link with projects."
                emptyAction={
                    <button type="button" className="admin-btn admin-btn--primary" onClick={openCreate}>
                        <Plus size={15} /> Add Developer
                    </button>
                }
            />

            <AdminModal
                open={modalOpen}
                onClose={() => setModalOpen(false)}
                title={editingId ? `Edit Developer: ${form.name}` : "Add Developer"}
                footer={
                    <>
                        <button type="button" className="admin-btn admin-btn--outline" onClick={() => setModalOpen(false)}>
                            Cancel
                        </button>
                        <button type="button" className="admin-btn admin-btn--gold" onClick={handleSave} disabled={saving}>
                            {saving ? "Saving..." : editingId ? "Save Changes" : "Add Developer"}
                        </button>
                    </>
                }
            >
                <form onSubmit={handleSave}>
                    <div className="admin-form-grid">
                        <div className="admin-field admin-field--full">
                            <label className="admin-label">Developer Name *</label>
                            <input
                                className="admin-input"
                                value={form.name}
                                onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
                                placeholder="e.g. Godrej Properties"
                                required
                            />
                        </div>

                        <div className="admin-field">
                            <label className="admin-label">Domain</label>
                            <input
                                className="admin-input"
                                value={form.domain}
                                onChange={(e) => setForm((p) => ({ ...p, domain: e.target.value }))}
                                placeholder="godrejproperties.com"
                            />
                        </div>

                        <div className="admin-field">
                            <label className="admin-label">Website URL</label>
                            <input
                                className="admin-input"
                                value={form.website}
                                onChange={(e) => setForm((p) => ({ ...p, website: e.target.value }))}
                                placeholder="https://www.godrejproperties.com"
                            />
                        </div>

                        <div className="admin-field">
                            <label className="admin-label">Contact Phone</label>
                            <input
                                className="admin-input"
                                value={form.phone}
                                onChange={(e) => setForm((p) => ({ ...p, phone: e.target.value }))}
                                placeholder="+91 98..."
                            />
                        </div>

                        <div className="admin-field">
                            <label className="admin-label">Contact Email</label>
                            <input
                                type="email"
                                className="admin-input"
                                value={form.email}
                                onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
                                placeholder="partner@developer.com"
                            />
                        </div>
                    </div>

                    <ImageUploader
                        label="Developer Logo"
                        value={form.logo}
                        onChange={(val) => setForm((p) => ({ ...p, logo: val }))}
                    />

                    <div className="admin-field" style={{ marginTop: 10 }}>
                        <label className="admin-label">Quick Pick from /logos/ Folder</label>
                        <div
                            style={{
                                display: "grid",
                                gridTemplateColumns: "repeat(auto-fill, minmax(92px, 1fr))",
                                gap: 8,
                                maxHeight: 190,
                                overflowY: "auto",
                                padding: 8,
                                borderRadius: 10,
                                background: "rgba(15, 23, 42, 0.45)",
                                border: "1px solid rgba(255, 255, 255, 0.1)",
                            }}
                        >
                            {LOCAL_DEVELOPER_LOGOS.map((item) => {
                                const logoPath = `/logos/${encodeURIComponent(item.file)}`;
                                const rawPath = `/logos/${item.file}`;
                                const isSelected = form.logo === logoPath || form.logo === rawPath;
                                return (
                                    <button
                                        key={item.file}
                                        type="button"
                                        onClick={() =>
                                            setForm((p) => ({
                                                ...p,
                                                logo: rawPath,
                                                name: p.name ? p.name : item.name,
                                            }))
                                        }
                                        title={`Use ${item.name} (${rawPath})`}
                                        style={{
                                            display: "flex",
                                            flexDirection: "column",
                                            alignItems: "center",
                                            gap: 5,
                                            padding: 6,
                                            borderRadius: 8,
                                            border: isSelected
                                                ? "2px solid #d4af37"
                                                : "1px solid rgba(255, 255, 255, 0.12)",
                                            background: isSelected
                                                ? "rgba(212, 175, 55, 0.14)"
                                                : "rgba(255, 255, 255, 0.04)",
                                            cursor: "pointer",
                                            color: "#e2e8f0",
                                        }}
                                    >
                                        <img
                                            src={resolveDeveloperLogoUrl(rawPath, item.name)}
                                            alt={item.name}
                                            style={{
                                                width: "100%",
                                                height: 36,
                                                objectFit: "contain",
                                                background: "#ffffff",
                                                borderRadius: 5,
                                                padding: 3,
                                            }}
                                        />
                                        <span
                                            style={{
                                                fontSize: "0.68rem",
                                                lineHeight: 1.15,
                                                textAlign: "center",
                                                whiteSpace: "nowrap",
                                                overflow: "hidden",
                                                textOverflow: "ellipsis",
                                                width: "100%",
                                            }}
                                        >
                                            {item.name}
                                        </span>
                                    </button>
                                );
                            })}
                        </div>
                    </div>

                    <div className="admin-field">
                        <label className="admin-label">About Developer</label>
                        <textarea
                            className="admin-textarea"
                            value={form.description}
                            onChange={(e) => setForm((p) => ({ ...p, description: e.target.value }))}
                            placeholder="Brief builder profile, track record, and flagship Pune developments..."
                        />
                    </div>
                </form>
            </AdminModal>

            <ConfirmModal
                open={Boolean(deleteTarget)}
                onClose={() => setDeleteTarget(null)}
                onConfirm={handleDelete}
                loading={deleting}
                title="Delete Developer"
                message={`Remove "${deleteTarget?.name}" from the developer directory?`}
                confirmText="Delete Developer"
                confirmTone="danger"
            />
        </div>
    );
}
