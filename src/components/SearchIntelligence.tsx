import { useEffect, useId, useRef, useState } from "react";
import { useLang } from "../i18n";
import ActivityDots from "./ActivityDots";

export type SearchIntelligencePhase = "idle" | "searching" | "matching" | "jobs" | "complete" | "error";

interface Props {
  phase: SearchIntelligencePhase;
  compact?: boolean;
  variant?: "core" | "hero" | "flow";
  announce?: boolean;
  /** JM-UX-54B: render dots only next to the context that is actually visible. */
  showActivity?: boolean;
  /** First-search core can sit just above the viewport; bring its status into view. */
  scrollOnActive?: boolean;
}

const STEP_IDS = ["profile", "analysis", "ai", "matching", "jobs"] as const;

function isActivePhase(phase: SearchIntelligencePhase): boolean {
  return phase === "searching" || phase === "matching";
}

function activeStep(phase: SearchIntelligencePhase): number {
  switch (phase) {
    case "searching": return 1;
    case "matching": return 3;
    case "jobs": return 4;
    case "complete": return 4;
    default: return -1;
  }
}

/**
 * Decorative, non-AI Career Intelligence layer. It only visualizes the real
 * search phase; it never starts work, fabricates progress or calls an API.
 */
export default function SearchIntelligence({ phase, compact = false, variant = "core", announce = true, showActivity = true, scrollOnActive = false }: Props) {
  const { t } = useLang();
  const ref = useRef<HTMLElement>(null);
  const [visible, setVisible] = useState(true);
  const gradientSuffix = useId().replace(/:/g, "");
  const glowId = `intelCoreGlow-${gradientSuffix}`;
  const ringId = `intelCoreRing-${gradientSuffix}`;
  const step = activeStep(phase);

  useEffect(() => {
    const node = ref.current;
    if (!node || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting));
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!scrollOnActive || !isActivePhase(phase)) return;
    const node = ref.current;
    if (!node || typeof node.scrollIntoView !== "function") return;
    const reducedMotion = typeof window.matchMedia === "function" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    node.scrollIntoView({ behavior: reducedMotion ? "auto" : "smooth", block: "start" });
  }, [phase, scrollOnActive]);

  if (variant === "flow") {
    return (
      <section
        ref={ref}
        className={`intelligence-flow intelligence-flow--${phase}${compact ? " is-compact" : ""}`}
        data-visible={visible ? "true" : "false"}
        aria-label={t("search.intelligence.flowAria")}
      >
        {announce && <span className="visually-hidden" role="status">{t(`search.intelligence.state.${phase}`)}</span>}
        <ol>
          {STEP_IDS.map((id, index) => (
            <li
              key={id}
              className={
                index === step
                  ? "is-active"
                  : index < step && !(phase === "jobs" && index >= 3)
                    ? "is-complete"
                    : ""
              }
              data-step={id}
            >
              <span className="intelligence-flow__node" aria-hidden="true" />
              <span>
                {showActivity && index === step && isActivePhase(phase)
                  ? t(phase === "searching" ? "search.searching" : "search.matching")
                  : t(`search.intelligence.step.${id}`)}
              </span>
              {showActivity && index === step && isActivePhase(phase) && <ActivityDots />}
            </li>
          ))}
        </ol>
      </section>
    );
  }

  return (
    <section
      ref={ref}
      className={`intelligence-core intelligence-core--${phase}${compact ? " is-compact" : ""}${variant === "hero" ? " is-hero" : ""}`}
      data-visible={visible ? "true" : "false"}
      aria-label={t("search.intelligence.aria")}
    >
      {announce && <span className="visually-hidden" role="status">{t(`search.intelligence.state.${phase}`)}</span>}
      <div className="intelligence-core__orbit" aria-hidden="true">
        <svg viewBox="0 0 240 240" focusable="false">
          <defs>
            <radialGradient id={glowId} cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor="rgba(255,255,255,.95)" />
              <stop offset="28%" stopColor="rgba(34,211,238,.9)" />
              <stop offset="100%" stopColor="rgba(14,116,144,0)" />
            </radialGradient>
            <linearGradient id={ringId} x1="0" x2="1">
              <stop offset="0%" stopColor="#22d3ee" />
              <stop offset="52%" stopColor="#60a5fa" />
              <stop offset="100%" stopColor="#fbbf24" />
            </linearGradient>
          </defs>
          <circle className="intelligence-core__halo" cx="120" cy="120" r="54" fill={`url(#${glowId})`} />
          <ellipse className="intelligence-core__ring intelligence-core__ring--a" cx="120" cy="120" rx="96" ry="56" style={{ stroke: `url(#${ringId})` }} />
          <ellipse className="intelligence-core__ring intelligence-core__ring--b" cx="120" cy="120" rx="58" ry="96" style={{ stroke: `url(#${ringId})` }} />
          <ellipse className="intelligence-core__ring intelligence-core__ring--c" cx="120" cy="120" rx="92" ry="92" style={{ stroke: `url(#${ringId})` }} />
          <circle className="intelligence-core__center" cx="120" cy="120" r="25" />
          <g className="intelligence-core__nodes">
            <circle cx="120" cy="24" r="5" /><circle cx="214" cy="120" r="5" />
            <circle cx="120" cy="216" r="5" /><circle cx="26" cy="120" r="5" />
          </g>
        </svg>
        <span className="intelligence-core__label intelligence-core__label--profile">
          {t("search.intelligence.node.profile")}
        </span>
        <span className="intelligence-core__label intelligence-core__label--skills">
          {t("search.intelligence.node.skills")}
        </span>
        <span className="intelligence-core__label intelligence-core__label--ats">
          {t("search.intelligence.node.ats")}
        </span>
        <span className="intelligence-core__label intelligence-core__label--jobs">
          {t("search.intelligence.node.jobs")}
        </span>
      </div>
      <div className="intelligence-core__copy">
        <p className="intelligence-core__eyebrow">{t("search.intelligence.eyebrow")}</p>
        <h2>{t("search.intelligence.title")}</h2>
        <p className="intelligence-core__state">
          <span>{t(`search.intelligence.state.${phase}`)}</span>
          {showActivity && isActivePhase(phase) && <ActivityDots />}
        </p>
      </div>
    </section>
  );
}
