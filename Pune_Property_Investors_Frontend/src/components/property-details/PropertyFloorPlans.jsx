"use client";

import { useState, useRef, useMemo, useEffect } from "react";
import {
    Eye,
    Compass,
    X,
    CheckCircle2,
    Sparkles,
    Ruler,
    Lock,
    AlertCircle
} from "lucide-react";
import { FaWhatsapp } from "react-icons/fa";
import { floorPlanService } from "../../services/floorPlan.service";
import "./PropertyFloorPlans.css";

import { areaText } from "../../lib/propertyDisplay";

export function getFloorPlansData(property) {
    if (!Array.isArray(property?.floorPlans)) return [];
    return property.floorPlans.filter(plan => plan && typeof plan === "object").map(plan => ({
        ...plan,
        bhk: plan.bhk ?? plan.bhkCategory ?? "",
        name: plan.name ?? plan.label ?? "",
        image: plan.image ?? plan.imageUrl ?? "",
        carpetArea: plan.carpetArea ?? plan.area,
        rooms: Array.isArray(plan.rooms) ? plan.rooms : [],
    }));
}

const API_ORIGIN = (process.env.NEXT_PUBLIC_API_URL || "").replace(/\/api\/?$/, "");

function normalizeFloorPlanImg(rawUrl) {
    if (!rawUrl || typeof rawUrl !== "string") return "";
    const trimmed = rawUrl.trim();
    if (!trimmed) return "";
    if (trimmed.startsWith("/media/") || trimmed.startsWith("/uploads/")) {
        return `${API_ORIGIN}${trimmed}`;
    }
    return trimmed;
}

function FloorPlanImage({ plan }) {
    const customImg = normalizeFloorPlanImg(plan?.image || plan?.imageUrl || "");
    if (customImg) {
        return (
            <img
                src={customImg}
                alt={plan?.name || plan?.label || "Floor Plan"}
                className="blueprint-canvas-svg"
                style={{ width: "100%", height: "100%", objectFit: "contain", background: "#fbf9f5", borderRadius: 4 }}
                loading="lazy"
            />
        );
    }
    return null;
}

