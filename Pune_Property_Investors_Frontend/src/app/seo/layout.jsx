import Link from "next/link";
import { SeoAuthProvider } from "../../context/SeoAuthContext";
import { ToastProvider } from "../../context/ToastContext";
import ToastContainer from "../../components/admin/common/ToastContainer";
import "../../styles/seo/seo.css";

// Flip to true (or set NEXT_PUBLIC_SEO_PANEL_ENABLED=true) to re-enable the SEO Panel
const SEO_PANEL_ENABLED = process.env.NEXT_PUBLIC_SEO_PANEL_ENABLED === "true";

export const metadata = {
    title: "PPI SEO Workspace",
    robots: {
        index: false,
        follow: false,
    },
};

export default function SeoRootLayout({ children }) {
    if (!SEO_PANEL_ENABLED) {
        return (
            <main
                style={{
                    minHeight: "100vh",
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    background: "#f8fafc",
                    padding: "24px",
                    fontFamily: "system-ui, -apple-system, sans-serif",
                }}
            >
                <div
                    style={{
                        maxWidth: "460px",
                        width: "100%",
                        background: "#ffffff",
                        border: "1px solid #e2e8f0",
                        borderRadius: "16px",
                        padding: "32px 28px",
                        textAlign: "center",
                        boxShadow: "0 10px 30px rgba(15, 23, 42, 0.06)",
                    }}
                >
                    <span
                        style={{
                            display: "inline-block",
                            fontSize: "11px",
                            fontWeight: 700,
                            letterSpacing: "0.1em",
                            textTransform: "uppercase",
                            color: "#b45309",
                            background: "#fef3c7",
                            padding: "4px 10px",
                            borderRadius: "999px",
                            marginBottom: "12px",
                        }}
                    >
                        Temporarily Disabled
                    </span>
                    <h1 style={{ margin: "0 0 8px", fontSize: "22px", color: "#0f172a" }}>
                        SEO Panel Disabled
                    </h1>
                    <p style={{ margin: "0 0 20px", fontSize: "14px", color: "#64748b", lineHeight: 1.55 }}>
                        The SEO Workspace is currently disabled by the administrator and will be available again once re-enabled.
                    </p>
                    <Link
                        href="/"
                        style={{
                            display: "inline-block",
                            background: "#0f172a",
                            color: "#ffffff",
                            padding: "10px 18px",
                            borderRadius: "8px",
                            fontSize: "13.5px",
                            fontWeight: 600,
                            textDecoration: "none",
                        }}
                    >
                        Return to Website
                    </Link>
                </div>
            </main>
        );
    }

    return (
        <SeoAuthProvider>
            <ToastProvider>
                {children}
                <ToastContainer />
            </ToastProvider>
        </SeoAuthProvider>
    );
}
