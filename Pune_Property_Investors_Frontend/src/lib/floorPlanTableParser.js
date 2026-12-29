/**
 * Parses a pasted table (Excel/Google Sheets TSV, CSV, Markdown table, or space/pipe-delimited lines)
 * into structured floor plan objects, sorted BHK-wise and by carpet area ascending.
 */

const BHK_SORT_ORDER = {
    "1 bhk": 1,
    "1.5 bhk": 1.5,
    "2 bhk": 2,
    "2.5 bhk": 2.5,
    "3 bhk": 3,
    "3.5 bhk": 3.5,
    "4 bhk": 4,
    "4.5 bhk": 4.5,
    "5 bhk": 5,
    "5+ bhk": 5.5,
    duplex: 6,
    penthouse: 7,
    villa: 8,
    plot: 9,
    office: 10,
    shop: 11,
    commercial: 12,
};

function parseCsvLine(line, delimiter = ",") {
    const out = [];
    let cur = "";
    let inQuotes = false;
    for (let i = 0; i < line.length; i++) {
        const ch = line[i];
        if (inQuotes) {
            if (ch === '"' && line[i + 1] === '"') {
                cur += '"';
                i++;
            } else if (ch === '"') {
                inQuotes = false;
            } else {
                cur += ch;
            }
        } else if (ch === '"') {
            inQuotes = true;
        } else if (ch === delimiter) {
            out.push(cur.trim());
            cur = "";
        } else {
            cur += ch;
        }
    }
    out.push(cur.trim());
    return out;
}

export function normalizeBhkCategory(raw) {
    const s = String(raw || "").trim();
    if (!s) return "2 BHK";
    // Prioritize explicit BHK numbers first (e.g. "5 BHK Penthouse" -> "5 BHK")
    const m = s.match(/([1-5](?:\.5)?)\s*bhk/i) || s.match(/^([1-5](?:\.5)?)$/);
    if (m) return `${m[1]} BHK`;
    if (/penthouse/i.test(s)) return "Penthouse";
    if (/duplex/i.test(s)) return "Duplex";
    if (/villa|bungalow|row\s*house/i.test(s)) return "Villa";
    if (/plot|land/i.test(s)) return "Plot";
    if (/office|shop|retail|showroom|commercial/i.test(s)) return "Commercial";
    return s;
}

export function extractFirstNumber(val) {
    const m = String(val || "").replace(/,/g, "").match(/\d+(?:\.\d+)?/);
    return m ? Number(m[0]) : Number.MAX_SAFE_INTEGER;
}

export function sortFloorPlansBhkWise(plans = []) {
    return [...plans].sort((a, b) => {
        const catA = String(a?.bhkCategory || a?.bhk || "").trim().toLowerCase();
        const catB = String(b?.bhkCategory || b?.bhk || "").trim().toLowerCase();
        const orderA = BHK_SORT_ORDER[catA] ?? 99;
        const orderB = BHK_SORT_ORDER[catB] ?? 99;
        if (orderA !== orderB) return orderA - orderB;
        if (catA !== catB) return catA.localeCompare(catB);

        const areaA = extractFirstNumber(a?.carpetArea || a?.area);
        const areaB = extractFirstNumber(b?.carpetArea || b?.area);
        if (areaA !== areaB) return areaA - areaB;
        return String(a?.name || "").localeCompare(String(b?.name || ""));
    });
}

function isHeaderRow(cells) {
    const joined = cells.join(" ").toLowerCase();
    // Real data rows contain BHK numbers (e.g. "2 BHK") or multi-digit areas (e.g. "1850")
    if (/\b[1-5](?:\.5)?\s*bhk\b|\d{3,}/i.test(joined)) return false;
    return (
        /\b(bhk|config|configuration|type)\b/.test(joined) &&
        /\b(carpet|area|size|price|cost|rate|sqft|sq\.?\s*ft|plan|name|variant)\b/.test(joined)
    );
}

function isSeparatorRow(line) {
    return /^[\s|:\-]+$/.test(line);
}

function detectHeaderMap(cells) {
    const map = {};
    cells.forEach((cell, idx) => {
        const c = cell.toLowerCase();
        if (map.bhk === undefined && /\b(bhk|config|configuration|unit\s*type|type)\b/.test(c)) {
            map.bhk = idx;
        } else if (map.name === undefined && /\b(plan\s*name|variant|layout|name|label|unit)\b/.test(c)) {
            map.name = idx;
        } else if (map.carpet === undefined && /\b(carpet|rera\s*carpet|area|size|sqft|sq\.?\s*ft)\b/.test(c) && !/super|built|sale/.test(c)) {
            map.carpet = idx;
        } else if (map.superArea === undefined && /\b(super|built[\s-]?up|saleable|bua)\b/.test(c)) {
            map.superArea = idx;
        } else if (map.price === undefined && /\b(price|cost|amount|rate|budget|quote|all[\s-]?incl)\b/.test(c)) {
            map.price = idx;
        } else if (map.facing === undefined && /\b(facing|direction|vastu)\b/.test(c)) {
            map.facing = idx;
        } else if (map.tag === undefined && /\b(tag|status|badge|note|remark)\b/.test(c)) {
            map.tag = idx;
        }
    });
    return map;
}

