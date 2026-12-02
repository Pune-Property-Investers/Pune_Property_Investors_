"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
    Upload,
    Link as LinkIcon,
    Copy,
    Trash2,
    Image as ImageIcon,
    Film,
    FileText,
    HardDrive,
    FolderOpen,
    Pencil,
    RefreshCw,
    Eye,
    Search,
} from "lucide-react";
import { uploadService } from "../../../services/upload.service";
import { developerService } from "../../../services/developer.service";
import { projectService } from "../../../services/project.service";
import { useToast } from "../../../context/ToastContext";
import AdminModal from "../common/AdminModal";
import ConfirmModal from "../common/ConfirmModal";
import EmptyState from "../common/EmptyState";
import { resolveAssetUrl } from "../content/ImageUploader";

const MEDIA_TABS = [
    { key: "all", label: "All Media" },
    { key: "image", label: "Images (WebP)" },
    { key: "video", label: "Videos (MP4)" },
    { key: "document", label: "Documents (PDF)" },
];

function formatBytes(bytes = 0) {
    const n = Number(bytes) || 0;
    if (n < 1024) return `${n} B`;
    if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
    if (n < 1024 * 1024 * 1024) return `${(n / (1024 * 1024)).toFixed(2)} MB`;
    return `${(n / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

export default function MediaLibrary() {
    const { showToast } = useToast();
    const fileInputRef = useRef(null);
    const replaceInputRef = useRef(null);

    const [media, setMedia] = useState([]);
    const [stats, setStats] = useState(null);
    const [developers, setDevelopers] = useState([]);
    const [projects, setProjects] = useState([]);
    const [loading, setLoading] = useState(true);

    const [activeTab, setActiveTab] = useState("all");
    const [filterDev, setFilterDev] = useState("all");
    const [filterProject, setFilterProject] = useState("all");
    const [search, setSearch] = useState("");

    const [uploadFolder, setUploadFolder] = useState({
        developerSlug: "general",
        projectId: "",
        projectSlug: "common",
    });
    const [uploadQueue, setUploadQueue] = useState([]); // [{ name, progress, status }]
    const [dragActive, setDragActive] = useState(false);

    const [urlModalOpen, setUrlModalOpen] = useState(false);
    const [externalForm, setExternalForm] = useState({ name: "", url: "", type: "image" });
    const [previewItem, setPreviewItem] = useState(null);
    const [editTarget, setEditTarget] = useState(null);
    const [editForm, setEditForm] = useState({ name: "", developerSlug: "general", projectSlug: "common" });
    const [replacingId, setReplacingId] = useState(null);
    const [deleteTarget, setDeleteTarget] = useState(null);

    const loadAll = async () => {
        setLoading(true);
        try {
            const [list, statsRes, devList, projList] = await Promise.all([
                uploadService.listMedia(),
                uploadService.getStats().catch(() => null),
                developerService.list().catch(() => []),
                projectService.list().catch(() => []),
            ]);
            setMedia(Array.isArray(list) ? list : []);
            setStats(statsRes);
            setDevelopers(Array.isArray(devList) ? devList : []);
            setProjects(Array.isArray(projList) ? projList : []);
        } catch (err) {
            showToast(err.message || "Failed to load media library", "error");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadAll();
    }, []);

    const refreshStats = async () => {
        const s = await uploadService.getStats().catch(() => null);
        if (s) setStats(s);
    };

    const filtered = useMemo(() => {
        return media.filter((m) => {
            if (activeTab !== "all" && m.type !== activeTab) return false;
            if (filterDev !== "all" && (m.developerSlug || "general") !== filterDev) return false;
            if (filterProject !== "all" && (m.projectSlug || "common") !== filterProject) return false;
            if (search.trim()) {
                const q = search.toLowerCase();
                const hay = [m.name, m.originalName, m.folderPath, m.url, m.type]
                    .filter(Boolean)
                    .join(" ")
                    .toLowerCase();
                if (!hay.includes(q)) return false;
            }
            return true;
        });
    }, [media, activeTab, filterDev, filterProject, search]);

    const processFiles = async (fileList) => {
        const files = Array.from(fileList || []);
        if (files.length === 0) return;

        const initialQueue = files.map((f, idx) => ({
            key: `${f.name}-${idx}-${Date.now()}`,
            name: f.name,
            progress: 0,
            status: "uploading",
        }));
        setUploadQueue(initialQueue);

        const uploadedItems = [];
        for (let i = 0; i < files.length; i += 1) {
            const file = files[i];
            const qKey = initialQueue[i].key;
            try {
                const item = await uploadService.uploadFileWithProgress(
                    file,
                    {
                        developerSlug: uploadFolder.developerSlug,
                        projectId: uploadFolder.projectId,
                        projectSlug: uploadFolder.projectSlug,
                    },
                    (pct) => {
                        setUploadQueue((prev) =>
                            prev.map((q) => (q.key === qKey ? { ...q, progress: pct } : q))
                        );
                    }
                );
                if (item) uploadedItems.push(item);
                setUploadQueue((prev) =>
                    prev.map((q) => (q.key === qKey ? { ...q, progress: 100, status: "done" } : q))
                );
            } catch (err) {
                setUploadQueue((prev) =>
                    prev.map((q) => (q.key === qKey ? { ...q, status: "error", error: err.message } : q))
                );
                showToast(`${file.name}: ${err.message || "Upload failed"}`, "error");
            }
        }

        if (uploadedItems.length > 0) {
            setMedia((prev) => [...uploadedItems, ...prev]);
            showToast(`Uploaded ${uploadedItems.length} file(s) to ${uploadFolder.developerSlug}/${uploadFolder.projectSlug}`, "success");
            refreshStats();
        }
        setTimeout(() => setUploadQueue([]), 2500);
    };

    const handleFileUpload = async (e) => {
        await processFiles(e.target.files);
        e.target.value = "";
    };

    const handleDrop = async (e) => {
        e.preventDefault();
        setDragActive(false);
        await processFiles(e.dataTransfer?.files);
    };

    const handleAddExternal = async (e) => {
        e?.preventDefault();
        if (!externalForm.name.trim() || !externalForm.url.trim()) {
            showToast("Name and URL are required", "warning");
            return;
        }
        try {
            const item = await uploadService.addExternalMedia({
                ...externalForm,
                developerSlug: uploadFolder.developerSlug,
                projectId: uploadFolder.projectId,
                projectSlug: uploadFolder.projectSlug,
            });
            setMedia((prev) => [item, ...prev]);
            showToast("External media added", "success");
            setUrlModalOpen(false);
            setExternalForm({ name: "", url: "", type: "image" });
            refreshStats();
        } catch (err) {
            showToast(err.message || "Failed to add external media", "error");
        }
    };

    const handleCopyUrl = async (url) => {
        try {
            await navigator.clipboard.writeText(url);
            showToast("HTTPS URL copied to clipboard", "success");
        } catch {
            showToast("Unable to copy URL", "warning");
        }
    };

    const openRenameModal = (item) => {
        setEditTarget(item);
        setEditForm({
            name: item.name || "",
            developerSlug: item.developerSlug || "general",
            projectSlug: item.projectSlug || "common",
        });
    };

    const handleSaveRename = async (e) => {
        e?.preventDefault();
        if (!editTarget) return;
        try {
            const updated = await uploadService.updateMedia(editTarget.id, editForm);
            setMedia((prev) => prev.map((m) => (m.id === editTarget.id ? updated : m)));
            showToast("Media details updated", "success");
            setEditTarget(null);
            refreshStats();
        } catch (err) {
            showToast(err.message || "Failed to update media", "error");
        }
    };

    const handleTriggerReplace = (item) => {
        setReplacingId(item.id);
        replaceInputRef.current?.click();
    };

    const handleReplaceFile = async (e) => {
        const file = e.target.files?.[0];
        e.target.value = "";
        if (!file || !replacingId) return;
        try {
            const updated = await uploadService.updateMedia(replacingId, { file });
            setMedia((prev) => prev.map((m) => (m.id === replacingId ? updated : m)));
            showToast("Media file replaced and optimized", "success");
            refreshStats();
        } catch (err) {
            showToast(err.message || "Failed to replace file", "error");
        } finally {
            setReplacingId(null);
        }
    };

    const handleDelete = async () => {
        if (!deleteTarget) return;
        try {
            await uploadService.removeMedia(deleteTarget.id);
            setMedia((prev) => prev.filter((m) => m.id !== deleteTarget.id));
            showToast("Media removed from Hostinger storage & database", "success");
            setDeleteTarget(null);
            refreshStats();
        } catch (err) {
            showToast(err.message || "Delete failed", "error");
        }
    };

    const disk = stats?.disk;
    const mediaSummary = stats?.media;
    const usedPct =
        disk?.supported && disk?.totalBytes
            ? Math.min(100, Math.round((disk.usedDiskBytes / disk.totalBytes) * 100))
            : 0;

    return (
        <div>
            <div className="admin-page-header">
                <div>
                    <h1 className="admin-page-title">Hostinger Media Manager</h1>
                    <p className="admin-page-subtitle">
                        Upload WebP-optimized images, chunked MP4 videos, and PDF brochures organized by developer & project.
                    </p>
                </div>
                <div className="admin-page-actions">
                    <button
                        type="button"
                        className="admin-btn admin-btn--outline"
                        onClick={() => setUrlModalOpen(true)}
                    >
                        <LinkIcon size={15} /> Add External URL
                    </button>
                    <button
                        type="button"
                        className="admin-btn admin-btn--gold"
                        onClick={() => fileInputRef.current?.click()}
                    >
                        <Upload size={15} /> Upload Media
                    </button>
                    <input
                        ref={fileInputRef}
                        type="file"
                        multiple
                        accept="image/*,video/mp4,video/webm,video/quicktime,application/pdf,.pdf"
                        style={{ display: "none" }}
                        onChange={handleFileUpload}
                    />
                    <input
                        ref={replaceInputRef}
                        type="file"
                        accept="image/*,video/mp4,video/webm,video/quicktime,application/pdf,.pdf"
                        style={{ display: "none" }}
                        onChange={handleReplaceFile}
                    />
                </div>
            </div>

            {/* Storage Usage Dashboard */}
            <div
                style={{
                    display: "grid",
                    gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))",
                    gap: 12,
                    marginBottom: 18,
                }}
            >
                <div className="admin-card" style={{ padding: "14px 16px" }}>
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", color: "#94a3b8", fontSize: "0.75rem", fontWeight: 600 }}>
                        <span>HOSTINGER STORAGE</span>
                        <HardDrive size={15} color="#e5c285" />
                    </div>
                    <div style={{ fontSize: "1.25rem", fontWeight: 700, color: "#f8fafc", marginTop: 6 }}>
                        {disk?.supported ? `${formatBytes(disk.usedDiskBytes)} / ${formatBytes(disk.totalBytes)}` : (mediaSummary?.totalFormatted || "0 B")}
                    </div>
                    {disk?.supported && (
                        <>
                            <div style={{ height: 6, borderRadius: 999, background: "rgba(255,255,255,0.1)", marginTop: 8, overflow: "hidden" }}>
                                <div style={{ width: `${usedPct}%`, height: "100%", background: usedPct > 85 ? "#ef4444" : "#10b981" }} />
                            </div>
                            <div style={{ fontSize: "0.74rem", color: "#94a3b8", marginTop: 6 }}>
                                Available: <strong style={{ color: "#34d399" }}>{formatBytes(disk.availableBytes)}</strong>
                            </div>
                        </>
                    )}
                </div>

                <div className="admin-card" style={{ padding: "14px 16px" }}>
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", color: "#94a3b8", fontSize: "0.75rem", fontWeight: 600 }}>
                        <span>IMAGES (WEBP)</span>
                        <ImageIcon size={15} color="#38bdf8" />
                    </div>
                    <div style={{ fontSize: "1.35rem", fontWeight: 700, color: "#f8fafc", marginTop: 6 }}>
                        {mediaSummary?.counts?.image ?? media.filter((m) => m.type === "image").length}
                    </div>
                    <div style={{ fontSize: "0.74rem", color: "#94a3b8", marginTop: 4 }}>
                        {formatBytes(mediaSummary?.bytesByType?.image || 0)}
                    </div>
                </div>

                <div className="admin-card" style={{ padding: "14px 16px" }}>
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", color: "#94a3b8", fontSize: "0.75rem", fontWeight: 600 }}>
                        <span>VIDEOS (MP4)</span>
                        <Film size={15} color="#a78bfa" />
                    </div>
                    <div style={{ fontSize: "1.35rem", fontWeight: 700, color: "#f8fafc", marginTop: 6 }}>
                        {mediaSummary?.counts?.video ?? media.filter((m) => m.type === "video").length}
                    </div>
                    <div style={{ fontSize: "0.74rem", color: "#94a3b8", marginTop: 4 }}>
                        {formatBytes(mediaSummary?.bytesByType?.video || 0)}
                    </div>
                </div>

                <div className="admin-card" style={{ padding: "14px 16px" }}>
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", color: "#94a3b8", fontSize: "0.75rem", fontWeight: 600 }}>
                        <span>BROCHURES (PDF)</span>
                        <FileText size={15} color="#fbbf24" />
                    </div>
                    <div style={{ fontSize: "1.35rem", fontWeight: 700, color: "#f8fafc", marginTop: 6 }}>
                        {mediaSummary?.counts?.document ?? media.filter((m) => m.type === "document").length}
                    </div>
                    <div style={{ fontSize: "0.74rem", color: "#94a3b8", marginTop: 4 }}>
                        {formatBytes(mediaSummary?.bytesByType?.document || 0)}
                    </div>
                </div>
            </div>

            {/* Folder Target + Drag & Drop Upload Zone */}
            <div
                className="admin-card"
                style={{
                    marginBottom: 18,
                    padding: 16,
                    border: dragActive ? "2px dashed #d4af37" : undefined,
                    background: dragActive ? "rgba(212, 175, 55, 0.08)" : undefined,
                }}
                onDragOver={(e) => {
                    e.preventDefault();
                    setDragActive(true);
                }}
                onDragLeave={() => setDragActive(false)}
                onDrop={handleDrop}
            >
                <div style={{ display: "flex", flexWrap: "wrap", gap: 12, alignItems: "flex-end" }}>
                    <div style={{ flex: "1 1 200px" }}>
                        <label className="admin-label">Upload to Developer Folder</label>
                        <select
                            className="admin-select"
                            value={uploadFolder.developerSlug}
                            onChange={(e) => setUploadFolder((p) => ({ ...p, developerSlug: e.target.value }))}
                        >
                            <option value="general">general (Shared)</option>
                            {developers.map((d) => {
                                const slug = d.slug || d.name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
                                return (
                                    <option key={d.id} value={slug}>
                                        {d.name} ({slug})
                                    </option>
                                );
                            })}
                        </select>
                    </div>

                    <div style={{ flex: "1 1 200px" }}>
                        <label className="admin-label">Upload to Project Folder</label>
                        <select
                            className="admin-select"
                            value={uploadFolder.projectSlug}
                            onChange={(e) => {
                                const slug = e.target.value;
                                const proj = projects.find((p) => (p.slug || String(p.id)) === slug);
                                setUploadFolder((p) => ({
                                    ...p,
                                    projectSlug: slug,
                                    projectId: proj ? String(proj.id) : "",
                                }));
                            }}
                        >
                            <option value="common">common (General)</option>
                            {projects.map((p) => {
                                const slug = p.slug || String(p.id);
                                return (
                                    <option key={p.id} value={slug}>
                                        {p.name || p.title} ({slug})
                                    </option>
                                );
                            })}
                        </select>
                    </div>

                    <button
                        type="button"
                        className="admin-btn admin-btn--outline"
                        onClick={() => fileInputRef.current?.click()}
                    >
                        <Upload size={14} /> Drop files here or Click to Upload
                    </button>
                </div>

                {uploadQueue.length > 0 && (
                    <div style={{ marginTop: 12, display: "flex", flexDirection: "column", gap: 8 }}>
                        {uploadQueue.map((q) => (
                            <div key={q.key} style={{ fontSize: "0.78rem", color: "#e2e8f0" }}>
                                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                                    <span>{q.name}</span>
                                    <span>{q.status === "error" ? "Failed" : `${q.progress}%`}</span>
                                </div>
                                <div style={{ height: 5, borderRadius: 999, background: "rgba(255,255,255,0.1)", overflow: "hidden" }}>
                                    <div
                                        style={{
                                            width: `${q.progress}%`,
                                            height: "100%",
                                            background: q.status === "error" ? "#ef4444" : "#34d399",
                                            transition: "width 0.2s ease",
                                        }}
                                    />
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* Tabs & Folder Filters */}
            <div className="admin-tabs">
                {MEDIA_TABS.map((tab) => (
                    <button
                        key={tab.key}
                        type="button"
                        className={`admin-tab ${activeTab === tab.key ? "admin-tab--active" : ""}`}
                        onClick={() => setActiveTab(tab.key)}
                    >
                        {tab.label}
                    </button>
                ))}
            </div>

            <div className="admin-card" style={{ marginBottom: 18, padding: 14 }}>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 10, alignItems: "center" }}>
                    <div style={{ position: "relative", flex: "1 1 240px" }}>
                        <Search size={15} style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", color: "#94a3b8" }} />
                        <input
                            className="admin-input"
                            style={{ paddingLeft: 34 }}
                            placeholder="Search by file name, folder, or URL..."
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                        />
                    </div>
                    <select
                        className="admin-select"
                        style={{ width: 190 }}
                        value={filterDev}
                        onChange={(e) => setFilterDev(e.target.value)}
                    >
                        <option value="all">All Developer Folders</option>
                        <option value="general">general</option>
                        {developers.map((d) => {
                            const slug = d.slug || d.name.toLowerCase().replace(/[^a-z0-9]+/g, "-");
                            return (
                                <option key={d.id} value={slug}>
                                    {d.name}
                                </option>
                            );
                        })}
                    </select>
                    <select
                        className="admin-select"
                        style={{ width: 190 }}
                        value={filterProject}
                        onChange={(e) => setFilterProject(e.target.value)}
                    >
                        <option value="all">All Project Folders</option>
                        <option value="common">common</option>
                        {projects.map((p) => {
                            const slug = p.slug || String(p.id);
                            return (
                                <option key={p.id} value={slug}>
                                    {p.name || p.title}
                                </option>
                            );
                        })}
                    </select>
                </div>
            </div>

            {/* Media Grid */}
            {loading ? (
                <div className="admin-card" style={{ padding: 36, color: "#94a3b8" }}>
                    Loading media library...
                </div>
            ) : filtered.length === 0 ? (
                <EmptyState
                    title="No media assets found"
                    description="Upload WebP images, MP4 videos, or PDF brochures to Hostinger storage."
                    action={
                        <button type="button" className="admin-btn admin-btn--gold" onClick={() => fileInputRef.current?.click()}>
                            <Upload size={14} /> Upload Media
                        </button>
                    }
                />
            ) : (
                <div
                    style={{
                        display: "grid",
                        gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))",
                        gap: 14,
                    }}
                >
                    {filtered.map((item) => (
                        <div key={item.id} className="admin-card" style={{ overflow: "hidden", display: "flex", flexDirection: "column" }}>
                            <div
                                style={{
                                    height: 150,
                                    background: "#0f172a",
                                    position: "relative",
                                    display: "grid",
                                    placeItems: "center",
                                    cursor: "pointer",
                                }}
                                onClick={() => setPreviewItem(item)}
                            >
                                {item.type === "image" ? (
                                    <img
                                        src={resolveAssetUrl(item.url)}
                                        alt={item.name}
                                        loading="lazy"
                                        style={{ width: "100%", height: "100%", objectFit: "cover" }}
                                    />
                                ) : item.type === "video" ? (
                                    <div style={{ textAlign: "center", color: "#cbd5e1" }}>
                                        <Film size={32} color="#a78bfa" />
                                        <div style={{ fontSize: 11, marginTop: 4 }}>Click to Preview Video</div>
                                    </div>
                                ) : (
                                    <div style={{ textAlign: "center", color: "#cbd5e1" }}>
                                        <FileText size={32} color="#fbbf24" />
                                        <div style={{ fontSize: 11, marginTop: 4 }}>PDF Document</div>
                                    </div>
                                )}
                                <span
                                    style={{
                                        position: "absolute",
                                        top: 8,
                                        left: 8,
                                        padding: "2px 8px",
                                        borderRadius: 6,
                                        fontSize: 10,
                                        fontWeight: 700,
                                        textTransform: "uppercase",
                                        background: "rgba(15, 23, 42, 0.8)",
                                        color: "#f8fafc",
                                    }}
                                >
                                    {item.type}
                                </span>
                            </div>

                            <div style={{ padding: 12, flex: 1, display: "flex", flexDirection: "column", gap: 6 }}>
                                <div style={{ fontWeight: 600, fontSize: "0.86rem", color: "#f8fafc", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                                    {item.name}
                                </div>
                                <div style={{ display: "flex", alignItems: "center", gap: 5, fontSize: "0.74rem", color: "#94a3b8" }}>
                                    <FolderOpen size={12} /> {item.folderPath || "general/common"}
                                </div>
                                <div style={{ fontSize: "0.74rem", color: "#94a3b8", display: "flex", justifyContent: "space-between" }}>
                                    <span>{item.size}</span>
                                    <span>{item.width && item.height ? `${item.width}×${item.height}` : ""}</span>
                                </div>

                                <div style={{ display: "flex", gap: 6, marginTop: "auto", paddingTop: 8, flexWrap: "wrap" }}>
                                    <button type="button" className="admin-btn admin-btn--outline admin-btn--sm" onClick={() => setPreviewItem(item)} title="Preview">
                                        <Eye size={12} />
                                    </button>
                                    <button type="button" className="admin-btn admin-btn--outline admin-btn--sm" onClick={() => handleCopyUrl(item.url)} title="Copy HTTPS URL">
                                        <Copy size={12} /> Copy
                                    </button>
                                    <button type="button" className="admin-btn admin-btn--outline admin-btn--sm" onClick={() => openRenameModal(item)} title="Rename / Move">
                                        <Pencil size={12} />
                                    </button>
                                    <button type="button" className="admin-btn admin-btn--outline admin-btn--sm" onClick={() => handleTriggerReplace(item)} title="Replace File">
                                        <RefreshCw size={12} />
                                    </button>
                                    <button type="button" className="admin-btn admin-btn--danger admin-btn--sm" onClick={() => setDeleteTarget(item)} title="Delete">
                                        <Trash2 size={12} />
                                    </button>
                                </div>
                            </div>
                        </div>
                    ))}
                </div>
            )}

            {/* Preview Modal */}
            <AdminModal
                open={Boolean(previewItem)}
                onClose={() => setPreviewItem(null)}
                title={previewItem?.name || "Media Preview"}
                maxWidth="780px"
            >
                {previewItem && (
                    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                        {previewItem.type === "image" ? (
                            <img
                                src={resolveAssetUrl(previewItem.url)}
                                alt={previewItem.name}
                                style={{ maxWidth: "100%", maxHeight: 460, objectFit: "contain", borderRadius: 10, background: "#0f172a" }}
                            />
                        ) : previewItem.type === "video" ? (
                            <video
                                src={resolveAssetUrl(previewItem.url)}
                                controls
                                preload="metadata"
                                playsInline
                                style={{ width: "100%", maxHeight: 460, borderRadius: 10, background: "#000" }}
                            />
                        ) : (
                            <iframe
                                src={resolveAssetUrl(previewItem.url)}
                                title={previewItem.name}
                                style={{ width: "100%", height: 460, border: "none", borderRadius: 10, background: "#fff" }}
                            />
                        )}
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap", fontSize: "0.8rem", color: "#cbd5e1" }}>
                            <code style={{ wordBreak: "break-all" }}>{previewItem.url}</code>
                            <button type="button" className="admin-btn admin-btn--gold admin-btn--sm" onClick={() => handleCopyUrl(previewItem.url)}>
                                <Copy size={12} /> Copy URL
                            </button>
                        </div>
                    </div>
                )}
            </AdminModal>

            {/* Rename / Move Folder Modal */}
            <AdminModal
                open={Boolean(editTarget)}
                onClose={() => setEditTarget(null)}
                title="Rename / Move Media"
                footer={
                    <>
                        <button type="button" className="admin-btn admin-btn--outline" onClick={() => setEditTarget(null)}>
                            Cancel
                        </button>
                        <button type="button" className="admin-btn admin-btn--gold" onClick={handleSaveRename}>
                            Save Changes
                        </button>
                    </>
                }
            >
                <form onSubmit={handleSaveRename} className="admin-form-grid">
                    <div className="admin-field admin-field--full">
                        <label className="admin-label">Display Name</label>
                        <input
                            className="admin-input"
                            value={editForm.name}
                            onChange={(e) => setEditForm((p) => ({ ...p, name: e.target.value }))}
                            required
                        />
                    </div>
                    <div className="admin-field">
                        <label className="admin-label">Developer Folder</label>
                        <input
                            className="admin-input"
                            value={editForm.developerSlug}
                            onChange={(e) => setEditForm((p) => ({ ...p, developerSlug: e.target.value }))}
                        />
                    </div>
                    <div className="admin-field">
                        <label className="admin-label">Project Folder</label>
                        <input
                            className="admin-input"
                            value={editForm.projectSlug}
                            onChange={(e) => setEditForm((p) => ({ ...p, projectSlug: e.target.value }))}
                        />
                    </div>
                </form>
            </AdminModal>

            {/* Add External URL Modal */}
            <AdminModal
                open={urlModalOpen}
                onClose={() => setUrlModalOpen(false)}
                title="Add External Media URL"
                footer={
                    <>
                        <button type="button" className="admin-btn admin-btn--outline" onClick={() => setUrlModalOpen(false)}>
                            Cancel
                        </button>
                        <button type="button" className="admin-btn admin-btn--gold" onClick={handleAddExternal}>
                            Save Media
                        </button>
                    </>
                }
            >
                <form onSubmit={handleAddExternal} className="admin-form-grid">
                    <div className="admin-field admin-field--full">
                        <label className="admin-label">Media Name</label>
                        <input
                            className="admin-input"
                            value={externalForm.name}
                            onChange={(e) => setExternalForm((p) => ({ ...p, name: e.target.value }))}
                            required
                        />
                    </div>
                    <div className="admin-field admin-field--full">
                        <label className="admin-label">HTTPS URL</label>
                        <input
                            className="admin-input"
                            value={externalForm.url}
                            onChange={(e) => setExternalForm((p) => ({ ...p, url: e.target.value }))}
                            required
                        />
                    </div>
                    <div className="admin-field admin-field--full">
                        <label className="admin-label">Media Type</label>
                        <select
                            className="admin-select"
                            value={externalForm.type}
                            onChange={(e) => setExternalForm((p) => ({ ...p, type: e.target.value }))}
                        >
                            <option value="image">Image</option>
                            <option value="video">Video</option>
                            <option value="document">PDF Document</option>
                        </select>
                    </div>
                </form>
            </AdminModal>

            <ConfirmModal
                open={Boolean(deleteTarget)}
                onClose={() => setDeleteTarget(null)}
                onConfirm={handleDelete}
                title="Delete Media File"
                message={`Delete "${deleteTarget?.name}" from Hostinger storage and MySQL?`}
                confirmText="Delete Permanently"
                confirmTone="danger"
            />
        </div>
    );
}
