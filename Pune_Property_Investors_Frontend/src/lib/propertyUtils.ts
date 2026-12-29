export interface PropertyItem {
    id: string | number;
    title?: string;
    name?: string;
    projectName?: string;
    developer?: string;
    location?: string;
    locality?: string;
    city?: string;
    propertyType?: string;
    purpose?: string;
    bhk?: number | string;
    bedrooms?: number;
    bathrooms?: number;
    area?: number | string;
    areaUnit?: string;
    price?: number | string;
    priceLabel?: string;
    pricePerSqFt?: number | string;
    possession?: string;
    furnishing?: string;
    featured?: boolean;
    verified?: boolean;
    image?: string;
    images?: string[];
    imageAlt?: string;
    amenities?: string[];
    description?: string;
    badge?: string;
    slug?: string;
    [key: string]: any;
}

import { propertyService } from "../services/property.service";

export async function fetchAllPropertiesFromApi(): Promise<PropertyItem[]> {
    // Publishing a partial export would silently remove every existing detail URL.
    return propertyService.list();
}

export async function findProperty(identifier: string | number): Promise<PropertyItem | null> {
    try {
        return await propertyService.getById(identifier);
    } catch (error: any) {
        if (error.status === 404) return null;
        throw error;
    }
}

export type PropertyCategory = "commercial" | "plot" | "villa" | "residential";

export function getPropertyCategory(property: any): PropertyCategory {
    if (!property) return "residential";
    const type = String(property.propertyType || property.type || property.category || "").toLowerCase();
    const title = String(property.title || property.name || property.projectName || "").toLowerCase();
    const config = String(property.configuration || property.subtitle || "").toLowerCase();
    const purpose = String(property.purpose || "").toLowerCase();
    const combined = `${type} ${title} ${config} ${purpose}`;

    if (/\b(plot|plots|land|layout|na plot|demarcated)\b/i.test(combined)) {
        return "plot";
    }
    if (/\b(commercial|office|offices|shop|shops|retail|showroom|business park|it park|tech park|workspace|bare shell|warm shell)\b/i.test(combined)) {
        return "commercial";
    }
    if (/\b(villa|villas|sky villa|row house|bungalow|duplex|mansion|mansions)\b/i.test(combined)) {
        return "villa";
    }
    return "residential";
}

export function resolvePropertyDetailsHref(
    item: any,
    allProperties: PropertyItem[] = [],
    propertiesLoaded = false
): string {
    const rawSlug = String(item?.propertySlug || item?.slug || "").trim();
    const rawName = String(item?.name || item?.title || "").trim();
    if (Array.isArray(allProperties) && allProperties.length > 0) {
        let matched: PropertyItem | undefined;
        if (rawName) {
            const lowerName = rawName.toLowerCase();
            matched = allProperties.find((p) =>
                [p?.name, p?.title, p?.projectName].some(
                    (v) => v && String(v).trim().toLowerCase() === lowerName
                )
            );
        }
        if (!matched && rawSlug) {
            const slugMatched = allProperties.find(
                (p) => p?.slug && String(p.slug).trim().toLowerCase() === rawSlug.toLowerCase()
            );
            if (slugMatched) {
                const candidateTitle = String(slugMatched.title || slugMatched.name || "").toLowerCase();
                const nameTokens = rawName.toLowerCase().split(/\s+/).filter((t) => t.length > 2);
                const hasOverlap = !rawName || nameTokens.some((t) => candidateTitle.includes(t));
                if (hasOverlap) matched = slugMatched;
            }
        }
        if (matched) {
            if (matched.slug) return `/properties/${encodeURIComponent(matched.slug)}`;
            if (matched.id) return `/property/${encodeURIComponent(String(matched.id))}`;
        }
        if (propertiesLoaded) {
            const queryText = rawName || rawSlug.replace(/-/g, " ");
            return queryText ? `/properties?project=${encodeURIComponent(queryText)}` : "/properties";
        }
    }

    if (rawSlug) return `/properties/${encodeURIComponent(rawSlug)}`;
    return rawName ? `/properties?project=${encodeURIComponent(rawName)}` : "/properties";
}
