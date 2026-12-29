"use client";

import { useState, useEffect, useRef } from "react";
import {
    Play,
    ChevronRight,
    ChevronLeft,
    X,
} from "lucide-react";
import {
    SwimmingPoolIcon,
    ClubHouseIcon,
    KidsPlayIcon,
    GardenIcon,
    MultiCourtIcon,
    SeniorCitizenIcon,
    KidsPoolIcon,
    FlowerGardenIcon,
    CricketNetIcon,
    LawnMowerIcon,
    AmphitheaterIcon,
    MeditationIcon,
    SeatingAreaIcon,
    PoolDeckIcon,
    CrecheIcon,
    StarGazingIcon,
    PartyLawnIcon,
    GymnasiumIcon,
    SkyCinemaIcon,
    JoggingTrackIcon,
    CyclingTrackIcon,
    SecurityIcon,
    ElevatorIcon,
    EvChargingIcon,
    ParkingIcon,
    KitchenIcon,
    SmartLockIcon,
    VideoIntercomIcon,
    SanitaryIcon,
    AcCoolingIcon,
    WindowGlassIcon,
    PowerBackupIcon,
    BuildingIcon,
    WaterSupplyIcon,
    RoadInfraIcon,
    CompassVastuIcon,
    CheckFloorIcon,
} from "./AmenityLineIcons";
import { getPropertyCategory } from "./ProjectSpecifications";
import { extractYouTubeVideoId } from "../../lib/youtube";
import "./PropertyAmenities.css";

// Amenity Icon Mapper for Custom Items
const amenityIcons = {
    "kids pool": KidsPoolIcon,
    "pool deck": PoolDeckIcon,
    swim: SwimmingPoolIcon,
    pool: SwimmingPoolIcon,
    creche: CrecheIcon,
    play: KidsPlayIcon,
    kid: KidsPlayIcon,
    children: KidsPlayIcon,
    jog: JoggingTrackIcon,
    run: JoggingTrackIcon,
    track: JoggingTrackIcon,
    senior: SeniorCitizenIcon,
    court: MultiCourtIcon,
    squash: MultiCourtIcon,
    tennis: MultiCourtIcon,
    cricket: CricketNetIcon,
    flower: FlowerGardenIcon,
    herb: FlowerGardenIcon,
    garden: GardenIcon,
    landscape: GardenIcon,
    park: GardenIcon,
    tree: GardenIcon,
    cycle: CyclingTrackIcon,
    cycling: CyclingTrackIcon,
    meditation: MeditationIcon,
    yoga: MeditationIcon,
    zen: MeditationIcon,
    seat: SeatingAreaIcon,
    bench: SeatingAreaIcon,
    star: StarGazingIcon,
    party: PartyLawnIcon,
    lawn: LawnMowerIcon,
    amphi: AmphitheaterIcon,
    theatre: SkyCinemaIcon,
    theater: SkyCinemaIcon,
    cinema: SkyCinemaIcon,
    gym: GymnasiumIcon,
    fitness: GymnasiumIcon,
    workout: GymnasiumIcon,
    club: ClubHouseIcon,
    clubhouse: ClubHouseIcon,
    security: SecurityIcon,
    guard: SecurityIcon,
    cctv: VideoIntercomIcon,
    lift: ElevatorIcon,
    elevator: ElevatorIcon,
    parking: ParkingIcon,
    ev: EvChargingIcon,
    charger: EvChargingIcon,
    charging: EvChargingIcon,
    car: ParkingIcon,
    power: PowerBackupIcon,
    backup: PowerBackupIcon,
    electricity: PowerBackupIcon,
    water: WaterSupplyIcon,
    road: RoadInfraIcon,
    kitchen: KitchenIcon,
    lock: SmartLockIcon,
    ac: AcCoolingIcon,
    office: BuildingIcon,
    hvac: AcCoolingIcon,
    bms: SecurityIcon,
};

function BulletDotIcon({ size = 24, className = "" }) {
    return (
        <svg
            width={size}
            height={size}
            viewBox="0 0 24 24"
            fill="none"
            className={className}
            aria-hidden="true"
        >
            <circle cx="12" cy="12" r="4" fill="currentColor" />
        </svg>
    );
}

function getAmenityIcon(amenity) {
    const text = String(amenity).toLowerCase();
    const match = Object.keys(amenityIcons).find((key) => text.includes(key));
    return match ? amenityIcons[match] : BulletDotIcon;
}

