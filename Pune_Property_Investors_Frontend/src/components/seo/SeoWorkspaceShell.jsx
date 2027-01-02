"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import {
    LayoutDashboard,
    CheckSquare,
    Bell,
    Building2,
    MapPin,
    Layers,
    BriefcaseBusiness,
    FileCode2,
    BookOpen,
    Image as ImageIcon,
    Key,
    Link2,
    Files,
    FileSpreadsheet,
    ShieldAlert,
    Gauge,
    SearchCheck,
    ArrowLeftRight,
    Network,
    Code2,
    BarChart3,
    Users,
    CheckCircle2,
    History,
    Activity,
    Settings,
    LogOut,
    Menu,
    ChevronLeft,
    TrendingUp,
} from "lucide-react";
import { useSeoAuth } from "../../context/SeoAuthContext";

const NAV_GROUPS = [
    {
        title: "Overview",
        items: [
            { label: "Dashboard", href: "/seo/dashboard", icon: LayoutDashboard, perm: "seo.dashboard.view" },
            { label: "My Tasks", href: "/seo/tasks", icon: CheckSquare, perm: "seo.tasks.view" },
            { label: "Notifications", href: "/seo/notifications", icon: Bell },
        ],
    },
    {
        title: "On-Page SEO",
        items: [
            { label: "Property SEO", href: "/seo/properties", icon: Building2, perm: "seo.pages.view" },
            { label: "Location SEO", href: "/seo/locations", icon: MapPin, perm: "seo.pages.view" },
            { label: "Category SEO", href: "/seo/categories", icon: Layers, perm: "seo.pages.view" },
            { label: "Developer SEO", href: "/seo/developers", icon: BriefcaseBusiness, perm: "seo.pages.view" },
            { label: "Website Pages SEO", href: "/seo/pages", icon: FileCode2, perm: "seo.pages.view" },
            { label: "Blog Management", href: "/seo/blogs", icon: BookOpen, perm: "seo.blogs.edit_draft" },
            { label: "Image & Video SEO", href: "/seo/media", icon: ImageIcon, perm: "seo.media.edit" },
        ],
    },
    {
        title: "SEO Tools",
        items: [
            { label: "Keyword Management", href: "/seo/keywords", icon: Key, perm: "seo.keywords.manage" },
            { label: "Internal Linking", href: "/seo/internal-links", icon: Link2, perm: "seo.internal_links.manage" },
            { label: "Bulk SEO Editor", href: "/seo/bulk", icon: Files, perm: "seo.bulk.execute" },
            { label: "SEO Templates", href: "/seo/templates", icon: FileSpreadsheet, perm: "seo.templates.manage" },
        ],
    },
    {
        title: "Technical SEO",
        items: [
            { label: "Technical SEO Audit", href: "/seo/audits", icon: ShieldAlert, perm: "seo.audits.view" },
            { label: "PageSpeed Monitor", href: "/seo/pagespeed", icon: Gauge, perm: "seo.audits.view" },
            { label: "Indexing Monitor", href: "/seo/indexing", icon: SearchCheck, perm: "seo.pages.view" },
            { label: "Redirect Manager", href: "/seo/redirects", icon: ArrowLeftRight, perm: "seo.redirects.manage", superAdminOnly: true },
            { label: "Sitemap Manager", href: "/seo/sitemap", icon: Network, perm: "seo.sitemap.manage", superAdminOnly: true },
            { label: "Schema Manager", href: "/seo/schema", icon: Code2, perm: "seo.schema.manage" },
        ],
    },
    {
        title: "Analytics",
        items: [
            { label: "GSC, GA4 & Reports", href: "/seo/analytics", icon: BarChart3, perm: "seo.analytics.view" },
        ],
    },
    {
        title: "Management",
        items: [
            { label: "Team Performance", href: "/seo/team", icon: Users, perm: "seo.team.view", superAdminOnly: true },
            { label: "Content Approvals", href: "/seo/approvals", icon: CheckCircle2, perm: "seo.pages.approve", superAdminOnly: true },
            { label: "Revision History", href: "/seo/revisions", icon: History, perm: "seo.pages.view", superAdminOnly: true },
            { label: "Activity Logs", href: "/seo/activity", icon: Activity, perm: "seo.pages.view", superAdminOnly: true },
            { label: "Settings", href: "/seo/settings", icon: Settings, perm: "seo.pages.view", superAdminOnly: true },
        ],
    },
];

const SUPER_ADMIN_ONLY_ROUTES = [
    "/seo/team",
    "/seo/approvals",
    "/seo/revisions",
    "/seo/activity",
    "/seo/settings",
    "/seo/redirects",
    "/seo/sitemap",
];

