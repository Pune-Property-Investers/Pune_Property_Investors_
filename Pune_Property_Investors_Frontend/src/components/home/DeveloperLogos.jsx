"use client";

import { useState, useEffect, useMemo } from "react";
import { Sparkles } from "lucide-react";
import { developerService } from "../../services/developer.service";
import { resolveDeveloperLogoUrl } from "../../lib/developerLogos";
import HomeSectionHeader from "./HomeSectionHeader";
import "./DeveloperLogos.css";

import { usePublicData } from "../../hooks/usePublicData";

function DeveloperCard({ developer }) {
    const [imageFailed, setImageFailed] = useState(false);

    const imageUrl = resolveDeveloperLogoUrl(developer.logoUrl ?? developer.logo_url ?? developer.logo);

    return (
        <div className="developer-logo-card">
            {!imageFailed && imageUrl ? (
                <img
                    className="developer-logo-img"
                    src={imageUrl}
                    alt={`${developer.name} brand logo`}
                    loading="lazy"
                    onError={() => setImageFailed(true)}
                />
            ) : (
                <span className="developer-logo-fallback">
                    {developer.name?.charAt(0) || "P"}
                </span>
            )}

            <span className="developer-logo-name">{developer.name}</span>
        </div>
    );
}

export function DeveloperTrack({ reverse = false, items = [] }) {
    const repeatedDevelopers = useMemo(() => [...items, ...items], [items]);

    return (
        <div className="developer-track-window">
            <div
                className={`developer-track ${reverse ? "developer-track--reverse" : ""
                    }`}
            >
                {repeatedDevelopers.map((developer, index) => (
                    <DeveloperCard
                        key={`${developer.slug || developer.name}-${index}`}
                        developer={developer}
                    />
                ))}
            </div>
        </div>
    );
}

export default function DeveloperLogos({ previewData }) {
    const configured = previewData?.items;
    const { data } = usePublicData(developerService.list, Array.isArray(configured) ? null : "", "developers");
    const activeDevelopers = configured ?? data ?? [];
    if (!activeDevelopers.length) return null;

    return (
        <section className="developer-logos-section">
            <HomeSectionHeader
                eyebrow={previewData?.eyebrow || "CHANNEL PARTNERSHIPS"}
                heading={previewData?.heading || "Authorized Partner With Top Builders"}
                subtitle={previewData?.subtitle || "Explore trusted developers and quality properties across Pune."}
            />

            <div className="developer-logos-rows">
                <DeveloperTrack items={activeDevelopers} />
                <DeveloperTrack reverse items={activeDevelopers} />
            </div>
        </section>
    );
}
