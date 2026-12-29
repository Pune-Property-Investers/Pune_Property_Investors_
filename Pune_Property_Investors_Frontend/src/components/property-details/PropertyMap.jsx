"use client";

import {
    MapPin,
    Navigation,
    Plane,
    Train,
    Building2,
    Hospital,
    GraduationCap,
    ShoppingBag,
    ExternalLink,
} from "lucide-react";
import "./PropertyMap.css";

function resolveGoogleMapUrls(rawMapUrl, fallbackQuery) {
    let cleaned = String(rawMapUrl || "").trim();
    if (cleaned.includes("<iframe")) {
        const srcMatch = cleaned.match(/src=["']([^"']+)["']/i);
        if (srcMatch?.[1]) cleaned = srcMatch[1].trim();
    }

    const defaultEmbed = `https://maps.google.com/maps?q=${encodeURIComponent(
        fallbackQuery
    )}&t=&z=14&ie=UTF8&iwloc=&output=embed`;
    const defaultDirections = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(
        fallbackQuery
    )}`;

    if (!cleaned) {
        return { mapEmbedUrl: defaultEmbed, directionsUrl: defaultDirections };
    }

    // Direct Google Maps embed URL
    if (/\/maps\/embed/i.test(cleaned) || /[?&]output=embed/i.test(cleaned)) {
        const coordFromEmbed = cleaned.match(/!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/) ||
            cleaned.match(/!2d(-?\d+(?:\.\d+)?)!3d(-?\d+(?:\.\d+)?)/);
        let dirUrl = defaultDirections;
        if (cleaned.match(/!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/)) {
            const m = cleaned.match(/!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/);
            dirUrl = `https://www.google.com/maps/dir/?api=1&destination=${m[1]},${m[2]}`;
        } else if (coordFromEmbed) {
            dirUrl = `https://www.google.com/maps/dir/?api=1&destination=${coordFromEmbed[2]},${coordFromEmbed[1]}`;
        }
        return { mapEmbedUrl: cleaned, directionsUrl: dirUrl };
    }

    // Extract exact pin coordinates from !3dLAT!4dLNG, @LAT,LNG, or q=LAT,LNG
    const pinMatch = cleaned.match(/!3d(-?\d+(?:\.\d+)?)!4d(-?\d+(?:\.\d+)?)/);
    const atMatch = cleaned.match(/@(-?\d+(?:\.\d+)?),(-?\d+(?:\.\d+)?)/);
    const qCoordMatch = cleaned.match(/[?&](?:q|ll)=(-?\d+(?:\.\d+)?),\s*(-?\d+(?:\.\d+)?)/);
    const coords = pinMatch
        ? `${pinMatch[1]},${pinMatch[2]}`
        : atMatch
            ? `${atMatch[1]},${atMatch[2]}`
            : qCoordMatch
                ? `${qCoordMatch[1]},${qCoordMatch[2]}`
                : "";

    if (coords) {
        return {
            mapEmbedUrl: `https://maps.google.com/maps?q=${coords}&t=&z=16&ie=UTF8&iwloc=&output=embed`,
            directionsUrl: cleaned,
        };
    }

    // Extract place name or query parameter from Google Maps URL
    const placeMatch = cleaned.match(/\/maps\/place\/([^/?#]+)/i);
    const queryParamMatch = cleaned.match(/[?&]q=([^&#]+)/i);
    const extractedQuery = placeMatch?.[1]
        ? decodeURIComponent(placeMatch[1].replace(/\+/g, " "))
        : queryParamMatch?.[1]
            ? decodeURIComponent(queryParamMatch[1].replace(/\+/g, " "))
            : fallbackQuery;

    return {
        mapEmbedUrl: `https://maps.google.com/maps?q=${encodeURIComponent(
            extractedQuery
        )}&t=&z=15&ie=UTF8&iwloc=&output=embed`,
        directionsUrl: /^https?:\/\//i.test(cleaned) ? cleaned : defaultDirections,
    };
}

export default function PropertyMap({ property }) {
    if (!property) return null;

    const rawMapUrl = String(property.googleMapUrl || property.mapUrl || "").trim();
    if (!rawMapUrl) return null;
    const locationName = property.location || property.locality || property.city || property.title || property.name || "Project Location";
    const queryLocation = [locationName, property.city && !String(locationName).includes(property.city) && property.city].filter(Boolean).join(", ");
    const { mapEmbedUrl, directionsUrl } = resolveGoogleMapUrls(rawMapUrl, queryLocation);

    return (
        <section className="property-map-section">
            <div className="property-map-section__header">
                <div>
                    <span className="property-map-section__eyebrow">
                        CONNECTIVITY & SURROUNDINGS
                    </span>
                    <h2 className="property-map-section__title">
                        Location & Neighbourhood Map
                    </h2>
                    <p className="property-map-section__desc">
                        Explore road connectivity, strategic landmarks, and transit routes around {property.title || property.name || locationName}.
                    </p>
                </div>

                <a
                    href={directionsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="property-map__directions-btn"
                >
                    <Navigation size={15} />
                    <span>Get Directions</span>
                    <ExternalLink size={13} />
                </a>
            </div>

            {/* Address Bar */}
            <div className="property-map__address-bar">
                <div className="address-bar__left">
                    <MapPin size={18} className="text-gold" />
                    <strong>{locationName}</strong>
                </div>
            </div>

            {/* Embedded Google Map Frame */}
            <div className="property-map__frame-wrapper">
                <iframe
                    title={`Google Map showing ${locationName}`}
                    src={mapEmbedUrl}
                    className="property-map__iframe"
                    loading="lazy"
                    allowFullScreen
                    referrerPolicy="no-referrer-when-downgrade"
                />
            </div>

        </section>
    );
}
