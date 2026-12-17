/**
 * Extracts normalized integer BHK counts from a property's structured fields
 * (bedrooms, bhk, configuration, floorPlans) and text fields (title, name,
 * subtitle, description) so listings like "Luxury 2 BHK" or "2 & 3 BHK" match.
 */
export function getPropertyBhkValues(property) {
    if (!property) return [];

    const found = new Set();

    const addNumeric = (raw) => {
        const num = Number(raw);
        if (Number.isFinite(num) && num > 0 && num <= 20) {
            found.add(Math.floor(num));
        }
    };

    const scanTextForBhk = (text) => {
        if (!text) return;
        const str = String(text);
        // Matches e.g. "2 BHK", "2bhk", "Luxury 2 BHK", "2 & 3 BHK", "1, 2, 3.5 BHK"
        const bhkRegex = /((?:\d+(?:\.\d+)?(?:\s*(?:,|&|\/|and|to|-)\s*)?)+)\s*\+?\s*bhk\b/gi;
        let match;
        while ((match = bhkRegex.exec(str)) !== null) {
            const nums = match[1].match(/\d+(?:\.\d+)?/g);
            if (nums) {
                nums.forEach((n) => addNumeric(n));
            }
        }
    };

    if (property.bedrooms !== undefined && property.bedrooms !== null && property.bedrooms !== "") {
        addNumeric(property.bedrooms);
    }

    if (Array.isArray(property.bhk)) {
        property.bhk.forEach((item) => {
            if (typeof item === "number" || /^\s*\d+(?:\.\d+)?\s*$/.test(String(item))) {
                addNumeric(item);
            } else {
                scanTextForBhk(item);
            }
        });
    } else if (property.bhk !== undefined && property.bhk !== null && property.bhk !== "") {
        if (typeof property.bhk === "number" || /^\s*\d+(?:\.\d+)?\s*$/.test(String(property.bhk))) {
            addNumeric(property.bhk);
        } else {
            scanTextForBhk(property.bhk);
        }
    }

    [
        property.title,
        property.name,
        property.projectName,
        property.configuration,
        property.subtitle,
        property.description,
    ].forEach(scanTextForBhk);

    const plans = Array.isArray(property.floorPlans)
        ? property.floorPlans
        : Array.isArray(property.floor_plans)
            ? property.floor_plans
            : [];
    plans.forEach((plan) => {
        if (!plan) return;
        if (typeof plan.bhk === "number" || /^\s*\d+(?:\.\d+)?\s*$/.test(String(plan.bhk || ""))) {
            addNumeric(plan.bhk);
        } else {
            scanTextForBhk(plan.bhk);
        }
        scanTextForBhk(plan.plan_name || plan.name || plan.config);
    });

    return Array.from(found);
}

export function matchesBhkFilter(property, bhkFilter) {
    if (!bhkFilter || bhkFilter === "all") return true;
    const values = getPropertyBhkValues(property);
    if (values.length === 0) return false;

    if (bhkFilter === "4+") {
        return values.some((v) => v >= 4);
    }

    const target = Number(bhkFilter);
    return Number.isFinite(target) && values.includes(target);
}
