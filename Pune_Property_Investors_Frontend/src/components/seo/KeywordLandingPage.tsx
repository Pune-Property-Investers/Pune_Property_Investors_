import { Suspense } from "react";
import Link from "next/link";
import BuyProperties from "../pages/BuyProperties";
import PublishedSeoRenderer from "./PublishedSeoRenderer";
import { fetchPublishedSeo } from "../../lib/seoResolver";
import { PRIMARY_KEYWORD_SEO_LINKS, PUNE_3BHK_SEO_LINKS, PUNE_LOCALITY_SEO_LINKS } from "../../lib/keywordSeo";

export default async function KeywordLandingPage({
    urlPath,
    defaultLocation,
}: {
    urlPath: string;
    defaultLocation?: string;
}) {
    const initialSeo = await fetchPublishedSeo(urlPath);
    return (
        <>
            <Suspense fallback={<div className="page-loading-fallback">Loading properties...</div>}>
                <BuyProperties defaultLocation={defaultLocation} />
            </Suspense>
            <section
                aria-label="Related Pune Property Searches"
                style={{
                    maxWidth: 1280,
                    margin: "0 auto",
                    padding: "24px 20px 36px",
                    borderTop: "1px solid #e2e8f0",
                }}
            >
                <h2 style={{ fontSize: 16, fontWeight: 600, color: "#0f172a", marginBottom: 12 }}>
                    Explore Flats &amp; Properties Across Pune
                </h2>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "8px 12px", marginBottom: 12 }}>
                    {PRIMARY_KEYWORD_SEO_LINKS.map((item) => (
                        <Link
                            key={item.href}
                            href={item.href}
                            style={{
                                fontSize: 13,
                                color: "#1d4ed8",
                                textDecoration: "none",
                                background: "#eff6ff",
                                padding: "4px 10px",
                                borderRadius: 6,
                            }}
                        >
                            {item.label}
                        </Link>
                    ))}
                </div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "6px 12px", marginBottom: 10 }}>
                    {PUNE_LOCALITY_SEO_LINKS.map((loc) => (
                        <Link
                            key={loc.href}
                            href={loc.href}
                            style={{ fontSize: 12.5, color: "#475569", textDecoration: "none" }}
                        >
                            Flats in {loc.name}
                        </Link>
                    ))}
                </div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: "6px 12px" }}>
                    {PUNE_3BHK_SEO_LINKS.map((loc) => (
                        <Link
                            key={loc.href}
                            href={loc.href}
                            style={{ fontSize: 12.5, color: "#475569", textDecoration: "none" }}
                        >
                            3 BHK in {loc.name}
                        </Link>
                    ))}
                </div>
            </section>
            <PublishedSeoRenderer urlPath={urlPath} record={initialSeo} />
        </>
    );
}
