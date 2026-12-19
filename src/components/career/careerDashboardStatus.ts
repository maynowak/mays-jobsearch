import type { ApplicationStatus } from "../../lib/applications/contractTypes";
import type { Lang } from "../../i18n";

/**
 * Owner design-system status mapping (VIBRANT_CAREER_INTELLIGENCE_2_5D).
 * `key` is the exact `data-status` value used by the approved stylesheet;
 * the color names are only used inside tooltips as a redundant (non color-only)
 * channel next to the always-present text legend.
 */
export type CareerStatusKey =
  | "prep"
  | "applied"
  | "waiting"
  | "interview"
  | "offer"
  | "rejected"
  | "withdrawn";

export interface CareerStatusMeta {
  readonly status: ApplicationStatus;
  readonly key: CareerStatusKey;
  readonly labelDe: string;
  readonly labelEn: string;
  readonly colorDe: string;
  readonly colorEn: string;
}

/** Stable display order used by the donut, the legend and the KPI cards. */
export const CAREER_STATUS_ORDER: readonly CareerStatusMeta[] = [
  { status: "draft", key: "prep", labelDe: "Vorbereitung", labelEn: "Preparation", colorDe: "VIOLETT", colorEn: "PURPLE" },
  { status: "submitted", key: "applied", labelDe: "Beworben", labelEn: "Applied", colorDe: "SMARAGDGRÜN", colorEn: "EMERALD GREEN" },
  { status: "feedback", key: "waiting", labelDe: "Warten", labelEn: "Waiting", colorDe: "AMBER ORANGE", colorEn: "AMBER ORANGE" },
  { status: "interview", key: "interview", labelDe: "Gespräch", labelEn: "Interview", colorDe: "GELB", colorEn: "VIBRANT YELLOW" },
  { status: "offer", key: "offer", labelDe: "Angebot", labelEn: "Offer", colorDe: "METALLISCHES GOLD", colorEn: "METALLIC GOLD" },
  { status: "rejected", key: "rejected", labelDe: "Absagen", labelEn: "Rejections", colorDe: "KUPFERBRAUN", colorEn: "COPPER BROWN" },
  { status: "withdrawn", key: "withdrawn", labelDe: "Zurückgezogen", labelEn: "Withdrawn", colorDe: "SCHIEFER", colorEn: "SLATE" },
];

export function careerStatusMeta(status: ApplicationStatus): CareerStatusMeta {
  const meta = CAREER_STATUS_ORDER.find((entry) => entry.status === status);
  if (!meta) throw new Error(`career dashboard: unknown application status "${status}".`);
  return meta;
}

export function careerStatusLabel(meta: CareerStatusMeta, lang: Lang): string {
  return lang === "de" ? meta.labelDe : meta.labelEn;
}

export function careerStatusColorName(meta: CareerStatusMeta, lang: Lang): string {
  return lang === "de" ? meta.colorDe : meta.colorEn;
}

/** The four KPI cards of the hero grid (owner-approved subset). */
export const CAREER_STATUS_KPIS: readonly ApplicationStatus[] = ["submitted", "feedback", "interview", "offer"];
