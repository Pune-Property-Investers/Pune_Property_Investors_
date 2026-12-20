"use client";

import SeoWorkspaceShell from "../../../components/seo/SeoWorkspaceShell";
import SeoPagesDirectory from "../../../components/seo/SeoPagesDirectory";

export default function SeoBlogsPage() {
    return (
        <SeoWorkspaceShell>
            <SeoPagesDirectory
                resourceType="blog"
                title="SEO Blog Management"
                subtitle="Manage blog metadata, focus keywords, Article schema, drafts, and publishing approvals."
            />
        </SeoWorkspaceShell>
    );
}
