export function normalizeThemeColor(value) {
    if (typeof value !== "string") return null;
    const trimmed = value.trim();
    if (!trimmed || /[;{}<>]/.test(trimmed)) return null;
    if (/^[0-9a-fA-F]{3}$|^[0-9a-fA-F]{6}$|^[0-9a-fA-F]{8}$/.test(trimmed)) {
        return `#${trimmed}`;
    }
    if (
        /^#[0-9a-fA-F]{3,8}$/.test(trimmed) ||
        /^(rgb|rgba|hsl|hsla)\([^)]+\)$/i.test(trimmed) ||
        /^(linear|radial)-gradient\([^)]+\)$/i.test(trimmed) ||
        /^[a-zA-Z]{3,24}$/.test(trimmed)
    ) {
        return trimmed;
    }
    return null;
}
