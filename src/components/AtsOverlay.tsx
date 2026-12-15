import { useState, useEffect, useMemo, useRef } from "react";
import { analyzeATS, type AtsAnalysisResponse, fetchModels } from "../api";
import type { Job, Profile, ModelOption } from "../types";
import type { ATSCriteriaV1 } from "../lib/profiles/contractTypes";
import { useLang } from "../i18n";
import { evaluateDescription } from "../lib/jobDescriptionReview";
import { ConsentGate } from "./ConsentGate";
import { PrivacyNotice } from "./PrivacyNotice";
import { acquireBodyScrollLock, releaseBodyScrollLock } from "../lib/scrollLock";

type Requirement = AtsAnalysisResponse["analysis"]["requirements"][0];
type Match = AtsAnalysisResponse["analysis"]["matches"][0];
type AIFormulation = NonNullable<AtsAnalysisResponse["ai"]["formulations"]>[0];
type Recommendation = AtsAnalysisResponse["recommendations"][0];

const FOCUSABLE =
  'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

interface Props {
  job: Job;
  profile: Profile | null;
  onClose: () => void;
  onAtsAnalyzed?: (result: AtsAnalysisResponse) => void;
  // Added for skill reconciliation
  cvHash?: string | null;
  activeAtsId?: string | null;
  activeSearchId?: string | null;
  criteria?: ATSCriteriaV1 | null;
  descriptionOrigin?: "original" | "reloaded" | "manual";
  onSkillAdded?: (skill: string) => Promise<void>;
}

function atsJobPayload(job: Job) {
  return {
    title: job.title,
    tags: job.tags,
    slug: job.slug,
    descriptionPlain: job.descriptionPlain,
    description: job.description,
    location: job.location,
    remote: job.remote,
    jobTypes: job.jobTypes,
    contractType: job.contractType,
    language: job.language,
  };
}

const STATUS_LABEL_MAP: Record<string, string> = {
  MATCHED: "ats.status.matched",
  PARTIAL: "ats.status.partial",
  GAP: "ats.status.gap",
  UNKNOWN: "ats.status.unknown",
  missing_evidence: "ats.status.missing_evidence",
} as const;

type InternalStatus = keyof typeof STATUS_LABEL_MAP;

function getUserFacingStatus(status: string): string {
  const key = STATUS_LABEL_MAP[status as InternalStatus];
  return key ? key : status;
}

