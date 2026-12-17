"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
    Upload,
    Download,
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
    FolderPlus,
    RotateCcw,
} from "lucide-react";
import { uploadService } from "../../../services/upload.service";
import { useToast } from "../../../context/ToastContext";
import AdminModal from "../common/AdminModal";
import ConfirmModal from "../common/ConfirmModal";
import EmptyState from "../common/EmptyState";
import { resolveAssetUrl } from "../content/ImageUploader";

const MEDIA_TABS = [
    { key: "all", label: "All Media" },
    { key: "image", label: "Images" },
    { key: "video", label: "Videos (MP4)" },
    { key: "document", label: "Documents (PDF)" },
];

const INITIAL_FOLDER_PILLS = 12;
const FOLDER_CARDS_STEP = 12;
const MEDIA_ITEMS_STEP = 12;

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
    const portraitInputRef = useRef(null);
    const nextUploadId = useRef(0);
    const replaceInputRef = useRef(null);

    const [media, setMedia] = useState([]);
    const [folders, setFolders] = useState([]);
    const [stats, setStats] = useState(null);
    const [loading, setLoading] = useState(true);

    const [activeTab, setActiveTab] = useState("all");
    const [activeFolder, setActiveFolder] = useState("all");
    const [search, setSearch] = useState("");
    const [folderSearch, setFolderSearch] = useState("");
    const [showAllFolderPills, setShowAllFolderPills] = useState(false);
    const [visibleFolderCardsCount, setVisibleFolderCardsCount] = useState(FOLDER_CARDS_STEP);
    const [visibleMediaCount, setVisibleMediaCount] = useState(MEDIA_ITEMS_STEP);

    const [folderModalOpen, setFolderModalOpen] = useState(false);
    const [newFolderParent, setNewFolderParent] = useState("");
    const [newFolderInput, setNewFolderInput] = useState("");
    const [creatingFolder, setCreatingFolder] = useState(false);

    const [moveModalOpen, setMoveModalOpen] = useState(false);
    const [moveTargetParent, setMoveTargetParent] = useState("");
    const [selectedMoveFolders, setSelectedMoveFolders] = useState([]);
    const [movingFolders, setMovingFolders] = useState(false);

    const [uploadFolder, setUploadFolder] = useState({
        folderPath: "",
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
    const [editForm, setEditForm] = useState({ name: "", folderPath: "general/common" });
    const [replacingId, setReplacingId] = useState(null);
    const [deleteTarget, setDeleteTarget] = useState(null);
    const [deleteFolderTarget, setDeleteFolderTarget] = useState(null);
    const [deleteFolderConfirmText, setDeleteFolderConfirmText] = useState("");
    const [deletingFolder, setDeletingFolder] = useState(false);
    const [trashModalOpen, setTrashModalOpen] = useState(false);
    const [trashedMedia, setTrashedMedia] = useState([]);
    const [loadingTrash, setLoadingTrash] = useState(false);
    const [restoringId, setRestoringId] = useState(null);
    const [permanentDeleteTarget, setPermanentDeleteTarget] = useState(null);
    const [emptyTrashConfirmOpen, setEmptyTrashConfirmOpen] = useState(false);
    const [customQuotaGb, setCustomQuotaGb] = useState(() => {
        if (typeof window === "undefined") return "";
        return window.localStorage.getItem("ppi_hostinger_quota_gb") || "";
    });
    const [editingQuota, setEditingQuota] = useState(false);
    const [quotaInput, setQuotaInput] = useState("");

    const loadAll = async () => {
        setLoading(true);
        try {
            const [list, folderList, statsRes] = await Promise.all([
                uploadService.listMedia(),
                uploadService.listFolders().catch(() => []),
                uploadService.getStats().catch(() => null),
            ]);
            setMedia(Array.isArray(list) ? list : []);
            setFolders(Array.isArray(folderList) ? folderList : []);
            setStats(statsRes);
        } catch (err) {
            showToast(err.message || "Failed to load media library", "error");
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadAll();
    }, []);

    useEffect(() => {
        setVisibleFolderCardsCount(FOLDER_CARDS_STEP);
        setShowAllFolderPills(false);
    }, [activeFolder, search]);

    useEffect(() => {
        setVisibleMediaCount(MEDIA_ITEMS_STEP);
    }, [activeFolder, activeTab, search]);

    const refreshStats = async () => {
        const [s, f] = await Promise.all([
            uploadService.getStats().catch(() => null),
            uploadService.listFolders().catch(() => null),
        ]);
        if (s) setStats(s);
        if (Array.isArray(f)) setFolders(f);
    };

    const filtered = useMemo(() => {
        return media.filter((m) => {
            if (activeTab !== "all" && m.type !== activeTab) return false;
            if (activeFolder !== "all") {
                const fp = m.folderPath || "general/common";
                if (search.trim()) {
                    if (fp !== activeFolder && !fp.startsWith(`${activeFolder}/`)) return false;
                } else if (fp !== activeFolder) {
                    return false;
                }
            }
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
    }, [media, activeTab, activeFolder, search]);

    const processFiles = async (fileList, { portrait = false } = {}) => {
        const files = Array.from(fileList || []);
        if (files.length === 0) return;

        const initialQueue = files.map((file) => ({
            key: ++nextUploadId.current,
            name: file.name,
            progress: 0,
            status: "uploading",
            portrait,
        }));
        setUploadQueue((current) => [...current, ...initialQueue]);

        const uploadedItems = [];
        for (let i = 0; i < files.length; i += 1) {
            const file = files[i];
            const qKey = initialQueue[i].key;
            try {
                const item = await uploadService.uploadFileWithProgress(
                    file,
                    {
                        folderPath: uploadFolder.folderPath || undefined,
                        developerSlug: uploadFolder.developerSlug,
                        projectId: uploadFolder.projectId,
                        projectSlug: uploadFolder.projectSlug,
                        portrait,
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
            const destLabel = uploadFolder.folderPath || `${uploadFolder.developerSlug}/${uploadFolder.projectSlug}`;
            const action = portrait ? "Converted" : "Uploaded";
            showToast(`${action} ${uploadedItems.length} file(s) to ${destLabel}`, "success");
            refreshStats();
        }
        const completedKeys = new Set(initialQueue.map((item) => item.key));
        setTimeout(() => setUploadQueue((current) => current.filter((item) => !completedKeys.has(item.key))), 2500);
    };

    const handleFileUpload = async (e) => {
        await processFiles(e.target.files);
        e.target.value = "";
    };

    const handlePortraitUpload = async (event) => {
        const files = Array.from(event.currentTarget.files || []);
        event.currentTarget.value = "";
        await processFiles(files, { portrait: true });
    };

    const downloadPortrait = async (item) => {
        try {
            const response = await fetch(resolveAssetUrl(item.url));
            if (!response.ok) throw new Error("Download failed");
            const url = URL.createObjectURL(await response.blob());
            const link = document.createElement("a");
            link.href = url;
            link.download = item.name.endsWith(".png") ? item.name : item.name + ".png";
            document.body.appendChild(link);
            link.click();
            link.remove();
            setTimeout(() => URL.revokeObjectURL(url), 1000);
        } catch {
            showToast("Could not download this portrait. Try again.", "error");
        }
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

    const folderCards = useMemo(() => {
        const map = new Map();
        const ensureEntry = (fp) => {
            if (!map.has(fp)) {
                map.set(fp, { path: fp, fileCount: 0, directItems: [], allItems: [] });
            }
            return map.get(fp);
        };

        for (const f of folders) {
            const e = ensureEntry(f.path);
            e.fileCount = Math.max(e.fileCount, f.fileCount || 0);
        }
        for (const item of media) {
            const fp = item.folderPath || "general/common";
            const parts = fp.split("/");
            for (let i = 1; i <= parts.length; i += 1) {
                const ancestor = parts.slice(0, i).join("/");
                const entry = ensureEntry(ancestor);
                entry.allItems.push(item);
                if (i === parts.length) {
                    entry.directItems.push(item);
                }
            }
        }
        return Array.from(map.values())
            .map((entry) => ({
                ...entry,
                items: entry.allItems,
                fileCount: Math.max(entry.fileCount, entry.allItems.length),
                previewImages: entry.allItems.filter((i) => i.type === "image").slice(0, 4),
            }))
            .sort((a, b) => a.path.localeCompare(b.path));
    }, [folders, media]);

    const visibleFolderCards = useMemo(() => {
        if (search.trim()) return [];
        const fq = folderSearch.trim().toLowerCase();
        if (fq) {
            const base = activeFolder === "all"
                ? folderCards
                : folderCards.filter((fc) => fc.path.startsWith(`${activeFolder}/`));
            return base.filter((fc) => fc.path.toLowerCase().includes(fq));
        }
        if (activeFolder === "all") {
            return folderCards.filter((fc) => !fc.path.includes("/"));
        }
        const prefix = `${activeFolder}/`;
        return folderCards.filter(
            (fc) => fc.path.startsWith(prefix) && !fc.path.slice(prefix.length).includes("/")
        );
    }, [folderCards, activeFolder, search, folderSearch]);

    const visibleFolderPills = useMemo(() => {
        const fq = folderSearch.trim().toLowerCase();
        if (fq) {
            const base = activeFolder === "all"
                ? folderCards
                : folderCards.filter((fc) => fc.path.startsWith(`${activeFolder}/`));
            return base.filter((fc) => fc.path.toLowerCase().includes(fq));
        }
        if (activeFolder === "all") {
            return folderCards.filter((fc) => !fc.path.includes("/"));
        }
        const prefix = `${activeFolder}/`;
        return folderCards.filter(
            (fc) => fc.path.startsWith(prefix) && !fc.path.slice(prefix.length).includes("/")
        );
    }, [folderCards, activeFolder, folderSearch]);

    const openRenameModal = (item) => {
        setEditTarget(item);
        setEditForm({
            name: item.name || "",
            folderPath: item.folderPath || "general/common",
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

    const openCreateFolderModal = (parent = "") => {
        setNewFolderParent(parent);
        setNewFolderInput("");
        setFolderModalOpen(true);
    };

    const handleCreateFolder = async (e) => {
        e?.preventDefault();
        if (!newFolderInput.trim()) {
            showToast("Enter a folder name", "warning");
            return;
        }
        const fullPath = [newFolderParent, newFolderInput.trim()].filter(Boolean).join("/");
        setCreatingFolder(true);
        try {
            const created = await uploadService.createFolder(fullPath);
            const nextPath = created?.path;
            if (nextPath) {
                setFolders((prev) => {
                    if (prev.some((f) => f.path === nextPath)) return prev;
                    return [...prev, created].sort((a, b) => a.path.localeCompare(b.path));
                });
                setActiveFolder(nextPath);
                setUploadFolder((p) => ({ ...p, folderPath: nextPath }));
            }
            setNewFolderInput("");
            setNewFolderParent("");
            setFolderModalOpen(false);
            showToast(`Folder "${nextPath}" ready`, "success");
        } catch (err) {
            showToast(err.message || "Failed to create folder", "error");
        } finally {
            setCreatingFolder(false);
        }
    };

    const openMoveFoldersModal = (targetParent = "") => {
        setMoveTargetParent(targetParent);
        setSelectedMoveFolders([]);
        setMoveModalOpen(true);
    };

    const toggleSelectMoveFolder = (fp) => {
        setSelectedMoveFolders((prev) =>
            prev.includes(fp) ? prev.filter((x) => x !== fp) : [...prev, fp]
        );
    };

    const handleMoveFolders = async (e) => {
        e?.preventDefault();
        if (selectedMoveFolders.length === 0) {
            showToast("Select at least one folder to move", "warning");
            return;
        }
        setMovingFolders(true);
        try {
            const res = await uploadService.moveFolders(selectedMoveFolders, moveTargetParent);
            const movedCount = res?.moved?.length ?? selectedMoveFolders.length;
            showToast(`Moved ${movedCount} folder(s) cleanly`, "success");
            setMoveModalOpen(false);
            setSelectedMoveFolders([]);
            await loadAll();
        } catch (err) {
            showToast(err.message || "Failed to move folders", "error");
        } finally {
            setMovingFolders(false);
        }
    };

    const handleDelete = async () => {
        if (!deleteTarget) return;
        try {
            await uploadService.removeMedia(deleteTarget.id);
            setMedia((prev) => prev.filter((m) => m.id !== deleteTarget.id));
            showToast("Media moved to Recovery Trash — you can restore it anytime", "success");
            setDeleteTarget(null);
            refreshStats();
        } catch (err) {
            showToast(err.message || "Delete failed", "error");
        }
    };

    const loadTrash = async () => {
        setLoadingTrash(true);
        try {
            const list = await uploadService.listTrashedMedia();
            setTrashedMedia(Array.isArray(list) ? list : []);
        } catch (err) {
            showToast(err.message || "Failed to load deleted files", "error");
        } finally {
            setLoadingTrash(false);
        }
    };

    const openTrashModal = () => {
        setTrashModalOpen(true);
        loadTrash();
    };

    const handleRestoreMedia = async (item) => {
        if (!item?.id) return;
        setRestoringId(item.id);
        try {
            const restored = await uploadService.restoreMedia(item.id);
            setTrashedMedia((prev) => prev.filter((m) => m.id !== item.id));
            if (restored) {
                setMedia((prev) => [restored, ...prev.filter((m) => m.id !== restored.id)]);
            } else {
                loadAll();
            }
            showToast(`Recovered "${item.name}" back to ${item.folderPath || "library"}`, "success");
            refreshStats();
        } catch (err) {
            showToast(err.message || "Failed to recover file", "error");
        } finally {
            setRestoringId(null);
        }
    };

    const handlePermanentDelete = async () => {
        if (!permanentDeleteTarget) return;
        try {
            await uploadService.removeMedia(permanentDeleteTarget.id, true);
            setTrashedMedia((prev) => prev.filter((m) => m.id !== permanentDeleteTarget.id));
            showToast(`"${permanentDeleteTarget.name}" permanently deleted`, "success");
            setPermanentDeleteTarget(null);
            refreshStats();
        } catch (err) {
            showToast(err.message || "Permanent delete failed", "error");
        }
    };

    const handleEmptyTrash = async () => {
        try {
            await uploadService.emptyTrash();
            setTrashedMedia([]);
            setEmptyTrashConfirmOpen(false);
            showToast("Recovery Trash emptied permanently", "success");
            refreshStats();
        } catch (err) {
            showToast(err.message || "Failed to empty trash", "error");
        }
    };

    useEffect(() => {
        setDeleteFolderConfirmText("");
    }, [deleteFolderTarget]);

    const handleDeleteFolder = async (e) => {
        if (e?.preventDefault) e.preventDefault();
        if (!deleteFolderTarget) return;
        if (deleteFolderConfirmText.trim().toLowerCase() !== "delete") {
            showToast('Please type "delete" to confirm folder deletion', "error");
            return;
        }
        const targetPath = deleteFolderTarget.path;
        setDeletingFolder(true);
        try {
            await uploadService.deleteFolder(targetPath);
            setFolders((prev) => prev.filter((f) => f.path !== targetPath && !f.path.startsWith(`${targetPath}/`)));
            setMedia((prev) =>
                prev.filter((m) => {
                    const fp = m.folderPath || "general/common";
                    return fp !== targetPath && !fp.startsWith(`${targetPath}/`);
                })
            );
            if (activeFolder === targetPath || activeFolder.startsWith(`${targetPath}/`)) {
                setActiveFolder("all");
                setUploadFolder((p) => ({ ...p, folderPath: "" }));
            }
            showToast(`Folder "${targetPath}" removed and its files moved to Recovery Trash`, "success");
            setDeleteFolderTarget(null);
            setDeleteFolderConfirmText("");
            refreshStats();
        } catch (err) {
            showToast(err.message || "Failed to delete folder", "error");
        } finally {
            setDeletingFolder(false);
        }
    };

    const disk = stats?.disk;
    const mediaSummary = stats?.media;
    const trashedCount = Number(mediaSummary?.trashedCount || 0);
    const realUsedBytes = disk?.usedDiskBytes ?? mediaSummary?.totalBytes ?? 0;
    const customQuotaBytes = Number(customQuotaGb) > 0 ? Number(customQuotaGb) * 1024 * 1024 * 1024 : null;
    const effectiveTotalBytes = disk?.hasAccountQuota && disk?.totalBytes ? disk.totalBytes : customQuotaBytes;
    const effectiveAvailableBytes =
        effectiveTotalBytes != null
            ? Math.max(0, effectiveTotalBytes - realUsedBytes)
            : null;
    const usedPct =
        effectiveTotalBytes
            ? Math.min(100, Math.round((realUsedBytes / effectiveTotalBytes) * 100))
            : 0;

    return (
        <div>
            <div className="admin-page-header">
                <div>
                    <h1 className="admin-page-title">Hostinger Media Manager</h1>
                    <p className="admin-page-subtitle">
                        Manage photos, videos and brochures by developer and project. Choose 4K portrait for photos you want to convert.
                    </p>
                </div>
                <div className="admin-page-actions">
                    <button
                        type="button"
                        className="admin-btn admin-btn--outline"
                        onClick={openTrashModal}
                        title="View and recover deleted files"
                    >
                        <RotateCcw size={15} /> Recover Deleted{trashedCount > 0 ? ` (${trashedCount})` : ""}
                    </button>
                    <button
                        type="button"
                        className="admin-btn admin-btn--outline"
                        onClick={() => setFolderModalOpen(true)}
                    >
                        <FolderPlus size={15} /> New Folder
                    </button>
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
                    <button
                        type="button"
                        className="admin-btn admin-btn--outline"
                        onClick={() => portraitInputRef.current?.click()}
                        title="Convert selected photos into 2160 x 3840 PNGs"
                    >
                        <ImageIcon size={15} /> Upload as 4K Portrait
                    </button>
                    <input
                        ref={portraitInputRef}
                        type="file"
                        multiple
                        hidden
                        aria-label="Choose photos for 4K portrait conversion"
                        accept="image/jpeg,image/png,image/webp,image/avif,.jpg,.jpeg,.png,.webp,.avif"
                        onChange={handlePortraitUpload}
                    />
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
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", color: "#64748b", fontSize: "0.75rem", fontWeight: 600 }}>
                        <span>HOSTINGER STORAGE</span>
                        <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                            {!disk?.hasAccountQuota && (
                                <button
                                    type="button"
                                    title="Set your Hostinger plan total storage (GB)"
                                    onClick={() => {
                                        setQuotaInput(customQuotaGb || "");
                                        setEditingQuota((v) => !v);
                                    }}
                                    style={{
                                        border: "1px solid #cbd5e1",
                                        background: "#f8fafc",
                                        borderRadius: 6,
                                        padding: "2px 6px",
                                        fontSize: "0.68rem",
                                        color: "#475569",
                                        cursor: "pointer",
                                        display: "inline-flex",
                                        alignItems: "center",
                                        gap: 3,
                                    }}
                                >
                                    <Pencil size={10} /> {effectiveTotalBytes ? "Plan GB" : "Set Plan GB"}
                                </button>
                            )}
                            <HardDrive size={15} color="#b45309" />
                        </div>
                    </div>
                    <div style={{ fontSize: "1.2rem", fontWeight: 700, color: "#0f172a", marginTop: 6 }}>
                        {effectiveTotalBytes != null
                            ? `${formatBytes(realUsedBytes)} / ${formatBytes(effectiveTotalBytes)}`
                            : formatBytes(realUsedBytes)}
                    </div>
                    {editingQuota && (
                        <form
                            onSubmit={(e) => {
                                e.preventDefault();
                                const clean = String(Number(quotaInput) > 0 ? Number(quotaInput) : "");
                                setCustomQuotaGb(clean);
                                if (typeof window !== "undefined") {
                                    if (clean) window.localStorage.setItem("ppi_hostinger_quota_gb", clean);
                                    else window.localStorage.removeItem("ppi_hostinger_quota_gb");
                                }
                                setEditingQuota(false);
                            }}
                            style={{ display: "flex", gap: 6, marginTop: 8, alignItems: "center" }}
                        >
                            <input
                                type="number"
                                min="1"
                                step="any"
                                className="admin-input"
                                style={{ padding: "4px 8px", fontSize: "0.78rem", height: 30 }}
                                placeholder="Hostinger Plan GB (e.g. 200)"
                                value={quotaInput}
                                onChange={(e) => setQuotaInput(e.target.value)}
                            />
                            <button type="submit" className="admin-btn admin-btn--primary admin-btn--sm">
                                Save
                            </button>
                        </form>
                    )}
                    {effectiveTotalBytes != null ? (
                        <>
                            <div style={{ height: 6, borderRadius: 999, background: "#e2e8f0", marginTop: 8, overflow: "hidden" }}>
                                <div style={{ width: `${usedPct}%`, height: "100%", background: usedPct > 85 ? "#ef4444" : "#10b981" }} />
                            </div>
                            <div style={{ fontSize: "0.74rem", color: "#64748b", marginTop: 6 }}>
                                Available: <strong style={{ color: "#059669" }}>{formatBytes(effectiveAvailableBytes)}</strong>
                                {" · "}App media: <strong style={{ color: "#0f172a" }}>{mediaSummary?.totalFormatted || "0 B"}</strong>
                            </div>
                        </>
                    ) : (
                        <div style={{ fontSize: "0.74rem", color: "#64748b", marginTop: 6 }}>
                            Total used ({disk?.actualFileCount ?? mediaSummary?.totalFiles ?? 0} media files)
                            {" · "}DB media: <strong style={{ color: "#0f172a" }}>{mediaSummary?.totalFormatted || "0 B"}</strong>
                        </div>
                    )}
                </div>

                <div className="admin-card" style={{ padding: "14px 16px" }}>
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", color: "#64748b", fontSize: "0.75rem", fontWeight: 600 }}>
                        <span>IMAGES</span>
                        <ImageIcon size={15} color="#0284c7" />
                    </div>
                    <div style={{ fontSize: "1.35rem", fontWeight: 700, color: "#0f172a", marginTop: 6 }}>
                        {mediaSummary?.counts?.image ?? media.filter((m) => m.type === "image").length}
                    </div>
                    <div style={{ fontSize: "0.74rem", color: "#64748b", marginTop: 4 }}>
                        {formatBytes(mediaSummary?.bytesByType?.image || 0)}
                    </div>
                </div>

                <div className="admin-card" style={{ padding: "14px 16px" }}>
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", color: "#64748b", fontSize: "0.75rem", fontWeight: 600 }}>
                        <span>VIDEOS (MP4)</span>
                        <Film size={15} color="#7c3aed" />
                    </div>
                    <div style={{ fontSize: "1.35rem", fontWeight: 700, color: "#0f172a", marginTop: 6 }}>
                        {mediaSummary?.counts?.video ?? media.filter((m) => m.type === "video").length}
                    </div>
                    <div style={{ fontSize: "0.74rem", color: "#64748b", marginTop: 4 }}>
                        {formatBytes(mediaSummary?.bytesByType?.video || 0)}
                    </div>
                </div>

                <div className="admin-card" style={{ padding: "14px 16px" }}>
                    <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", color: "#64748b", fontSize: "0.75rem", fontWeight: 600 }}>
                        <span>BROCHURES (PDF)</span>
                        <FileText size={15} color="#d97706" />
                    </div>
                    <div style={{ fontSize: "1.35rem", fontWeight: 700, color: "#0f172a", marginTop: 6 }}>
                        {mediaSummary?.counts?.document ?? media.filter((m) => m.type === "document").length}
                    </div>
                    <div style={{ fontSize: "0.74rem", color: "#64748b", marginTop: 4 }}>
                        {formatBytes(mediaSummary?.bytesByType?.document || 0)}
                    </div>
                </div>
            </div>

            {/* 1. Simple Folder Browser + Create Folder */}
            <div className="admin-card" style={{ marginBottom: 14, padding: "14px 16px" }}>
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 10 }}>
                    <span style={{ fontSize: "0.78rem", fontWeight: 700, textTransform: "uppercase", letterSpacing: 0.8, color: "#475569" }}>
                        {activeFolder === "all"
                            ? `Root Folders (${visibleFolderPills.length})`
                            : `Subfolders in "${activeFolder}" (${visibleFolderPills.length})`} — Click a folder to view &amp; upload images into it
                    </span>
                    <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                        <button
                            type="button"
                            className="admin-btn admin-btn--outline admin-btn--sm"
                            onClick={() => openMoveFoldersModal(activeFolder === "all" ? "" : activeFolder)}
                        >
                            <FolderOpen size={13} /> Move Existing Folders
                        </button>
                        <button
                            type="button"
                            className="admin-btn admin-btn--outline admin-btn--sm"
                            onClick={() => openCreateFolderModal(activeFolder === "all" ? "" : activeFolder)}
                        >
                            <FolderPlus size={13} /> {activeFolder === "all" ? "Create Folder" : "New Subfolder"}
                        </button>
                    </div>
                </div>
                <div style={{ position: "relative", marginBottom: 10 }}>
                    <Search size={14} style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", color: "#64748b" }} />
                    <input
                        type="text"
                        className="admin-input"
                        style={{ paddingLeft: 32, paddingRight: folderSearch ? 32 : 12, height: 36, fontSize: "0.84rem" }}
                        placeholder={activeFolder === "all" ? "Search folders & subfolders..." : `Search subfolders in "${activeFolder}"...`}
                        value={folderSearch}
                        onChange={(e) => setFolderSearch(e.target.value)}
                    />
                    {folderSearch && (
                        <button
                            type="button"
                            onClick={() => setFolderSearch("")}
                            title="Clear folder search"
                            style={{
                                position: "absolute",
                                right: 8,
                                top: "50%",
                                transform: "translateY(-50%)",
                                background: "transparent",
                                border: "none",
                                color: "#64748b",
                                cursor: "pointer",
                                fontSize: "0.85rem",
                                padding: "2px 6px",
                            }}
                        >
                            ✕
                        </button>
                    )}
                </div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
                    <button
                        type="button"
                        onClick={() => {
                            setActiveFolder("all");
                            setFolderSearch("");
                            setUploadFolder((p) => ({ ...p, folderPath: "" }));
                        }}
                        style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: 6,
                            padding: "6px 12px",
                            borderRadius: 8,
                            fontSize: "0.82rem",
                            fontWeight: activeFolder === "all" ? 700 : 500,
                            cursor: "pointer",
                            border: activeFolder === "all" ? "1.5px solid #d4af37" : "1px solid #cbd5e1",
                            background: activeFolder === "all" ? "#fef3c7" : "#f8fafc",
                            color: activeFolder === "all" ? "#92400e" : "#0f172a",
                        }}
                    >
                        <FolderOpen size={13} /> All Folders ({media.length})
                    </button>
                    {
                        (showAllFolderPills ? visibleFolderPills : visibleFolderPills.slice(0, INITIAL_FOLDER_PILLS)).map((f) => {
                            const isSelected = activeFolder === f.path;
                            const label = activeFolder === "all" || folderSearch.trim() ? f.path : f.path.split("/").pop();
                            const count = f.items?.length || f.fileCount || 0;
                            return (
                                <button
                                    key={f.path}
                                    type="button"
                                    onClick={() => {
                                        setActiveFolder(f.path);
                                        setFolderSearch("");
                                        setUploadFolder((p) => ({ ...p, folderPath: f.path }));
                                    }}
                                    style={{
                                        display: "inline-flex",
                                        alignItems: "center",
                                        gap: 6,
                                        padding: "6px 12px",
                                        borderRadius: 8,
                                        fontSize: "0.82rem",
                                        fontWeight: isSelected ? 700 : 500,
                                        cursor: "pointer",
                                        border: isSelected ? "1.5px solid #d4af37" : "1px solid #cbd5e1",
                                        background: isSelected ? "#fef3c7" : "#f8fafc",
                                        color: isSelected ? "#92400e" : "#0f172a",
                                    }}
                                >
                                    <FolderOpen size={13} color={isSelected ? "#b45309" : "#64748b"} />
                                    <span>{label}</span>
                                    <span style={{ fontSize: "0.74rem", opacity: 0.75 }}>({count})</span>
                                </button>
                            );
                        })
                    }
                    {activeFolder !== "all" && visibleFolderPills.length === 0 && (
                        <span style={{ fontSize: "0.8rem", color: "#64748b", padding: "6px 8px" }}>
                            No subfolders inside &ldquo;{activeFolder}&rdquo;
                        </span>
                    )}
                    {
                        visibleFolderPills.length > INITIAL_FOLDER_PILLS && (
                            <button
                                type="button"
                                className="admin-btn admin-btn--outline admin-btn--sm"
                                onClick={() => setShowAllFolderPills((prev) => !prev)}
                            >
                                {showAllFolderPills
                                    ? "Show Less"
                                    : `Show More (+${visibleFolderPills.length - INITIAL_FOLDER_PILLS} folders)`}
                            </button>
                        )
                    }
                </div>
            </div>

            {/* 2. Simple Upload to Selected Folder */}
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
                <div style={{ display: "flex", flexWrap: "wrap", gap: 12, alignItems: "flex-end", justifyContent: "space-between" }}>
                    <div style={{ flex: "1 1 260px", maxWidth: 380 }}>
                        <label className="admin-label">Upload Destination Folder</label>
                        <select
                            className="admin-select"
                            value={uploadFolder.folderPath}
                            onChange={(e) => {
                                const val = e.target.value;
                                setUploadFolder((p) => ({ ...p, folderPath: val }));
                                if (val) setActiveFolder(val);
                            }}
                        >
                            <option value="">general/common (Default)</option>
                            {folders.map((f) => (
                                <option key={f.path} value={f.path}>
                                    📁 {f.path} ({f.fileCount} files)
                                </option>
                            ))}
                        </select>
                    </div>

                    <button
                        type="button"
                        className="admin-btn admin-btn--gold"
                        onClick={() => fileInputRef.current?.click()}
                    >
                        <Upload size={14} /> Upload to &ldquo;{uploadFolder.folderPath || "general/common"}&rdquo; (or Drag &amp; Drop)
                    </button>
                </div>

                {uploadQueue.length > 0 && (
                    <div style={{ marginTop: 12, display: "flex", flexDirection: "column", gap: 8 }}>
                        {uploadQueue.map((q) => (
                            <div key={q.key} style={{ fontSize: "0.78rem", color: "#0f172a" }}>
                                <div style={{ display: "flex", justifyContent: "space-between", marginBottom: 4 }}>
                                    <span>{q.name}</span>
                                    <span>{q.status === "error" && "Failed"}{q.status === "done" && (q.portrait ? "4K PNG ready" : "100%")}{q.status === "uploading" && (q.portrait && q.progress >= 99 ? "Converting..." : `${q.progress}%`)}</span>
                                </div>
                                <div style={{ height: 5, borderRadius: 999, background: "#e2e8f0", overflow: "hidden" }}>
                                    <div
                                        style={{
                                            width: `${q.progress}%`,
                                            height: "100%",
                                            background: q.status === "error" ? "#ef4444" : "#10b981",
                                            transition: "width 0.2s ease",
                                        }}
                                    />
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* Tabs & Search */}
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
                <div style={{ position: "relative" }}>
                    <Search size={15} style={{ position: "absolute", left: 10, top: "50%", transform: "translateY(-50%)", color: "#64748b" }} />
                    <input
                        className="admin-input"
                        style={{ paddingLeft: 34 }}
                        placeholder="Search by file name, folder, or URL..."
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                    />
                </div>
            </div>

            {/* Folder Breadcrumb when inside a folder */}
            {activeFolder !== "all" && (
                <div
                    className="admin-card"
                    style={{
                        marginBottom: 14,
                        padding: "10px 14px",
                        display: "flex",
                        flexWrap: "wrap",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: 10,
                    }}
                >
                    <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                        <button
                            type="button"
                            className="admin-btn admin-btn--outline admin-btn--sm"
                            onClick={() => {
                                setActiveFolder("all");
                                setUploadFolder((p) => ({ ...p, folderPath: "" }));
                            }}
                        >
                            ← All Folders
                        </button>
                        {activeFolder.split("/").map((seg, i, arr) => {
                            const segPath = arr.slice(0, i + 1).join("/");
                            const isLast = i === arr.length - 1;
                            return (
                                <span key={segPath} style={{ display: "inline-flex", alignItems: "center", gap: 6 }}>
                                    <span style={{ color: "#94a3b8" }}>/</span>
                                    <button
                                        type="button"
                                        onClick={() => {
                                            setActiveFolder(segPath);
                                            setUploadFolder((p) => ({ ...p, folderPath: segPath }));
                                        }}
                                        style={{
                                            background: isLast ? "#fef3c7" : "transparent",
                                            border: isLast ? "1px solid #d4af37" : "none",
                                            borderRadius: 6,
                                            padding: isLast ? "3px 8px" : "2px 4px",
                                            cursor: "pointer",
                                            display: "inline-flex",
                                            alignItems: "center",
                                            gap: 5,
                                            fontWeight: isLast ? 700 : 500,
                                            color: isLast ? "#92400e" : "#475569",
                                            fontSize: "0.86rem",
                                        }}
                                    >
                                        {isLast && <FolderOpen size={14} color="#b45309" />} {seg}
                                    </button>
                                </span>
                            );
                        })}
                        <span style={{ fontSize: "0.74rem", color: "#64748b", background: "#f1f5f9", padding: "2px 8px", borderRadius: 6 }}>
                            URL: /media/{activeFolder}/
                        </span>
                    </div>
                    <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                        <button
                            type="button"
                            className="admin-btn admin-btn--outline admin-btn--sm"
                            onClick={() => openCreateFolderModal(activeFolder)}
                        >
                            <FolderPlus size={13} /> New Subfolder
                        </button>
                        <button
                            type="button"
                            className="admin-btn admin-btn--outline admin-btn--sm"
                            onClick={() => openMoveFoldersModal(activeFolder)}
                        >
                            <FolderOpen size={13} /> Move Folders Here
                        </button>
                        <button
                            type="button"
                            className="admin-btn admin-btn--danger admin-btn--sm"
                            onClick={() => setDeleteFolderTarget({ path: activeFolder, fileCount: filtered.length })}
                        >
                            <Trash2 size={13} /> Delete Folder
                        </button>
                        <button
                            type="button"
                            className="admin-btn admin-btn--gold admin-btn--sm"
                            onClick={() => fileInputRef.current?.click()}
                        >
                            <Upload size={13} /> Upload Here
                        </button>
                    </div>
                </div>
            )}

            {/* Subfolders / Folder Cards Grid (shows top-level folders at root, or direct subfolders inside a folder) */}
            {!loading && visibleFolderCards.length > 0 && (
                <div style={{ marginBottom: filtered.length > 0 ? 18 : 0 }}>
                    <div
                        style={{
                            display: "grid",
                            gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))",
                            gap: 14,
                        }}
                    >
                        {visibleFolderCards.slice(0, visibleFolderCardsCount).map((fc) => (
                            <div
                                key={fc.path}
                                className="admin-card"
                                onClick={() => {
                                    setActiveFolder(fc.path);
                                    setUploadFolder((p) => ({ ...p, folderPath: fc.path }));
                                }}
                                style={{
                                    overflow: "hidden",
                                    display: "flex",
                                    flexDirection: "column",
                                    cursor: "pointer",
                                    transition: "transform 0.15s ease, box-shadow 0.15s ease",
                                }}
                            >
                                <div
                                    style={{
                                        height: 150,
                                        background: "#f1f5f9",
                                        position: "relative",
                                        padding: fc.previewImages.length > 0 ? 6 : 0,
                                        display: fc.previewImages.length > 0 ? "grid" : "flex",
                                        gridTemplateColumns: fc.previewImages.length > 1 ? "1fr 1fr" : "1fr",
                                        gridTemplateRows: fc.previewImages.length > 2 ? "1fr 1fr" : "1fr",
                                        gap: 4,
                                        alignItems: "center",
                                        justifyContent: "center",
                                    }}
                                >
                                    {fc.previewImages.length > 0 ? (
                                        fc.previewImages.map((img) => (
                                            <img
                                                key={img.id}
                                                src={resolveAssetUrl(img.url)}
                                                alt={img.name}
                                                loading="lazy"
                                                style={{ width: "100%", height: "100%", objectFit: "cover", borderRadius: 6 }}
                                            />
                                        ))
                                    ) : (
                                        <div style={{ textAlign: "center", color: "#94a3b8" }}>
                                            <FolderOpen size={40} color="#d4af37" />
                                            <div style={{ fontSize: 11, marginTop: 4, color: "#64748b" }}>Empty folder — click to upload</div>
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
                                            background: "rgba(15, 23, 42, 0.82)",
                                            color: "#f8fafc",
                                        }}
                                    >
                                        FOLDER · {fc.items.length || fc.fileCount}
                                    </span>
                                </div>

                                <div style={{ padding: 12, display: "flex", flexDirection: "column", gap: 4 }}>
                                    <div style={{ display: "flex", alignItems: "center", gap: 6, fontWeight: 700, fontSize: "0.92rem", color: "#0f172a" }}>
                                        <FolderOpen size={15} color="#b45309" />
                                        <span style={{ whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{fc.path}</span>
                                    </div>
                                    <div style={{ fontSize: "0.73rem", color: "#64748b", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                                        /media/{fc.path}/
                                    </div>
                                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 4 }}>
                                        <span style={{ fontSize: "0.75rem", color: "#92400e", fontWeight: 600 }}>
                                            Open Folder ({fc.items.length || fc.fileCount} files) →
                                        </span>
                                        <button
                                            type="button"
                                            className="admin-btn admin-btn--danger admin-btn--sm"
                                            title={`Delete folder "${fc.path}"`}
                                            onClick={(e) => {
                                                e.stopPropagation();
                                                setDeleteFolderTarget({
                                                    path: fc.path,
                                                    fileCount: fc.items.length || fc.fileCount,
                                                });
                                            }}
                                        >
                                            <Trash2 size={12} />
                                        </button>
                                    </div>
                                </div>
                            </div>
                        ))}
                    </div>
                    {visibleFolderCards.length > FOLDER_CARDS_STEP && (
                        <div style={{ display: "flex", justifyContent: "center", gap: 10, marginTop: 14 }}>
                            {visibleFolderCardsCount < visibleFolderCards.length && (
                                <button
                                    type="button"
                                    className="admin-btn admin-btn--outline admin-btn--sm"
                                    onClick={() =>
                                        setVisibleFolderCardsCount((prev) =>
                                            Math.min(prev + FOLDER_CARDS_STEP, visibleFolderCards.length)
                                        )
                                    }
                                >
                                    Show More Folders ({visibleFolderCards.length - visibleFolderCardsCount} remaining)
                                </button>
                            )}
                            {visibleFolderCardsCount > FOLDER_CARDS_STEP && (
                                <button
                                    type="button"
                                    className="admin-btn admin-btn--outline admin-btn--sm"
                                    onClick={() => setVisibleFolderCardsCount(FOLDER_CARDS_STEP)}
                                >
                                    Show Less
                                </button>
                            )}
                        </div>
                    )}
                </div>
            )}

            {/* Media Files Grid */}
            {loading ? (
                <div className="admin-card" style={{ padding: 36, color: "#64748b" }}>
                    Loading media library...
                </div>
            ) : activeFolder === "all" && !search.trim() && visibleFolderCards.length > 0 ? null : filtered.length === 0 ? (
                visibleFolderCards.length === 0 ? (
                    <EmptyState
                        title={activeFolder !== "all" ? `Folder "${activeFolder}" is empty` : "No media assets found"}
                        description={
                            activeFolder !== "all"
                                ? `Create a subfolder, move existing folders here, or upload WebP images, MP4 videos, and PDFs directly into "${activeFolder}".`
                                : "Upload WebP images, MP4 videos, or PDF brochures to Hostinger storage."
                        }
                        action={
                            <button type="button" className="admin-btn admin-btn--gold" onClick={() => fileInputRef.current?.click()}>
                                <Upload size={14} /> Upload to {activeFolder !== "all" ? `"${activeFolder}"` : "Media Library"}
                            </button>
                        }
                    />
                ) : null
            ) : (
                <div>
                    <div
                        style={{
                            display: "grid",
                            gridTemplateColumns: "repeat(auto-fill, minmax(240px, 1fr))",
                            gap: 14,
                        }}
                    >
                        {filtered.slice(0, visibleMediaCount).map((item) => (
                            <div key={item.id} className="admin-card" style={{ overflow: "hidden", display: "flex", flexDirection: "column" }}>
                                <div
                                    style={{
                                        height: 150,
                                        flexShrink: 0,
                                        overflow: "hidden",
                                        background: "#0f172a",
                                        position: "relative",
                                        display: "flex",
                                        alignItems: "center",
                                        justifyContent: "center",
                                        cursor: "pointer",
                                    }}
                                    onClick={() => setPreviewItem(item)}
                                >
                                    {item.type === "image" ? (
                                        <img
                                            src={resolveAssetUrl(item.url)}
                                            alt={item.name}
                                            loading="lazy"
                                            style={{
                                                position: "absolute",
                                                inset: 0,
                                                width: "100%",
                                                height: "100%",
                                                objectFit: "cover",
                                            }}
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

                                <div style={{ padding: 12, flex: 1, display: "flex", flexDirection: "column", gap: 6, position: "relative", zIndex: 1, background: "#ffffff" }}>
                                    <div style={{ fontWeight: 600, fontSize: "0.86rem", color: "#0f172a", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>
                                        {item.name}
                                    </div>
                                    <div style={{ display: "flex", alignItems: "center", gap: 5, fontSize: "0.74rem", color: "#64748b" }}>
                                        <FolderOpen size={12} /> {item.folderPath || "general/common"}
                                    </div>
                                    <div style={{ fontSize: "0.74rem", color: "#64748b", display: "flex", justifyContent: "space-between" }}>
                                        <span>{item.size}</span>
                                        <span>{item.width && item.height ? `${item.width}×${item.height}` : ""}</span>
                                    </div>
                                    <div
                                        title={item.url}
                                        style={{
                                            fontSize: "0.7rem",
                                            color: "#475569",
                                            background: "#f8fafc",
                                            border: "1px solid #e2e8f0",
                                            borderRadius: 6,
                                            padding: "4px 6px",
                                            whiteSpace: "nowrap",
                                            overflow: "hidden",
                                            textOverflow: "ellipsis",
                                            fontFamily: "monospace",
                                        }}
                                    >
                                        {item.url}
                                    </div>

                                    <div style={{ display: "flex", gap: 6, marginTop: "auto", paddingTop: 8, flexWrap: "wrap" }}>
                                        <button type="button" className="admin-btn admin-btn--outline admin-btn--sm" onClick={() => setPreviewItem(item)} title="Preview">
                                            <Eye size={12} />
                                        </button>
                                        <button type="button" className="admin-btn admin-btn--outline admin-btn--sm" onClick={() => handleCopyUrl(item.url)} title="Copy HTTPS URL">
                                            <Copy size={12} /> Copy
                                        </button>
                                        {item.mimeType === "image/png" && item.width === 2160 && item.height === 3840 && (
                                            <button type="button" className="admin-btn admin-btn--outline admin-btn--sm" onClick={() => downloadPortrait(item)}>
                                                <Download size={12} /> Download PNG
                                            </button>
                                        )}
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
                    {filtered.length > MEDIA_ITEMS_STEP && (
                        <div style={{ display: "flex", justifyContent: "center", gap: 10, marginTop: 16 }}>
                            {visibleMediaCount < filtered.length && (
                                <button
                                    type="button"
                                    className="admin-btn admin-btn--outline admin-btn--sm"
                                    onClick={() =>
                                        setVisibleMediaCount((prev) =>
                                            Math.min(prev + MEDIA_ITEMS_STEP, filtered.length)
                                        )
                                    }
                                >
                                    Show More ({filtered.length - visibleMediaCount} remaining)
                                </button>
                            )}
                            {visibleMediaCount > MEDIA_ITEMS_STEP && (
                                <button
                                    type="button"
                                    className="admin-btn admin-btn--outline admin-btn--sm"
                                    onClick={() => setVisibleMediaCount(MEDIA_ITEMS_STEP)}
                                >
                                    Show Less
                                </button>
                            )}
                        </div>
                    )}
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
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 10, flexWrap: "wrap", fontSize: "0.8rem", color: "#475569" }}>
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
                    <div className="admin-field admin-field--full">
                        <label className="admin-label">Folder (moving updates file path &amp; URL)</label>
                        <select
                            className="admin-select"
                            value={editForm.folderPath}
                            onChange={(e) => setEditForm((p) => ({ ...p, folderPath: e.target.value }))}
                        >
                            <option value="general/common">general/common</option>
                            {folders.map((f) => (
                                <option key={f.path} value={f.path}>
                                    📁 {f.path}
                                </option>
                            ))}
                        </select>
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

            {/* Create Folder Modal */}
            <AdminModal
                open={folderModalOpen}
                onClose={() => setFolderModalOpen(false)}
                title={newFolderParent ? `Create Subfolder in "${newFolderParent}"` : "Create Media Folder"}
                size="sm"
                footer={
                    <>
                        <button type="button" className="admin-btn admin-btn--outline" onClick={() => setFolderModalOpen(false)}>
                            Cancel
                        </button>
                        <button type="button" className="admin-btn admin-btn--gold" onClick={handleCreateFolder} disabled={creatingFolder}>
                            {creatingFolder ? "Creating..." : "Create Folder"}
                        </button>
                    </>
                }
            >
                <form onSubmit={handleCreateFolder} className="admin-form-grid">
                    <div className="admin-field admin-field--full">
                        <label className="admin-label">Parent Folder (Optional)</label>
                        <select
                            className="admin-select"
                            value={newFolderParent}
                            onChange={(e) => setNewFolderParent(e.target.value)}
                        >
                            <option value="">Root (Top Level)</option>
                            {folders.map((f) => (
                                <option key={f.path} value={f.path}>
                                    📁 {f.path}
                                </option>
                            ))}
                        </select>
                    </div>
                    <div className="admin-field admin-field--full">
                        <label className="admin-label">New Folder Name *</label>
                        <input
                            className="admin-input"
                            placeholder="e.g. property-card or lodha"
                            value={newFolderInput}
                            onChange={(e) => setNewFolderInput(e.target.value)}
                            required
                        />
                        <p style={{ fontSize: "0.76rem", color: "#64748b", margin: "6px 0 0" }}>
                            Will create:{" "}
                            <code>
                                {[newFolderParent, newFolderInput.trim() || "<name>"].filter(Boolean).join("/")}
                            </code>
                        </p>
                    </div>
                </form>
            </AdminModal>

            {/* Move Existing Folders Inside Another Folder Modal */}
            <AdminModal
                open={moveModalOpen}
                onClose={() => setMoveModalOpen(false)}
                title="Move Existing Folders Into Folder"
                size="md"
                footer={
                    <>
                        <button type="button" className="admin-btn admin-btn--outline" onClick={() => setMoveModalOpen(false)}>
                            Cancel
                        </button>
                        <button type="button" className="admin-btn admin-btn--gold" onClick={handleMoveFolders} disabled={movingFolders}>
                            {movingFolders ? "Moving..." : `Move ${selectedMoveFolders.length} Folder(s)`}
                        </button>
                    </>
                }
            >
                <form onSubmit={handleMoveFolders} className="admin-form-grid">
                    <div className="admin-field admin-field--full">
                        <label className="admin-label">Destination Parent Folder</label>
                        <select
                            className="admin-select"
                            value={moveTargetParent}
                            onChange={(e) => setMoveTargetParent(e.target.value)}
                        >
                            <option value="">Root (Top Level)</option>
                            {folders.map((f) => (
                                <option key={f.path} value={f.path}>
                                    📁 {f.path}
                                </option>
                            ))}
                        </select>
                    </div>

                    <div className="admin-field admin-field--full">
                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 6 }}>
                            <label className="admin-label" style={{ marginBottom: 0 }}>
                                Select Folders to Move ({selectedMoveFolders.length} selected)
                            </label>
                            <div style={{ display: "flex", gap: 6 }}>
                                <button
                                    type="button"
                                    className="admin-btn admin-btn--outline admin-btn--sm"
                                    onClick={() =>
                                        setSelectedMoveFolders(
                                            folders
                                                .map((f) => f.path)
                                                .filter((fp) => {
                                                    if (!moveTargetParent) return fp.includes("/");
                                                    return fp !== moveTargetParent && !moveTargetParent.startsWith(`${fp}/`);
                                                })
                                        )
                                    }
                                >
                                    Select All Eligible
                                </button>
                                <button
                                    type="button"
                                    className="admin-btn admin-btn--outline admin-btn--sm"
                                    onClick={() => setSelectedMoveFolders([])}
                                >
                                    Clear
                                </button>
                            </div>
                        </div>

                        <div
                            style={{
                                maxHeight: 260,
                                overflowY: "auto",
                                border: "1px solid #cbd5e1",
                                borderRadius: 8,
                                padding: 8,
                                background: "#f8fafc",
                                display: "grid",
                                gridTemplateColumns: "repeat(auto-fill, minmax(190px, 1fr))",
                                gap: 6,
                            }}
                        >
                            {folders
                                .filter((f) => f.path !== moveTargetParent && !moveTargetParent.startsWith(`${f.path}/`))
                                .map((f) => {
                                    const checked = selectedMoveFolders.includes(f.path);
                                    return (
                                        <label
                                            key={f.path}
                                            style={{
                                                display: "flex",
                                                alignItems: "center",
                                                gap: 6,
                                                padding: "6px 8px",
                                                borderRadius: 6,
                                                background: checked ? "#fef3c7" : "#ffffff",
                                                border: checked ? "1px solid #d4af37" : "1px solid #e2e8f0",
                                                fontSize: "0.78rem",
                                                color: "#0f172a",
                                                cursor: "pointer",
                                            }}
                                        >
                                            <input
                                                type="checkbox"
                                                checked={checked}
                                                onChange={() => toggleSelectMoveFolder(f.path)}
                                            />
                                            <span style={{ overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }}>
                                                📁 {f.path} ({f.fileCount})
                                            </span>
                                        </label>
                                    );
                                })}
                        </div>
                        <p style={{ fontSize: "0.74rem", color: "#64748b", margin: "6px 0 0" }}>
                            Moves folders on Hostinger storage and updates media URLs in the Media Library automatically.
                        </p>
                    </div>
                </form>
            </AdminModal>

            <ConfirmModal
                open={Boolean(deleteTarget)}
                onClose={() => setDeleteTarget(null)}
                onConfirm={handleDelete}
                title="Delete Media File"
                message={`Move "${deleteTarget?.name}" to Recovery Trash? You can recover it anytime from the Recover Deleted button.`}
                confirmText="Move to Trash"
                confirmTone="danger"
            />

            <AdminModal
                open={Boolean(deleteFolderTarget)}
                onClose={() => {
                    if (!deletingFolder) {
                        setDeleteFolderTarget(null);
                        setDeleteFolderConfirmText("");
                    }
                }}
                title="Confirm Folder Deletion"
                size="sm"
                footer={
                    <>
                        <button
                            type="button"
                            className="admin-btn admin-btn--outline"
                            disabled={deletingFolder}
                            onClick={() => {
                                setDeleteFolderTarget(null);
                                setDeleteFolderConfirmText("");
                            }}
                        >
                            Cancel
                        </button>
                        <button
                            type="submit"
                            form="delete-folder-confirm-form"
                            className="admin-btn admin-btn--danger"
                            disabled={deletingFolder || deleteFolderConfirmText.trim().toLowerCase() !== "delete"}
                        >
                            {deletingFolder ? "Deleting..." : "Delete Folder"}
                        </button>
                    </>
                }
            >
                <form id="delete-folder-confirm-form" onSubmit={handleDeleteFolder} style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                    <p style={{ margin: 0, fontSize: "0.86rem", color: "#334155", lineHeight: 1.5 }}>
                        Are you sure you want to delete folder <strong>&ldquo;{deleteFolderTarget?.path}&rdquo;</strong>?
                        Its <strong>{deleteFolderTarget?.fileCount || 0}</strong> file(s) will be moved to Recovery Trash so you can still recover them.
                    </p>
                    <div className="admin-field" style={{ marginBottom: 0 }}>
                        <label className="admin-label">
                            Type <code style={{ background: "#fee2e2", color: "#b91c1c", padding: "1px 6px", borderRadius: 4, fontWeight: 700 }}>delete</code> to confirm
                        </label>
                        <input
                            type="text"
                            className="admin-input"
                            placeholder='Type "delete" here...'
                            value={deleteFolderConfirmText}
                            onChange={(e) => setDeleteFolderConfirmText(e.target.value)}
                            autoFocus
                            autoComplete="off"
                        />
                    </div>
                </form>
            </AdminModal>

            <AdminModal
                open={trashModalOpen}
                onClose={() => setTrashModalOpen(false)}
                title={`Recover Deleted Media (${trashedMedia.length})`}
                size="lg"
                footer={
                    <>
                        {trashedMedia.length > 0 && (
                            <button
                                type="button"
                                className="admin-btn admin-btn--danger"
                                onClick={() => setEmptyTrashConfirmOpen(true)}
                            >
                                <Trash2 size={14} /> Empty Trash
                            </button>
                        )}
                        <button
                            type="button"
                            className="admin-btn admin-btn--outline"
                            onClick={() => setTrashModalOpen(false)}
                        >
                            Close
                        </button>
                    </>
                }
            >
                {loadingTrash ? (
                    <div style={{ padding: "28px 0", textAlign: "center", color: "#64748b", fontSize: "0.9rem" }}>
                        Loading deleted files...
                    </div>
                ) : trashedMedia.length === 0 ? (
                    <EmptyState
                        icon={<RotateCcw size={26} />}
                        title="No deleted files to recover"
                        description="Files you delete from Media Management appear here so you can restore them anytime."
                    />
                ) : (
                    <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                        {trashedMedia.map((item) => (
                            <div
                                key={item.id}
                                style={{
                                    display: "flex",
                                    alignItems: "center",
                                    justifyContent: "space-between",
                                    gap: 12,
                                    padding: 10,
                                    borderRadius: 10,
                                    border: "1px solid #e2e8f0",
                                    background: "#f8fafc",
                                    flexWrap: "wrap",
                                }}
                            >
                                <div style={{ display: "flex", alignItems: "center", gap: 12, minWidth: 0, flex: 1 }}>
                                    <div
                                        style={{
                                            width: 48,
                                            height: 48,
                                            borderRadius: 8,
                                            background: "#e2e8f0",
                                            display: "flex",
                                            alignItems: "center",
                                            justifyContent: "center",
                                            flexShrink: 0,
                                            color: "#475569",
                                        }}
                                    >
                                        {item.type === "video" ? (
                                            <Film size={20} />
                                        ) : item.type === "document" ? (
                                            <FileText size={20} />
                                        ) : (
                                            <ImageIcon size={20} />
                                        )}
                                    </div>
                                    <div style={{ minWidth: 0, flex: 1 }}>
                                        <div
                                            style={{
                                                fontWeight: 600,
                                                fontSize: "0.86rem",
                                                color: "#0f172a",
                                                overflow: "hidden",
                                                textOverflow: "ellipsis",
                                                whiteSpace: "nowrap",
                                            }}
                                        >
                                            {item.name}
                                        </div>
                                        <div style={{ fontSize: "0.75rem", color: "#64748b", marginTop: 2 }}>
                                            Folder: <strong>{item.folderPath || "general/common"}</strong> • {item.size || formatBytes(item.fileSizeBytes)}
                                            {item.deletedAt ? ` • Deleted ${new Date(item.deletedAt).toLocaleString()}` : ""}
                                        </div>
                                    </div>
                                </div>
                                <div style={{ display: "flex", alignItems: "center", gap: 8, flexShrink: 0 }}>
                                    <button
                                        type="button"
                                        className="admin-btn admin-btn--gold admin-btn--sm"
                                        disabled={restoringId === item.id}
                                        onClick={() => handleRestoreMedia(item)}
                                    >
                                        <RotateCcw size={13} /> {restoringId === item.id ? "Recovering..." : "Recover"}
                                    </button>
                                    <button
                                        type="button"
                                        className="admin-btn admin-btn--danger admin-btn--sm"
                                        onClick={() => setPermanentDeleteTarget(item)}
                                        title="Delete permanently"
                                    >
                                        <Trash2 size={13} />
                                    </button>
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </AdminModal>

            <ConfirmModal
                open={Boolean(permanentDeleteTarget)}
                onClose={() => setPermanentDeleteTarget(null)}
                onConfirm={handlePermanentDelete}
                title="Delete Forever"
                message={`Permanently delete "${permanentDeleteTarget?.name}" from Hostinger storage and MySQL? This cannot be undone.`}
                confirmText="Delete Forever"
                confirmTone="danger"
            />

            <ConfirmModal
                open={emptyTrashConfirmOpen}
                onClose={() => setEmptyTrashConfirmOpen(false)}
                onConfirm={handleEmptyTrash}
                title="Empty Recovery Trash"
                message={`Permanently delete all ${trashedMedia.length} file(s) in Recovery Trash? This cannot be undone.`}
                confirmText="Empty Trash"
                confirmTone="danger"
            />
        </div>
    );
}
