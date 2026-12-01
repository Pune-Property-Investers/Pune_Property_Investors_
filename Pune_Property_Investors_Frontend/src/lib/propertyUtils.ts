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

function getServerApiBaseUrl(): string {
    const raw = (process.env.NEXT_PUBLIC_API_URL || "").trim().replace(/\/+$/, "");
    if (!raw) return "";
    return raw.endsWith("/api") ? raw : `${raw}/api`;
}

export async function fetchAllPropertiesFromApi(): Promise<PropertyItem[]> {
    const baseUrl = getServerApiBaseUrl();
    if (!baseUrl) return [];
    try {
        const res = await fetch(`${baseUrl}/properties`, { cache: "no-store" });
        if (!res.ok) return [];
        const payload = await res.json();
        const list = Array.isArray(payload) ? payload : payload?.data;
        return Array.isArray(list) ? list : [];
    } catch {
        return [];
    }
}

export async function findProperty(
    identifier: string | number | undefined | null
): Promise<PropertyItem | null> {
    if (!identifier) return null;
    const baseUrl = getServerApiBaseUrl();
    if (!baseUrl) return null;
    try {
        const res = await fetch(
            `${baseUrl}/properties/${encodeURIComponent(String(identifier).trim())}`,
            { cache: "no-store" }
        );
        if (!res.ok) return null;
        const payload = await res.json();
        return payload?.data || payload || null;
    } catch {
        return null;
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
