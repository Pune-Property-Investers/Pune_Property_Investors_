"use client";

import { useEffect, useMemo, useState } from "react";
import { Download, Pencil, ExternalLink, RefreshCw } from "lucide-react";
import SeoWorkspaceShell from "../../../components/seo/SeoWorkspaceShell";
import PropertySeoEditor from "../../../components/seo/PropertySeoEditor";
import { seoService } from "../../../services/seo.service";
import { useToast } from "../../../context/ToastContext";

export default function SeoPropertiesPage() {
    const { showToast } = useToast();
    const [items, setItems] = useState([]);
    const [loading, setLoading] = useState(true);
    const [selectedPropertyId, setSelectedPropertyId] = useState(null);

    const [search, setSearch] = useState("");
    const [locationFilter, setLocationFilter] = useState("");
    const [typeFilter, setTypeFilter] = useState("");
    const [seoStatusFilter, setSeoStatusFilter] = useState("");

    async function load() {
        setLoading(true);
        try {
            const list = await seoService.listProperties();
            setItems(Array.isArray(list) ? list : []);
        } catch (err) {
            showToast(err.message || "Failed to load properties", "error");
        } finally {
            setLoading(false);
        }
    }

    useEffect(() => {
        load();
    }, []);

    const filtered = useMemo(() => {
        return items.filter((p) => {
            if (locationFilter && !`${p.locality} ${p.location}`.toLowerCase().includes(locationFilter.toLowerCase())) return false;
            if (typeFilter && !String(p.propertyType || "").toLowerCase().includes(typeFilter.toLowerCase())) return false;
            if (seoStatusFilter && p.seoStatus !== seoStatusFilter) return false;
            if (search.trim()) {
                const q = search.toLowerCase();
                if (!`${p.title} ${p.developer} ${p.locality} ${p.location}`.toLowerCase().includes(q)) return false;
            }
            return true;
        });
    }, [items, search, locationFilter, typeFilter, seoStatusFilter]);

    const exportCsv = () => {
        const headers = ["Property", "Developer", "Locality", "URL", "SEO Status", "Publishing", "Health Score", "Indexability"];
        const rows = filtered.map((p) => [
            p.title,
            p.developer || "",
            p.locality || p.location || "",
            p.urlPath,
            p.seoStatus,
            p.publishingStatus,
            p.healthScore,
            p.indexability,
        ]);
        const csv = [headers, ...rows].map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(",")).join("\n");
        const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
        const url = URL.createObjectURL(blob);
        const a = document.createElement("a");
        a.href = url;
        a.download = `ppi-property-seo-${new Date().toISOString().slice(0, 10)}.csv`;
        a.click();
        URL.revokeObjectURL(url);
    };

    return (
        <SeoWorkspaceShell>
            {selectedPropertyId ? (
                <PropertySeoEditor
                    propertyId={selectedPropertyId}
                    onBack={() => {
                        setSelectedPropertyId(null);
                        load();
                    }}
                />
            ) : (
                <div>
                    <div className="seo-page-header">
                        <div>
                            <h1 className="seo-page-title">Property SEO Management</h1>
                            <p className="seo-page-subtitle">
                                Automatically synced from your master property database ({items.length} properties).
                            </p>
                        </div>
                        <div style={{ display: "flex", gap: 8 }}>
                            <button type="button" className="seo-btn seo-btn--outline" onClick={load}>
                                <RefreshCw size={15} /> Refresh
                            </button>
                            <button type="button" className="seo-btn seo-btn--primary" onClick={exportCsv}>
                                <Download size={15} /> Export CSV
                            </button>
                        </div>
                    </div>

                    <div className="seo-card" style={{ marginBottom: 16, display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(180px, 1fr))", gap: 10 }}>
                        <input className="seo-input" placeholder="Search property or developer..." value={search} onChange={(e) => setSearch(e.target.value)} />
                        <input className="seo-input" placeholder="Filter locality (e.g. Kharadi)" value={locationFilter} onChange={(e) => setLocationFilter(e.target.value)} />
                        <select className="seo-select" value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}>
                            <option value="">All Property Types</option>
                            <option value="Apartment">Apartment</option>
                            <option value="Commercial">Commercial</option>
                            <option value="Villa">Villa</option>
                            <option value="Plot">Plot</option>
                        </select>
                        <select className="seo-select" value={seoStatusFilter} onChange={(e) => setSeoStatusFilter(e.target.value)}>
                            <option value="">All SEO Statuses</option>
                            <option value="optimized">Optimized</option>
                            <option value="in_progress">In Progress</option>
                            <option value="pending">Pending</option>
                        </select>
                    </div>

                    <div className="seo-table-wrap">
                        <table className="seo-table">
                            <thead>
                                <tr>
                                    <th>Property</th>
                                    <th>Locality</th>
                                    <th>Meta</th>
                                    <th>Content</th>
                                    <th>Keywords</th>
                                    <th>Health</th>
                                    <th>Indexability</th>
                                    <th>Publishing</th>
                                    <th>Assigned</th>
                                    <th style={{ textAlign: "right" }}>Actions</th>
                                </tr>
                            </thead>
                            <tbody>
                                {loading ? (
                                    <tr><td colSpan={10}>Loading properties...</td></tr>
                                ) : filtered.length === 0 ? (
                                    <tr><td colSpan={10} style={{ color: "#64748b" }}>No properties match your filters.</td></tr>
                                ) : (
                                    filtered.map((p) => (
                                        <tr key={p.propertyId}>
                                            <td>
                                                <div style={{ fontWeight: 600 }}>{p.title}</div>
                                                <div style={{ fontSize: 12, color: "#64748b" }}>{p.developer || "—"}</div>
                                            </td>
                                            <td>{p.locality || p.location || "Pune"}</td>
                                            <td>
                                                <span className={`seo-badge ${p.hasMetaTitle && p.hasMetaDescription ? "seo-badge--success" : "seo-badge--warning"}`}>
                                                    {p.hasMetaTitle && p.hasMetaDescription ? "Ready" : "Incomplete"}
                                                </span>
                                            </td>
                                            <td>{p.hasContent ? <span className="seo-badge seo-badge--success">Yes</span> : <span className="seo-badge seo-badge--neutral">Empty</span>}</td>
                                            <td>{p.keywordCount}</td>
                                            <td><strong>{p.healthScore}/100</strong></td>
                                            <td><span className={`seo-badge ${p.indexability === "index" ? "seo-badge--success" : "seo-badge--warning"}`}>{p.indexability}</span></td>
                                            <td><span className="seo-badge seo-badge--info">{p.publishingStatus}</span></td>
                                            <td>{p.assignedName}</td>
                                            <td style={{ textAlign: "right" }}>
                                                <div style={{ display: "inline-flex", gap: 6 }}>
                                                    <a href={p.urlPath} target="_blank" rel="noreferrer" className="seo-btn seo-btn--outline seo-btn--sm" style={{ textDecoration: "none" }}>
                                                        <ExternalLink size={13} />
                                                    </a>
                                                    <button type="button" className="seo-btn seo-btn--primary seo-btn--sm" onClick={() => setSelectedPropertyId(p.propertyId)}>
                                                        <Pencil size={13} /> Edit SEO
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
            )}
        </SeoWorkspaceShell>
    );
}
