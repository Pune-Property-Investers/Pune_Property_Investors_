"use client";

import SeoWorkspaceShell from "../../../components/seo/SeoWorkspaceShell";
import SeoPagesDirectory from "../../../components/seo/SeoPagesDirectory";

export default function SeoRevisionsPage() {
    return (
        <SeoWorkspaceShell>
            <SeoPagesDirectory
                title="Revision History"
                subtitle="Open any property or page in Property SEO / Website Pages SEO to inspect field-level revisions and restore prior versions."
            />
        </SeoWorkspaceShell>
    );
}
