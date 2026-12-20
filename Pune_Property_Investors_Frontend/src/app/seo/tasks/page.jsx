"use client";

import { useEffect, useState } from "react";
import SeoWorkspaceShell from "../../../components/seo/SeoWorkspaceShell";
import { seoService } from "../../../services/seo.service";
import { useSeoAuth } from "../../../context/SeoAuthContext";
import { useToast } from "../../../context/ToastContext";

export default function SeoTasksPage() {
    const { hasPermission } = useSeoAuth();
    const { showToast } = useToast();
    const [tasks, setTasks] = useState([]);
    const [form, setForm] = useState({ title: "", description: "", priority: "medium", dueDate: "" });

    async function load() {
        try {
            const list = await seoService.listTasks();
            setTasks(Array.isArray(list) ? list : []);
        } catch (err) {
            showToast(err.message || "Failed to load tasks", "error");
        }
    }

    useEffect(() => { load(); }, []);

    const handleCreate = async (e) => {
        e.preventDefault();
        try {
            await seoService.createTask(form);
            showToast("Task created", "success");
            setForm({ title: "", description: "", priority: "medium", dueDate: "" });
            load();
        } catch (err) {
            showToast(err.message || "Failed to create task", "error");
        }
    };

    const updateStatus = async (id, status) => {
        try {
            await seoService.updateTask(id, { status });
            showToast(`Task updated to ${status}`, "success");
            load();
        } catch (err) {
            showToast(err.message || "Update failed", "error");
        }
    };

    return (
        <SeoWorkspaceShell>
            <div className="seo-page-header">
                <div>
                    <h1 className="seo-page-title">SEO Task Management</h1>
                    <p className="seo-page-subtitle">Track assigned property, location, blog, and technical SEO tasks.</p>
                </div>
            </div>

            {hasPermission("seo.tasks.manage") && (
                <form className="seo-card" style={{ marginBottom: 18, display: "flex", gap: 10, flexWrap: "wrap" }} onSubmit={handleCreate}>
                    <input className="seo-input" style={{ flex: 2, minWidth: 220 }} placeholder="Task title (e.g., Optimize Kharadi 2BHK meta & FAQs)" value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} required />
                    <select className="seo-select" style={{ width: 140 }} value={form.priority} onChange={(e) => setForm((f) => ({ ...f, priority: e.target.value }))}>
                        <option value="low">Low</option>
                        <option value="medium">Medium</option>
                        <option value="high">High</option>
                        <option value="urgent">Urgent</option>
                    </select>
                    <input type="date" className="seo-input" style={{ width: 160 }} value={form.dueDate} onChange={(e) => setForm((f) => ({ ...f, dueDate: e.target.value }))} />
                    <button type="submit" className="seo-btn seo-btn--primary">Create Task</button>
                </form>
            )}

            <div className="seo-table-wrap">
                <table className="seo-table">
                    <thead><tr><th>Task</th><th>Priority</th><th>Assignee</th><th>Due Date</th><th>Status</th><th>Update</th></tr></thead>
                    <tbody>
                        {tasks.length === 0 ? (
                            <tr><td colSpan={6} style={{ color: "#64748b" }}>No SEO tasks yet.</td></tr>
                        ) : (
                            tasks.map((t) => (
                                <tr key={t.id}>
                                    <td><strong>{t.title}</strong></td>
                                    <td><span className="seo-badge seo-badge--warning">{t.priority}</span></td>
                                    <td>{t.assigned_name || "Unassigned"}</td>
                                    <td>{t.due_date ? String(t.due_date).slice(0, 10) : "—"}</td>
                                    <td><span className="seo-badge seo-badge--info">{t.status}</span></td>
                                    <td>
                                        <select className="seo-select" style={{ width: 160 }} value={t.status} onChange={(e) => updateStatus(t.id, e.target.value)}>
                                            <option value="assigned">Assigned</option>
                                            <option value="in_progress">In Progress</option>
                                            <option value="submitted">Submitted</option>
                                            <option value="under_review">Under Review</option>
                                            <option value="changes_requested">Changes Requested</option>
                                            <option value="approved">Approved</option>
                                            <option value="completed">Completed</option>
                                        </select>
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