export default function PropertyAmenities({
    amenities = [],
    showHeader = true,
    property = null,
    onEnquire = null,
}) {
    const [isModalOpen, setIsModalOpen] = useState(false);
    const [activeSlideIndex, setActiveSlideIndex] = useState(0);
    const [isHovered, setIsHovered] = useState(false);

    const sectionTitles = { outdoor: "External Amenities", internal: "Internal Amenities" };
    const entries = (Array.isArray(amenities) ? amenities : []).map(item => ({
        name: typeof item === "string" ? item : item?.name ?? item?.title,
        image: item?.image ?? item?.imageUrl,
    })).filter(item => typeof item.name === "string" && item.name.trim());
    const rawAmenities = entries.map(item => item.name);
    const customInternal = [];
    const customOutdoor = [];

    rawAmenities.forEach((item) => {
        const lower = item.toLowerCase();
        if (
            lower.includes("kitchen") ||
            lower.includes("marble") ||
            lower.includes("tile") ||
            lower.includes("door") ||
            lower.includes("fitting") ||
            /\bac\b/i.test(lower) ||
            lower.includes("wiring") ||
            lower.includes("bath") ||
            lower.includes("shell") ||
            lower.includes("hvac") ||
            lower.includes("elevator") ||
            lower.includes("lift")
        ) {
            customInternal.push({ name: item, icon: getAmenityIcon(item) });
        } else {
            customOutdoor.push({ name: item, icon: getAmenityIcon(item) });
        }
    });

    const withIconsFirst = (list) => [
        ...list.filter((item) => item.icon !== BulletDotIcon),
        ...list.filter((item) => item.icon === BulletDotIcon),
    ];

    const internalList = withIconsFirst(customInternal);
    const outdoorList = withIconsFirst(customOutdoor);
    const allList = withIconsFirst([...outdoorList, ...internalList]);

    // Carousel slides list
    const slides = entries.filter(item => item.image);

    // Auto-advance slides every 5s when not hovered
    useEffect(() => {
        if (isHovered || slides.length < 2) return;
        const timer = setInterval(() => {
            setActiveSlideIndex((prev) => (prev + 1) % slides.length);
        }, 5000);
        return () => clearInterval(timer);
    }, [isHovered, slides.length]);

    const activeSlide = slides[activeSlideIndex] || slides[0];

    const prevSlide = () => {
        setActiveSlideIndex((prev) => (prev === 0 ? slides.length - 1 : prev - 1));
    };

    const nextSlide = () => {
        setActiveSlideIndex((prev) => (prev + 1) % slides.length);
    };

    // Quick highlight amenities (4-item grid below hero photo matching the reference)
    const quickItems = allList.slice(0, 4).map(item => ({
        ...item,
        slideIndex: slides.findIndex(slide => slide.name === item.name),
    }));

    // Interactive flip: clicking on quick item switches the hero photo to that amenity
    const handleQuickSelect = (item) => {
        if (item.slideIndex !== -1) {
            setActiveSlideIndex(item.slideIndex);
        } else setIsModalOpen(true);
    };

    // Video Tour ID
    const videoId = extractYouTubeVideoId(property?.videoUrl || property?.youtubeUrl || "");

    // Body scroll lock & Escape key handling when modal is open
    useEffect(() => {
        if (isModalOpen) {
            const prevOverflow = document.body.style.overflow;
            document.body.style.overflow = "hidden";

            const handleKeyDown = (e) => {
                if (e.key === "Escape") {
                    setIsModalOpen(false);
                }
            };
            window.addEventListener("keydown", handleKeyDown);

            return () => {
                document.body.style.overflow = prevOverflow;
                window.removeEventListener("keydown", handleKeyDown);
            };
        }
    }, [isModalOpen]);
    if (!allList.length) return null;
    return (
        <section className="property-amenities">
            {/* 1. Header with Video Tour Badge */}
            <div className="property-amenities__card-header">
                <div className="property-amenities__header-text">
                    <h3 className="property-amenities__title">Amenities</h3>
                </div>

                {videoId ? (
                    <a
                        href="#video-tour"
                        className="property-amenities__video-badge"
                        title="Watch Property Video Tour"
                    >
                        <img
                            src={`https://img.youtube.com/vi/${videoId}/hqdefault.jpg`}
                            alt="Video Tour"
                            className="property-amenities__video-badge-thumb"
                        />
                        <span className="property-amenities__video-badge-play">
                            <Play size={11} fill="#ffffff" color="#ffffff" />
                        </span>
                    </a>
                ) : (
                    <div className="property-amenities__count-pill">
                    <span>{allList.length} Amenities</span>
                    </div>
                )}
            </div>

            {/* 2. Hero Featured Photo Card with Overlapping Name & Pagination Dots */}
            {activeSlide && <div
                className="property-amenities__hero-card"
                onMouseEnter={() => setIsHovered(true)}
                onMouseLeave={() => setIsHovered(false)}
            >
                <div className="property-amenities__hero-media">
                    <img
                        src={activeSlide.image}
                        alt={activeSlide.name}
                        className="property-amenities__hero-image"
                        loading="lazy"
                    />

                    {/* Left & Right Subtle Navigation Arrows on Hover */}
                    <button
                        type="button"
                        className="property-amenities__hero-nav property-amenities__hero-nav--prev"
                        onClick={(e) => {
                            e.stopPropagation();
                            prevSlide();
                        }}
                        aria-label="Previous amenity photo"
                    >
                        <ChevronLeft size={16} />
                    </button>
                    <button
                        type="button"
                        className="property-amenities__hero-nav property-amenities__hero-nav--next"
                        onClick={(e) => {
                            e.stopPropagation();
                            nextSlide();
                        }}
                        aria-label="Next amenity photo"
                    >
                        <ChevronRight size={16} />
                    </button>

                    {/* Gradient Overlay with Overlapping Name at Bottom Left */}
                    <div className="property-amenities__hero-overlay">
                        <div className="property-amenities__hero-bottom">
                            <h4 className="property-amenities__hero-name">
                                {activeSlide.name}
                            </h4>

                            {/* Centered Pagination Dots */}
                            <div className="property-amenities__hero-dots">
                                {slides.map((_, dotIdx) => (
                                    <button
                                        key={dotIdx}
                                        type="button"
                                        className={`property-amenities__hero-dot ${
                                            dotIdx === activeSlideIndex ? "active" : ""
                                        }`}
                                        onClick={(e) => {
                                            e.stopPropagation();
                                            setActiveSlideIndex(dotIdx);
                                        }}
                                        aria-label={`Amenity photo ${dotIdx + 1}`}
                                    />
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            </div>}

            {/* 3. Quick 4 Amenity Highlights (Interactive Switcher) */}
            <div className="property-amenities__quick-grid">
                {quickItems.map((item, idx) => {
                    const Icon = item.icon;
                    const isSelected = activeSlide?.name === item.name;
                    return (
                        <div
                            key={idx}
                            className={`property-amenities__quick-item ${isSelected ? "selected" : ""}`}
                            onClick={() => handleQuickSelect(item)}
                            role="button"
                            tabIndex={0}
                            title={`Click to view ${item.name} photo`}
                        >
                            <span className="property-amenities__quick-icon">
                                <Icon size={24} />
                            </span>
                            <span className="property-amenities__quick-name">
                                {item.name}
                            </span>
                        </div>
                    );
                })}
            </div>

            {/* 4. Action Button (View All Amenities) */}
            <div className="property-amenities__action-buttons">
                {/* Luxury Outlined Pill: View all X amenities */}
                <button
                    type="button"
                    className="property-amenities__view-all-pill"
                    onClick={() => setIsModalOpen(true)}
                >
                    <span>View all {allList.length} amenities</span>
                    <ChevronRight size={16} className="property-amenities__btn-arrow" />
                </button>
            </div>

            {/* ================================================================= */}
            {/* AMENITIES MODAL POPUP (Matching Housiey reference & PPI Luxury)  */}
            {/* ================================================================= */}
            {isModalOpen && (
                <div
                    className="amenities-modal-backdrop"
                    onClick={() => setIsModalOpen(false)}
                    aria-modal="true"
                    role="dialog"
                >
                    <div
                        className="amenities-modal"
                        onClick={(e) => e.stopPropagation()}
                    >
                        {/* Modal Header */}
                        <div className="amenities-modal__header">
                            <div className="amenities-modal__title-group">
                                <h2>Amenities</h2>
                                <span className="amenities-modal__badge">{allList.length} Amenities</span>
                            </div>
                            <button
                                type="button"
                                className="amenities-modal__close-btn"
                                onClick={() => setIsModalOpen(false)}
                                aria-label="Close amenities modal"
                            >
                                <X size={18} />
                            </button>
                        </div>

                        {/* Modal Body with 2-Column Sections */}
                        <div className="amenities-modal__body">
                            {/* 1. External / Outdoor Amenities */}
                            {outdoorList.length > 0 && (
                                <div className="amenities-modal__section">
                                    <h3 className="amenities-modal__section-title">
                                        {sectionTitles.outdoor}
                                    </h3>
                                    <div className="amenities-modal__grid-2col">
                                        {outdoorList.map((item, idx) => {
                                            const Icon = item.icon;
                                            return (
                                                <div
                                                    className="amenities-modal__item"
                                                    key={`outdoor-${idx}`}
                                                >
                                                    <span className="amenities-modal__item-icon">
                                                        <Icon size={24} />
                                                    </span>
                                                    <span className="amenities-modal__item-name">
                                                        {item.name}
                                                    </span>
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>
                            )}

                            {/* 2. Internal Amenities */}
                            {internalList.length > 0 && (
                                <div className="amenities-modal__section">
                                    <h3 className="amenities-modal__section-title">
                                        {sectionTitles.internal}
                                    </h3>
                                    <div className="amenities-modal__grid-2col">
                                        {internalList.map((item, idx) => {
                                            const Icon = item.icon;
                                            return (
                                                <div
                                                    className="amenities-modal__item"
                                                    key={`internal-${idx}`}
                                                >
                                                    <span className="amenities-modal__item-icon amenities-modal__item-icon--internal">
                                                        <Icon size={24} />
                                                    </span>
                                                    <span className="amenities-modal__item-name">
                                                        {item.name}
                                                    </span>
                                                </div>
                                            );
                                        })}
                                    </div>
                                </div>
                            )}
                        </div>
                    </div>
                </div>
            )}
        </section>
    );
}