function inferRowFromCells(cells) {
    let bhk = "";
    let name = "";
    let carpetArea = "";
    let price = "";
    let facing = "";

    for (const raw of cells) {
        const c = raw.trim();
        if (!c) continue;

        if (!bhk && (/([1-5](?:\.5)?)\s*bhk/i.test(c) || /^(duplex|penthouse|villa|plot|office|shop|retail\s*shop|commercial)$/i.test(c))) {
            bhk = c;
        } else if (
            !price &&
            (/₹|rs\.?|\b(cr|crore|lakh|lac|on\s*request|onwards)\b/i.test(c) || /^\d+(?:\.\d+)?\s*[lL]\b/.test(c))
        ) {
            price = c;
        } else if (!facing && /\b(east|west|north|south|facing|vastu)\b/i.test(c)) {
            facing = c;
        } else if (
            !carpetArea &&
            (/sq\.?\s*ft|sqft|sq\.?\s*m/i.test(c) || /^\d[\d,]*(?:\.\d+)?(?:\s*[-–to]+\s*\d[\d,]*(?:\.\d+)?)?$/i.test(c))
        ) {
            carpetArea = c;
        } else if (!name) {
            name = c;
        }
    }

    if (!bhk && !carpetArea && !price) return null;
    const bhkCategory = normalizeBhkCategory(bhk);
    return {
        bhkCategory,
        bhk: bhk || bhkCategory,
        name: name || bhk || bhkCategory,
        carpetArea,
        superArea: "",
        price,
        facing,
        tag: "",
        image: "",
    };
}

export function parseFloorPlanTable(rawText) {
    if (!rawText || !String(rawText).trim()) return [];

    const lines = String(rawText)
        .split(/\r?\n/)
        .map((l) => l.trim())
        .filter((l) => l && !isSeparatorRow(l));

    if (lines.length === 0) return [];

    // Detect delimiter across the sample
    const sample = lines.slice(0, 5).join("\n");
    const delimiter = sample.includes("\t")
        ? "\t"
        : sample.includes("|")
            ? "|"
            : ",";

    let headerMap = null;
    const parsed = [];

    for (let i = 0; i < lines.length; i++) {
        let cells;
        if (delimiter === "|") {
            cells = lines[i]
                .replace(/^\||\|$/g, "")
                .split("|")
                .map((c) => c.trim());
        } else {
            cells = parseCsvLine(lines[i], delimiter);
        }

        if (cells.every((c) => !c)) continue;

        if (i === 0 && isHeaderRow(cells)) {
            headerMap = detectHeaderMap(cells);
            continue;
        }

        let item = null;
        if (headerMap && Object.keys(headerMap).length >= 2) {
            const rawBhk = headerMap.bhk !== undefined ? cells[headerMap.bhk] || "" : "";
            const rawName = headerMap.name !== undefined ? cells[headerMap.name] || "" : "";
            const rawCarpet = headerMap.carpet !== undefined ? cells[headerMap.carpet] || "" : "";
            const rawSuper = headerMap.superArea !== undefined ? cells[headerMap.superArea] || "" : "";
            const rawPrice = headerMap.price !== undefined ? cells[headerMap.price] || "" : "";
            const rawFacing = headerMap.facing !== undefined ? cells[headerMap.facing] || "" : "";
            const rawTag = headerMap.tag !== undefined ? cells[headerMap.tag] || "" : "";

            if (rawBhk || rawCarpet || rawPrice || rawName) {
                const bhkCategory = normalizeBhkCategory(rawBhk || rawName);
                item = {
                    bhkCategory,
                    bhk: rawBhk || bhkCategory,
                    name: rawName || rawBhk || bhkCategory,
                    carpetArea: rawCarpet,
                    superArea: rawSuper,
                    price: rawPrice,
                    facing: rawFacing,
                    tag: rawTag,
                    image: "",
                };
            }
        } else {
            item = inferRowFromCells(cells);
        }

        if (item) {
            if (item.carpetArea && !/sq\.?\s*(ft|m)/i.test(item.carpetArea) && /\d/.test(item.carpetArea)) {
                item.carpetArea = `${item.carpetArea} sq. ft.`;
            }
            parsed.push(item);
        }
    }

    return sortFloorPlansBhkWise(parsed);
}