export default function AtsOverlay({ job, profile, onClose, onAtsAnalyzed, criteria, descriptionOrigin = "original", onSkillAdded }: Props) {
  const { t, lang } = useLang();
  const [analysis, setAnalysis] = useState<AtsAnalysisResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [showAI, setShowAI] = useState(false);
  const [consentGiven, setConsentGiven] = useState(false);
  const [aiLoading, setAiLoading] = useState(false);
  const [aiError, setAiError] = useState("");
  const [models, setModels] = useState<ModelOption[]>([]);
  const [selectedModel, setSelectedModel] = useState<string | null>(null);
  const [reanalyzing, setReanalyzing] = useState(false);
  const [previousScore, setPreviousScore] = useState<number | null>(null);
  // ATS-RECONCILIATION-UI-POLISH-01: per-skill reconciliation states
  const [addedSkillKeys, setAddedSkillKeys] = useState<Set<string>>(new Set());
  const [recError, setRecError] = useState("");
  const [recNotice, setRecNotice] = useState("");
  const [manualOpen, setManualOpen] = useState(false);
  const [manualDraft, setManualDraft] = useState("");
  const [manualDescription, setManualDescription] = useState<string | null>(null);
  const [manualError, setManualError] = useState("");
  const [collapsedSections, setCollapsedSections] = useState<Record<string, boolean>>({});
  const [confirmedSkills, setConfirmedSkills] = useState<string[]>([]);
  const [retryNonce, setRetryNonce] = useState(0);
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);
  // Effektive Skill-Liste für API-Aufrufe: beginnt mit dem Prop-Wert und wird
  // durch bestätigte Skills lokal erweitert (der Parent rendert erst beim
  // Schließen des Overlays neu — der Ref verhindert veraltete Payloads).
  const effectiveSkillsRef = useRef(profile?.skills ?? "");

  // Nur der Skill-STRING ist für die Analyse relevant. Die Objekt-Identität
  // des Profils ändert sich bei jedem Parent-Render — als Effect-Dependency
  // würde sie jedes Reconciliation-Badge löschen und Folgeanfragen auslösen.
  const skillsForAts = profile?.skills ?? "";
  const jobForAnalysis = useMemo<Job>(() => {
    if (!manualDescription) return job;
    return {
      ...job,
      description: manualDescription,
      descriptionPlain: manualDescription,
      language: undefined,
    };
  }, [job, manualDescription]);
  const descriptionQuality = useMemo(
    () => evaluateDescription(manualDescription ?? job.descriptionPlain ?? job.description ?? ""),
    [manualDescription, job.descriptionPlain, job.description]
  );
  const descriptionSufficient = descriptionQuality.completeness === "sufficient";
  const effectiveDescriptionOrigin = manualDescription ? "manual" : descriptionOrigin;
  const noProfile = !skillsForAts.trim();
  const analysisJobPayload = useMemo(() => atsJobPayload(jobForAnalysis), [jobForAnalysis]);
  const analysisJobKey = useMemo(() => JSON.stringify(analysisJobPayload), [analysisJobPayload]);
  const targetRolesKey = JSON.stringify(profile?.targetRoles ?? []);
  const criteriaKey = JSON.stringify(criteria ?? null);

  useEffect(() => {
    setManualOpen(false);
    setManualDraft("");
    setManualDescription(null);
    setManualError("");
  }, [job]);

  // ATS_COCKPIT_CONTRACT: body scroll lock, focus into the dialog and focus
  // restore on close. The dialog stays mounted across loading/error/result.
  useEffect(() => {
    previousFocusRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    acquireBodyScrollLock();
    const focusTimer = window.setTimeout(() => {
      (closeButtonRef.current ?? dialogRef.current)?.focus({ preventScroll: true });
    }, 0);
    return () => {
      window.clearTimeout(focusTimer);
      releaseBodyScrollLock();
      const previous = previousFocusRef.current;
      window.setTimeout(() => {
        if (previous && document.contains(previous)) {
          previous.focus({ preventScroll: true });
        }
      }, 0);
    };
  }, []);

  useEffect(() => {
    // Neuer Job-/Profil-Kontext: Reconciliation-State zurücksetzen.
    setAddedSkillKeys(new Set());
    setConfirmedSkills([]);
    setRecError("");
    setRecNotice("");
    setPreviousScore(null);
    setReanalyzing(false);
    effectiveSkillsRef.current = skillsForAts;

    if (!skillsForAts.trim()) {
      setLoading(false);
      setError("");
      setAnalysis(null);
      return;
    }

    let cancelled = false;
    setLoading(true);
    setError("");
    analyzeATS(
      analysisJobPayload,
      { skills: skillsForAts, targetRoles: profile?.targetRoles ?? [], criteria: criteria ?? undefined },
      { enabled: false }
    )
      .then((result) => {
        if (cancelled) return;
        setAnalysis(result);
        onAtsAnalyzed?.(result);
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        const message = err instanceof Error ? err.message : String(err);
        setError(message || t("match.analysisError"));
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  // Language is an output/UI choice, not an analysis input. Switching the UI
  // language must not re-run the deterministic request or reset reconciliation.
  // Depend on serialized job/role/criteria content so a parent re-render with
  // identical values (e.g. after onSkillAdded) does not reset reconciliation.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [analysisJobKey, targetRolesKey, criteriaKey, onAtsAnalyzed, retryNonce]);

  useEffect(() => {
    const loadModels = async () => {
      try {
        const modelsData = await fetchModels();
        const loadedModels = modelsData?.models || [];
        setModels(loadedModels);
        if (modelsData?.recommendedModel) {
          setSelectedModel(modelsData.recommendedModel);
        } else if (loadedModels.length > 0) {
          setSelectedModel(loadedModels[0].id);
        }
      } catch {
        // Keep default model selection
      }
    };
    loadModels();
  }, []);

  const performAIAnalysis = async () => {
    if (!analysis || !profile) return;

    setAiLoading(true);
    setAiError("");

    try {
      // Nutzt die effektiven Skills (inkl. bestätigter Ergänzungen).
      const profileForAts = {
        skills: effectiveSkillsRef.current,
        targetRoles: profile?.targetRoles ?? [],
        criteria: criteria ?? undefined,
      };
      const refreshed = await analyzeATS(
        analysisJobPayload,
        profileForAts,
        { enabled: true, consent: true, ...(selectedModel ? { model: selectedModel } : {}), language: lang }
      );
      if (refreshed.analysis) {
        setAnalysis(refreshed);
      }
    } catch (err: unknown) {
      const message = err instanceof Error ? err.message : String(err);
      setAiError(message || t("match.aiError"));
    } finally {
      setAiLoading(false);
    }
  };

  // ATS-RECONCILIATION-UI-POLISH-01: Bestätigung + automatische Neubewertung.
  // Der Skill ist nach onSkillAdded bereits im ATS-Profil gespeichert —
  // schlägt nur die Neubewertung fehl, darf das NICHT als "nicht gespeichert"
  // dargestellt werden.
  const handleSkillConfirm = async (req: Requirement, key: string) => {
    if (!onSkillAdded || reanalyzing || addedSkillKeys.has(key)) return;
    const skill = String(req.text ?? "").trim();
    if (!skill) return;

    try {
      await onSkillAdded(skill);
    } catch (err: unknown) {
      // Speicher-/Validierungsfehler: keine Erfolgsmeldung, Ergebnis bleibt sichtbar.
      const message = err instanceof Error ? err.message : String(err);
      setRecError(message || t("cv.errorStoreUpdateFailed"));
      setRecNotice("");
      return;
    }

    // Explicitly update effectiveSkillsRef.current to include the new skill
    // before runReevaluation, so the duplicate check recognizes it.
    const currentSkills = effectiveSkillsRef.current?.split(",").map((s) => s.trim()).filter((s) => s) || [];
    if (!currentSkills.includes(skill)) {
      effectiveSkillsRef.current = currentSkills.concat(skill).join(", ");
    }

    setAddedSkillKeys((prev) => new Set(prev).add(key));
    setConfirmedSkills((prev) =>
      prev.some((existing) => existing.toLowerCase() === skill.toLowerCase()) ? prev : [...prev, skill]
    );
    setRecError("");
    await runReevaluation(skill);
  };

  // Erneuter deterministischer ATS-Lauf mit lokal erweiterter Skill-Liste.
  const runReevaluation = async (addedSkill: string) => {
    const currentTokens = effectiveSkillsRef.current
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const isDuplicate = currentTokens.some(
      (s) => s.toLowerCase() === addedSkill.toLowerCase()
    );
    const mergedSkills = (
      isDuplicate ? currentTokens : [...currentTokens, addedSkill]
    ).join(", ");
    effectiveSkillsRef.current = mergedSkills;

    setReanalyzing(true);
    setRecNotice(t("ats.skill.reevaluating"));
    setPreviousScore(analysis?.analysis?.score ?? null);
    try {
      const result = await analyzeATS(
        analysisJobPayload,
        {
          skills: mergedSkills,
          targetRoles: profile?.targetRoles ?? [],
          criteria: criteria ?? undefined,
        },
        { enabled: false }
      );
      setAnalysis(result);
      setRecNotice(t("ats.skill.added"));
    } catch {
      // Skill ist gespeichert — nur die Neubewertung schlug fehl.
      setRecError(t("ats.skill.reevalFailed"));
      setRecNotice(t("ats.skill.added"));
    } finally {
      setReanalyzing(false);
    }
  };


  const handleConsent = () => {
    setConsentGiven(true);
    setShowAI(false);
    performAIAnalysis();
  };

  const handleClose = () => {
    setShowAI(false);
    setConsentGiven(false);
    setAiError("");
    onClose();
  };

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        if (showAI) {
          setShowAI(false);
        } else {
          handleClose();
        }
        return;
      }
      if (e.key !== "Tab") return;
      const dialog = dialogRef.current;
      if (!dialog) return;
      const focusable = Array.from(dialog.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
        (el) =>
          el.getAttribute("aria-hidden") !== "true" &&
          !el.hasAttribute("hidden") &&
          !el.closest("[hidden]")
      );
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (!dialog.contains(document.activeElement)) {
        e.preventDefault();
        first.focus();
        return;
      }
      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose, showAI]);

  // When the AI consent panel opens, move focus to its checkbox so keyboard
  // users land directly on the required confirmation.
  useEffect(() => {
    if (!showAI) return;
    const focusTimer = window.setTimeout(() => {
      const checkbox = dialogRef.current?.querySelector<HTMLElement>(
        ".consent-gate input[type='checkbox']"
      );
      if (!checkbox) return;
      checkbox.scrollIntoView?.({ block: "center", inline: "nearest" });
      checkbox.focus({ preventScroll: true });
    }, 0);
    return () => window.clearTimeout(focusTimer);
  }, [showAI]);

  // Derived data for structured UI
  const requirements = useMemo(() => analysis?.analysis?.requirements ?? [], [analysis]);
  const matches = useMemo(() => analysis?.analysis?.matches ?? [], [analysis]);
  const criticalGaps = useMemo(() => analysis?.analysis?.criticalGaps ?? [], [analysis]);
  const recommendations = useMemo((): Recommendation[] => analysis?.recommendations ?? [], [analysis]);
  const metadata = analysis?.analysis?.metadata;
  const ai = analysis?.ai;
  const profileSkills = useMemo(
    () =>
      (profile?.skills ?? "")
        .split(",")
        .map((skill) => skill.trim())
        .filter(Boolean),
    [profile?.skills]
  );
  const displaySkills = useMemo(() => {
    const seen = new Set(profileSkills.map((skill) => skill.toLowerCase()));
    const merged = [...profileSkills];
    for (const skill of confirmedSkills) {
      if (!seen.has(skill.toLowerCase())) {
        seen.add(skill.toLowerCase());
        merged.push(skill);
      }
    }
    return merged;
  }, [profileSkills, confirmedSkills]);

  // Group requirements by match status for thematic sections
  const matchedRequirements = useMemo((): Requirement[] =>
    requirements.filter((req: Requirement) => {
      const match = matches.find((m: Match) => m.requirementId === req.id);
      return match?.status === "MATCHED";
    }), [requirements, matches]);

  const partialRequirements = useMemo((): Requirement[] =>
    requirements.filter((req: Requirement) => {
      const match = matches.find((m: Match) => m.requirementId === req.id);
      return match?.status === "PARTIAL";
    }), [requirements, matches]);

  const gapRequirements = useMemo((): Requirement[] =>
    requirements.filter((req: Requirement) => {
      const match = matches.find((m: Match) => m.requirementId === req.id);
      return match?.status === "GAP" || criticalGaps.some((g: { id: string }) => g.id === req.id);
    }), [requirements, matches, criticalGaps]);

  const unknownRequirements = useMemo((): Requirement[] =>
    requirements.filter((req: Requirement) => {
      const match = matches.find((m: Match) => m.requirementId === req.id);
      return match?.status === "UNKNOWN";
    }), [requirements, matches]);

  // Build tips from recommendations (only categories with data)
  const tips = useMemo(() => {
    const tipList: Array<{ category: string; titleKey: string; descKey: string; items: string[] }> = [];

    // Sharpen profile: matched requirements
    if (matchedRequirements.length > 0) {
      tipList.push({
        category: "sharpen",
        titleKey: "ats.tips.category.sharpen",
        descKey: "ats.tips.category.sharpen.desc",
        items: [t("ats.tips.matchedCount", { count: matchedRequirements.length })],
      });
    }

    // Verify evidence: partial requirements. The individual terms are already
    // shown in the central requirement list; keep this section as a count.
    if (partialRequirements.length > 0) {
      tipList.push({
        category: "verify",
        titleKey: "ats.tips.category.verify",
        descKey: "ats.tips.category.verify.desc",
        items: [t("ats.tips.partialCount", { count: partialRequirements.length })],
      });
    }

    // Adapt CV: unknown + gap requirements (combined as "missing evidence").
    // Do not repeat the complete keyword list here.
    const missingCount = unknownRequirements.length + gapRequirements.length;
    if (missingCount > 0) {
      tipList.push({
        category: "adapt",
        titleKey: "ats.tips.category.adapt",
        descKey: "ats.tips.category.adapt.desc",
        items: [t("ats.tips.missingCount", { count: missingCount })],
      });
    }

    return tipList;
  }, [matchedRequirements, partialRequirements, unknownRequirements, gapRequirements]);

  const renderSection = (
    titleKey: string,
    annotationKey: string,
    children: React.ReactNode,
    showWhen: boolean = true,
    options: {
      required?: boolean;
      collapsible?: boolean;
      defaultCollapsed?: boolean;
      forceOpen?: boolean;
      summary?: string;
      headerExtra?: React.ReactNode;
    } = {}
  ) => {
    if (!showWhen) return null;
    const required = options.required === true;
    const collapsible = options.collapsible !== false && !required;
    const forceOpen = collapsible && options.forceOpen === true;
    const defaultCollapsed = collapsible && options.defaultCollapsed === true;
    const hasExplicitState = Object.prototype.hasOwnProperty.call(collapsedSections, titleKey);
    // Required data is always open; defaultCollapsed controls optional sections
    // until the user toggles them; forceOpen never allows hiding active flows.
    const collapsed =
      collapsible && !forceOpen && (hasExplicitState ? Boolean(collapsedSections[titleKey]) : defaultCollapsed);
    const expanded = !collapsed;
    const contentId = `${titleKey}-content`;
    const titleId = `${titleKey}-title`;
    const toggle = () =>
      setCollapsedSections((prev) => ({ ...prev, [titleKey]: !collapsed }));

    return (
      <section
        className={`ats-section ${required ? "ats-section--required" : "ats-section--optional"}`}
        aria-labelledby={titleId}
      >
        <header className="ats-section-header">
          <div className="ats-section-heading-row">
            {collapsible ? (
              <h3 id={titleId} className="ats-section-title">
                <button
                  type="button"
                  className="ats-section-toggle"
                  aria-expanded={expanded}
                  aria-controls={contentId}
                  aria-label={t("ats.section.toggle", { title: t(titleKey) })}
                  onClick={toggle}
                >
                  <span>{t(titleKey)}</span>
                  <span className="ats-section-chevron" aria-hidden="true">
                    {expanded ? "▾" : "▸"}
                  </span>
                </button>
              </h3>
            ) : (
              <h3 id={titleId} className="ats-section-title">{t(titleKey)}</h3>
            )}
            <span className="ats-section-header-meta">
              {options.summary && (
                <span className="ats-section-summary">{options.summary}</span>
              )}
              <span className="ats-section-kind">
                {t(required ? "ats.section.required" : "ats.section.optional")}
              </span>
            </span>
          </div>
          <p className="ats-section-annotation">{t(annotationKey)}</p>
          {options.headerExtra}
        </header>
        <div id={contentId} className="ats-section-content" hidden={!expanded}>
          {children}
        </div>
      </section>
    );
  };

  const renderScore = () => {
    if (!analysis) return null;
    const originNote = (
      <p className="ats-description-origin">
        {t("ats.description.origin")}: {t(`ats.description.origin.${effectiveDescriptionOrigin}`)}
      </p>
    );
    if (!descriptionSufficient) {
      return renderSection(
        "ats.section.score.title",
        "ats.section.score.annotation",
        (
          <div>
            {originNote}
            <div className="ats-score ats-score--limited">
              <div className="ats-score-value">{t("ats.description.incompleteTitle")}</div>
              <p className="ats-score-label">{t("ats.description.incompleteHint")}</p>
            </div>
          </div>
        ),
        true,
        { required: true }
      );
    }
    const result = analysis.analysis;
    const status = result?.analysisStatus ?? "complete";
    const currentScore = Math.round(result?.score ?? 0);
    const hasPrevious = previousScore !== null;
    const delta = hasPrevious ? currentScore - previousScore : 0;
    const coverage = Math.min(
      100,
      Math.max(0, Math.round(result?.requirementCoverage ?? result?.keywordCoverage?.overall ?? 0))
    );
    const roleMatch = result?.roleMatch;

    return renderSection(
      "ats.section.score.title",
      "ats.section.score.annotation",
      status === "insufficient" ? (
        <div className="ats-score ats-score--limited">
          <div className="ats-score-value">{t("ats.score.insufficient")}</div>
          <p className="ats-score-label">{t("ats.score.insufficientHint")}</p>
        </div>
      ) : (
        <div>
          {originNote}
          <div className="ats-score">
            <div className="ats-score-value">
              {currentScore}/100
              {hasPrevious && (
                <span style={{
                  fontSize: '0.75rem',
                  marginLeft: '8px',
                  color: delta >= 0 ? 'var(--green)' : 'var(--red)',
                  fontWeight: 'bold'
                }}>
                  {delta >= 0 ? `+${delta}` : delta}
                </span>
              )}
            </div>
            <div className="ats-score-label">
              {t("ats.score.requirementCoverage")}: {coverage}%
            </div>
            {typeof roleMatch === "number" && (
              <div className="ats-score-label">
                {t("ats.score.roleMatch")}: {roleMatch}%
              </div>
            )}
            {status === "limited" && (
              <p className="ats-score-label">{t("ats.score.limitedHint")}</p>
            )}
          </div>
        </div>
      ),
      !!analysis,
      { required: true }
    );
  };

  // Profile/CV basis summary: transparent about which inputs drive the ATS
  // request, without triggering any CV reprocessing. Complete profile data is
  // compact/collapsed by default and summarised with counts.
  const renderProfileBasis = () => {
    const roles = profile?.targetRoles ?? [];
    return renderSection(
      "ats.profileBasis.title",
      "ats.profileBasis.note",
      (
        <dl className="ats-profile-basis-grid">
          <div>
            <dt>{t("ats.profileBasis.skills")}</dt>
            <dd>
              {displaySkills.length > 0 ? (
                <span className="ats-profile-basis-chips">
                  {displaySkills.map((skill) => (
                    <span key={skill} className="ats-profile-basis-chip">{skill}</span>
                  ))}
                </span>
              ) : (
                t("ats.profileBasis.none")
              )}
            </dd>
          </div>
          <div>
            <dt>{t("ats.profileBasis.roles")}</dt>
            <dd>
              {roles.length > 0 ? roles.join(", ") : t("ats.profileBasis.none")}
            </dd>
          </div>
        </dl>
      ),
      true,
      {
        defaultCollapsed: true,
        summary: t("ats.profileBasis.summary", {
          skills: displaySkills.length,
          roles: roles.length,
        }),
      }
    );
  };

  // ATS-RECONCILIATION-UI-POLISH-01 + ATS_COCKPIT_CONTRACT: never return an
  // empty action container. Non-selectable requirements (experience,
  // education, certification, ...) get an explanatory note instead of an
  // invented qualification or a dead button.
  const renderGapAction = (req: Requirement, key: string, isAlreadyAdded: boolean = false) => {
    // Ensure we don't add the same skill twice - check both state and already-added flag
    if (addedSkillKeys.has(key) || isAlreadyAdded) {
      return (
        <span className="ats-skill-badge" aria-label={t("ats.skill.alreadyPresent")}>
          <span aria-hidden="true">✓</span> {t("ats.skill.alreadyPresent")}
        </span>
      );
    }

    const isSelectableCategory = ["skill", "keyword"].includes(req.category);
    if (isSelectableCategory && onSkillAdded) {
      return (
        <button
          type="button"
          className="ats-skill-add"
          disabled={reanalyzing}
          onClick={() => void handleSkillConfirm(req, key)}
        >
          <span aria-hidden="true">+</span> {t("ats.skill.confirmPresent")}
        </button>
      );
    }

    return (
      <span className="ats-skill-note" role="note">
        {t(isSelectableCategory ? "ats.skill.addUnavailable" : "ats.skill.notSkillRequirement")}
      </span>
    );
  };

  // Status-Bereich für Reconciliation-Ansagen (aria-live für Screenreader)
  const renderReconcileStatus = () => {
    const needs = reanalyzing || !!recError || !!recNotice;
    if (!needs) return null;
    return (
      <div
        className={`ats-reconcile-status ${recError ? "has-error" : ""}`}
        role="status"
        aria-live="polite"
        aria-atomic="true"
      >
        {reanalyzing && <span className="ats-spinner ats-spinner--sm" aria-hidden="true" />}
        <span>
          {reanalyzing ? t("ats.skill.reevaluating") : recError || recNotice}
        </span>
      </div>
    );
  };

  const renderDeterministicLabel = () => {
    if (!analysis) return null;
    return (
      <section className="ats-section" aria-labelledby="ats-deterministic-title" style={{ marginBottom: '8px' }}>
        <header className="ats-section-header">
          <h3 id="ats-deterministic-title" className="ats-section-title" style={{ fontSize: '0.85rem', color: 'var(--muted)', textTransform: 'uppercase', letterSpacing: '0.5px' }}>
            {t("ats.label.deterministic")}
          </h3>
        </header>
      </section>
    );
  };

  const renderMetadata = () => {
    if (!metadata) return null;
    const items: string[] = [];
    if (metadata.workMode) {
      items.push(`${t("ats.metadata.workMode")}: ${metadata.workMode}`);
    }
    if (metadata.language) {
      items.push(`${t("ats.metadata.language")}: ${metadata.language}`);
    }
    if (metadata.jobTypes.length > 0) {
      items.push(`${t("ats.metadata.employment")}: ${metadata.jobTypes.join(", ")}`);
    }
    if (metadata.contractType) {
      items.push(`${t("ats.metadata.contractType")}: ${metadata.contractType}`);
    }
    if (!items.length) return null;

    return renderSection(
      "ats.section.metadata.title",
      "ats.section.metadata.annotation",
      (
        <ul className="ats-metadata-list">
          {items.map((item) => (
            <li key={item}>{item}</li>
          ))}
        </ul>
      ),
      true,
      { defaultCollapsed: true }
    );
  };

  const submitManualDescription = () => {
    const text = manualDraft.trim();
    if (!text) {
      setManualError(t("ats.description.manualRequired"));
      return;
    }
    if (text.length > 20000) {
      setManualError(t("ats.description.manualTooLong"));
      return;
    }
    setManualError("");
    setManualDescription(text);
    setManualOpen(false);
  };

  const renderManualDescription = () => {
    if (descriptionSufficient) return null;
    return renderSection(
      "ats.section.manual.title",
      "ats.section.manual.annotation",
      (
        <div className="ats-manual-description">
          {!manualOpen ? (
            <button
              type="button"
              className="ats-manual-description__open"
              onClick={() => {
                setManualError("");
                setManualOpen(true);
              }}
            >
              {t("ats.description.manualOpen")}
            </button>
          ) : (
            <>
              <label className="ats-manual-description__label" htmlFor="ats-manual-description">
                {t("ats.description.manualLabel")}
              </label>
              <textarea
                id="ats-manual-description"
                className="ats-manual-description__textarea"
                value={manualDraft}
                maxLength={20000}
                rows={8}
                onChange={(event) => {
                  setManualDraft(event.currentTarget.value);
                  setManualError("");
                }}
                aria-invalid={Boolean(manualError)}
                aria-describedby={manualError ? "ats-manual-description-error" : undefined}
              />
              <div className="ats-manual-description__meta">
                <span>{t("ats.description.manualHint")}</span>
                <span>{manualDraft.length}/20000</span>
              </div>
              {manualError && (
                <p id="ats-manual-description-error" className="ats-manual-description__error" role="alert">
                  {manualError}
                </p>
              )}
              <div className="ats-manual-description__actions">
                <button
                  type="button"
                  className="ats-manual-description__submit"
                  onClick={submitManualDescription}
                >
                  {t("ats.description.manualSubmit")}
                </button>
                <button
                  type="button"
                  className="ats-manual-description__cancel"
                  onClick={() => {
                    setManualOpen(false);
                    setManualError("");
                  }}
                >
                  {t("ats.description.manualCancel")}
                </button>
              </div>
            </>
          )}
        </div>
      ),
      true,
      { required: true }
    );
  };

  const renderRequirements = () => {
    if (!requirements.length) return null;
    return renderSection(
      "ats.section.requirements.title",
      "ats.section.requirements.annotation",
      (
        <div style={{ marginTop: '16px' }}>
          {requirements.map((req: Requirement, idx: number) => {
            const match = matches.find((m: Match) => m.requirementId === req.id);
            const status = match?.status || "UNKNOWN";
            const userStatus = t(getUserFacingStatus(status));
            const key = req.id || `requirement_${idx}`;
            const showAction = status === "UNKNOWN" || status === "GAP";
            const recommendation = recommendations.find((item) => item.requirementId === req.id);

            return (
              <div
                key={key}
                className={`ats-requirement ${status.toLowerCase()}`}
              >
                <div className="ats-requirement-row">
                  <span className="ats-requirement-text">{req.text}</span>
                  <span className={`ats-requirement-status ${status.toLowerCase()}`}>
                    {userStatus}
                  </span>
                </div>
                {showAction && (
                  <div className="ats-requirement-action">
                    {renderGapAction(req, key, addedSkillKeys.has(key))}
                  </div>
                )}
                {showAction && recommendation && (recommendation.proposedChange || recommendation.rationale) && (
                  <div className="ats-recommendation-card">
                    {recommendation.proposedChange && (
                      <p className="ats-recommendation-text">{recommendation.proposedChange}</p>
                    )}
                    {recommendation.rationale && (
                      <p className="ats-recommendation-rationale">{recommendation.rationale}</p>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      ),
      true,
      { required: true }
    );
  };

  const renderMatches = () => {
    if (!matchedRequirements.length) return null;
    return renderSection(
      "ats.section.matches.title",
      "ats.section.matches.annotation",
      (
        // The complete requirement list above already shows the individual
        // matched terms once. Keep this section as a compact summary instead of
        // repeating every keyword a second time.
        <p className="ats-section-annotation">
          {t("ats.matches.summary", { count: matchedRequirements.length })}
        </p>
      ),
      true
    );
  };

  const renderGaps = () => {
    const allGapItems = [
      ...gapRequirements,
      ...unknownRequirements,
    ];
    if (!allGapItems.length) return null;

    return renderSection(
      "ats.section.gaps.title",
      "ats.section.gaps.annotation",
      (
        // The central requirement list above already contains every term and
        // its action. Keep this section as a summary only; do not repeat the
        // complete keyword list a second time.
        <p className="ats-section-annotation">
          {t("ats.gaps.summary", { count: allGapItems.length })}
        </p>
      ),
      true
    );
  };

  const renderTips = () => {
    if (!tips.length) return null;
    return renderSection(
      "ats.section.tips.title",
      "ats.section.tips.annotation",
      (
        <div className="ats-tips-list" style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
          {tips.map((tip: { category: string; titleKey: string; descKey: string; items: string[] }) => (
            <div key={tip.category} className="ats-tip-card" style={{
              padding: '16px',
              borderRadius: 'var(--radius)',
              border: '1px solid var(--border)',
              background: 'var(--surface)'
            }}>
              <div style={{ display: 'flex', gap: '12px', alignItems: 'flex-start' }}>
                <div style={{ fontWeight: 600, color: 'var(--brand)', minWidth: '160px' }}>
                  {t(tip.titleKey)}
                </div>
                <div style={{ flex: 1 }}>
                  <p className="ats-tip-desc" style={{ margin: '0 0 8px', fontSize: '0.85rem', color: 'var(--muted)' }}>
                    {t(tip.descKey)}
                  </p>
                  <ul style={{ margin: 0, paddingLeft: '16px', fontSize: '0.85rem' }}>
                    {tip.items.map((item: string, i: number) => (
                      <li key={i}>{item}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </div>
          ))}
        </div>
      ),
      true,
      { defaultCollapsed: true }
    );
  };

  const renderAI = () => {
    const requested = Boolean(ai?.requested);
    const showConsentGate =
      !consentGiven && (showAI || (requested && ai?.consentRequired === false));
    // E03-B: once consent is given, model selection and the evaluation start
    // must be reachable regardless of whether the API marks consent as required.
    const canEvaluateWithModel = consentGiven;
    const forceOpenAI = showAI || consentGiven || aiLoading || Boolean(aiError);

    return renderSection(
      "ats.label.ai",
      "ats.section.ai.annotation",
      (
        <>
          {!requested && !consentGiven && !showAI && (
            <>
              <p className="ats-section-annotation">{t("ats.aiPrompt")}</p>
              <button
                type="button"
                className="btn-ghost ats-ai-open"
                onClick={() => setShowAI(true)}
              >
                {t("ats.aiAction")}
              </button>
            </>
          )}

          {requested && !consentGiven && !showAI && ai?.consentRequired !== false && (
            <>
              <PrivacyNotice
                provider={ai?.provider}
                privacyStatus={ai?.privacyStatus}
              />
              <button type="button" className="btn-ghost ats-ai-open" onClick={() => setShowAI(true)}>
                {t("ats.aiAction")}
              </button>
            </>
          )}

          {showConsentGate && (
            <div className="ats-consent-panel">
              {!requested && (
                <p className="ats-section-annotation">{t("ats.aiPrompt")}</p>
              )}
              {(showAI || (requested && ai?.consentRequired === false)) && (
                <PrivacyNotice
                  provider={ai?.provider}
                  privacyStatus={ai?.privacyStatus}
                />
              )}
              <ConsentGate
                onAccept={handleConsent}
                provider={ai?.provider || "OpenRouter"}
                privacyStatus={ai?.privacyStatus || "Unknown"}
              />
            </div>
          )}

          {canEvaluateWithModel && (
            <div className="ats-ai-eval-controls">
              {models.length > 0 && (
                <fieldset className="ats-model-fieldset">
                  <legend className="ats-model-legend">{t("model.label")}</legend>
                  <div className="ats-model-list">
                    {models.map((model) => (
                      <label key={model.id} className="ats-model-option">
                        <input
                          type="radio"
                          name="ai-model"
                          checked={selectedModel === model.id}
                          onChange={() => setSelectedModel(model.id)}
                          style={{ accentColor: 'var(--brand)' }}
                        />
                        <span>{model.name}</span>
                      </label>
                    ))}
                  </div>
                </fieldset>
              )}
              <button
                type="button"
                className="btn-ghost ats-ai-evaluate"
                disabled={aiLoading}
                onClick={() => void performAIAnalysis()}
              >
                {t("ats.aiEvaluateModel")}
              </button>
            </div>
          )}

          {aiLoading && (
            <div className="ats-loading" role="status" aria-live="polite">
              <div className="ats-spinner" aria-hidden="true" />
              <span>{t("ats.aiLoading")}</span>
            </div>
          )}

          {aiError && (
            <div className="ats-inline-error" role="alert">
              <p>
                {t("ats.aiError")}: {aiError}
              </p>
            </div>
          )}

          {ai?.executed && ai.formulations?.length ? (
            <div style={{ marginTop: '16px' }}>
              <h4 style={{ fontSize: '0.9rem', marginBottom: '8px' }}>
                {t("ats.label.ai")}
              </h4>
              {ai.formulations.map((form: AIFormulation, idx: number) => (
                <div key={idx} className="ats-recommendation">
                  <div className="ats-recommendation-title">
                    {form.changeType}
                  </div>
                  <div className="ats-recommendation-text">
                    {form.proposedText}
                  </div>
                </div>
              ))}
            </div>
          ) : null}
        </>
      ),
      true,
      {
        defaultCollapsed: true,
        forceOpen: forceOpenAI,
        headerExtra:
          requested && ai?.executed && !consentGiven ? (
            <p className="ats-section-annotation" style={{ fontSize: '0.8rem', color: 'var(--muted)' }}>
              {t("ats.aiNotice")}
            </p>
          ) : null,
      }
    );
  };

  const renderCloseButton = () => (
    <button
      ref={closeButtonRef}
      type="button"
      className="modal-close ats-modal-close"
      onClick={handleClose}
      aria-label={t("modal.close")}
    >
      <span aria-hidden="true">&times;</span>
    </button>
  );

  const renderDialogShell = (children: React.ReactNode) => (
    <div
      className="modal-backdrop ats-modal-backdrop"
      onClick={handleClose}
    >
      <div
        ref={dialogRef}
        className="modal-box ats-modal-box"
        role="dialog"
        aria-modal="true"
        aria-label={t("ats.overlayTitle")}
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
      >
        {children}
      </div>
    </div>
  );

  if (noProfile) {
    return renderDialogShell(
      <>
        <div className="modal-head">
          <div>
            <h3>{t("ats.noProfile.title")}</h3>
            <p className="modal-sub">{job.title}</p>
          </div>
          {renderCloseButton()}
        </div>
        <div className="ats-state-body">
          <p className="ats-state-text">{t("match.noProfile")}</p>
          <p className="ats-state-hint">{t("ats.noProfile.hint")}</p>
          <div className="ats-state-actions">
            <a className="btn-ghost ats-state-link" href="/profil">
              {t("ats.noProfile.openProfile")}
            </a>
            <button type="button" className="btn-ghost" onClick={handleClose}>
              {t("ats.action.close")}
            </button>
          </div>
        </div>
      </>
    );
  }

  if (loading) {
    return renderDialogShell(
      <>
        <div className="modal-head">
          <h3>{t("ats.loading")}</h3>
          {renderCloseButton()}
        </div>
        <div className="ats-loading" role="status" aria-live="polite">
          <div className="ats-spinner" aria-hidden="true" />
          <span>{t("ats.loading")}</span>
        </div>
      </>
    );
  }

  if (error || !analysis) {
    return renderDialogShell(
      <>
        <div className="modal-head">
          <h3>{t("ats.error")}</h3>
          {renderCloseButton()}
        </div>
        <div className="ats-state-body">
          <div className="modal-text" role="alert">{error || t("match.analysisError")}</div>
          <p className="ats-state-hint">{t("ats.errorHint")}</p>
          <div className="ats-state-actions">
            <button
              type="button"
              className="btn-ghost"
              onClick={() => {
                setError("");
                setLoading(true);
                setRetryNonce((value) => value + 1);
              }}
            >
              {t("ats.action.retry")}
            </button>
            <button type="button" className="btn-ghost" onClick={handleClose}>
              {t("ats.action.close")}
            </button>
          </div>
        </div>
      </>
    );
  }

  return renderDialogShell(
    <>
      <div className="modal-head">
        <div>
          <h3>{t("ats.overlayTitle")}</h3>
          <p className="modal-sub">
            {job.title}
            {job.company_name && ` @ ${job.company_name}`}
          </p>
        </div>
        {renderCloseButton()}
      </div>

      <div className="ats-module">
        {renderDeterministicLabel()}
        {renderProfileBasis()}
        {renderScore()}
        {renderManualDescription()}
        {renderReconcileStatus()}
        {renderMetadata()}
        {renderRequirements()}
        {renderMatches()}
        {renderGaps()}
        {renderTips()}
        {renderAI()}
      </div>

      <div className="ats-action-bar">
        <button type="button" className="btn-ghost" onClick={handleClose}>
          {t("ats.action.close")}
        </button>
      </div>
    </>
  );
}