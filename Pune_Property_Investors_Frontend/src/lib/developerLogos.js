const basePath = process.env.NEXT_PUBLIC_BASE_PATH || "";

export const LOCAL_DEVELOPER_LOGOS = [
    { name: "BramhaCorp", file: "bhramha_corp.png" },
    { name: "City Corp", file: "city_corp.png" },
    { name: "Duville Estates", file: "duville_estate.png" },
    { name: "Empyrean Leela", file: "empyrean_leela.jpg" },
    { name: "Gera Developments", file: "gera.jpg" },
    { name: "Goel Ganga", file: "goel_ganga.png" },
    { name: "Godrej Properties", file: "goorej.png" },
    { name: "K Raheja Corp", file: "K_raheja_corp.jpg" },
    { name: "Kamalraj Group", file: "kamalraj.png" },
    { name: "Kohinoor Group", file: "kohinoor_group.webp" },
    { name: "Kolte Patil", file: "kolte_patil.jpg" },
    { name: "Kumar Realty", file: "kumar_reality.png" },
    { name: "Lodha", file: "lodha.png" },
    { name: "Magarpatta", file: "magarpatta.jpg" },
    { name: "Mahindra Lifespaces", file: "mahindra_lifespaces.jpg" },
    { name: "Majestique", file: "Majestique.png" },
    { name: "Mantra", file: "mantra.jpg" },
    { name: "Nyati Group", file: "nyati.jpg" },
    { name: "Paranjape", file: "paranjape.png" },
    { name: "Pride Purple", file: "pride_purple.jpg" },
    { name: "Pristine Developers", file: "pristine.png" },
    { name: "Ravima", file: "ravima.jpg" },
    { name: "River Nest", file: "river_nest.png" },
    { name: "Rohan Builders", file: "rohan.jpg" },
    { name: "RR Lunkad", file: "rr_lunkad.png" },
    { name: "Sai Ananta", file: "sai_ananta.png" },
    { name: "Shaligram", file: "shaligram.png" },
    { name: "Shapoorji Pallonji", file: "shapoorji_pallonji.jpg" },
    { name: "SS Group", file: "SS_group.jpg" },
    { name: "Sukhwani", file: "sukhwani.png" },
    { name: "Topaz", file: "topaz.jpg" },
    { name: "Unique Spaces", file: "unique_space.jpg" },
    { name: "Vilas Javdekar", file: "vilas_javdekar.jpg" },
    { name: "VTP Realty", file: "VTP_realty.jpg" },
];

const FILENAME_ALIASES = {
    "bhramhacorp.png": "bhramha_corp.png",
    "citycorp.png": "city_corp.png",
    "duvilleestate.png": "duville_estate.png",
    "empyreanleela.jpg": "empyrean_leela.jpg",
    "goel ganga.png": "goel_ganga.png",
    "goel%20ganga.png": "goel_ganga.png",
    "godrej.svg": "goorej.png",
    "godrej.png": "goorej.png",
    "kraheja.jpg": "K_raheja_corp.jpg",
    "kraheja.png": "K_raheja_corp.jpg",
    "kohinoor.png": "kohinoor_group.webp",
    "kolte-patil.jpg": "kolte_patil.jpg",
    "kumarreality.png": "kumar_reality.png",
    "river-nest.png": "river_nest.png",
    "rrlunkad.png": "rr_lunkad.png",
    "sai-ananta.png": "sai_ananta.png",
    "shapoorji.svg": "shapoorji_pallonji.jpg",
    "uniquespace.jpg": "unique_space.jpg",
    "vtp.png": "VTP_realty.jpg",
};

const NAME_TO_FILE = new Map(
    LOCAL_DEVELOPER_LOGOS.map((item) => [item.name.toLowerCase(), item.file])
);

function withBasePath(path) {
    if (!path) return "";
    if (path.startsWith("http") || path.startsWith("data:") || path.startsWith("blob:")) {
        return path;
    }
    return `${basePath}${path.startsWith("/") ? path : `/${path}`}`;
}

export function resolveDeveloperLogoUrl(rawUrl = "", developerName = "") {
    const trimmed = String(rawUrl || "").trim();

    if (trimmed) {
        if (trimmed.startsWith("/logos/") || trimmed.startsWith("/images/logos/")) {
            const filePart = trimmed.split("/").pop() || "";
            const mapped = FILENAME_ALIASES[filePart.toLowerCase()] || filePart;
            return withBasePath(`/logos/${mapped}`);
        }
        if (trimmed.includes("google.com/s2/favicons")) {
            const byName = NAME_TO_FILE.get(String(developerName || "").trim().toLowerCase());
            if (byName) return withBasePath(`/logos/${byName}`);
        }
        return withBasePath(trimmed);
    }

    const byName = NAME_TO_FILE.get(String(developerName || "").trim().toLowerCase());
    if (byName) return withBasePath(`/logos/${byName}`);

    return "";
}
