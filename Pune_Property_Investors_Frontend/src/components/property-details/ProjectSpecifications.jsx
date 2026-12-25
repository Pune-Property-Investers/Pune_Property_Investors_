"use client";

import {
    Trees,
    Building2,
    Building,
    Layers,
    BedDouble,
    Ruler,
    CalendarDays,
    ShieldCheck,
    ExternalLink,
    Zap,
    Car,
    Compass,
    Sparkles,
} from "lucide-react";
import "./ProjectSpecifications.css";
import { areaText, configurationText, reraText } from "../../lib/propertyDisplay";
/**
 * Detects whether a property is Commercial, Plot / Land, Villa, or Residential
 */
export function getPropertyCategory(property = {}) {
    if (!property) return "residential";
    const type = String(property.propertyType || property.type || property.category || "").toLowerCase();
    const title = String(property.title || property.name || property.projectName || "").toLowerCase();
    const config = String(property.configuration || property.subtitle || "").toLowerCase();
    const purpose = String(property.purpose || "").toLowerCase();
    const combined = `${type} ${title} ${config} ${purpose}`;

    // 1. Plot / Land check
    if (/\b(plot|plots|land|layout|na plot|demarcated)\b/i.test(combined)) {
        return "plot";
    }
    // 2. Commercial check
    if (/\b(commercial|office|offices|shop|shops|retail|showroom|business park|it park|tech park|workspace|bare shell|warm shell)\b/i.test(combined)) {
        return "commercial";
    }
    // 3. Villa check (and not plot)
    if (/\b(villa|villas|sky villa|row house|bungalow|duplex|mansion|mansions)\b/i.test(combined)) {
        return "villa";
    }
    // 4. Default: Residential
    return "residential";
}

export default function ProjectSpecifications({ property }) {
    if (!property) return null;

    const category = getPropertyCategory(property);
    const reraNumber = reraText(property);
    const eyebrow = category === "residential" ? "ENGINEERING & RESIDENTIAL MASTERPLAN" : category.toUpperCase() + " SPECIFICATIONS";
    const title = "Project Specifications & Details";
    const specs = [
        [Building2, "Land Parcel", property.landArea ?? property.totalLand],
        [Building, "Towers", property.towersCount ?? property.towers],
        [Layers, "Total Floors", property.floorsCount ?? property.floors],
        [Ruler, "Carpet Area", areaText(property.carpetArea ?? property.area, property.areaUnit)],
        [BedDouble, "Configuration", configurationText(property)],
        [CalendarDays, "Construction Status", property.status],
    ].filter(([, , value]) => value != null && String(value).trim())
        .map(([Icon, label, value]) => ({ icon: <Icon size={20} className="spec-card__icon" />, label, value }));
    if (!specs.length && !reraNumber) return null;

    const reraPortalUrl =
        property.reraUrl ||
        property.reraLink ||
        `https://maharerait.maharashtra.gov.in/projects-search-result?project_name=${encodeURIComponent(reraNumber)}`;

    return (
        <section className="project-specifications">
            <div className="project-specifications__header">
                <div>
                    <span className="project-specifications__eyebrow">{eyebrow}</span>
                    <h2 className="project-specifications__title">{title}</h2>
                </div>

                {/* Compact MahaRERA Direct Portal Link Badge */}
                {reraNumber && <a
                    href={reraPortalUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="project-specifications__rera-badge project-specifications__rera-badge--link"
                    title={`Verify ${reraNumber} on MahaRERA Portal`}
                    onClick={() => {
                        if (typeof navigator !== "undefined" && navigator.clipboard && reraNumber) {
                            navigator.clipboard.writeText(reraNumber).catch(() => {});
                        }
                    }}
                >
                    <ShieldCheck size={18} className="text-gold" />
                    <div>
                        <span className="rera-badge__label">MahaRERA</span>
                        <strong className="rera-badge__number">{reraNumber}</strong>
                    </div>
                    <ExternalLink size={14} className="rera-badge__ext-icon" />
                </a>}
            </div>

            {/* Clean Specifications Grid (3 in Row Horizontal) */}
            <div className="project-specifications__grid">
                {specs.map((item, idx) => (
                    <div className="spec-card" key={idx}>
                        <div className="spec-card__header-row">
                            <span className="spec-card__icon-wrapper">{item.icon}</span>
                            <span className="spec-card__label">{item.label}</span>
                        </div>
                        <strong className="spec-card__value">{item.value}</strong>
                    </div>
                ))}
            </div>
        </section>
    );
}
