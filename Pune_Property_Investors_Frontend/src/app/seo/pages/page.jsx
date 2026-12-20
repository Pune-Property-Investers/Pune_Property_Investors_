"use client";

import SeoWorkspaceShell from "../../../components/seo/SeoWorkspaceShell";
import SeoPagesDirectory from "../../../components/seo/SeoPagesDirectory";

export default function SeoStaticPagesPage() {
    return (
        <SeoWorkspaceShell>
            <SeoPagesDirectory
                resourceType="static"
                title="Website Pages SEO"
                subtitle="Centralized SEO metadata, headings, canonicals, and schema for Homepage, About, Contact, Careers, and Insights."
            />
        </SeoWorkspaceShell>
    );
}
