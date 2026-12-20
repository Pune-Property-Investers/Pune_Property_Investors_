"use client";

import { useEffect, useState } from "react";
import { Trash2 } from "lucide-react";
import SeoWorkspaceShell from "../../../components/seo/SeoWorkspaceShell";
import { seoService } from "../../../services/seo.service";
import { useToast } from "../../../context/ToastContext";

export default function SeoRedirectsPage() {
    const { showToast } = useToast();
    const [redirects, setRedirects] = useState([]);
    const [form, setForm] = useState({ oldUrl: "", destinationUrl: "", statusCode: 301 });

    async function load() {
        try {
            const list = await seoService.listRedirects();
            setRedirects(Array.isArray(list) ? list : []);
        } catch (err) {
            showToast(err.message || "Failed to load redirects", "error");
        }
    }

    useEffect(() => { load(); }, []);

    const handleCreate = async (e) => {
        e.preventDefault();
        try {
            const res = await seoService.createRedirect(form);
            showToast(res.warning || "Redirect created", res.warning ? "warning" : "success");
            setForm({ oldUrl: "", destinationUrl: "", statusCode: 301 });
            load();
        } catch (err) {
            showToast(err.message || "Invalid redirect rule", "error");
        }
    };

    const handleDelete = async (id) => {
        try {
            await seoService.deleteRedirect(id);
            showToast("Redirect deleted", "success");
            load();
        } catch (err) {
            showToast(err.message || "Delete failed", "error");
        }
    };

    return (
        <SeoWorkspaceShell>
            <div className="seo-page-header">
                <div>
                    <h1 className="seo-page-title">Redirect Manager</h1>
                    <p className="seo-page-subtitle">Manage 301/302 redirects with automatic loop, chain, and open-redirect validation.</p>
                </div>
            </div>

            <form className="seo-card" style={{ marginBottom: 18, display: "flex", gap: 10, flexWrap: "wrap" }} onSubmit={handleCreate}>
                <input className="seo-input" style={{ flex: 1, minWidth: 200 }} placeholder="Old URL (e.g., /old-property-slug)" value={form.oldUrl} onChange={(e) => setForm((f) => ({ ...f, oldUrl: e.target.value }))} required />
                <input className="seo-input" style={{ flex: 1, minWidth: 200 }} placeholder="Destination URL (e.g., /properties/new-slug)" value={form.destinationUrl} onChange={(e) => setForm((f) => ({ ...f, destinationUrl: e.target.value }))} required />
                <select className="seo-select" style={{ width: 110 }} value={form.statusCode} onChange={(e) => setForm((f) => ({ ...f, statusCode: Number(e.target.value) }))}>
                    <option value={301}>301</option>
                    <option value={302}>302</option>
                </select>
                <button type="submit" className="seo-btn seo-btn--primary">Add Redirect</button>
            </form>

            <div className="seo-table-wrap">
                <table className="seo-table">
                    <thead><tr><th>Old URL</th><th>Destination URL</th><th>Code</th><th>Hits</th><th>Action</th></tr></thead>
                    <tbody>
                        {redirects.length === 0 ? (
                            <tr><td colSpan={5} style={{ color: "#64748b" }}>No redirect rules configured yet.</td></tr>
                        ) : (
                            redirects.map((r) => (
                                <tr key={r.id}>
                                    <td><code>{r.old_url}</code></td>
                                    <td><code>{r.destination_url}</code></td>
                                    <td><span className="seo-badge seo-badge--info">{r.status_code}</span></td>
                                    <td>{r.hits}</td>
                                    <td>
                                        <button type="button" className="seo-btn seo-btn--outline seo-btn--sm" style={{ color: "#dc2626" }} onClick={() => handleDelete(r.id)}>
                                            <Trash2 size={13} /> Delete
                                        </button>
                                    </td>
                                </tr>
                            ))
                        )}
                    </tbody>
                </table>
            </div>
        </SeoWorkspaceShell>
    );
}