export default function PropertyFloorPlans({ property, onEnquire, selectedBhk = null, onSelectBhk }) {

    const floorPlans = useMemo(() => getFloorPlansData(property), [property]);
    const [activeFilter, setActiveFilter] = useState(selectedBhk || "All");

    useEffect(() => {
        setActiveFilter(selectedBhk || "All");
    }, [selectedBhk]);
    const [selectedModalPlan, setSelectedModalPlan] = useState(null);
    const [whatsappModalPlan, setWhatsappModalPlan] = useState(null);
    const [leadModalIntent, setLeadModalIntent] = useState("preview"); // 'preview' | 'whatsapp'
    const [targetPreviewPlan, setTargetPreviewPlan] = useState(null);
    const [isUserUnlocked, setIsUserUnlocked] = useState(false);
    const [unitMeasure, setUnitMeasure] = useState("sq.ft"); // 'sq.ft' or 'sq.m'

    // Form State
    const [waFormData, setWaFormData] = useState({
        name: "",
        phone: "",
        email: "",
        message: ""
    });
    const [formError, setFormError] = useState("");
    const [waSubmitting, setWaSubmitting] = useState(false);
    const [waSuccess, setWaSuccess] = useState(false);

    const trackRef = useRef(null);

    // Check if user has already unlocked/submitted details on this browser
    useEffect(() => {
        try {
            if (typeof window !== "undefined") {
                const storedUnlocked = localStorage.getItem("ppi_floor_plan_unlocked");
                const storedName = localStorage.getItem("ppi_user_name") || "";
                const storedPhone = localStorage.getItem("ppi_user_phone") || "";

                if (storedUnlocked === "true") {
                    setIsUserUnlocked(true);
                }
                if (storedName || storedPhone) {
                    setWaFormData((prev) => ({
                        ...prev,
                        name: prev.name || storedName,
                        phone: prev.phone || storedPhone
                    }));
                }
            }
        } catch (_) { }
    }, []);

    // Compute unique BHK categories for filter buttons
    const availableFilters = useMemo(() => {
        const categories = Array.from(new Set(floorPlans.map((p) => p.bhkCategory || p.bhk))).filter(Boolean);
        return ["All", ...categories];
    }, [floorPlans]);

    // Filtered plans list
    const filteredPlans = useMemo(() => {
        if (!activeFilter || activeFilter === "All" || !availableFilters.includes(activeFilter)) return floorPlans;
        return floorPlans.filter((p) => p.bhkCategory === activeFilter || p.bhk === activeFilter);
    }, [floorPlans, activeFilter, availableFilters]);

    const propertyTitle = property.title ?? property.name ?? "";

    // Tower details configuration and floor plan amenities (sorted Tower 1 to last)
    const towerDetails = useMemo(() => {
        const sortTowersAsc = (list) =>
            [...list].sort((a, b) => {
                const numA = Number(String(a?.name || a?.id || "").match(/\d+/)?.[0]);
                const numB = Number(String(b?.name || b?.id || "").match(/\d+/)?.[0]);
                if (!Number.isNaN(numA) && !Number.isNaN(numB) && numA !== numB) {
                    return numA - numB;
                }
                return String(a?.name || "").localeCompare(String(b?.name || ""), undefined, { numeric: true });
            });

        if (Array.isArray(property.towersList) && property.towersList.length > 0) {
            return sortTowersAsc(property.towersList.filter(Boolean));
        }

        return [];
    }, [property]);

    const formatPlanArea = value => {
        const raw = String(value ?? "").trim();
        if (!raw) return "—";
        const numeric = Number(raw.replace(/,/g, ""));
        if (unitMeasure === "sq.m" && Number.isFinite(numeric)) {
            return areaText(Math.round(numeric * 0.092903), unitMeasure);
        }
        return areaText(raw);
    };

    // Open lead modal with intent
    const openLeadModal = (plan, intent = "whatsapp") => {
        setFormError("");
        setLeadModalIntent(intent);
        setWhatsappModalPlan(plan);
        if (intent === "preview") {
            setTargetPreviewPlan(plan);
        }
    };

    // Triggered when user wants to see clear blueprint preview
    const handlePreviewClick = (plan) => {
        if (isUserUnlocked) {
            setSelectedModalPlan(plan);
        } else {
            openLeadModal(plan, "preview");
        }
    };

    // Handle Submission: Validates mandatory Name and Number, stores in MySQL and opens WhatsApp
    const handleWhatsappSubmit = async (e) => {
        e.preventDefault();
        setFormError("");

        const nameTrimmed = waFormData.name.trim();
        const phoneDigits = waFormData.phone.replace(/\D/g, "");

        // MANDATORY VALIDATION: Name and Number are strictly required
        if (!nameTrimmed || nameTrimmed.length < 2) {
            setFormError("Full Name is mandatory to view floor plan preview.");
            return;
        }
        if (!phoneDigits || phoneDigits.length < 10) {
            setFormError("Valid 10-digit Mobile / WhatsApp Number is mandatory.");
            return;
        }

        setWaSubmitting(true);
        try {
            // 1. Store in Database (floor_plan_enquiries & enquiries tables)
            await floorPlanService.submitEnquiry({
                name: nameTrimmed,
                phone: phoneDigits,
                email: waFormData.email?.trim() || "",
                propertyId: String(property.id || ""),
                propertyTitle,
                planId: whatsappModalPlan?.id || "",
                planName: whatsappModalPlan?.name || "",
                bhk: whatsappModalPlan?.bhk || "",
                carpetArea: formatPlanArea(whatsappModalPlan?.carpetArea),
                price: whatsappModalPlan?.price ?? "",
                message: waFormData.message.trim() || (leadModalIntent === "preview"
                    ? `User requested high-resolution architectural layout preview for ${whatsappModalPlan?.name}.`
                    : `Requested floor plan layout and price sheet for ${whatsappModalPlan?.name}.`),
                channel: leadModalIntent === "preview" ? "Preview Unlock" : "WhatsApp"
            });

            // 2. Mark user as unlocked
            setIsUserUnlocked(true);
            try {
                if (typeof window !== "undefined") {
                    localStorage.setItem("ppi_floor_plan_unlocked", "true");
                    localStorage.setItem("ppi_user_name", nameTrimmed);
                    localStorage.setItem("ppi_user_phone", phoneDigits);
                }
            } catch (_) { }

            // Detailed Room Dimensions Report for WhatsApp
            const roomReport = Array.isArray(whatsappModalPlan?.rooms) && whatsappModalPlan.rooms.length > 0
                ? whatsappModalPlan.rooms.map((rm) => `  ▫️ ${rm.name}: ${rm.size}`).join("\n")
                : null;

            // 3. Format prefilled WhatsApp Message with Detailed Report
            const lines = [
                `Hello Pune Property Investors, I am interested in the floor plan for *${propertyTitle}*.`,
                ``,
                `📐 *Unit Configuration & Dimensions:*`,
                `• Plan: ${whatsappModalPlan?.name} (${whatsappModalPlan?.bhk})`,
                "• Carpet Area: " + formatPlanArea(whatsappModalPlan.carpetArea),
                whatsappModalPlan.superArea != null && "• Super Built-up: " + formatPlanArea(whatsappModalPlan.superArea),
                whatsappModalPlan.price != null && "• Indicative Price: " + whatsappModalPlan.price,
                roomReport ? `\n📋 *Room Dimensions Report:*\n${roomReport}` : null,
                ``,
                `👤 *Client Details:*`,
                `• Name: ${nameTrimmed}`,
                `• Mobile: ${phoneDigits}`,
                waFormData.email ? `• Email: ${waFormData.email.trim()}` : null,
                waFormData.message ? `• Note: ${waFormData.message.trim()}` : null,
                ``,
                leadModalIntent === "preview"
                    ? `I have requested the high-resolution architectural layout. Please share the floor plan PDF and latest cost sheet.`
                    : `Please share the detailed floor plan PDF and latest cost sheet.`
            ].filter(Boolean);

            const whatsappUrl = `https://wa.me/917398174444?text=${encodeURIComponent(lines.join("\n"))}`;
            window.open(whatsappUrl, "_blank", "noopener,noreferrer");

            setWaSuccess(true);
            const nextPlanToPreview = targetPreviewPlan || (leadModalIntent === "preview" ? whatsappModalPlan : null);

            setTimeout(() => {
                setWaSuccess(false);
                setWhatsappModalPlan(null);
                // If the user requested to see the preview, seamlessly show the full blueprint now!
                if (nextPlanToPreview) {
                    setSelectedModalPlan(nextPlanToPreview);
                    setTargetPreviewPlan(null);
                }
            }, 1400);
        } catch (err) {
            console.error("Floor plan enquiry submission error:", err);
            setFormError("Unable to submit the enquiry. Please try again.");
        } finally {
            setWaSubmitting(false);
        }
    };
    if (!floorPlans.length && !towerDetails.length) return null;
    return (
        <section className="property-floor-plans" id="floor-plans">
            {floorPlans.length > 0 && <>
            <div className="property-floor-plans__header">
                <div>
                    <span className="property-floor-plans__eyebrow">
                        ARCHITECTURAL SCHEMATICS & MASTER LAYOUTS
                    </span>
                    <h2 className="property-floor-plans__title">
                        Floor Plans & Unit Configurations
                    </h2>
                </div>
            </div>

            {/* Filter Pills Bar */}
            <div className="floor-plans__controls-bar">
                {/* 1 BHK, 2 BHK, 3 BHK Filter Tabs */}
                <div className="floor-plans__filter-tabs">
                    {availableFilters.map((f) => {
                        const count = f === "All"
                            ? floorPlans.length
                            : floorPlans.filter((p) => p.bhkCategory === f || p.bhk === f).length;

                        return (
                            <button
                                key={f}
                                type="button"
                                className={`floor-plans__filter-btn ${activeFilter === f ? "floor-plans__filter-btn--active" : ""}`}
                                onClick={() => {
                                    setActiveFilter(f);
                                    if (typeof onSelectBhk === "function") {
                                        onSelectBhk(f === "All" ? null : f);
                                    }
                                }}
                            >
                                <span className="filter-btn__label">{f}</span>
                                <span className="filter-btn__count">{count}</span>
                            </button>
                        );
                    })}
                </div>
            </div>

            {/* HORIZONTAL MANUAL SCROLL TRACK */}
            <div
                className="floor-plans__horizontal-track"
                ref={trackRef}
                tabIndex={0}
                role="region"
                aria-label="Horizontally scrollable floor plan cards"
            >
                {filteredPlans.map((plan, idx) => (
                    <article key={plan.id || idx} className="floor-plan-card">
                        {/* 1. Card Top Header */}
                        <div className="floor-plan-card__top">
                            <div className="floor-plan-card__tags">
                                <span className="plan-badge plan-badge--bhk">{plan.bhk}</span>
                                {plan.tag && (
                                    <span className="plan-badge plan-badge--highlight">
                                        <Sparkles size={11} /> {plan.tag}
                                    </span>
                                )}
                            </div>
                            <div className="floor-plan-card__facing">
                                <Compass size={12} />
                                <span>{plan.facing}</span>
                            </div>
                        </div>

                        {/* Title & Configuration */}
                        <div className="floor-plan-card__title-row">
                            <h3 className="floor-plan-card__title">{plan.name}</h3>
                            <span className="floor-plan-card__config">{plan.config}</span>
                        </div>

                        {/* 2. Blueprint Preview Viewport (Clearly visible floor plan layout) */}
                            {plan.image && <div
                            className="floor-plan-card__preview-viewport"
                            onClick={() => handlePreviewClick(plan)}
                            title={isUserUnlocked ? "Click to view full high-resolution blueprint" : "Enter details to unlock full blueprint layout"}
                        >
                            {/* Blueprint Canvas (Clear visibility with subtle blur) */}
                            <div className="floor-plan-card__blueprint-canvas">
                                <FloorPlanImage plan={plan} />
                            </div>

                            {/* Small Corner Badge indicating interactive preview */}
                            <div className="floor-plan-card__preview-chip">
                                {isUserUnlocked ? <Eye size={12} /> : <Lock size={11} />}
                                <span>{isUserUnlocked ? "Preview" : "Unlock Details"}</span>
                            </div>
                            </div>}

                        {/* 3. Area Details (Placed below floor plan image) */}
                        <div className="floor-plan-card__area-info">
                            <div className="area-info__primary">
                                <Ruler size={13} className="area-info__icon" />
                                <span className="area-info__carpet">
                                    <strong>{formatPlanArea(plan.carpetArea)}</strong> Carpet
                                </span>
                            </div>
                            {plan.superArea && (
                                <span className="area-info__super">
                                    Super: {formatPlanArea(plan.superArea)}
                                </span>
                            )}
                        </div>

                        {/* Bottom Row: Price & WhatsApp Icon Button ONLY */}
                        <div className="floor-plan-card__bottom">
                            <div className="floor-plan-card__price-box">
                                <span className="price-box__label">{plan.priceLabel || "Starting from"}</span>
                                <span className="price-box__amount">{plan.price}</span>
                            </div>

                            <div className="floor-plan-card__actions">
                                {/* Only WhatsApp Icon Button (No phone icon, no outer border) */}
                                <button
                                    type="button"
                                    className="floor-plan-card__whatsapp-icon-btn"
                                    aria-label={`Get ${plan.name} floor plan on WhatsApp`}
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        openLeadModal(plan, "whatsapp");
                                    }}
                                    title="Get Floor Plan on WhatsApp"
                                >
                                    <FaWhatsapp size={22} />
                                </button>
                            </div>
                        </div>
                    </article>
                ))}
            </div>

            {/* Manual Swipe & Scroll Hint for Mobile Users */}
            <div className="floor-plans__swipe-hint">
                <span>← Swipe horizontally to explore all floor plans →</span>
            </div>
            </>}
            {/* Tower Details Sub-section */}
            {towerDetails.length > 0 && <div className="property-floor-plans__towers-section">
                <div className="floor-plans__tower-header">
                    <h3 className="floor-plans__tower-heading">Tower details</h3>
                    <span className="floor-plans__tower-count">{towerDetails.length} Towers</span>
                </div>

                <div className="floor-plans__towers-track">
                    {towerDetails.map((tower) => (
                        <div key={tower.id} className="floor-plans__tower-card">
                            <div className="tower-card__top">
                                <h4 className="tower-card__name">{tower.name}</h4>
                                <p className="tower-card__config">{tower.config}</p>
                            </div>

                            <div className="tower-card__divider" />

                            <div className="tower-card__bottom">
                                <p className="tower-card__completion" title={tower.completion}>{tower.completion}</p>
                                <p className="tower-card__floors">{tower.floors}</p>
                                {(tower.reraNumber || tower.reraId) && (
                                    <p
                                        className="tower-card__rera"
                                        style={{
                                            fontSize: "0.72rem",
                                            color: "#92400e",
                                            fontWeight: 600,
                                            marginTop: 4,
                                        }}
                                    >
                                        RERA: {tower.reraNumber || tower.reraId}
                                    </p>
                                )}
                            </div>
                        </div>
                    ))}
                </div>
            </div>}

            {/* MANDATORY LEAD MODAL: Required to preview layout or connect on WhatsApp */}
            {whatsappModalPlan && (
                <div
                    className="floor-plans__modal-backdrop"
                    onClick={() => !waSubmitting && setWhatsappModalPlan(null)}
                >
                    <div
                        className="floor-plans__modal floor-plans__wa-modal"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className={`modal__header ${leadModalIntent === "preview" ? "modal__header--preview" : "modal__header--wa"}`}>
                            <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                                <div className={`wa-modal__icon-wrap ${leadModalIntent === "preview" ? "wa-modal__icon-wrap--gold" : ""}`}>
                                    {leadModalIntent === "preview" ? <Lock size={20} /> : <FaWhatsapp size={22} />}
                                </div>
                                <div>
                                    <span className="modal__eyebrow" style={{ color: leadModalIntent === "preview" ? "#E8D5A3" : "#dcfce7" }}>
                                        {leadModalIntent === "preview" ? "DETAILS REQUIRED FOR PREVIEW" : "INSTANT WHATSAPP DELIVERY"}
                                    </span>
                                    <h3 className="modal__title" style={{ fontSize: "17.5px" }}>
                                        {leadModalIntent === "preview" ? "Unlock Floor Plan" : "Get Floor Plan & Cost Sheet"}
                                    </h3>
                                </div>
                            </div>
                            <button
                                type="button"
                                className="modal__close-btn"
                                onClick={() => {
                                    setWhatsappModalPlan(null);
                                    setTargetPreviewPlan(null);
                                }}
                                disabled={waSubmitting}
                                aria-label="Close"
                            >
                                <X size={20} />
                            </button>
                        </div>

                        {waSuccess ? (
                            <div className="wa-modal__success-view">
                                <CheckCircle2 size={44} color="#16a34a" />
                                <h4>{leadModalIntent === "preview" ? "Details Verified!" : "Enquiry Saved & WhatsApp Opened!"}</h4>
                                <p>
                                    {leadModalIntent === "preview"
                                        ? "Unlocking full high-resolution architectural blueprint layout now..."
                                        : "Our property advisor is connecting with you on WhatsApp right now with the floor plan PDF."}
                                </p>
                            </div>
                        ) : (
                            <form onSubmit={handleWhatsappSubmit} className="wa-modal__form">
                                {/* Selected Plan Snapshot */}
                                <div className="wa-modal__plan-summary">
                                    <div className="plan-summary__left">
                                        <span className="plan-summary__bhk">{whatsappModalPlan.bhk}</span>
                                        <div>
                                            <strong className="plan-summary__name">{whatsappModalPlan.name}</strong>
                                            <span className="plan-summary__area">
                                                {formatPlanArea(whatsappModalPlan.carpetArea)} Carpet Area
                                            </span>
                                        </div>
                                    </div>
                                    <span className="plan-summary__price">{whatsappModalPlan.price}</span>
                                </div>

                                {leadModalIntent === "preview" && (
                                    <div className="wa-modal__intent-banner">
                                        <Lock size={14} className="intent-banner__icon" />
                                        <span>Please provide your Name & Mobile number to view the unblurred floor plan blueprint and room dimensions.</span>
                                    </div>
                                )}

                                {formError && (
                                    <div className="wa-modal__error-box" role="alert">
                                        <AlertCircle size={15} />
                                        <span>{formError}</span>
                                    </div>
                                )}

                                <div className="wa-modal__field">
                                    <label htmlFor="wa-client-name" className="wa-modal__label">
                                        Full Name <span className="field__required-star">* Mandatory</span>
                                    </label>
                                    <input
                                        id="wa-client-name"
                                        type="text"
                                        className="wa-modal__input"
                                        placeholder="Enter your full name (e.g. Rahul Sharma)"
                                        value={waFormData.name}
                                        onChange={(e) => {
                                            setFormError("");
                                            setWaFormData({ ...waFormData, name: e.target.value });
                                        }}
                                        required
                                        autoFocus
                                    />
                                </div>

                                <div className="wa-modal__field">
                                    <label htmlFor="wa-client-phone" className="wa-modal__label">
                                        Mobile / WhatsApp Number <span className="field__required-star">* Mandatory</span>
                                    </label>
                                    <input
                                        id="wa-client-phone"
                                        type="tel"
                                        className="wa-modal__input"
                                        placeholder="10-digit mobile number (e.g. 9888800000)"
                                        value={waFormData.phone}
                                        onChange={(e) => {
                                            setFormError("");
                                            setWaFormData({ ...waFormData, phone: e.target.value });
                                        }}
                                        required
                                    />
                                </div>

                                <div className="wa-modal__field">
                                    <label htmlFor="wa-client-msg" className="wa-modal__label">
                                        Note / Requirement (Optional)
                                    </label>
                                    <textarea
                                        id="wa-client-msg"
                                        className="wa-modal__textarea"
                                        rows={2}
                                        placeholder="e.g. Interested in floor rise, Vastu orientation, and payment schedule."
                                        value={waFormData.message}
                                        onChange={(e) => setWaFormData({ ...waFormData, message: e.target.value })}
                                    />
                                </div>

                                <p className="wa-modal__privacy">
                                    <Lock size={11} style={{ display: "inline-block", marginRight: 4, verticalAlign: "-1px" }} />
                                    Your details are stored securely and our advisors will share the PDF layout on WhatsApp.
                                </p>

                                <button
                                    type="submit"
                                    className="wa-modal__submit-btn"
                                    disabled={waSubmitting}
                                >
                                    {leadModalIntent === "preview" ? (
                                        <>
                                            <Lock size={17} />
                                            <span>{waSubmitting ? "Verifying & Unlocking..." : "Submit Details & View Floor Plan"}</span>
                                        </>
                                    ) : (
                                        <>
                                            <FaWhatsapp size={19} />
                                            <span>{waSubmitting ? "Saving & Opening WhatsApp..." : "Send on WhatsApp & Get Plan"}</span>
                                        </>
                                    )}
                                </button>
                            </form>
                        )}
                    </div>
                </div>
            )}

            {/* FULLSCREEN UNBLURRED HIGH-RESOLUTION PREVIEW MODAL */}
            {selectedModalPlan && (
                <div
                    className="floor-plans__modal-backdrop"
                    onClick={() => setSelectedModalPlan(null)}
                >
                    <div
                        className="floor-plans__modal"
                        onClick={(e) => e.stopPropagation()}
                    >
                        <div className="modal__header">
                            <div>
                                <span className="modal__eyebrow">{selectedModalPlan.config}</span>
                                <h3 className="modal__title">
                                    {selectedModalPlan.name} — Clear Architectural Layout
                                </h3>
                            </div>
                            <button
                                type="button"
                                className="modal__close-btn"
                                onClick={() => setSelectedModalPlan(null)}
                                aria-label="Close enlarged blueprint"
                            >
                                <X size={20} />
                            </button>
                        </div>

                        <div className="modal__body">
                            {/* Clear unblurred high-res blueprint */}
                            <FloorPlanImage plan={selectedModalPlan} />
                        </div>

                        {/* Room Dimensions Breakdown */}
                        <div className="modal__rooms-breakdown">
                            <h4 className="rooms-breakdown__title">Room Dimensions</h4>
                            <div className="rooms-breakdown__grid">
                                {selectedModalPlan.rooms?.map((rm, idx) => (
                                    <div key={idx} className="breakdown-cell">
                                        <span className="breakdown-cell__name">{rm.name}</span>
                                        <span className="breakdown-cell__size">{rm.size}</span>
                                    </div>
                                ))}
                            </div>
                        </div>

                        <div className="modal__footer">
                            <div className="modal__footer-meta">
                                <span className="modal__footer-price">{selectedModalPlan.price}</span>
                                <span className="modal__footer-carpet">
                                    {formatPlanArea(selectedModalPlan.carpetArea)} Carpet Area
                                </span>
                            </div>

                            <div className="modal__footer-actions">
                                {/* Only WhatsApp Button (Call button removed) */}
                                <button
                                    type="button"
                                    className="floor-plan-card__whatsapp-btn"
                                    style={{ padding: "10px 22px", fontSize: "13.5px" }}
                                    onClick={() => {
                                        const p = selectedModalPlan;
                                        setSelectedModalPlan(null);
                                        openLeadModal(p, "whatsapp");
                                    }}
                                >
                                    <FaWhatsapp size={18} />
                                    <span>Get on WhatsApp</span>
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </section>
    );
}
