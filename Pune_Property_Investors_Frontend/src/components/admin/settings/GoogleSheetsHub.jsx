"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Briefcase, Building2 } from "lucide-react";
import GoogleSheetsIntegrationManager from "./GoogleSheetsIntegrationManager";
import PropertyLeadsSheetsManager from "./PropertyLeadsSheetsManager";

function GoogleSheetsHubInner({ initialTab = "jobs" }) {
    const searchParams = useSearchParams();
    const queryTab = searchParams?.get("tab");
    const [activeSheet, setActiveSheet] = useState(
        queryTab === "property" || queryTab === "leads" ? "property" : initialTab
    );

    useEffect(() => {
        if (queryTab === "property" || queryTab === "leads") {
            setActiveSheet("property");
        } else if (queryTab === "job" || queryTab === "jobs") {
            setActiveSheet("jobs");
        }
    }, [queryTab]);

    return (
        <div>
            {/* Main Sheet Switcher: 1) Job Applications (HR) | 2) Property Leads (Sales) */}
            <div
                className="admin-tabs"
                style={{
                    marginBottom: 20,
                    background: "#ffffff",
                    border: "1px solid #e2e8f0",
                    borderRadius: 12,
                    padding: 6,
                    display: "inline-flex",
                    gap: 6,
                    flexWrap: "wrap",
                }}
            >
                <button
                    type="button"
                    className={`admin-btn ${activeSheet === "jobs" ? "admin-btn--primary" : "admin-btn--outline"}`}
                    style={{ border: activeSheet === "jobs" ? undefined : "1px solid transparent" }}
                    onClick={() => setActiveSheet("jobs")}
                >
                    <Briefcase size={15} /> 1. Job Applications (HR)
                </button>
                <button
                    type="button"
                    className={`admin-btn ${activeSheet === "property" ? "admin-btn--primary" : "admin-btn--outline"}`}
                    style={{ border: activeSheet === "property" ? undefined : "1px solid transparent" }}
                    onClick={() => setActiveSheet("property")}
                >
                    <Building2 size={15} /> 2. Property Leads (Sales)
                </button>
            </div>

            {activeSheet === "jobs" ? (
                <GoogleSheetsIntegrationManager />
            ) : (
                <PropertyLeadsSheetsManager />
            )}
        </div>
    );
}

export default function GoogleSheetsHub({ initialTab = "jobs" }) {
    return (
        <Suspense fallback={<div className="admin-card"><div className="admin-card__body">Loading Google Sheets...</div></div>}>
            <GoogleSheetsHubInner initialTab={initialTab} />
        </Suspense>
    );
}
