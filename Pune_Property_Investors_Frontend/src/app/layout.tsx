import type { Metadata, Viewport } from "next";
import Script from "next/script";
import { Suspense } from "react";
import { RouteSeo } from "../components/seo/PublishedSeoRenderer";
import FestivalProvider from "../components/festival/FestivalProvider";
import CacheAndServiceWorkerBootstrap from "../components/common/CacheAndServiceWorkerBootstrap";
import "./globals.css";

const basePath = process.env.NEXT_PUBLIC_BASE_PATH || "";
const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://punepropertyinvestor.com").replace(/\/+$/, "");
const rawGtmId = (process.env.NEXT_PUBLIC_GTM_ID || "GTM-TMRHMMNB").trim();
const gtmId = /^GTM-[A-Z0-9]+$/i.test(rawGtmId) ? rawGtmId : "";

export const viewport: Viewport = {
    width: "device-width",
    initialScale: 1,
    themeColor: "#0c1017",
};

export const metadata: Metadata = {
    metadataBase: new URL(siteUrl),
    title: {
        default: "Properties in Pune | Pune Properties — Pune Property Investors",
        template: "%s | Pune Property Investors",
    },
    description:
        "Explore verified properties in Pune, Pune properties, new launches, luxury apartments, and investment opportunities in Kharadi, Baner, Wakad, Dhanori, and across Pune.",
    keywords: [
        "Properties in Pune",
        "Pune properties",
        "properties",
        "properties Pune",
        "flat for sale",
        "flat sale",
        "flat sale in pune",
        "flats in pune",
        "3 bhk in pune",
        "3 bhk flats in pune",
        "flat",
        "flats",
        "Pune Real Estate",
        "Buy Flat in Pune",
        "Kharadi Properties",
        "Baner Apartments",
        "Wakad Real Estate",
        "Hinjewadi Homes",
        "Pune Property Investors",
    ],
    authors: [{ name: "Pune Property Investors" }],
    creator: "Pune Property Investors",
    publisher: "Pune Property Investors",
    icons: {
        icon: [
            { url: `${basePath}/favicon.ico?v=2`, sizes: "any" },
            { url: `${basePath}/favicon-48x48.png?v=2`, sizes: "48x48", type: "image/png" },
            { url: `${basePath}/favicon-96x96.png?v=2`, sizes: "96x96", type: "image/png" },
            { url: `${basePath}/icon-192x192.png?v=2`, sizes: "192x192", type: "image/png" },
        ],
        shortcut: `${basePath}/favicon.ico?v=2`,
        apple: `${basePath}/apple-touch-icon.png?v=2`,
    },
    openGraph: {
        type: "website",
        locale: "en_IN",
        url: siteUrl,
        siteName: "Pune Property Investors",
        title: "Pune Property Investors | Real Estate Advisory in Pune",
        description:
            "Find verified residential properties, newly launched projects, and premium apartments across Pune.",
        images: [
            {
                url: `${basePath}/images/logo.png?v=2`,
                width: 512,
                height: 512,
                alt: "Pune Property Investors Logo",
            },
        ],
    },
    twitter: {
        card: "summary_large_image",
        title: "Pune Property Investors",
        description:
            "Find verified residential properties, newly launched projects, and premium apartments across Pune.",
        images: [`${basePath}/images/logo.png?v=2`],
    },
    robots: {
        index: true,
        follow: true,
        googleBot: {
            index: true,
            follow: true,
            "max-video-preview": -1,
            "max-image-preview": "large",
            "max-snippet": -1,
        },
    },
};

export default function RootLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <html
            lang="en"
            data-scroll-behavior="smooth"
            suppressHydrationWarning
        >
            <head>
                <link rel="preconnect" href="https://www.googletagmanager.com" crossOrigin="anonymous" />
                <link rel="dns-prefetch" href="https://www.googletagmanager.com" />
                <link rel="preconnect" href="https://play.gumlet.io" crossOrigin="anonymous" />
                <link rel="dns-prefetch" href="https://play.gumlet.io" />
                <link rel="preconnect" href="https://video.gumlet.io" crossOrigin="anonymous" />
                <link rel="dns-prefetch" href="https://video.gumlet.io" />
                {process.env.NEXT_PUBLIC_API_URL && (
                    <link rel="preconnect" href={process.env.NEXT_PUBLIC_API_URL.replace(/\/api\/?$/, "")} crossOrigin="anonymous" />
                )}
                <link
                    rel="preload"
                    href={`${basePath}/fonts/playfair-display-latin.woff2`}
                    as="font"
                    type="font/woff2"
                    crossOrigin="anonymous"
                />
                <link
                    rel="preload"
                    href={`${basePath}/fonts/inter-latin.woff2`}
                    as="font"
                    type="font/woff2"
                    crossOrigin="anonymous"
                />
            </head>
            <body suppressHydrationWarning>
                <script
                    type="application/ld+json"
                    dangerouslySetInnerHTML={{
                        __html: JSON.stringify({
                            "@context": "https://schema.org",
                            "@type": "RealEstateAgent",
                            name: "Pune Property Investors",
                            url: siteUrl,
                            logo: `${siteUrl}${basePath}/icon-192x192.png?v=2`,
                            areaServed: "Pune, Maharashtra, India",
                            description:
                                "Verified residential properties, new launches, luxury apartments, commercial spaces, and investment plots across Pune with zero brokerage."
                        })
                    }}
                />
                <FestivalProvider>{children}</FestivalProvider>
                <CacheAndServiceWorkerBootstrap />
                <Suspense fallback={null}><RouteSeo /></Suspense>
                {gtmId && (
                    <>
                        <Script id="google-tag-init" strategy="afterInteractive">
                            {`window.dataLayer = window.dataLayer || [];
function gtag(){dataLayer.push(arguments);}
gtag('js', new Date());`}
                        </Script>
                        <Script
                            id="google-tag-manager"
                            strategy="afterInteractive"
                            src={`https://www.googletagmanager.com/gtm.js?id=${gtmId}`}
                        />
                    </>
                )}
            </body>
        </html>
    );
}
