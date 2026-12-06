import type { Metadata, Viewport } from "next";
import "./globals.css";

const basePath = process.env.NEXT_PUBLIC_BASE_PATH || "";
const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://puneproperty.ppiinfra.com").replace(/\/+$/, "");

export const viewport: Viewport = {
    width: "device-width",
    initialScale: 1,
    themeColor: "#0c1017",
};

export const metadata: Metadata = {
    metadataBase: new URL(siteUrl),
    title: {
        default: "Pune Property Investors | Verified Properties & Real Estate in Pune",
        template: "%s | Pune Property Investors",
    },
    description:
        "Discover residential properties, new launches, luxury apartments, and investment opportunities in Kharadi, Baner, Wakad, Hinjewadi, and across Pune.",
    keywords: [
        "Pune Real Estate",
        "Properties in Pune",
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
            { url: `${basePath}/logo/logo.png`, type: "image/png" },
        ],
        shortcut: `${basePath}/logo/logo.png`,
        apple: `${basePath}/logo/logo.png`,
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
                url: `${basePath}/images/logo.png`,
                width: 800,
                height: 800,
                alt: "Pune Property Investors Logo",
            },
        ],
    },
    twitter: {
        card: "summary_large_image",
        title: "Pune Property Investors",
        description:
            "Find verified residential properties, newly launched projects, and premium apartments across Pune.",
        images: [`${basePath}/images/logo.png`],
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
                <link rel="preconnect" href="https://play.gumlet.io" crossOrigin="anonymous" />
                <link rel="dns-prefetch" href="https://play.gumlet.io" />
                <link rel="preconnect" href="https://video.gumlet.io" crossOrigin="anonymous" />
                <link rel="dns-prefetch" href="https://video.gumlet.io" />
                <link rel="preconnect" href="https://api.ppiinfra.com" crossOrigin="anonymous" />
                <link rel="dns-prefetch" href="https://api.ppiinfra.com" />
                <link
                    rel="preload"
                    as="image"
                    type="image/webp"
                    href={`${basePath}/images/hero-mobile-poster-480.webp`}
                    imageSrcSet={`${basePath}/images/hero-mobile-poster-480.webp 480w, ${basePath}/images/hero-mobile-poster.webp 768w`}
                    imageSizes="100vw"
                    media="(max-width: 768px)"
                    fetchPriority="high"
                />
                <link
                    rel="preload"
                    as="image"
                    type="image/webp"
                    href={`${basePath}/images/hero-poster-1280.webp`}
                    imageSrcSet={`${basePath}/images/hero-poster-768.webp 768w, ${basePath}/images/hero-poster-1280.webp 1280w, ${basePath}/images/hero-poster-1920.webp 1920w`}
                    imageSizes="100vw"
                    media="(min-width: 769px)"
                    fetchPriority="high"
                />
                <link
                    rel="preload"
                    href={`${basePath}/fonts/playfair-display-latin.woff2`}
                    as="font"
                    type="font/woff2"
                    crossOrigin="anonymous"
                />
                <link rel="icon" type="image/png" href={`${basePath}/logo/logo.png`} />
                <link rel="shortcut icon" href={`${basePath}/logo/logo.png`} />
                <link rel="apple-touch-icon" href={`${basePath}/logo/logo.png`} />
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
                            areaServed: "Pune, Maharashtra, India",
                            description:
                                "Verified residential properties, new launches, luxury apartments, commercial spaces, and investment plots across Pune with zero brokerage."
                        })
                    }}
                />
                {children}
            </body>
        </html>
    );
}
