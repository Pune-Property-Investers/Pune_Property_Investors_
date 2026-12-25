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

function withBasePath(path) {
    if (!path) return "";
    if (path.startsWith("http") || path.startsWith("data:") || path.startsWith("blob:")) {
        return path;
    }
    return `${basePath}${path.startsWith("/") ? path : `/${path}`}`;
}

export function resolveDeveloperLogoUrl(rawUrl) {
    const url = String(rawUrl ?? "").trim();
    if (/^\/(uploads|media)\//.test(url)) return (process.env.NEXT_PUBLIC_API_URL ?? "").replace(/\/api\/?$/, "") + url;
    return withBasePath(url);
}