export default function SeoWorkspaceShell({ children }) {
    const pathname = usePathname() || "";
    const router = useRouter();
    const { user, loading, isAuthenticated, logout, hasPermission } = useSeoAuth();
    const isSuperAdmin = String(user?.role || "").trim().toUpperCase().replace(/[\s-]+/g, "_") === "SUPER_ADMIN";
    const [collapsed, setCollapsed] = useState(false);
    const [mobileOpen, setMobileOpen] = useState(false);

    useEffect(() => {
        if (!loading && !isAuthenticated) {
            router.replace("/seo/login");
        }
    }, [loading, isAuthenticated, router]);

    useEffect(() => {
        if (!loading && isAuthenticated && !isSuperAdmin) {
            const normalized = pathname.replace(/\/+$/, "");
            if (SUPER_ADMIN_ONLY_ROUTES.some((r) => normalized === r || normalized.startsWith(`${r}/`))) {
                router.replace("/seo/tasks");
            }
        }
    }, [loading, isAuthenticated, isSuperAdmin, pathname, router]);

    useEffect(() => {
        setMobileOpen(false);
    }, [pathname]);

    if (loading || !isAuthenticated) {
        return (
            <div style={{ minHeight: "100vh", display: "grid", placeItems: "center", background: "#f8fafc", color: "#475569" }}>
                Loading PPI SEO Workspace...
            </div>
        );
    }

    return (
        <div className="seo-shell">
            <aside className={`seo-sidebar ${collapsed ? "is-collapsed" : ""} ${mobileOpen ? "is-mobile-open" : ""}`}>
                <div className="seo-sidebar__brand">
                    <Link href="/seo/dashboard" className="seo-sidebar__logo">
                        <TrendingUp size={20} color="#60a5fa" />
                        {!collapsed && <span>PPI SEO Workspace</span>}
                    </Link>
                    <button
                        type="button"
                        onClick={() => setCollapsed((c) => !c)}
                        style={{ border: "none", background: "transparent", color: "#94a3b8", cursor: "pointer" }}
                        aria-label="Toggle sidebar"
                    >
                        <ChevronLeft size={18} style={{ transform: collapsed ? "rotate(180deg)" : "none" }} />
                    </button>
                </div>

                <nav style={{ flex: 1, paddingBottom: 24 }}>
                    {NAV_GROUPS.map((group) => {
                        const visibleItems = group.items.filter(
                            (it) => (!it.superAdminOnly || isSuperAdmin) && (!it.perm || hasPermission(it.perm))
                        );
                        if (visibleItems.length === 0) return null;
                        return (
                            <div key={group.title} className="seo-sidebar__group">
                                {!collapsed && <div className="seo-sidebar__group-title">{group.title}</div>}
                                {visibleItems.map((item) => {
                                    const Icon = item.icon;
                                    const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
                                    return (
                                        <Link
                                            key={item.href}
                                            href={item.href}
                                            className={`seo-sidebar__link ${active ? "is-active" : ""}`}
                                            title={collapsed ? item.label : undefined}
                                        >
                                            <Icon size={17} />
                                            {!collapsed && <span>{item.label}</span>}
                                        </Link>
                                    );
                                })}
                            </div>
                        );
                    })}
                </nav>
            </aside>

            <div className="seo-main">
                <header className="seo-topbar">
                    <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                        <button
                            type="button"
                            onClick={() => setMobileOpen((o) => !o)}
                            className="seo-btn seo-btn--outline seo-btn--sm"
                            aria-label="Open menu"
                        >
                            <Menu size={16} />
                        </button>
                        <span style={{ fontSize: 13.5, fontWeight: 600, color: "#475569" }}>
                            Pune Property Investors • Enterprise SEO
                        </span>
                    </div>

                    <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
                        <a
                            href="/PPI_SEO_Workspace_User_Manual.pdf"
                            download="PPI_SEO_Workspace_User_Manual.pdf"
                            className="seo-btn seo-btn--outline seo-btn--sm"
                            style={{ textDecoration: "none" }}
                        >
                            User Manual (PDF)
                        </a>
                        <Link href="/" target="_blank" className="seo-btn seo-btn--outline seo-btn--sm" style={{ textDecoration: "none" }}>
                            View Live Site
                        </Link>
                        <div style={{ textAlign: "right", fontSize: 12.5 }}>
                            <div style={{ fontWeight: 700, color: "#0f172a" }}>{user?.name}</div>
                            <div style={{ color: "#64748b", fontSize: 11 }}>{user?.role?.replace("_", " ")}</div>
                        </div>
                        <button type="button" onClick={logout} className="seo-btn seo-btn--outline seo-btn--sm">
                            <LogOut size={14} /> Logout
                        </button>
                    </div>
                </header>

                <main className="seo-content">{children}</main>
            </div>
        </div>
    );
}
