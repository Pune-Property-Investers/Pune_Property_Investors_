// Preserve authored date strings (including month/year and phases) without timezone conversion.
export function possessionText(property) {
    return String(property.possession ?? property.possessionDate ?? property.possession_date ?? "").trim();
}

export function priceText(property) {
    const label = String(property.priceLabel ?? "").trim();
    if (label) return label;
    const raw = property.price ?? property.numericPrice ?? property.priceValue;
    if (raw == null || String(raw).trim() === "") return "";
    if (!/^\d+(\.\d+)?$/.test(String(raw).trim())) return String(raw);
    return "₹" + Number(raw).toLocaleString("en-IN", { maximumFractionDigits: 2 });
}

export function configurationText(property) {
    if (property.configuration) return property.configuration;
    const bhk = (Array.isArray(property.bhk) ? property.bhk : [property.bhk])
        .filter(value => value != null && String(value).trim()).join(", ");
    if (bhk) return /bhk|studio|commercial|office|shop/i.test(bhk) ? bhk : bhk + " BHK";
    return property.availableFlats || property.subtitle || (property.bedrooms > 0 ? property.bedrooms + " BHK" : "");
}

export function areaText(value, unit = "sq.ft") {
    const text = String(value ?? "").trim();
    if (!text || /[a-z²]/i.test(text)) return text;
    return (text + " " + (unit ?? "")).trim();
}

export function reraText(property) {
    const value = String(property.reraId ?? property.rera ?? property.reraNumber ?? "").trim();
    return /^rera approved$/i.test(value) ? "" : value;
}
