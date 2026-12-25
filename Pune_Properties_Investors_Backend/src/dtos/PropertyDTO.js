/**
 * Property Data Transfer Objects (DTO)
 * Validates, sanitizes, and normalizes inputs/outputs for property operations.
 */

const VALID_CATEGORIES = ["residential", "commercial", "plot", "luxury"];
function normalizeStatus(value) {
    // Publication is independent of construction progress.
    return ["Published", "Draft"].includes(value) ? "" : String(value ?? "").trim();
}

const text = value => String(value ?? "").trim();
const flag = value => value === true || value === 1 || value === "1" || value === "true";

/**
 * Validates and sanitizes incoming property creation / update payloads
 */
export const validatePropertyDTO = (data, isUpdate = false) => {
    const errors = [];

    if (!isUpdate || data.title !== undefined) {
        if (!data.title || typeof data.title !== "string" || data.title.trim().length < 3) {
            errors.push("Title must be at least 3 characters long");
        }
    }

    if (!isUpdate || data.location !== undefined) {
        if (typeof data.location !== "string" || !data.location.trim()) {
            errors.push("Location is required");
        }
    }

    const rawPrice = data.numericPrice !== undefined ? data.numericPrice : data.price;
    const numericPrice = rawPrice == null || text(rawPrice) === "" ? null : Number(rawPrice);
    if (numericPrice !== null) {
        const numeric = numericPrice;
        if (!Number.isFinite(numeric) || numeric < 0) {
            errors.push("A valid price is required");
        }
    }

    if (data.propertyCategory) {
        const cat = String(data.propertyCategory).toLowerCase();
        if (!VALID_CATEGORIES.includes(cat)) {
            errors.push(`Invalid propertyCategory. Must be one of: ${VALID_CATEGORIES.join(", ")}`);
        }
    }

    if (data.publicationStatus !== undefined && !["Published", "Draft"].includes(data.publicationStatus)) errors.push("Invalid publication status");

    if (errors.length > 0) {
        const error = new Error("Validation Error");
        error.statusCode = 400;
        error.errors = errors;
        throw error;
    }

    if (isUpdate) {
        const patch = {};
        if (data.title !== undefined) patch.title = data.title.trim();
        if (data.developer !== undefined) patch.developer = text(data.developer);
        if (data.projectName !== undefined) patch.projectName = text(data.projectName);
        if (data.areaUnit !== undefined) patch.areaUnit = text(data.areaUnit);
        if (data.brochureUrl !== undefined) patch.brochureUrl = text(data.brochureUrl);
        if (data.publicationStatus !== undefined || ["Draft", "Published"].includes(data.status)) {
            patch.publicationStatus = data.publicationStatus ?? data.status;
        }
        if (data.developerLogoSize !== undefined) {
            const parsed = Number(data.developerLogoSize);
            if (Number.isFinite(parsed)) patch.developerLogoSize = Math.min(250, Math.max(50, Math.round(parsed)));
        }
        if (data.location !== undefined) patch.location = data.location.trim();
        if (data.locality !== undefined) patch.locality = data.locality.trim();
        if (data.city !== undefined) patch.city = data.city.trim();
        if (data.propertyCategory !== undefined) patch.propertyCategory = String(data.propertyCategory).toLowerCase();
        if (data.propertyType !== undefined) patch.propertyType = data.propertyType;
        if (data.purpose !== undefined) patch.purpose = String(data.purpose).toLowerCase();
        if (data.priceLabel !== undefined || data.priceDisplay !== undefined || data.price !== undefined) {
            patch.price = text(data.priceLabel ?? data.priceDisplay ?? data.price);
            patch.priceLabel = text(data.priceLabel ?? data.priceDisplay);
        }
        if (data.numericPrice !== undefined || patch.price !== undefined) patch.numericPrice = numericPrice;
        if (data.area !== undefined) patch.area = text(data.area);
        if (data.bhk !== undefined) patch.bhk = Array.isArray(data.bhk) ? data.bhk : [data.bhk];
        if (data.status !== undefined && !["Published", "Draft"].includes(data.status)) patch.status = normalizeStatus(data.status);
        if (data.possession !== undefined) patch.possession = text(data.possession);
        if (data.isNewLaunch !== undefined) patch.isNewLaunch = flag(data.isNewLaunch);
        if (data.isFeatured !== undefined || data.featured !== undefined) {
            patch.isFeatured = flag(data.isFeatured ?? data.featured);
        }
        if (data.isTrending !== undefined) patch.isTrending = flag(data.isTrending);
        if (data.isVisible !== undefined) patch.isVisible = flag(data.isVisible);
        if (data.displayOrder !== undefined) patch.displayOrder = Math.max(0, Math.round(Number(data.displayOrder) || 0));
        if (data.verified !== undefined) patch.verified = flag(data.verified);
        if (data.badge !== undefined) patch.badge = data.badge;
        if (data.image !== undefined) patch.image = data.image;
        if (data.cardImages !== undefined) patch.cardImages = Array.isArray(data.cardImages) ? data.cardImages : [];
        if (data.cardImageAdjustments !== undefined) {
            patch.cardImageAdjustments = Array.isArray(data.cardImageAdjustments) ? data.cardImageAdjustments : [];
        }
        if (data.images !== undefined) patch.images = Array.isArray(data.images) ? data.images : [];
        if (data.floorPlans !== undefined) patch.floorPlans = Array.isArray(data.floorPlans) ? data.floorPlans : [];
        if (data.videoUrl !== undefined) patch.videoUrl = data.videoUrl;
        if (data.amenities !== undefined) patch.amenities = Array.isArray(data.amenities) ? data.amenities : [];
        if (data.description !== undefined) patch.description = text(data.description);
        if (data.configuration !== undefined) patch.configuration = text(data.configuration);
        if (data.availableFlats !== undefined) patch.availableFlats = text(data.availableFlats);
        if (data.landArea !== undefined) patch.landArea = text(data.landArea);
        if (data.towersCount !== undefined) patch.towersCount = text(data.towersCount);
        if (data.towers !== undefined) patch.towers = text(data.towers);
        if (data.floorsCount !== undefined) patch.floorsCount = text(data.floorsCount);
        if (data.reraId !== undefined) patch.reraId = text(data.reraId);
        if (data.developerLogo !== undefined) patch.developerLogo = text(data.developerLogo);
        if (data.priceLabel !== undefined) patch.priceLabel = text(data.priceLabel);
        if (data.bedrooms !== undefined) patch.bedrooms = Number(data.bedrooms) || 0;
        if (data.bathrooms !== undefined) patch.bathrooms = Number(data.bathrooms) || 0;
        if (data.furnishing !== undefined) patch.furnishing = text(data.furnishing);
        if (data.aboutPopupDetails !== undefined) patch.aboutPopupDetails = text(data.aboutPopupDetails);
        if (data.popupBhkDetails !== undefined) patch.popupBhkDetails = text(data.popupBhkDetails);
        if (data.popupPriceDetails !== undefined) patch.popupPriceDetails = text(data.popupPriceDetails);
        if (data.popupHighlights !== undefined) patch.popupHighlights = text(data.popupHighlights);
        if (data.possessionDetails !== undefined) patch.possessionDetails = text(data.possessionDetails);
        if (data.towersList !== undefined) patch.towersList = Array.isArray(data.towersList) ? data.towersList : [];
        if (data.popupFaqs !== undefined) patch.popupFaqs = Array.isArray(data.popupFaqs) ? data.popupFaqs : [];
        return patch;
    }

    const priceStr = text(data.priceLabel ?? data.priceDisplay ?? data.price);

    return {
        title: data.title?.trim(),
        slug: data.slug || `${String(data.title || "property").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "")}-${Date.now()}`,
        developer: text(data.developer),
        projectName: text(data.projectName),
        areaUnit: text(data.areaUnit ?? "sq.ft."),
        brochureUrl: text(data.brochureUrl),
        publicationStatus: data.publicationStatus ?? (data.status === "Draft" ? "Draft" : "Published"),
        developerLogoSize: Number.isFinite(Number(data.developerLogoSize))
            ? Math.min(250, Math.max(50, Math.round(Number(data.developerLogoSize))))
            : 100,
        location: data.location?.trim(),
        locality: text(data.locality),
        city: text(data.city),
        propertyCategory: (data.propertyCategory || "residential").toLowerCase(),
        propertyType: text(data.propertyType),
        purpose: (data.purpose || "buy").toLowerCase(),
        price: priceStr,
        numericPrice,
        area: text(data.area),
        bhk: Array.isArray(data.bhk) ? data.bhk : (data.bhk !== undefined ? [data.bhk] : []),
        status: normalizeStatus(data.status),
        possession: text(data.possession),
        isNewLaunch: flag(data.isNewLaunch),
        isFeatured: flag(data.isFeatured ?? data.featured),
        isTrending: flag(data.isTrending),
        isVisible: data.isVisible !== undefined ? flag(data.isVisible) : true,
        displayOrder: Math.max(0, Math.round(Number(data.displayOrder) || 0)),
        verified: flag(data.verified),
        badge: data.badge || "",
        image: data.image || "",
        cardImages: Array.isArray(data.cardImages) ? data.cardImages : (data.image ? [data.image] : []),
        cardImageAdjustments: Array.isArray(data.cardImageAdjustments) ? data.cardImageAdjustments : [],
        images: Array.isArray(data.images) ? data.images : [],
        floorPlans: Array.isArray(data.floorPlans) ? data.floorPlans : [],
        videoUrl: data.videoUrl || "",
        amenities: Array.isArray(data.amenities) ? data.amenities : [],
        description: data.description?.trim() || "",
        configuration: text(data.configuration),
        availableFlats: text(data.availableFlats),
        landArea: text(data.landArea),
        towersCount: text(data.towersCount),
        towers: text(data.towers),
        floorsCount: text(data.floorsCount),
        reraId: text(data.reraId),
        developerLogo: text(data.developerLogo),
        priceLabel: text(data.priceLabel ?? data.priceDisplay),
        bedrooms: Number(data.bedrooms) || 0,
        bathrooms: Number(data.bathrooms) || 0,
        furnishing: text(data.furnishing),
        aboutPopupDetails: text(data.aboutPopupDetails),
        popupBhkDetails: text(data.popupBhkDetails),
        popupPriceDetails: text(data.popupPriceDetails),
        popupHighlights: text(data.popupHighlights),
        possessionDetails: text(data.possessionDetails),
        towersList: Array.isArray(data.towersList) ? data.towersList : [],
        popupFaqs: Array.isArray(data.popupFaqs) ? data.popupFaqs : []
    };
};

/**
 * Validates query parameters for filtering properties
 */
export const validatePropertyFilterDTO = (query) => {
    return {
        search: query.search ? String(query.search).trim() : null,
        locality: query.locality && query.locality !== "all" ? String(query.locality).trim() : null,
        propertyType: query.propertyType && query.propertyType !== "all" ? String(query.propertyType).trim() : null,
        propertyCategory: query.category && query.category !== "all" ? String(query.category).toLowerCase().trim() : null,
        bhk: query.bhk && query.bhk !== "all" ? String(query.bhk).trim() : null,
        minPrice: query.minPrice != null && query.minPrice !== "" ? Number(query.minPrice) : null,
        maxPrice: query.maxPrice != null && query.maxPrice !== "" ? Number(query.maxPrice) : null,
        isNewLaunch: query.isNewLaunch === "true" || query.isNewLaunch === true,
        isFeatured: query.isFeatured === "true" || query.isFeatured === true,
        includeHidden: query.includeHidden === "true" || query.isVisible === "all",
        sortBy: query.sortBy || "recommended"
    };
};
