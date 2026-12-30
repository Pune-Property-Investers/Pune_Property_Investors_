import { Suspense } from "react";
import BuyProperties from "../pages/BuyProperties";
import PublishedSeoRenderer from "./PublishedSeoRenderer";
import { fetchPublishedSeo } from "../../lib/seoResolver";

export default async function KeywordLandingPage({
    urlPath,
    defaultLocation,
}: {
    urlPath: string;
    defaultLocation?: string;
}) {
    const initialSeo = await fetchPublishedSeo(urlPath);
    return (
        <>
            <Suspense fallback={<div className="page-loading-fallback">Loading properties...</div>}>
                <BuyProperties defaultLocation={defaultLocation} />
            </Suspense>
            <PublishedSeoRenderer urlPath={urlPath} record={initialSeo} />
        </>
    );
}
