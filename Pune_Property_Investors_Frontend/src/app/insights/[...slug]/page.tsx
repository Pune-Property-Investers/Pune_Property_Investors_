import Blog from "../../../components/pages/Blog";
import { apiRequest } from "../../../services/api";
import { resolvePublishedMetadata } from "../../../lib/seoResolver";

type PageProps = { params: Promise<{ slug: string[] }> };

export async function generateStaticParams() {
    const articles = await apiRequest("/articles");
    if (!Array.isArray(articles)) throw new Error("Invalid articles response during export");
    const paths = articles.filter(a => a.status === "Published" && a.slug)
        .map(a => ({ slug: a.slug.split("/") }));
    return paths.length ? paths : [{ slug: ["index"] }];
}

export async function generateMetadata({ params }: PageProps) {
    const path = (await params).slug.join("/");
    return resolvePublishedMetadata("/insights/" + path, {
        title: "Insights | Pune Property Investors",
        alternates: { canonical: "/insights/" + path },
    });
}

export default async function InsightsArticlePage({ params }: PageProps) {
    const path = (await params).slug.join("/");
    return <Blog key={path} articleSlug={path} />;
}
