"use client";
import { usePublicData } from "../../hooks/usePublicData";
import { trustStatService } from "../../services/trustStat.service";

import { useState, useEffect, useMemo, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import {
    Briefcase,
    MapPin,
    Award,
    TrendingUp,
    Users,
    HeartHandshake,
    Send,
    CheckCircle2,
    Mail,
    ArrowRight,
    Search,
    Sparkles,
    Filter,
    PhoneCall,
    ShieldCheck,
    X,
    Building2,
    Calendar,
    Clock,
    Check,
    ChevronRight,
    HelpCircle,
    UserCheck,
    DollarSign,
    GraduationCap,
} from "lucide-react";
import { FaWhatsapp } from "react-icons/fa6";
import Header from "../layouts/Header";
import Footer from "../layouts/Footer";
import { contentService } from "../../services/content.service";
import { resolveAssetUrl } from "../admin/content/ImageUploader";
import { careerService } from "../../services/career.service";
import "./Career.css";

const basePath =
    process.env.NEXT_PUBLIC_BASE_PATH ||
    (typeof window !== "undefined" && window.location.pathname.startsWith("/Pune_Property_Investors_")
        ? "/Pune_Property_Investors_"
        : "");

const API_ORIGIN = (process.env.NEXT_PUBLIC_API_URL || "").replace(/\/api\/?$/, "");

const getAssetPath = (path) => {
    if (!path) return "";
    if (path.startsWith("http://") || path.startsWith("https://") || path.startsWith("data:")) {
        return path;
    }
    if (path.startsWith("/media/") || path.startsWith("/uploads/")) {
        return `${API_ORIGIN}${path}`;
    }
    const clean = path.startsWith("/") ? path : `/${path}`;
    return `${basePath}${clean}`;
};

const WHATSAPP_NUMBER = "918530874111";
const CAREERS_EMAIL = "hr@punepropertyinvestor.com";

function AnimatedStatNumber({ target, prefix = "", suffix = "", started }) {
    const [count, setCount] = useState(0);

    useEffect(() => {
        if (!started) return;

        const duration = 2000;
        let frameId;
        let startTime;

        const animate = (timestamp) => {
            if (startTime === undefined) startTime = timestamp;

            const progress = Math.min((timestamp - startTime) / duration, 1);
            // Ease out cubic matching TrustStats counter
            const eased = 1 - Math.pow(1 - progress, 3);
            const value = Math.round(target * eased);

            setCount(value);

            if (progress < 1) {
                frameId = requestAnimationFrame(animate);
            } else {
                setCount(target);
            }
        };

        frameId = requestAnimationFrame(animate);

        return () => cancelAnimationFrame(frameId);
    }, [started, target]);

    return (
        <>
            {prefix}
            {count.toLocaleString("en-IN")}
            {suffix}
        </>
    );
}

function getJobImage(job) {
    return job.image ? getAssetPath(job.image) : null;
}

const PERKS = [
    {
        icon: TrendingUp,
        badge: "GROWTH",
        title: "Uncapped Earnings",
        shortDesc: "High commission + fixed CTC",
        description:
            "Industry-leading commission slabs, quarterly milestone bonuses, and regular performance incentives on top of guaranteed fixed salaries.",
    },
    {
        icon: Award,
        badge: "LEADERSHIP",
        title: "Executive Mentorship",
        shortDesc: "15+ yrs closing leadership",
        description:
            "Work directly with senior real estate transaction leaders possessing over 15+ years of closing expertise across Pune's prime luxury corridors.",
    },
    {
        icon: Users,
        badge: "CULTURE",
        title: "Meritocratic Culture",
        shortDesc: "Fast promotions & equality",
        description:
            "Transparent working environment, equal opportunity, fast-track promotions, strong female leadership representation, and milestone celebrations.",
    },
    {
        icon: HeartHandshake,
        badge: "PRESTIGE",
        title: "Tier-1 Mandates",
        shortDesc: "Direct Godrej, Lodha & VTP",
        description:
            "Direct project mandates with Pune's premier developers (Godrej, Lodha, Panchshil, VTP, Kohinoor, Mantra) across luxury micro-markets.",
    },
];

const HIRING_STEPS = [
    {
        step: "01",
        title: "Quick Application",
        shortDesc: "60-sec form or WhatsApp",
        desc: "Submit your profile via our 60-second online form or directly connect with our HR team on WhatsApp.",
    },
    {
        step: "02",
        title: "HR Screening",
        shortDesc: "Brief telephonic chat",
        desc: "A brief telephonic discussion with our HR team to discuss your background, compensation, and branch preference.",
    },
    {
        step: "03",
        title: "Leadership Interview",
        shortDesc: "In-person Kharadi meet",
        desc: "In-person interaction at our Kharadi Headquarters or regional branch with our business heads.",
    },
    {
        step: "04",
        title: "Offer & Onboarding",
        shortDesc: "Fast-track offer release",
        desc: "Fast-track offer release, mentorship pairing, and structured institutional sales & operations training.",
    },
];

const FAQS = [
    {
        q: "Do you hire freshers or only experienced candidates?",
        a: "We welcome both! While roles like Sr. HR and Relationship Manager require prior real estate/sales experience, positions like Telecaller, Pre-Sales, Digital Marketing, and Housekeeping welcome ambitious freshers. We provide full institutional training.",
    },
    {
        q: "Which office locations will I be working from?",
        a: "We have immediate vacancies across our Kharadi Corporate Headquarters (Gera Imperium Alpha), Dighi Branch, and Katraj Branch. Location requirements are specified per role, and we consider your commuting convenience.",
    },
    {
        q: "What is the incentive and commission structure?",
        a: "In addition to a competitive fixed monthly salary, sales and pre-sales roles receive uncapped deal-closing incentives paid promptly on project milestones, with quarterly and annual leadership rewards.",
    },
    {
        q: "How fast is the interview and hiring process?",
        a: "Our recruitment process is fast-track. Qualified applicants typically complete screening and final interviews within 3 to 5 business days, with immediate joining options available.",
    },
];

export default function Career() {
    const {data, loading, error: jobsError, retry} = usePublicData(careerService.listJobs, "", "careers");
    const jobs = data ?? [];
    const stats = usePublicData(trustStatService.list, "", "trust-stats").data;
    const team = stats?.find(stat => stat.statKey === "team-size" && stat.isActive !== false);
    const size = team?.targetValue ?? team?.target;
    const careerStats = [];
    if (Array.isArray(data)) careerStats.push({ target: jobs.length, label: "Immediate Openings" });
    if (team && size != null && size !== "" && Number.isFinite(Number(size))) {
        careerStats.push({ ...team, target: Number(size) });
    }

    const statsRef = useRef(null);
    const [statsStarted, setStatsStarted] = useState(false);

    useEffect(() => {
        const el = statsRef.current;
        if (!el || statsStarted) return;

        const checkVisibility = () => {
            if (el) {
                const rect = el.getBoundingClientRect();
                if (rect.top < window.innerHeight && rect.bottom > 0) {
                    setStatsStarted(true);
                }
            }
        };

        checkVisibility();

        const observer = new IntersectionObserver(
            ([entry]) => {
                if (entry.isIntersecting) {
                    setStatsStarted(true);
                    observer.disconnect();
                }
            },
            { threshold: 0.05, rootMargin: "60px 0px" }
        );

        observer.observe(el);
        window.addEventListener("scroll", checkVisibility, { passive: true });

        return () => {
            observer.disconnect();
            window.removeEventListener("scroll", checkVisibility);
        };
    }, [statsStarted]);

    // Filters
    const [customHeroBg, setCustomHeroBg] = useState("");
    const [cultureSubImages, setCultureSubImages] = useState([]);
    const [cultureSlideIdx, setCultureSlideIdx] = useState(0);

    useEffect(() => {
        contentService
            .getPageBackgrounds()
            .then((res) => {
                const data = res?.data || res;
                if (data?.career) setCustomHeroBg(resolveAssetUrl(data.career));
                if (Array.isArray(data?.careerSubImages) && data.careerSubImages.length > 0) {
                    setCultureSubImages(
                        data.careerSubImages.map((u) => resolveAssetUrl(u)).filter(Boolean)
                    );
                }
            })
            .catch(() => {});
    }, []);

    const activeCultureImages = useMemo(() => {
        return cultureSubImages.length > 0
            ? cultureSubImages
            : [getAssetPath("/images/ppi-team-office.webp")];
    }, [cultureSubImages]);

    useEffect(() => {
        if (activeCultureImages.length <= 1) return;
        const timer = setInterval(() => {
            setCultureSlideIdx((prev) => (prev + 1) % activeCultureImages.length);
        }, 3500);
        return () => clearInterval(timer);
    }, [activeCultureImages.length]);

    const [selectedDepartment, setSelectedDepartment] = useState("All");
    const [selectedLocation, setSelectedLocation] = useState("All");
    const [searchQuery, setSearchQuery] = useState("");

    // Application Modal & JD Read Mode Modal
    const [activeJobForModal, setActiveJobForModal] = useState(null);
    const [activeJdJob, setActiveJdJob] = useState(null);
    const [whatsappModalOpen, setWhatsappModalOpen] = useState(false);
    const [waName, setWaName] = useState("");
    const [waPhone, setWaPhone] = useState("");
    const [waLocation, setWaLocation] = useState("");
    const [waExp, setWaExp] = useState("");
    const [waGender, setWaGender] = useState("");
    const [waRole, setWaRole] = useState("");
    const [applicantName, setApplicantName] = useState("");
    const [applicantPhone, setApplicantPhone] = useState("");
    const [applicantEmail, setApplicantEmail] = useState("");
    const [applicantExp, setApplicantExp] = useState("");
    const [applicantGender, setApplicantGender] = useState("");
    const [applicantBranch, setApplicantBranch] = useState("Kharadi");
    const [applicantNote, setApplicantNote] = useState("");
    const [applicantResume, setApplicantResume] = useState("");
    const [resumeMode, setResumeMode] = useState("pdf");
    const [applicantResumeFile, setApplicantResumeFile] = useState(null);
    const [submitting, setSubmitting] = useState(false);
    const [submittedSuccess, setSubmittedSuccess] = useState(false);
    const [submitError, setSubmitError] = useState("");


    // Filtered jobs
    const filteredJobs = useMemo(() => {
        return jobs.filter((job) => {
            if (job.status && job.status.toLowerCase() === "closed") return false;

            const matchesDept =
                selectedDepartment === "All" ||
                (job.department || "")
                    .toLowerCase()
                    .includes(selectedDepartment.toLowerCase());

            const matchesLoc =
                selectedLocation === "All" ||
                (job.location || "")
                    .toLowerCase()
                    .includes(selectedLocation.toLowerCase());

            const q = searchQuery.trim().toLowerCase();
            const matchesSearch =
                !q ||
                (job.title || "").toLowerCase().includes(q) ||
                (job.description || "").toLowerCase().includes(q) ||
                (job.requirements || "").toLowerCase().includes(q) ||
                (job.location || "").toLowerCase().includes(q) ||
                (job.genderCriteria || "").toLowerCase().includes(q);

            return matchesDept && matchesLoc && matchesSearch;
        });
    }, [jobs, selectedDepartment, selectedLocation, searchQuery]);

    // Open quick apply modal
    const openApplyModal = (job) => {
        setActiveJobForModal(job);
        setApplicantName("");
        setApplicantPhone("");
        setApplicantEmail("");
        setApplicantExp("");
        setApplicantGender("");
        setApplicantBranch(
            job.location?.includes("Kharadi")
                ? "Kharadi"
                : job.location?.includes("Dighi")
                    ? "Dighi"
                    : job.location?.includes("Katraj")
                        ? "Katraj"
                        : job.location?.includes("Wakad")
                            ? "Wakad"
                            : "Kharadi"
        );
        setApplicantNote("");
        setApplicantResume("");
        setResumeMode("pdf");
        setApplicantResumeFile(null);
        setSubmitError("");
        setSubmittedSuccess(false);
    };

    // Submit application online (syncs directly with Admin panel & CRM career_leads)
    const handleSubmitApplication = async (e) => {
        e.preventDefault();
        if (!applicantName || !applicantPhone) return;

        const trimmedResume = String(applicantResume || "").trim();
        if (resumeMode === "pdf") {
            if (!applicantResumeFile) {
                setSubmitError("Please upload your resume as a PDF file.");
                return;
            }
            const isPdf =
                /\.pdf$/i.test(applicantResumeFile.name || "") ||
                applicantResumeFile.type === "application/pdf";
            if (!isPdf) {
                setSubmitError("Only PDF (.pdf) resume files are allowed.");
                return;
            }
            if (applicantResumeFile.size > 10 * 1024 * 1024) {
                setSubmitError("Resume PDF must be smaller than 10 MB.");
                return;
            }
        } else {
            if (!trimmedResume) {
                setSubmitError("Please provide your Google Drive resume link.");
                return;
            }
            if (!/^https:\/\/(drive|docs)\.google\.com\//i.test(trimmedResume)) {
                setSubmitError("Please enter a valid Google Drive link (starting with https://drive.google.com/ or https://docs.google.com/).");
                return;
            }
        }

        setSubmitting(true);
        setSubmitError("");
        try {
            const urlParams = typeof window !== "undefined" ? new URLSearchParams(window.location.search) : null;
            await careerService.createApplication({
                jobId: activeJobForModal ? activeJobForModal.id : 0,
                jobTitle: activeJobForModal
                    ? activeJobForModal.title
                    : "General Career Application",
                name: applicantName,
                phone: applicantPhone,
                email: applicantEmail,
                experience: applicantExp,
                gender: applicantGender,
                preferredBranch: applicantBranch,
                note: applicantNote,
                source: "Website Careers",
                utm_source: urlParams?.get("utm_source") || "",
                utm_medium: urlParams?.get("utm_medium") || "",
                utm_campaign: urlParams?.get("utm_campaign") || "",
                utm_content: urlParams?.get("utm_content") || "",
                ...(resumeMode === "pdf" && applicantResumeFile
                    ? { resume: applicantResumeFile, resumeName: applicantResumeFile.name }
                    : trimmedResume
                        ? { resume: trimmedResume, resumeUrl: trimmedResume, resumeName: "Google Drive Link" }
                        : {}),
            });

            setSubmittedSuccess(true);
            setTimeout(() => {
                setActiveJobForModal(null);
                setSubmittedSuccess(false);
            }, 3000);
        } catch (err) {
            setSubmitError(err?.message || "Unable to submit application. Please check your details and try again.");
        } finally {
            setSubmitting(false);
        }
    };

    const openWhatsAppModal = (job = null) => {
        setWaName("");
        setWaPhone("");
        setWaLocation("");
        setWaExp("");
        setWaGender("");
        setWaRole(job?.title || "");
        setWhatsappModalOpen(true);
    };

    const handleWhatsAppFormSubmit = (e) => {
        e.preventDefault();
        if (!waName.trim() || !waPhone.trim()) return;
        const message = [
            `Name: ${waName.trim()}`,
            `Phone No.: ${waPhone.trim()}`,
            `Location: ${waLocation.trim() || "Not specified"}`,
            `experience: ${waExp.trim() || "Not specified"}`,
            `Gender: ${waGender.trim() || "Not specified"}`,
            `Role: ${waRole.trim() || "General Application"}`,
        ].join("\n");
        const url = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
        if (typeof window !== "undefined") {
            window.open(url, "_blank", "noopener,noreferrer");
        }
        setWhatsappModalOpen(false);
    };

    const handleExplore = () => {
        const section = document.getElementById("open-roles");
        if (section) {
            section.scrollIntoView({ behavior: "smooth", block: "start" });
        }
    };

    return (
        <div className="career-luxury-page">
            <Header />

            <main>
                {/* 1. FLAGSHIP EDITORIAL HERO */}
                <section className="career-hero">
                    <div className="career-hero__bg-wrap">
                        {customHeroBg && (
                            <Image
                                src={customHeroBg}
                                alt="Join Pune Property Investors Advisory Team"
                                fill
                                priority
                                sizes="100vw"
                                className="career-hero__bg-img"
                            />
                        )}
                        <div className="career-hero__overlay" />
                    </div>

                    <div className="container career-hero__content">
                        <div className="career-hero__text-block">
                            <h1 className="career-hero__title">
                                <span className="career-hero__title-primary">Find Your Place.</span>{" "}
                                <em className="career-hero__title-accent">Build Your Future.</em>
                            </h1>

                            <p className="career-hero__subtitle">
                                Join a dynamic team that&apos;s shaping the future of real estate in Pune. Explore exciting career opportunities, learn from experienced industry professionals, and unlock your true potential in a growth-driven environment.
                            </p>
                        </div>

                        {/* Live Recruitment Metrics Card */}
                        <div ref={statsRef} className="career-stats-card">
                            {careerStats.map((stat) => (
                                <div key={stat.label} className="career-stat-item">
                                    <div className="career-stat-value">
                                        <AnimatedStatNumber
                                            target={stat.target}
                                            prefix={stat.prefix}
                                            suffix={stat.suffix}
                                            started={statsStarted}
                                        />
                                    </div>
                                    <div className="career-stat-label">{stat.label}</div>
                                    <div className="career-stat-sub">{stat.sub}</div>
                                </div>
                            ))}
                        </div>
                    </div>
                </section>

                <div className="container career-body-wrap">
                    {/* 3. LIFE & CULTURE AT PPI */}
                    <section className="career-culture-block">
                        <div className="career-culture__grid">
                            <div className="career-culture__media">
                                <div className="career-culture-img-wrap" style={{ aspectRatio: "4 / 3" }}>
                                    {activeCultureImages.map((imgSrc, idx) => (
                                        <img
                                            key={`${imgSrc}-${idx}`}
                                            src={imgSrc}
                                            alt={`PPI Corporate Culture ${idx + 1}`}
                                            className="career-culture-img"
                                            style={{
                                                position: idx === 0 ? "relative" : "absolute",
                                                inset: 0,
                                                width: "100%",
                                                height: "100%",
                                                objectFit: "cover",
                                                opacity: idx === (cultureSlideIdx % activeCultureImages.length) ? 1 : 0,
                                                transition: "opacity 0.7s ease-in-out",
                                            }}
                                        />
                                    ))}
                                </div>
                            </div>

                            <div className="career-culture__content">
                                <span className="career-section-tag">LIFE AT PPI</span>
                                <h2 className="career-section-heading">
                                    More Than a Job. <em>A Launchpad.</em>
                                </h2>
                                <p className="career-lead-text">
                                    At Pune Property Investors, we believe when our people grow, our company thrives. We cultivate an energetic, transparent, and collaborative workplace where dedication is rewarded immediately.
                                </p>
                                <ul className="career-culture-list">
                                    <li>
                                        <CheckCircle2 size={18} className="check-icon" />
                                        <span><strong>Continuous Learning:</strong> Weekly masterclasses on real estate legal due diligence, client negotiations, and RERA compliance.</span>
                                    </li>
                                    <li>
                                        <CheckCircle2 size={18} className="check-icon" />
                                        <span><strong>Meritocracy &amp; Equality:</strong> 100% transparent promotion criteria with fast-track growth into Team Lead, Team Manager, and Branch Manager roles.</span>
                                    </li>
                                    <li>
                                        <CheckCircle2 size={18} className="check-icon" />
                                        <span><strong>Supportive Work Environment:</strong> State-of-the-art office infrastructure, CRM software, and verified buyer leads.</span>
                                    </li>
                                </ul>
                            </div>
                        </div>
                    </section>

                    {/* 4. HIRING PROCESS (4 STEPS) */}
                    <section className="career-process-block">
                        <div className="career-section-header">
                            <span className="career-section-tag">HOW WE HIRE</span>
                            <h2 className="career-section-heading">
                                Simple, Transparent <em>4-Step Process.</em>
                            </h2>
                            <p className="career-section-sub">
                                We value your time. Our hiring cycle is streamlined to get you started quickly.
                            </p>
                        </div>

                        <div className="career-process-grid">
                            {HIRING_STEPS.map((step) => (
                                <div key={step.step} className="career-process-card">
                                    <div className="career-process-card__top">
                                        <div className="career-process-num">{step.step}</div>
                                    </div>
                                    <div className="career-process-card__body">
                                        <h4 className="career-process-title">{step.title}</h4>
                                        <p className="career-process-desc">{step.desc}</p>
                                        <span className="career-process-short">{step.shortDesc}</span>
                                    </div>
                                </div>
                            ))}
                        </div>
                    </section>

                    {/* 5. INTERACTIVE VACANCIES MATRIX (#open-roles) */}
                    <section className="career-openings-section" id="open-roles">
                        <div className="career-openings-header">
                            <div>
                                <span className="career-section-tag">
                                    CURRENT VACANCIES ({filteredJobs.length})
                                </span>
                                <h2 className="career-section-heading">
                                    Explore Immediate <em>Open Positions.</em>
                                </h2>
                                <p className="career-openings-sub">
                                    All roles are active and managed directly by our Kharadi recruitment desk.
                                </p>
                            </div>

                            <a
                                href={`mailto:${CAREERS_EMAIL}`}
                                className="career-email-link"
                            >
                                <Mail size={16} />
                                <span>Send CV via Email</span>
                            </a>
                        </div>

                        {/* Filter Matrix */}
                        <div className="career-filters-wrap">
                            {/* Department Tabs */}
                            <div className="career-dept-tabs">
                                {[
                                    { id: "All", label: "All Openings", shortLabel: "All Roles" },
                                    { id: "Admin", label: "Admin & Operations", shortLabel: "Admin & Ops" },
                                    { id: "Sales", label: "Sales & Advisory", shortLabel: "Sales" },
                                ].map((tab) => (
                                    <button
                                        key={tab.id}
                                        type="button"
                                        className={`career-tab-btn ${selectedDepartment === tab.id ? "active" : ""
                                            }`}
                                        onClick={() => setSelectedDepartment(tab.id)}
                                    >
                                        <span className="career-tab-label-full">{tab.label}</span>
                                        <span className="career-tab-label-short">{tab.shortLabel}</span>
                                    </button>
                                ))}
                            </div>

                            {/* Branch Location Pills & Search Bar */}
                            <div className="career-filters-bar">
                                <div className="career-loc-pills">
                                    {[
                                        { id: "All", label: "All Locations", showPin: false },
                                        { id: "Kharadi", label: "Kharadi (HQ)", showPin: true },
                                        { id: "Dighi", label: "Dighi", showPin: true },
                                        { id: "Katraj", label: "Katraj", showPin: true },
                                        { id: "Wakad", label: "Wakad", showPin: true },
                                    ].map((loc) => (
                                        <button
                                            key={loc.id}
                                            type="button"
                                            className={`career-loc-pill ${selectedLocation === loc.id ? "active" : ""
                                                }`}
                                            onClick={() => setSelectedLocation(loc.id)}
                                            style={{ display: "inline-flex", alignItems: "center", gap: "5px" }}
                                        >
                                            {loc.showPin && (
                                                <svg
                                                    width="13"
                                                    height="13"
                                                    viewBox="0 0 24 24"
                                                    fill="currentColor"
                                                    aria-hidden="true"
                                                    style={{ flexShrink: 0 }}
                                                >
                                                    <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5A2.5 2.5 0 1 1 12 6.5a2.5 2.5 0 0 1 0 5z" />
                                                </svg>
                                            )}
                                            <span>{loc.label}</span>
                                        </button>
                                    ))}
                                </div>

                                <div className="career-search-box">
                                    <Search size={16} className="career-search-icon" />
                                    <input
                                        type="text"
                                        placeholder="Search role, keyword, branch..."
                                        value={searchQuery}
                                        onChange={(e) => setSearchQuery(e.target.value)}
                                        className="career-search-input"
                                    />
                                    {searchQuery && (
                                        <button
                                            type="button"
                                            onClick={() => setSearchQuery("")}
                                            className="career-search-clear"
                                            aria-label="Clear search"
                                        >
                                            <X size={14} />
                                        </button>
                                    )}
                                </div>
                            </div>
                        </div>

                        {/* Jobs Grid */}
                    {jobsError ? <p role="alert">Unable to load openings. <button onClick={retry}>Retry</button></p> : loading && !data ? <p role="status">Loading openings…</p> : filteredJobs.length === 0 ? (
                            <div className="career-no-roles">
                                <Briefcase size={44} className="career-no-roles-icon" />
                                <h3>No openings found matching your filter criteria.</h3>
                                <p>Try selecting &quot;All Openings&quot; or clear your search keyword.</p>
                                <button
                                    type="button"
                                    onClick={() => {
                                        setSelectedDepartment("All");
                                        setSelectedLocation("All");
                                        setSearchQuery("");
                                    }}
                                    className="career-reset-btn"
                                >
                                    Reset Filters
                                </button>
                            </div>
                        ) : (
                            <div className="career-jobs-grid">
                                {filteredJobs.map((job) => (
                                    <article key={job.id} className="career-job-card career-job-card--editorial">
                                        {/* Clean Role Image Banner */}
                                        <div
                                            className="career-job-card__media career-job-card__media--clean"
                                            onClick={() => setActiveJdJob(job)}
                                            role="button"
                                            tabIndex={0}
                                            onKeyDown={(e) => {
                                                if (e.key === "Enter" || e.key === " ") {
                                                    e.preventDefault();
                                                    setActiveJdJob(job);
                                                }
                                            }}
                                        >
                                            {(() => {
                                                const zoom = Math.min(200, Math.max(50, Number(job.imageAdjustment?.zoom) || 100)) / 100;
                                                const posX = job.imageAdjustment?.posX !== undefined ? Number(job.imageAdjustment.posX) : 50;
                                                const posY = job.imageAdjustment?.posY !== undefined ? Number(job.imageAdjustment.posY) : 50;
                                                const imgSrc = getJobImage(job);
                                        if (!imgSrc) return null;
                                                return (
                                                    <>
                                                        {zoom < 1 && (
                                                            <Image
                                                                src={imgSrc}
                                                                alt=""
                                                                aria-hidden="true"
                                                                fill
                                                                sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 380px"
                                                                className="career-job-card__img"
                                                                style={{
                                                                    objectFit: "cover",
                                                                    objectPosition: `${posX}% ${posY}%`,
                                                                    filter: "blur(18px) brightness(0.75)",
                                                                    transform: "scale(1.15)",
                                                                    pointerEvents: "none",
                                                                }}
                                                            />
                                                        )}
                                                        <Image
                                                            src={imgSrc}
                                                            alt={job.title}
                                                            fill
                                                            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 380px"
                                                            className="career-job-card__img"
                                                            style={{
                                                                objectFit: zoom < 1 ? "contain" : "cover",
                                                                objectPosition: `${posX}% ${posY}%`,
                                                                transform: zoom !== 1 ? `scale(${zoom})` : undefined,
                                                                transformOrigin: `${posX}% ${posY}%`,
                                                            }}
                                                        />
                                                    </>
                                                );
                                            })()}
                                        </div>

                                        {/* Editorial Card Body matching reference layout */}
                                        <div className="career-job-card__body career-job-card__body--editorial">
                                            <h3
                                                className="career-job-title career-job-title--editorial"
                                                title={job.title}
                                                onClick={() => setActiveJdJob(job)}
                                            >
                                                {job.title}
                                            </h3>

                                            <div className="career-job-location-line">
                                                <MapPin size={12} className="career-job-location-icon" />
                                                <span>{String(job.location ?? "").toUpperCase()}</span>
                                            </div>

                                            {(job.experience || job.genderCriteria) && (
                                                <div className="career-job-editorial-meta">
                                                    {job.experience && (
                                                        <span className="career-job-editorial-chip">
                                                            <Clock size={12} />
                                                            <span>{job.experience}</span>
                                                        </span>
                                                    )}
                                                    {job.genderCriteria && (
                                                        <span
                                                            className={`career-job-editorial-chip ${
                                                                (job.genderCriteria || "").toLowerCase().includes("female")
                                                                    ? "career-job-editorial-chip--gender"
                                                                    : ""
                                                            }`}
                                                        >
                                                            <Sparkles size={11} />
                                                            <span>{job.genderCriteria}</span>
                                                        </span>
                                                    )}
                                                </div>
                                            )}

                                            <p className="career-job-desc career-job-desc--editorial">
                                                {job.description}
                                            </p>

                                            <div
                                                className="career-job-readmore-row"
                                                style={{
                                                    display: "flex",
                                                    alignItems: "center",
                                                    justifyContent: "space-between",
                                                    gap: 10,
                                                    flexWrap: "wrap",
                                                }}
                                            >
                                                <button
                                                    type="button"
                                                    onClick={() => setActiveJdJob(job)}
                                                    className="career-readmore-btn"
                                                >
                                                    <span>Read more</span>
                                                    <ChevronRight size={16} />
                                                </button>

                                                <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                                                    <button
                                                        type="button"
                                                        onClick={() => openWhatsAppModal(job)}
                                                        className="career-action-btn--whatsapp-icon"
                                                        style={{ width: 38, height: 38, minWidth: 38 }}
                                                        title="WhatsApp HR"
                                                        aria-label="WhatsApp HR"
                                                    >
                                                        <FaWhatsapp size={19} />
                                                    </button>
                                                    <button
                                                        type="button"
                                                        onClick={() => openApplyModal(job)}
                                                        className="career-action-btn career-action-btn--apply"
                                                        style={{
                                                            flex: "0 0 auto",
                                                            height: 38,
                                                            padding: "0 14px",
                                                            fontSize: "0.84rem",
                                                        }}
                                                    >
                                                        <span>Apply Now</span>
                                                        <ArrowRight size={14} />
                                                    </button>
                                                </div>
                                            </div>
                                        </div>
                                    </article>
                                ))}
                            </div>
                        )}
                    </section>

                    {/* 6. CANDIDATE FAQ BLOCK */}
                    <section className="career-faq-block">
                        <div className="career-section-header">
                            <span className="career-section-tag">QUESTIONS &amp; ANSWERS</span>
                            <h2 className="career-section-heading">
                                Frequently Asked <em>Candidate Questions.</em>
                            </h2>
                        </div>

                        <div className="career-faq-grid">
                            {FAQS.map((faq) => (
                                <div key={faq.q} className="career-faq-card">
                                    <div className="career-faq-q">
                                        <HelpCircle size={18} className="faq-icon" />
                                        <h4>{faq.q}</h4>
                                    </div>
                                    <p className="career-faq-a">{faq.a}</p>
                                </div>
                            ))}
                        </div>
                    </section>

                    {/* 7. GENERAL HR HELPLINE BANNER */}
                    <section className="career-helpline-banner">
                        <div className="helpline-banner__content">
                            <span className="helpline-banner__tag">GENERAL TALENT POOL</span>
                            <h2 className="helpline-banner__title">
                                Don&apos;t See an Exact Match for Your Profile?
                            </h2>
                            <p className="helpline-banner__desc">
                                We are always keen to speak with driven real estate professionals, marketers, and operations leaders.
                                Send your resume directly to our recruitment team.
                            </p>
                            <div className="helpline-banner__actions">
                                <a
                                    href={`mailto:${CAREERS_EMAIL}`}
                                    className="helpline-btn helpline-btn--email"
                                >
                                    <Mail size={16} />
                                    <span>{CAREERS_EMAIL}</span>
                                </a>
                                <button
                                    type="button"
                                    onClick={() => openWhatsAppModal(null)}
                                    className="helpline-btn helpline-btn--whatsapp"
                                >
                                    <FaWhatsapp size={16} />
                                    <span>WhatsApp Direct Connect</span>
                                </button>
                            </div>
                        </div>
                    </section>
                </div>
            </main>

            {/* JD Read Mode Modal */}
            {activeJdJob && (
                <div
                    className="career-modal-backdrop"
                    onClick={(e) => {
                        if (e.target === e.currentTarget) setActiveJdJob(null);
                    }}
                >
                    <div className="career-modal career-jd-modal" role="dialog" aria-modal="true" aria-label={`Job description for ${activeJdJob.title}`}>
                        <button
                            type="button"
                            onClick={() => setActiveJdJob(null)}
                            className="career-modal-close"
                            aria-label="Close job description"
                        >
                            <X size={20} />
                        </button>

                        <div className="career-jd-modal__hero">
                            {(() => {
                                const zoom = Math.min(200, Math.max(50, Number(activeJdJob.imageAdjustment?.zoom) || 100)) / 100;
                                const posX = activeJdJob.imageAdjustment?.posX !== undefined ? Number(activeJdJob.imageAdjustment.posX) : 50;
                                const posY = activeJdJob.imageAdjustment?.posY !== undefined ? Number(activeJdJob.imageAdjustment.posY) : 50;
                                const imgSrc = getJobImage(activeJdJob);
                                if (!imgSrc) return null;
                                return (
                                    <>
                                        {zoom < 1 && (
                                            <Image
                                                src={imgSrc}
                                                alt=""
                                                aria-hidden="true"
                                                fill
                                                sizes="640px"
                                                className="career-jd-modal__hero-img"
                                                style={{
                                                    objectFit: "cover",
                                                    objectPosition: `${posX}% ${posY}%`,
                                                    filter: "blur(18px) brightness(0.75)",
                                                    transform: "scale(1.15)",
                                                    pointerEvents: "none",
                                                }}
                                            />
                                        )}
                                        <Image
                                            src={imgSrc}
                                            alt={activeJdJob.title}
                                            fill
                                            sizes="640px"
                                            className="career-jd-modal__hero-img"
                                            style={{
                                                objectFit: zoom < 1 ? "contain" : "cover",
                                                objectPosition: `${posX}% ${posY}%`,
                                                transform: zoom !== 1 ? `scale(${zoom})` : undefined,
                                                transformOrigin: `${posX}% ${posY}%`,
                                            }}
                                        />
                                    </>
                                );
                            })()}
                            <div className="career-jd-modal__hero-overlay" />
                            <div className="career-jd-modal__hero-badges">
                                <span className="career-job-dept-pill">{activeJdJob.department}</span>
                                <span className="career-job-type">{activeJdJob.type}</span>
                            </div>
                        </div>

                        <div className="career-jd-modal__content">
                            <div className="career-modal-badge">JOB DESCRIPTION — READ MODE</div>
                            <h2 className="career-jd-modal__title">{activeJdJob.title}</h2>

                            <div className="career-job-meta-row" style={{ marginBottom: 16 }}>
                                <div className="career-meta-tag">
                                    <MapPin size={12} className="meta-icon" />
                                    <span>{activeJdJob.location}</span>
                                </div>
                                {activeJdJob.experience && (
                                    <div className="career-meta-tag">
                                        <Clock size={12} className="meta-icon" />
                                        <span>{activeJdJob.experience}</span>
                                    </div>
                                )}
                                {activeJdJob.genderCriteria && (
                                    <div className="career-meta-tag career-meta-tag--criteria">
                                        <Sparkles size={11} className="meta-icon" />
                                        <span>{activeJdJob.genderCriteria}</span>
                                    </div>
                                )}
                            </div>

                            {activeJdJob.salary && (
                                <div className="career-job-salary" style={{ marginBottom: 18 }}>
                                    <DollarSign size={14} />
                                    <span>{activeJdJob.salary}</span>
                                </div>
                            )}

                            <div className="career-jd-section">
                                <h4 className="career-jd-section__heading">Role Overview</h4>
                                <p className="career-jd-section__text">{activeJdJob.description}</p>
                            </div>

                            {activeJdJob.requirements && (
                                <div className="career-jd-section">
                                    <h4 className="career-jd-section__heading">Key Requirements &amp; Responsibilities</h4>
                                    <ul className="career-jd-section__list">
                                        {String(activeJdJob.requirements)
                                            .split(/\r?\n|•/)
                                            .map((line) => line.trim())
                                            .filter(Boolean)
                                            .map((line, idx) => (
                                                <li key={idx}>
                                                    <CheckCircle2 size={15} className="career-jd-check" />
                                                    <span>{line}</span>
                                                </li>
                                            ))}
                                    </ul>
                                </div>
                            )}
                        </div>

                        <div className="career-jd-modal__actions">
                            <button
                                type="button"
                                onClick={() => {
                                    const job = activeJdJob;
                                    setActiveJdJob(null);
                                    openWhatsAppModal(job);
                                }}
                                className="career-action-btn--whatsapp-icon"
                                title="WhatsApp HR"
                                aria-label="WhatsApp HR"
                            >
                                <FaWhatsapp size={20} />
                            </button>
                            <button
                                type="button"
                                onClick={() => {
                                    const jobToApply = activeJdJob;
                                    setActiveJdJob(null);
                                    openApplyModal(jobToApply);
                                }}
                                className="career-action-btn career-action-btn--apply"
                            >
                                <span>Apply Online</span>
                                <ArrowRight size={15} />
                            </button>
                        </div>
                    </div>
                </div>
            )}

            {/* Quick Application Modal */}
            {activeJobForModal && (
                <div
                    className="career-modal-backdrop"
                    onClick={(e) => {
                        if (e.target === e.currentTarget) setActiveJobForModal(null);
                    }}
                >
                    <div className="career-modal" role="dialog" aria-modal="true">
                        <button
                            type="button"
                            onClick={() => setActiveJobForModal(null)}
                            className="career-modal-close"
                            aria-label="Close modal"
                        >
                            <X size={20} />
                        </button>

                        <div className="career-modal-header">
                            <div className="career-modal-badge">DIRECT APPLICATION</div>
                            <h3 className="career-modal-title">
                                Apply for {activeJobForModal.title}
                            </h3>
                            <p className="career-modal-sub">
                                Branch: {activeJobForModal.location} • {activeJobForModal.department}
                            </p>
                        </div>

                        {submittedSuccess ? (
                            <div className="career-modal-success">
                                <CheckCircle2 size={48} className="success-icon" />
                                <h4>Application Submitted Successfully!</h4>
                                <p>
                                    Thank you, <strong>{applicantName}</strong>. Our HR team has received your application and will review your profile within 24 to 48 hours.
                                </p>
                            </div>
                        ) : (
                            <form onSubmit={handleSubmitApplication} className="career-modal-form">
                                <div className="modal-form-group">
                                    <label htmlFor="applicant-name">Full Name *</label>
                                    <input
                                        id="applicant-name"
                                        type="text"
                                        required
                                        placeholder="Enter your full name"
                                        value={applicantName}
                                        onChange={(e) => setApplicantName(e.target.value)}
                                        className="modal-input"
                                    />
                                </div>

                                <div className="modal-form-row">
                                    <div className="modal-form-group">
                                        <label htmlFor="applicant-phone">Mobile Number *</label>
                                        <input
                                            id="applicant-phone"
                                            type="tel"
                                            required
                                            placeholder="+91 98765 43210"
                                            value={applicantPhone}
                                            onChange={(e) => setApplicantPhone(e.target.value)}
                                            className="modal-input"
                                        />
                                    </div>
                                    <div className="modal-form-group">
                                        <label htmlFor="applicant-email">Email Address</label>
                                        <input
                                            id="applicant-email"
                                            type="email"
                                            placeholder="you@example.com"
                                            value={applicantEmail}
                                            onChange={(e) => setApplicantEmail(e.target.value)}
                                            className="modal-input"
                                        />
                                    </div>
                                </div>

                                <div className="modal-form-row">
                                    <div className="modal-form-group">
                                        <label htmlFor="applicant-exp">Experience</label>
                                        <select
                                            id="applicant-exp"
                                            value={applicantExp}
                                            onChange={(e) => setApplicantExp(e.target.value)}
                                            className="modal-input"
                                        >
                                            <option value="">Select Experience</option>
                                            <option value="Fresher">Fresher (0 Years)</option>
                                            <option value="1-2 Years">1 – 2 Years</option>
                                            <option value="2-4 Years">2 – 4 Years</option>
                                            <option value="5+ Years">5+ Years</option>
                                        </select>
                                    </div>
                                    <div className="modal-form-group">
                                        <label htmlFor="applicant-gender">Gender</label>
                                        <select
                                            id="applicant-gender"
                                            value={applicantGender}
                                            onChange={(e) => setApplicantGender(e.target.value)}
                                            className="modal-input"
                                        >
                                            <option value="">Select Gender</option>
                                            <option value="Female">Female</option>
                                            <option value="Male">Male</option>
                                            <option value="Other">Other</option>
                                        </select>
                                    </div>
                                </div>

                                <div className="modal-form-group">
                                    <label htmlFor="applicant-branch">Preferred Branch Location</label>
                                    <select
                                        id="applicant-branch"
                                        value={applicantBranch}
                                        onChange={(e) => setApplicantBranch(e.target.value)}
                                        className="modal-input"
                                    >
                                        <option value="Kharadi">Kharadi Headquarters</option>
                                        <option value="Dighi">Dighi Branch</option>
                                        <option value="Katraj">Katraj Branch</option>
                                        <option value="Wakad">Wakad Branch</option>
                                    </select>
                                </div>

                                <div className="modal-form-group">
                                    <label htmlFor={resumeMode === "pdf" ? "applicant-resume-pdf" : "applicant-resume"}>
                                        Resume (PDF Upload or Google Drive URL) *
                                    </label>
                                    <div style={{ display: "flex", gap: "8px", marginBottom: "8px" }}>
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setResumeMode("pdf");
                                                setSubmitError("");
                                            }}
                                            style={{
                                                flex: 1,
                                                padding: "7px 12px",
                                                borderRadius: "8px",
                                                border: resumeMode === "pdf" ? "1.5px solid #0d9488" : "1px solid #cbd5e1",
                                                background: resumeMode === "pdf" ? "#f0fdfa" : "#ffffff",
                                                color: resumeMode === "pdf" ? "#0f766e" : "#475569",
                                                fontWeight: 600,
                                                fontSize: "13px",
                                                cursor: "pointer",
                                            }}
                                        >
                                            Upload PDF
                                        </button>
                                        <button
                                            type="button"
                                            onClick={() => {
                                                setResumeMode("drive");
                                                setSubmitError("");
                                            }}
                                            style={{
                                                flex: 1,
                                                padding: "7px 12px",
                                                borderRadius: "8px",
                                                border: resumeMode === "drive" ? "1.5px solid #0d9488" : "1px solid #cbd5e1",
                                                background: resumeMode === "drive" ? "#f0fdfa" : "#ffffff",
                                                color: resumeMode === "drive" ? "#0f766e" : "#475569",
                                                fontWeight: 600,
                                                fontSize: "13px",
                                                cursor: "pointer",
                                            }}
                                        >
                                            Google Drive Link
                                        </button>
                                    </div>
                                    {resumeMode === "pdf" ? (
                                        <>
                                            <input
                                                id="applicant-resume-pdf"
                                                type="file"
                                                accept=".pdf,application/pdf"
                                                required
                                                onChange={(e) => setApplicantResumeFile(e.target.files?.[0] || null)}
                                                className="modal-input"
                                                style={{ padding: "8px 12px" }}
                                            />
                                            <small style={{ display: "block", marginTop: "4px", fontSize: "12px", color: "#64748b" }}>
                                                {applicantResumeFile
                                                    ? `Selected: ${applicantResumeFile.name}`
                                                    : "Upload your resume in PDF format (max 10 MB)."}
                                            </small>
                                        </>
                                    ) : (
                                        <>
                                            <input
                                                id="applicant-resume"
                                                type="url"
                                                required
                                                placeholder="https://drive.google.com/file/d/..."
                                                value={applicantResume}
                                                onChange={(e) => setApplicantResume(e.target.value)}
                                                className="modal-input"
                                            />
                                            <small style={{ display: "block", marginTop: "4px", fontSize: "12px", color: "#64748b" }}>
                                                Paste your shareable Google Drive link (set access to &ldquo;Anyone with the link&rdquo;).
                                            </small>
                                        </>
                                    )}
                                </div>

                                <div className="modal-form-group">
                                    <label htmlFor="applicant-note">Brief Introduction / Key Skills</label>
                                    <textarea
                                        id="applicant-note"
                                        rows={3}
                                        placeholder="Tell us briefly about your background and why you want to join PPI..."
                                        value={applicantNote}
                                        onChange={(e) => setApplicantNote(e.target.value)}
                                        className="modal-input modal-textarea"
                                    />
                                </div>

                                {submitError && (
                                    <div
                                        role="alert"
                                        style={{
                                            padding: "10px 12px",
                                            borderRadius: 8,
                                            background: "#fef2f2",
                                            border: "1px solid #fecaca",
                                            color: "#b91c1c",
                                            fontSize: "0.84rem",
                                            fontWeight: 500,
                                        }}
                                    >
                                        {submitError}
                                    </div>
                                )}

                                <button
                                    type="submit"
                                    disabled={submitting}
                                    className="modal-submit-btn"
                                >
                                    {submitting ? (
                                        <span>Submitting Application...</span>
                                    ) : (
                                        <>
                                            <span>Submit Application to HR</span>
                                            <Send size={16} />
                                        </>
                                    )}
                                </button>
                            </form>
                        )}
                    </div>
                </div>
            )}

            {/* WhatsApp Quick Apply Form Modal */}
            {whatsappModalOpen && (
                <div
                    className="career-modal-backdrop"
                    onClick={(e) => {
                        if (e.target === e.currentTarget) setWhatsappModalOpen(false);
                    }}
                >
                    <div className="career-modal" role="dialog" aria-modal="true" aria-label="Apply via WhatsApp">
                        <button
                            type="button"
                            onClick={() => setWhatsappModalOpen(false)}
                            className="career-modal-close"
                            aria-label="Close modal"
                        >
                            <X size={20} />
                        </button>

                        <div className="career-modal-header">
                            <span className="career-modal-tag">WHATSAPP HR CONNECT</span>
                            <h3>Send Details on WhatsApp</h3>
                            <p>Fill in your details below to message our HR team directly on WhatsApp.</p>
                        </div>

                        <form onSubmit={handleWhatsAppFormSubmit} className="career-modal-form">
                            <div className="modal-form-group">
                                <label htmlFor="wa-name">Name *</label>
                                <input
                                    id="wa-name"
                                    type="text"
                                    required
                                    placeholder="e.g. Rahul Sharma"
                                    value={waName}
                                    onChange={(e) => setWaName(e.target.value)}
                                    className="modal-input"
                                />
                            </div>

                            <div className="modal-form-row">
                                <div className="modal-form-group">
                                    <label htmlFor="wa-phone">Phone No. *</label>
                                    <input
                                        id="wa-phone"
                                        type="tel"
                                        required
                                        placeholder="10-digit mobile number"
                                        value={waPhone}
                                        onChange={(e) => setWaPhone(e.target.value)}
                                        className="modal-input"
                                    />
                                </div>
                                <div className="modal-form-group">
                                    <label htmlFor="wa-location">Location *</label>
                                    <select
                                        id="wa-location"
                                        required
                                        value={waLocation}
                                        onChange={(e) => setWaLocation(e.target.value)}
                                        className="modal-input"
                                    >
                                        <option value="">Select Location</option>
                                        <option value="Kharadi">Kharadi</option>
                                        <option value="Wakad">Wakad</option>
                                        <option value="Dighi">Dighi</option>
                                        <option value="Katraj">Katraj</option>
                                    </select>
                                </div>
                            </div>

                            <div className="modal-form-row">
                                <div className="modal-form-group">
                                    <label htmlFor="wa-exp">Experience *</label>
                                    <input
                                        id="wa-exp"
                                        type="text"
                                        required
                                        placeholder="e.g. Fresher / 2 Years"
                                        value={waExp}
                                        onChange={(e) => setWaExp(e.target.value)}
                                        className="modal-input"
                                    />
                                </div>
                                <div className="modal-form-group">
                                    <label htmlFor="wa-gender">Gender *</label>
                                    <select
                                        id="wa-gender"
                                        required
                                        value={waGender}
                                        onChange={(e) => setWaGender(e.target.value)}
                                        className="modal-input"
                                    >
                                        <option value="">Select Gender</option>
                                        <option value="Male">Male</option>
                                        <option value="Female">Female</option>
                                        <option value="Other">Other</option>
                                    </select>
                                </div>
                            </div>

                            <div className="modal-form-group">
                                <label htmlFor="wa-role">Role *</label>
                                <input
                                    id="wa-role"
                                    type="text"
                                    required
                                    placeholder="e.g. Relationship Manager"
                                    value={waRole}
                                    onChange={(e) => setWaRole(e.target.value)}
                                    className="modal-input"
                                />
                            </div>

                            <button
                                type="submit"
                                className="modal-submit-btn"
                                style={{ background: "#16a34a" }}
                            >
                                <FaWhatsapp size={17} />
                                <span>Send on WhatsApp</span>
                            </button>
                        </form>
                    </div>
                </div>
            )}

            <Footer />
        </div>
    );
}
