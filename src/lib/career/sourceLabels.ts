import type { Lang } from "../../i18n";

/**
 * Centralized, human-readable source presentation for the Career Dashboard
 * and SourcesChart. Raw technical source IDs stay in analytics/provenance
 * attributes and are never rendered as visible UI labels.
 */
export type CareerSourceKind = "manual" | "external" | "unknown";

export interface CareerSourceDisplay {
  /** Trimmed provenance id (empty when no source was recorded). */
  readonly id: string;
  readonly label: string;
  readonly kind: CareerSourceKind;
}

interface KnownSourceLabel {
  readonly de: string;
  readonly en: string;
  readonly kind: "manual" | "external";
}

const KNOWN_SOURCES: Readonly<Record<string, KnownSourceLabel>> = {
  manual: { de: "Manuell erfasst", en: "Manual entry", kind: "manual" },
  arbeitsagentur: {
    de: "Bundesagentur für Arbeit",
    en: "Federal Employment Agency",
    kind: "external",
  },
  arbeitnow: { de: "Arbeitnow", en: "Arbeitnow", kind: "external" },
};

function normalizeSourceId(id: string | null | undefined): string {
  return typeof id === "string" ? id.trim().toLowerCase() : "";
}

export function careerSourceKind(id: string | null | undefined): CareerSourceKind {
  const normalized = normalizeSourceId(id);
  if (!normalized || normalized === "unknown") return "unknown";
  if (normalized === "manual") return "manual";
  return "external";
}

export function careerSourceLabel(id: string | null | undefined, lang: Lang): string {
  const normalized = normalizeSourceId(id);
  if (!normalized || normalized === "unknown") {
    return lang === "de" ? "Ohne Quellenangabe" : "No source given";
  }
  const known = KNOWN_SOURCES[normalized];
  if (known) return lang === "de" ? known.de : known.en;
  return lang === "de" ? "Externe Quelle" : "External source";
}

export function careerSourceKindLabel(kind: CareerSourceKind, lang: Lang): string {
  if (kind === "manual") return lang === "de" ? "Manuell erfasst" : "Manual entry";
  if (kind === "external") return lang === "de" ? "Externe Quelle" : "External source";
  return lang === "de" ? "Ohne Quellenangabe" : "No source given";
}

export function careerSourceDisplay(
  id: string | null | undefined,
  lang: Lang,
): CareerSourceDisplay {
  return {
    id: typeof id === "string" ? id.trim() : "",
    label: careerSourceLabel(id, lang),
    kind: careerSourceKind(id),
  };
}
