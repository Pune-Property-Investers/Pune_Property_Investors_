/**
 * Parses Indian real-estate price strings (e.g. "₹71 Lac - 1.07 Cr", "₹85.42 L – ₹1.26 Cr",
 * "₹ 95 Lacs*", "65 - 95 Lac", or numeric rupee values) into { min, max } in rupees.
 */
function unitMultiplier(unit) {
    if (!unit) return 1;
    const u = unit.toLowerCase();
    if (u.startsWith("cr")) return 10000000;
    if (u === "l" || u.startsWith("lac") || u.startsWith("lakh")) return 100000;
    if (u === "k" || u.startsWith("thousand")) return 1000;
    return 1;
}

export function getPropertyPriceRange(property) {
    if (!property) return { min: null, max: null };

    const parsedValues = [];
    const textSources = [property.priceLabel, property.price].filter(
        (v) => v !== undefined && v !== null && String(v).trim() !== ""
    );

    for (const raw of textSources) {
        if (typeof raw === "number" && Number.isFinite(raw) && raw >= 0) {
            parsedValues.push(raw);
            break;
        }

        const str = String(raw).trim();
        if (/^\d+(?:\.\d+)?$/.test(str)) {
            const num = Number(str);
            if (Number.isFinite(num) && num >= 0) return { min: num, max: num };
            continue;
        }

        const tokens = [];
        const regex = /(\d+(?:,\d+)*(?:\.\d+)?)\s*(cr(?:ore)?s?|lac?s?|lakh?s?|l\b|k\b|thousand)?/gi;
        let match;
        while ((match = regex.exec(str)) !== null) {
            const num = Number(match[1].replace(/,/g, ""));
            if (!Number.isFinite(num) || num <= 0) continue;
            tokens.push({ num, unit: match[2] || "" });
        }

        for (let i = 0; i < tokens.length; i++) {
            const { num, unit } = tokens[i];
            let mult = unitMultiplier(unit);
            // Handle ranges like "₹65 - ₹95 Lac" where the first number omits the unit
            if (!unit && num < 1000) {
                const nextWithUnit = tokens.slice(i + 1).find((t) => t.unit);
                if (nextWithUnit) {
                    mult = unitMultiplier(nextWithUnit.unit);
                }
            }
            const rupees = num * mult;
            if (rupees >= 50000) {
                parsedValues.push(rupees);
            }
        }

        if (parsedValues.length > 0) break;
    }

    if (parsedValues.length === 0) {
        const raw = property.numericPrice ?? property.numeric_price ?? property.priceValue;
        const numericFallback = raw == null || String(raw).trim() === "" ? NaN : Number(raw);
        if (Number.isFinite(numericFallback) && numericFallback >= 0) {
            return { min: numericFallback, max: numericFallback };
        }
        return { min: null, max: null };
    }

    return {
        min: Math.min(...parsedValues),
        max: Math.max(...parsedValues),
    };
}

export function matchesPriceFilter(property, minPrice, maxPrice) {
    const hasMin = minPrice !== "" && minPrice !== null && minPrice !== undefined;
    const hasMax = maxPrice !== "" && maxPrice !== null && maxPrice !== undefined;
    if (!hasMin && !hasMax) return true;

    const { min, max } = getPropertyPriceRange(property);
    if (min === null || max === null) return false;

    if (hasMin && max < Number(minPrice)) return false;
    if (hasMax && min > Number(maxPrice)) return false;
    return true;
}

export function getSortablePrice(property, fallback = Number.POSITIVE_INFINITY) {
    const { min } = getPropertyPriceRange(property);
    return min !== null ? min : fallback;
}
