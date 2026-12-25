import type { Metadata } from "next";
import PropertyDetails from "../../../components/pages/PropertyDetails";
import { fetchAllPropertiesFromApi, findProperty } from "../../../lib/propertyUtils";
import { resolvePublishedMetadata } from "../../../lib/seoResolver";

type PageProps = {
    params: Promise<{ slug: string }>;
};

export async function generateStaticParams() {
    try {
        const properties = await fetchAllPropertiesFromApi();
        if (!Array.isArray(properties) || properties.length === 0) {
            return [{ slug: "index" }];
        }
        return properties.map((item) => ({
            slug: item.slug || String(item.id),
        }));
    } catch {
        return [{ slug: "index" }];
    }
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
    const { slug } = await params;
    let property: Awaited<ReturnType<typeof findProperty>> = null;
    try {
        property = await findProperty(slug);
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
    return resolvePublishedMetadata(canonical, metadata);
}

export default async function PropertyPage({ params }: PageProps) {
    const { slug } = await params;
    return <PropertyDetails propertySlug={slug} />;
}
