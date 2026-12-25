import type { Metadata } from "next";
import PropertyDetails from "../../../components/pages/PropertyDetails";
import { fetchAllPropertiesFromApi, findProperty } from "../../../lib/propertyUtils";

type PageProps = {
    params: Promise<{ id: string }>;
};

export async function generateStaticParams() {
    try {
        const properties = await fetchAllPropertiesFromApi();
        if (!Array.isArray(properties) || properties.length === 0) {
            return [{ id: "index" }];
        }
        return properties.map((item) => ({
            id: String(item.id),
        }));
    } catch {
        return [{ id: "index" }];
    }
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
    const { id } = await params;
    let property: Awaited<ReturnType<typeof findProperty>> = null;
    try {
        property = await findProperty(id);
    } catch {
        return { robots: { index: false } };
    }

    if (!property) return { robots: { index: false } };
    const title = property.title ?? property.name;
    const description = property.description;
    const canonical = "/properties/" + (property.slug || property.id);
    const image = property.image || property.images?.[0];
    const metadata = {
        title, description, alternates: { canonical },
        openGraph: { title, description, images: image ? [{ url: image }] : [] },
    };
    return metadata;
}

export default async function PropertyPage({ params }: PageProps) {
    const { id } = await params;
    return <PropertyDetails propertyId={id} />;
}
