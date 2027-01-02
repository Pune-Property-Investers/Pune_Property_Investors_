"use client";

import { Suspense, useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Lock, Mail, Eye, EyeOff, TrendingUp, ArrowLeft, KeyRound } from "lucide-react";
import { useSeoAuth } from "../../../context/SeoAuthContext";
import { useToast } from "../../../context/ToastContext";
import { seoService } from "../../../services/seo.service";

function SeoLoginForm() {
    const router = useRouter();
    const searchParams = useSearchParams();
    const resetTokenParam = searchParams.get("resetToken") || "";
    const { login, isAuthenticated, sessionExpired, user } = useSeoAuth();
    const { showToast } = useToast();

    const [mode, setMode] = useState(resetTokenParam ? "reset" : "login");
    const [email, setEmail] = useState("");
    const [password, setPassword] = useState("");
    const [remember, setRemember] = useState(true);
    const [showPassword, setShowPassword] = useState(false);
    const [resetToken, setResetToken] = useState(resetTokenParam);
    const [newPassword, setNewPassword] = useState("");
    const [submitting, setSubmitting] = useState(false);
    const [message, setMessage] = useState("");
    const [errorMsg, setErrorMsg] = useState("");

    useEffect(() => {
        if (isAuthenticated) {
            const isSuper = String(user?.role || "").trim().toUpperCase().replace(/[\s-]+/g, "_") === "SUPER_ADMIN";
            router.replace(isSuper ? "/seo/dashboard" : "/seo/properties");
        }
    }, [isAuthenticated, user, router]);

    const handleLogin = async (e) => {
        e.preventDefault();
        setErrorMsg("");
        setMessage("");
        if (!email.trim() || !password) {
            setErrorMsg("Please enter both your email and password.");
            return;
        }
        setSubmitting(true);
        try {
            const res = await login({ email: email.trim(), password, remember });
            showToast("Signed in to PPI SEO Workspace.", "success");
            const isSuper = String(res?.user?.role || "").trim().toUpperCase().replace(/[\s-]+/g, "_") === "SUPER_ADMIN";
            router.replace(isSuper ? "/seo/dashboard" : "/seo/properties");
        } catch (err) {
            setErrorMsg(err?.message || "Invalid credentials.");
        } finally {
            setSubmitting(false);
        }
    };

    const handleForgot = async (e) => {
        e.preventDefault();
        setErrorMsg("");
        setMessage("");
        if (!email.trim()) {
            setErrorMsg("Please enter your account email.");
            return;
        }
        setSubmitting(true);
        try {
            await seoService.forgotPassword(email.trim());
            setMessage("Reset request recorded. Contact your Super Admin for your one-time reset token, then use 'Reset with Token'.");
        } catch (err) {
            setErrorMsg(err?.message || "Unable to process request.");
        } finally {
            setSubmitting(false);
        }
    };

    const handleReset = async (e) => {
        e.preventDefault();
        setErrorMsg("");
        setMessage("");
        if (!resetToken.trim() || newPassword.length < 8) {
            setErrorMsg("Valid reset token and new password (min 8 characters) are required.");
            return;
        }
        setSubmitting(true);
        try {
            await seoService.resetPassword({ token: resetToken.trim(), newPassword });
            showToast("Password updated. Please sign in.", "success");
            setMode("login");
            setPassword("");
            setNewPassword("");
        } catch (err) {
            setErrorMsg(err?.message || "Invalid or expired token.");
        } finally {
            setSubmitting(false);
        }
    };

    return (
        <div className="seo-login-page">
            <div className="seo-login-card">
                <div style={{ textAlign: "center", marginBottom: 24 }}>
                    <div
                        style={{
                            width: 52,
                            height: 52,
                            borderRadius: 12,
                            background: "#0f172a",
                            color: "#60a5fa",
                            display: "grid",
                            placeItems: "center",
                            margin: "0 auto 12px",
                        }}
                    >
                        <TrendingUp size={26} />
                    </div>
                    <h1 style={{ fontSize: 21, fontWeight: 700, margin: "0 0 4px", color: "#0f172a" }}>
                        PPI SEO Workspace
                    </h1>
                    <p style={{ fontSize: 13, color: "#64748b", margin: 0 }}>
                        Enterprise SEO, Technical Audits &amp; Content Publishing
                    </p>
                </div>

                {sessionExpired && (
                    <div className="seo-badge seo-badge--warning" style={{ width: "100%", padding: "10px 12px", marginBottom: 14, boxSizing: "border-box" }}>
                        Your SEO session expired. Please sign in again.
                    </div>
                )}

                {errorMsg && (
                    <div style={{ padding: "10px 12px", borderRadius: 8, background: "#fef2f2", border: "1px solid #fecaca", color: "#b91c1c", fontSize: 12.5, marginBottom: 14 }}>
                        {errorMsg}
                    </div>
                )}

                {message && (
                    <div style={{ padding: "10px 12px", borderRadius: 8, background: "#f0fdf4", border: "1px solid #bbf7d0", color: "#166534", fontSize: 12.5, marginBottom: 14 }}>
                        {message}
                    </div>
                )}

                {mode === "login" && (
                    <form onSubmit={handleLogin}>
                        <div style={{ marginBottom: 14 }}>
                            <label className="seo-label">Work Email</label>
                            <div style={{ position: "relative" }}>
                                <Mail size={15} style={{ position: "absolute", left: 11, top: 12, color: "#94a3b8" }} />
                                <input
                                    type="email"
                                    className="seo-input"
                                    style={{ paddingLeft: 34 }}
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    placeholder="seo@ppiinfra.com"
                                    required
                                />
                            </div>
                        </div>

                        <div style={{ marginBottom: 14 }}>
                            <label className="seo-label">Password</label>
                            <div style={{ position: "relative" }}>
                                <Lock size={15} style={{ position: "absolute", left: 11, top: 12, color: "#94a3b8" }} />
                                <input
                                    type={showPassword ? "text" : "password"}
                                    className="seo-input"
                                    style={{ paddingLeft: 34, paddingRight: 38 }}
                                    value={password}
                                    onChange={(e) => setPassword(e.target.value)}
                                    placeholder="Enter password"
                                    required
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowPassword((s) => !s)}
                                    style={{ position: "absolute", right: 10, top: 9, border: "none", background: "transparent", cursor: "pointer", color: "#64748b" }}
                                    aria-label="Toggle password visibility"
                                >
                                    {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                                </button>
                            </div>
                        </div>

                        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 18, fontSize: 12.5 }}>
                            <label style={{ display: "flex", alignItems: "center", gap: 6, color: "#475569", cursor: "pointer" }}>
                                <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} />
                                Keep me signed in
                            </label>
                            <button
                                type="button"
                                onClick={() => setMode("forgot")}
                                style={{ border: "none", background: "transparent", color: "#2563eb", cursor: "pointer", fontWeight: 600 }}
                            >
                                Forgot password?
                            </button>
                        </div>

                        <button type="submit" className="seo-btn seo-btn--primary" style={{ width: "100%", justifyContent: "center" }} disabled={submitting}>
                            {submitting ? "Signing in..." : "Sign in to SEO Workspace"}
                        </button>
                    </form>
                )}

                {mode === "forgot" && (
                    <form onSubmit={handleForgot}>
                        <div style={{ marginBottom: 16 }}>
                            <label className="seo-label">Registered Email</label>
                            <input type="email" className="seo-input" value={email} onChange={(e) => setEmail(e.target.value)} required />
                        </div>
                        <button type="submit" className="seo-btn seo-btn--primary" style={{ width: "100%", justifyContent: "center", marginBottom: 10 }} disabled={submitting}>
                            {submitting ? "Submitting..." : "Request Password Reset"}
                        </button>
                        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 12.5 }}>
                            <button type="button" onClick={() => setMode("login")} style={{ border: "none", background: "transparent", color: "#64748b", cursor: "pointer" }}>
                                Back to sign in
                            </button>
                            <button type="button" onClick={() => setMode("reset")} style={{ border: "none", background: "transparent", color: "#2563eb", cursor: "pointer", fontWeight: 600 }}>
                                I have a reset token
                            </button>
                        </div>
                    </form>
                )}

                {mode === "reset" && (
                    <form onSubmit={handleReset}>
                        <div style={{ marginBottom: 12 }}>
                            <label className="seo-label">One-Time Reset Token</label>
                            <div style={{ position: "relative" }}>
                                <KeyRound size={15} style={{ position: "absolute", left: 11, top: 12, color: "#94a3b8" }} />
                                <input type="text" className="seo-input" style={{ paddingLeft: 34 }} value={resetToken} onChange={(e) => setResetToken(e.target.value)} required />
                            </div>
                        </div>
                        <div style={{ marginBottom: 16 }}>
                            <label className="seo-label">New Password (min 8 chars)</label>
                            <input type="password" className="seo-input" value={newPassword} onChange={(e) => setNewPassword(e.target.value)} minLength={8} required />
                        </div>
                        <button type="submit" className="seo-btn seo-btn--primary" style={{ width: "100%", justifyContent: "center", marginBottom: 10 }} disabled={submitting}>
                            {submitting ? "Resetting..." : "Reset Password"}
                        </button>
                        <button type="button" onClick={() => setMode("login")} style={{ border: "none", background: "transparent", color: "#64748b", cursor: "pointer", fontSize: 12.5 }}>
                            Back to sign in
                        </button>
                    </form>
                )}

                <div style={{ marginTop: 22, paddingTop: 16, borderTop: "1px solid #e2e8f0", display: "flex", justifyContent: "space-between", fontSize: 12.5 }}>
                    <Link href="/" style={{ color: "#64748b", textDecoration: "none", display: "inline-flex", alignItems: "center", gap: 4 }}>
                        <ArrowLeft size={13} /> Public Website
                    </Link>
                    <Link href="/admin/login" style={{ color: "#2563eb", textDecoration: "none", fontWeight: 600 }}>
                        Main Admin Login →
                    </Link>
                </div>
            </div>
        </div>
    );
}

export default function SeoLoginPage() {
    return (
        <Suspense fallback={<div className="seo-login-page" />}>
            <SeoLoginForm />
        </Suspense>
    );
}
