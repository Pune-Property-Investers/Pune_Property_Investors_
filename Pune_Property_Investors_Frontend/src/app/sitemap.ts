import { MetadataRoute } from "next";
import { fetchAllPropertiesFromApi } from "../lib/propertyUtils";

export const dynamic = "force-static";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
    const baseUrl = "https://punepropertyinvestor.com";

    const staticRoutes = [
        "",
        "/buy",
        "/properties",
        "/properties-in-pune",
        "/pune-properties",
        "/properties-pune",
        "/flat-for-sale",
        "/flat-sale",
        "/flat-sale-in-pune",
        "/flats-in-pune",
        "/flat",
        "/flats",
        "/flats-in-mundhwa",
        "/flats-in-baner",
        "/flats-in-wakad",
        "/flats-in-hinjewadi",
        "/flats-in-hadapsar",
        "/flats-in-viman-nagar",
        "/flats-in-kalyani-nagar",
        "/flats-in-magarpatta",
        "/flats-in-wadgaon-sheri",
        "/flats-in-charoli",
        "/flats-in-kothrud",
        "/flats-in-bavdhan",
        "/flats-in-balewadi",
        "/flats-in-nibm-road",
        "/flats-in-mahalunge",
        "/flats-in-manjari",
        "/flats-in-gahunje",
        "/flats-in-pirangut",
        "/3-bhk-in-pune",
        "/3-bhk-flats-in-pune",
        "/3-bhk-in-kharadi",
        "/3-bhk-in-wagholi",
        "/3-bhk-in-baner",
        "/3-bhk-in-wakad",
        "/3-bhk-in-hinjewadi",
        "/3-bhk-in-hadapsar",
        "/3-bhk-in-viman-nagar",
        "/3-bhk-in-kalyani-nagar",
        "/3-bhk-in-magarpatta",
        "/3-bhk-in-wadgaon-sheri",
        "/3-bhk-in-charoli",
        "/3-bhk-in-kothrud",
        "/3-bhk-in-bavdhan",
        "/3-bhk-in-balewadi",
        "/3-bhk-in-nibm-road",
        "/3-bhk-in-mahalunge",
        "/3-bhk-in-manjari",
        "/3-bhk-in-gahunje",
        "/3-bhk-in-pirangut",
        "/projects",
        "/commercial",
        "/plots",
        "/about",
        "/investment",
        "/insights",
        "/career",
        "/privacy-policy",
        "/terms-and-conditions",
        "/2-bhk-flats-in-Dhanori",
        "/3-bhk-in-dhanori",
        "/2-bhk-in-dhanori-pune",
        "/3-bhk-flats-in-dhanori",
        "/flats-in-dhanori",
        "/apartments-in-dhanori",
        "/dhanori-flats-for-sale",
        "/new-projects-in-dhanori",
        "/flats-for-sale-in-dhanori",
        "/2-bhk-flats-in-wagholi",
        "/2-bhk-in-wagholi",
        "/flats-in-wagholi",
        "/new-projects-in-wagholi",
        "/wagholi-flat-for-sale",
        "/buy-flat-in-wagholi",
        "/2-bhk-apartments-in-wagholi",
        "/2-bhk-in-keshav-nagar",
        "/3-bhk-in-keshav-nagar",
        "/3-bhk-flats-in-keshav-nagar",
        "/flats-in-keshav-nagar",
        "/2-bhk-in-kharadi",
        "/2-bhk-flats-in-kharadi",
        "/properties-in-kharadi",
        "/flats-in-kharadi",
        "/2-bhk-flats-in-mundhwa",
        "/2-bhk-in-mundhwa",
        "/3-bhk-flats-in-mundhwa",
        "/3-bhk-in-mundhwa",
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
