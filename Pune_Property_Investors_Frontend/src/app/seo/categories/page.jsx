"use client";

import SeoWorkspaceShell from "../../../components/seo/SeoWorkspaceShell";
import SeoPagesDirectory from "../../../components/seo/SeoPagesDirectory";

export default function SeoCategoriesPage() {
    return (
        <SeoWorkspaceShell>
            <SeoPagesDirectory
                resourceType="category"
                title="Category & Landing Page SEO"
                subtitle="Manage controlled category and location+BHK landing pages (e.g., 2 BHK flats in Kharadi, Ready Possession, Commercial)."
            />
        </SeoWorkspaceShell>
    );
}
