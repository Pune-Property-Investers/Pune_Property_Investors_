"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { ArrowRight, Sparkles } from "lucide-react";
import { propertyService } from "../../services/property.service.js";
import PropertyListingCard from "../properties/PropertyListingCard";
import "./SimilarProperties.css";
import { usePublicData } from "../../hooks/usePublicData";

export default function SimilarProperties({ currentProperty }) {
    const { data } = usePublicData(propertyService.list, "", "properties");
    const dbProjects = data ?? [];
    const trackRef = useRef(null);


    if (!currentProperty) return null;

    const currentId = String(currentProperty.id);
    const currentLocality = (
        currentProperty.locality ||
        currentProperty.location ||
        ""
    ).toLowerCase();
    const currentPrice = Number(currentProperty.numericPrice ?? currentProperty.price);

    // Filter available listings from live database (exclude only the current property)
    const currentDisplayName = String(currentProperty.name || currentProperty.title || "")
        .trim()
        .toLowerCase();
    const candidates = dbProjects.filter((item) => {
        if (String(item.id) === currentId) return false;
        const itemDisplayName = String(item.name || item.title || "")
            .trim()
            .toLowerCase();
        if (currentDisplayName && itemDisplayName && itemDisplayName === currentDisplayName) {
            return false;
        }
        return true;
    });

    // Score candidates based on locality match, price proximity, and BHK match
    const scored = candidates.map((item) => {
        let score = 0;
        const itemLocality = (item.locality || item.location || "").toLowerCase();
        if (itemLocality.includes(currentLocality) || currentLocality.includes(itemLocality)) {
            score += 40;
        }

        // Price proximity (within 35%)
        if (currentPrice > 0) {
            const num = Number(item.numericPrice ?? item.price);
            if (num > 0) {
                const diffRatio = Math.abs(num - currentPrice) / currentPrice;
                if (diffRatio < 0.25) score += 30;
                else if (diffRatio < 0.5) score += 15;
            }
        }

        return { item, score };
    });

    scored.sort((a, b) => b.score - a.score);

    // Take top 8 matching properties from live database
    const similarList = scored.slice(0, 8).map((s) => s.item);

    if (similarList.length === 0) return null;

    const localityDisplayName =
        currentProperty.locality || currentProperty.location || "Pune";

    return (
        <section className="similar-properties-section" aria-label="Similar Properties">
            <div className="similar-properties__header">
                <div className="similar-properties__header-text">
                    <span className="similar-properties__eyebrow">
                        <Sparkles size={12} className="text-gold" />
                        CURATED RECOMMENDATIONS
                    </span>
                    <h2 className="similar-properties__title">
                        Similar Projects in {localityDisplayName}
                    </h2>
                    <p className="similar-properties__desc">
                        Explore handpicked verified properties in nearby corridors with comparable carpet area, configuration, and budget.
                    </p>
                </div>

                <div className="similar-properties__header-actions">
                    <Link href="/buy" className="similar-properties__view-all">
                        <span>View All</span>
                        <ArrowRight size={14} />
                    </Link>
                </div>
            </div>

            {/* Horizontal Manual Scroll Track */}
            <div
                className="similar-properties__track"
                ref={trackRef}
                tabIndex={0}
                role="region"
                aria-label="Horizontally scrollable similar properties"
            >
                {similarList.map((item) => (
                    <div className="similar-card-slot" key={item.id}>
                        <PropertyListingCard property={item} />
                    </div>
                ))}
            </div>
        </section>
    );
}
