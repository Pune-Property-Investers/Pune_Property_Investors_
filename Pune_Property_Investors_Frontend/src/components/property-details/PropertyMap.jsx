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

export default function PropertyMap({ property }) {
    if (!property) return null;

    const locationName = property.location || property.locality || property.city;
    if (!locationName) return null;
    const queryLocation = [locationName, property.city && !locationName.includes(property.city) && property.city].filter(Boolean).join(", ");
    const mapEmbedUrl = `https://maps.google.com/maps?q=${encodeURIComponent(
        queryLocation
    )}&t=&z=14&ie=UTF8&iwloc=&output=embed`;

    const directionsUrl = `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(
        queryLocation
    )}`;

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
