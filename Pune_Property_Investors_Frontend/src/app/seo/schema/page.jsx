"use client";

import SeoWorkspaceShell from "../../../components/seo/SeoWorkspaceShell";
import SeoPagesDirectory from "../../../components/seo/SeoPagesDirectory";

export default function SeoSchemaPage() {
    return (
        <SeoWorkspaceShell>
            <SeoPagesDirectory
                title="Structured Data (JSON-LD) Manager"
                subtitle="Structured data is generated from verified database records (RealEstateListing, BlogPosting, BreadcrumbList, FAQPage). Edit any page to inspect or update its FAQs and metadata."
            />
        </SeoWorkspaceShell>
    );
}
