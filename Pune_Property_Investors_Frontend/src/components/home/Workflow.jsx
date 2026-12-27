"use client";

import { useEffect, useRef, useState, useMemo } from "react";
import HomeSectionHeader from "./HomeSectionHeader";
import {
    MapPin,
    FileText,
    Users,
    Building2,
    KeyRound,
    Landmark,
    Headset,
    ArrowRight,
    Sparkles,
} from "lucide-react";
import { workflowService } from "../../services/workflow.service";
import "./Workflow.css";

const ICON_MAP = {
    MapPin,
    FileText,
    Users,
    Building2,
    KeyRound,
    Landmark,
    Headset,
    Sparkles,
};

import { usePublicData } from "../../hooks/usePublicData";

export default function Workflow({ previewData }) {
    const fetchedSteps = usePublicData(workflowService.list, Array.isArray(previewData?.steps) ? null : "", "workflow").data ?? [];
    const sectionRef = useRef(null);
    const [isVisible, setIsVisible] = useState(false);
    const activeSteps = useMemo(() => {
        const rawList = [...(previewData?.steps ?? fetchedSteps)].sort((a, b) => {
            const numA = Number(a.stepNumber ?? a.step_number ?? a.id ?? 0);
            const numB = Number(b.stepNumber ?? b.step_number ?? b.id ?? 0);
            return numA - numB;
        });

        return rawList.map((s) => {
            const iconName = s.iconName || s.icon_name || (typeof s.icon === "string" ? s.icon : null);
            const ResolvedIcon =
                (iconName && ICON_MAP[iconName]) ||
                (typeof s.icon === "function" ? s.icon : null) ||
                MapPin;

            return {
                ...s,
                icon: ResolvedIcon,
            };
        });
    }, [previewData?.steps, fetchedSteps]);

    useEffect(() => {
        const section = sectionRef.current;
        if (!section) return;

        const observer = new IntersectionObserver(
            ([entry]) => {
                if (entry.isIntersecting) {
                    setIsVisible(true);
                    observer.unobserve(section);
                }
            },
            {
                threshold: 0.15,
            }
        );

        observer.observe(section);
        return () => observer.disconnect();
    }, []);

    return (
        <section
            ref={sectionRef}
            className={`workflow-section ${isVisible ? "workflow-visible" : ""}`}
            id="workflow"
        >
            <div className="workflow-container">
                <HomeSectionHeader
                    eyebrow={previewData?.eyebrow || "HOW WE WORK"}
                    heading={previewData?.heading || "Your Seamless Property Journey"}
                    subtitle={
                        previewData?.subtitle ||
                        "From shortlisting verified projects to home loan assistance and key handover."
                    }
                />

                <div className="workflow-grid">
                    {activeSteps.map((step, index) => {
                        const Icon = step.icon;

                        return (
                            <div
                                className="workflow-step"
                                key={step.id || step.title || index}
                                style={{
                                    "--step-index": index,
                                }}
                            >
                                <div className="workflow-icon-wrap">
                                    <div className="workflow-icon-circle">
                                        <Icon size={32} strokeWidth={1.7} />
                                    </div>

                                    <span className="workflow-number">
                                        {String(step.stepNumber || index + 1).padStart(2, "0")}
                                    </span>
                                </div>

                                <h3>{step.title}</h3>

                                <p>{step.description}</p>

                                {index < activeSteps.length - 1 && (
                                    <ArrowRight
                                        className="workflow-arrow"
                                        size={22}
                                        strokeWidth={1.8}
                                        aria-hidden="true"
                                    />
                                )}
                            </div>
                        );
                    })}
                </div>
            </div>
        </section>
    );
}
