"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { FaArrowUp, FaPhoneAlt } from "react-icons/fa";
import "./ScrollToTopButton.css";

function ScrollToTopButton() {
    const pathname = usePathname() || "";
    const normalizedPath = pathname.length > 1 ? pathname.replace(/\/+$/, "") : pathname;
    const isPropertyDetailPage =
        normalizedPath.startsWith("/property/") ||
        /^\/properties\/.+/.test(normalizedPath);
    const isHomePage = normalizedPath === "" || normalizedPath === "/";
    const showCallButton = isPropertyDetailPage || isHomePage;

    const [isVisible, setIsVisible] = useState(false);

    useEffect(() => {
        const handleScroll = () => {
            setIsVisible(window.scrollY > 300);
        };

        handleScroll();
        window.addEventListener("scroll", handleScroll, { passive: true });
        return () => window.removeEventListener("scroll", handleScroll);
    }, []);

    const scrollToTop = () => {
        window.scrollTo({ top: 0, behavior: "smooth" });
    };

    const callBtnClass = [
        "floating-call-btn",
        isVisible ? "is-visible is-shifted" : "",
        !isPropertyDetailPage && isHomePage ? "floating-call-btn--home-mobile" : "",
    ]
        .filter(Boolean)
        .join(" ");

    return (
        <>
            {showCallButton && (
                <a
                    href="tel:+917398174444"
                    className={callBtnClass}
                    aria-label="Call Pune Property Investors"
                    title="Call +91 73981 74444"
                >
                    <FaPhoneAlt />
                </a>
            )}
            <button
                type="button"
                className={`scroll-to-top${isVisible ? " is-visible" : ""}`}
                onClick={scrollToTop}
                aria-label="Scroll to top"
                title="Scroll to top"
            >
                <FaArrowUp />
            </button>
        </>
    );
}

export default ScrollToTopButton;

