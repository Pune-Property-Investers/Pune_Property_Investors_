import type { Metadata } from "next";
import PropertyDetails from "../../../components/pages/PropertyDetails";
import PublishedSeoRenderer from "../../../components/seo/PublishedSeoRenderer";
import { fetchAllPropertiesFromApi, findProperty } from "../../../lib/propertyUtils";
import { fetchPublishedSeo, resolvePublishedMetadata } from "../../../lib/seoResolver";

type PageProps = {
    params: Promise<{ slug: string }>;
};

export async function generateStaticParams() {
    const properties = await fetchAllPropertiesFromApi();
    if (properties.length === 0) {
        return [{ slug: "index" }];
    }
    return properties.map((item) => ({
        slug: item.slug || String(item.id),
    }));
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
    const { slug } = await params;
    const property = await findProperty(slug);

    if (!property) {
        return {
            title: "Property Details | Pune Property Investors",
            description: "Explore verified real estate properties in Pune.",
        };
    }

    const title = property.title || property.name || "Property in Pune";
    const description =
        property.description ||
        `Explore ${title} located in ${property.location || "Pune"}. Check pricing, configurations, and amenities.`;

    const images = [
        ...(Array.isArray(property.images) ? property.images : []),
        property.image,
    ].filter(Boolean);

    const keywords = [
        title,
        property.locality ? `${title} ${property.locality}` : "",
        property.developer ? `${property.developer} Pune` : "",
        property.locality ? `properties in ${property.locality}` : "",
        "floor plans",
        "price list",
        "RERA registered",
        "buy flat in Pune",
        "Pune Property Investors",
    ].filter(Boolean) as string[];

    return resolvePublishedMetadata(`/properties/${slug}`, {
        title: `${title} | Pune Property Investors`,
        description,
        keywords,
        alternates: {
            canonical: `/properties/${slug}`,
        },
        openGraph: {
            title: `${title} | Pune Property Investors`,
            description,
            images: images[0] ? [{ url: images[0] }] : [],
        },
    });
}

export default async function PropertySlugPage({ params }: PageProps) {
    const { slug } = await params;
    const [property, initialSeo] = await Promise.all([
        findProperty(slug),
        fetchPublishedSeo(`/properties/${slug}`),
    ]);

    const jsonLd = property
        ? {
              "@context": "https://schema.org",
              "@type": "RealEstateListing",
              name: property.title || property.name,
              description: property.description,
              image: property.image,
              address: {
                  "@type": "PostalAddress",
                  addressLocality: property.locality || property.location || "Pune",
                  addressRegion: "Maharashtra",
                  addressCountry: "IN",
              },
              offers: property.price
                  ? {
                        "@type": "Offer",
                        price: property.price,
                        priceCurrency: "INR",
                    }
                  : undefined,
          }
        : null;

    return (
        <>
            {jsonLd && (
                <script
                    type="application/ld+json"
                    dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
                />
            )}
            <PropertyDetails propertySlug={slug} />
            <PublishedSeoRenderer urlPath={`/properties/${slug}`} initialSeo={initialSeo} />
        </>
    );
}
