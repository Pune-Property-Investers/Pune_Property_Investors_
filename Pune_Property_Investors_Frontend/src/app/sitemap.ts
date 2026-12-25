import { MetadataRoute } from "next";
import { fetchAllPropertiesFromApi } from "../lib/propertyUtils";

export const dynamic = "force-static";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
    const baseUrl = "https://punepropertyinvestor.com";

    const staticRoutes = [
        "",
        "/buy",
        "/properties",
        "/projects",
        "/commercial",
        "/plots",
        "/about",
        "/investment",
        "/insights",
        "/career",
        "/privacy-policy",
        "/terms-and-conditions",
    ].map((route) => ({
        url: `${baseUrl}${route}`,
        lastModified: new Date(),
        changeFrequency: (route === "" || route === "/buy" ? "daily" : "weekly") as
            | "daily"
            | "weekly",
        priority: route === "" ? 1.0 : route === "/buy" ? 0.9 : 0.7,
    }));

    let properties: Awaited<ReturnType<typeof fetchAllPropertiesFromApi>> = [];
    try {
        properties = await fetchAllPropertiesFromApi();
    } catch {
        properties = [];
    }
    const propertyRoutes = (Array.isArray(properties) ? properties : []).map((item) => ({
        url: `${baseUrl}/properties/${item.slug || item.id}`,
        lastModified: new Date(),
        changeFrequency: "weekly" as const,
        priority: 0.8,
    }));

    return [...staticRoutes, ...propertyRoutes];
}
