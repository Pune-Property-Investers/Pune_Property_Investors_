"use client";

import SeoWorkspaceShell from "../../../components/seo/SeoWorkspaceShell";
import SeoPagesDirectory from "../../../components/seo/SeoPagesDirectory";

export default function SeoLocationsPage() {
    return (
        <SeoWorkspaceShell>
            <SeoPagesDirectory
                resourceType="location"
                title="Location SEO Management"
                subtitle="Manage Pune locality landing pages (Kharadi, Wakad, Hinjewadi, Baner, Hadapsar, etc.) with live property inventory."
            />
        </SeoWorkspaceShell>
    );
}
