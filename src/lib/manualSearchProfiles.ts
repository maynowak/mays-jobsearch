import type { Job, Profile } from "../types";
import { secureRandomIdSuffix } from "./secureRandomId";

// MAYS-SEARCH-PROFILE-MANUAL-01:
// Unabhaengige, manuell definierbare Suchprofile.
//
// Fachliche Abgrenzung zur bestehenden CV-Hierarchie:
//   CV -> SearchProfile -> ATSSearchProfile   (bestehend, unveraendert)
//   SESSION -> ManualSearchProfiles           (neu, ohne CV-Bezug)
//
// Ein manuelles Suchprofil ...
//  - braucht keinen CV und keinen CV-Hash (es entsteht kein kuenstlicher CV),
//  - wird ausschliesslich fuer die laufende Sitzung gehalten (kein
//    localStorage, keine Kontopersistenz; optional tab-lokale
//    Wiederherstellungskopie max. 12h im sessionStorage),
//  - loest durch Erstellen/Bearbeiten/Speichern/Auswaehlen/Duplizieren/Loeschen
//    keinerlei Modellaufruf aus,
//  - verwendet den bestehenden Suchvertrag (`Profile`) weiter, statt eine
//    zweite, inkompatible Parameterstruktur einzufuehren.
//
// Die Suchparameter kommen aus `searchConfig`. `matchingPreferences` beschreibt
// Muss-/Wunsch-/Ausschlusskriterien und ist fachlich getrennt von den
// ATS-Kompetenznachweisen (kein gemeinsamer Score, keine Vermischung).

export const MANUAL_SEARCH_PROFILE_SCHEMA_VERSION = 1 as const;

/**
 * Mirror the session recovery parse cap so in-memory manual profiles can
 * always be represented in the approved tab-local recovery envelope without
 * failing closed and wiping the whole record.
 */
export const MAX_MANUAL_PROFILES = 50;

export type ManualSearchProfileSchemaVersion = typeof MANUAL_SEARCH_PROFILE_SCHEMA_VERSION;

export interface ManualSearchProfilePreferences {
  /** Muss-Kriterien: fehlt eines, passt die Stelle fachlich nicht. */
  requiredSkills: string[];
  /** Wunsch-Kriterien: beeinflussen nur die Information, keine Muss-Pruefung. */
  preferredSkills: string[];
  /** Ausschluesse: ein Treffer spricht gegen die Stelle. */
  excludedTerms: string[];
}

export interface ManualSearchProfile {
  /** Innerhalb der Sitzung eindeutig und stabil. */
  id: string;
  schemaVersion: ManualSearchProfileSchemaVersion;
  name: string;
  description?: string;
  origin: "manual";
  /** Bestehender Suchvertrag — wird unveraendert an die Suche uebergeben. */
  searchConfig: Profile;
  matchingPreferences: ManualSearchProfilePreferences;
  /** ISO-Zeitstempel; bleibt bei Aenderungen unveraendert. */
  createdAt: string;
  /** ISO-Zeitstempel; wird bei fachlichen Aenderungen aktualisiert. */
  updatedAt: string;
}

/** Formulareingabe (ohne technische Felder wie id/Timestamps). */
export interface ManualSearchProfileDraft {
  name: string;
  description: string;
  searchConfig: Profile;
  matchingPreferences: ManualSearchProfilePreferences;
}

export interface ManualSearchProfileRepository {
  list(): ManualSearchProfile[];
  get(id: string): ManualSearchProfile | null;
  save(profile: ManualSearchProfile): ManualSearchProfile;
  delete(id: string): boolean;
}

export interface ManualSearchProfileRepositoryOptions {
  /** Injizierbar fuer deterministische Tests. */
  now?: () => number;
  createId?: () => string;
}

// Mirror the session recovery parse caps so in-memory manual profiles remain
// representable in the approved tab-local recovery envelope.
const MAX_PROFILE_ID_LENGTH = 200;
const MAX_PROFILE_NAME_LENGTH = 200;
const MAX_PROFILE_DESCRIPTION_LENGTH = 1000;
const MAX_PROFILE_SKILLS_TEXT_LENGTH = 4000;
const MAX_PROFILE_CITY_LENGTH = 200;
const MAX_PROFILE_ROLE_ITEMS = 50;
const MAX_PROFILE_TERM_ITEMS = 100;
const MAX_PROFILE_TERM_LENGTH = 200;
const MAX_PROFILE_MODES = 20;
const MAX_PROFILE_TIMESTAMP_LENGTH = 64;

function capText(value: string | undefined, maxLength: number): string {
  return String(value ?? "").slice(0, maxLength);
}

function capTextList(
  values: string[] | undefined,
  maxItems: number,
  maxLength: number
): string[] {
  return (values ?? []).slice(0, maxItems).map((value) => capText(value, maxLength));
}

function cloneProfile(profile: Profile): Profile {
  return {
    skills: capText(profile.skills, MAX_PROFILE_SKILLS_TEXT_LENGTH),
    targetRoles: capTextList(
      profile.targetRoles,
      MAX_PROFILE_ROLE_ITEMS,
      MAX_PROFILE_TERM_LENGTH
    ),
    city: capText(profile.city, MAX_PROFILE_CITY_LENGTH),
    radiusKm:
      typeof profile.radiusKm === "number" &&
      Number.isFinite(profile.radiusKm) &&
      profile.radiusKm >= 0 &&
      profile.radiusKm <= 100000
        ? profile.radiusKm
        : null,
    workModes: [...(profile.workModes ?? [])].slice(0, MAX_PROFILE_MODES),
    employmentTypes: [...(profile.employmentTypes ?? [])].slice(0, MAX_PROFILE_MODES),
  };
}

function clonePreferences(
  preferences: ManualSearchProfilePreferences | undefined
): ManualSearchProfilePreferences {
  return {
    requiredSkills: capTextList(
      preferences?.requiredSkills,
      MAX_PROFILE_TERM_ITEMS,
      MAX_PROFILE_TERM_LENGTH
    ),
    preferredSkills: capTextList(
      preferences?.preferredSkills,
      MAX_PROFILE_TERM_ITEMS,
      MAX_PROFILE_TERM_LENGTH
    ),
    excludedTerms: capTextList(
      preferences?.excludedTerms,
      MAX_PROFILE_TERM_ITEMS,
      MAX_PROFILE_TERM_LENGTH
    ),
  };
}

/** Defensive Kopie — kein Aufrufer kann den gespeicherten Datensatz mutieren. */
export function cloneManualSearchProfile(profile: ManualSearchProfile): ManualSearchProfile {
  const description = profile.description;
  return {
    id: capText(profile.id, MAX_PROFILE_ID_LENGTH),
    schemaVersion: MANUAL_SEARCH_PROFILE_SCHEMA_VERSION,
    name: capText(profile.name, MAX_PROFILE_NAME_LENGTH),
    ...(description === undefined
      ? {}
      : { description: capText(description, MAX_PROFILE_DESCRIPTION_LENGTH) }),
    origin: "manual",
    searchConfig: cloneProfile(profile.searchConfig),
    matchingPreferences: clonePreferences(profile.matchingPreferences),
    createdAt: capText(profile.createdAt, MAX_PROFILE_TIMESTAMP_LENGTH),
    updatedAt: capText(profile.updatedAt, MAX_PROFILE_TIMESTAMP_LENGTH),
  };
}

/**
 * Normalisiert eine Liste von Begriffen, ohne zusammenhaengende Begriffe zu
 * zerlegen ("Cloud Architecture" bleibt ein Begriff). Dedupe case-insensitiv.
 */
export function normalizeManualProfileTerms(terms: readonly string[] | undefined): string[] {
  const seen = new Set<string>();
  const result: string[] = [];
  for (const raw of terms ?? []) {
    const cleaned = String(raw ?? "").trim();
    if (!cleaned) continue;
    const key = cleaned.toLowerCase();
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(cleaned);
  }
  return result;
}

/**
 * Ein Begriff pro Zeile (mehrzeilige Eingabe). Zeilenumbrueche sind die
 * eindeutige Trennregel; Kommas und Leerzeichen bleiben Teil des Begriffs.
 */
export function parseManualProfileTermList(value: string): string[] {
  if (!value) return [];
  return normalizeManualProfileTerms(value.split(/\r?\n/));
}

export function formatManualProfileTermList(terms: readonly string[] | undefined): string {
  return normalizeManualProfileTerms(terms).join("\n");
}

export type ManualSearchProfileDraftError = "name" | "search";

/**
 * Formularvalidierung. Ein Suchprofil ohne Profilname sowie ohne Zielrolle
 * UND ohne Skills kann die bestehende Suche nicht bedienen
 * (`/api/jobs` braucht mindestens einen Suchbegriff).
 */
export function validateManualSearchProfileDraft(
  draft: ManualSearchProfileDraft
): ManualSearchProfileDraftError | null {
  if (!draft.name.trim()) return "name";
  const hasKeywords = (draft.searchConfig.skills ?? "").trim().length > 0;
  const hasRoles = (draft.searchConfig.targetRoles ?? []).length > 0;
  if (!hasKeywords && !hasRoles) return "search";
  return null;
}

function defaultCreateId(): string {
  return `manual-${Date.now()}-${secureRandomIdSuffix()}`;
}

/** Legt ein neues manuelles Suchprofil aus einer Formulareingabe an. */
export function createManualSearchProfile(
  draft: ManualSearchProfileDraft,
  options: ManualSearchProfileRepositoryOptions = {}
): ManualSearchProfile {
  const nowIso = new Date(options.now?.() ?? Date.now()).toISOString();
  const id = capText((options.createId ?? defaultCreateId)(), MAX_PROFILE_ID_LENGTH);
  const name = capText(draft.name.trim(), MAX_PROFILE_NAME_LENGTH);
  const description = draft.description.trim();
  return {
    id,
    schemaVersion: MANUAL_SEARCH_PROFILE_SCHEMA_VERSION,
    name,
    ...(description
      ? { description: capText(description, MAX_PROFILE_DESCRIPTION_LENGTH) }
      : {}),
    origin: "manual",
    searchConfig: cloneProfile(draft.searchConfig),
    matchingPreferences: clonePreferences(draft.matchingPreferences),
    createdAt: nowIso,
    updatedAt: nowIso,
  };
}

/**
 * Wendet eine Formulareingabe auf ein bestehendes Profil an.
 * `id` und `createdAt` bleiben stabil, `updatedAt` wird erneuert.
 */
export function applyManualSearchProfileDraft(
  existing: ManualSearchProfile,
  draft: ManualSearchProfileDraft,
  now: number = Date.now()
): ManualSearchProfile {
  const description = draft.description.trim();
  return {
    ...cloneManualSearchProfile(existing),
    name: capText(draft.name.trim(), MAX_PROFILE_NAME_LENGTH),
    ...(description
      ? { description: capText(description, MAX_PROFILE_DESCRIPTION_LENGTH) }
      : { description: undefined }),
    searchConfig: cloneProfile(draft.searchConfig),
    matchingPreferences: clonePreferences(draft.matchingPreferences),
    updatedAt: new Date(now).toISOString(),
  };
}

/** Dupliziert ein Profil mit neuer ID und neuen Zeitstempeln. */
export function duplicateManualSearchProfile(
  source: ManualSearchProfile,
  name?: string,
  options: ManualSearchProfileRepositoryOptions = {}
): ManualSearchProfile {
  const nowIso = new Date(options.now?.() ?? Date.now()).toISOString();
  const id = capText((options.createId ?? defaultCreateId)(), MAX_PROFILE_ID_LENGTH);
  return {
    ...cloneManualSearchProfile(source),
    id,
    name: capText(
      (name ?? source.name).trim() || source.name,
      MAX_PROFILE_NAME_LENGTH
    ),
    createdAt: nowIso,
    updatedAt: nowIso,
  };
}

/**
 * In-Memory-Repository fuer die laufende Sitzung.
 *
 * Bewusst kein localStorage/kein Backend: ein Reload beendet die Sammlung;
 * dieselbe Tab-Sitzung kann manuelle Profile bis zu 12 Stunden tab-lokal aus
 * dem sessionStorage wiederherstellen (JM-MOBILE-SESSION-CONTINUITY-01).
 * Die UI muss deshalb eindeutig "Fuer diese Sitzung speichern" kommunizieren.
 */
export function createManualSearchProfileRepository(
  options: ManualSearchProfileRepositoryOptions = {}
): ManualSearchProfileRepository {
  const records = new Map<string, ManualSearchProfile>();

  return {
    list(): ManualSearchProfile[] {
      // Neueste zuerst (updatedAt absteigend), defensive Kopien.
      return [...records.values()]
        .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))
        .map(cloneManualSearchProfile);
    },

    get(id: string): ManualSearchProfile | null {
      const found = records.get(id);
      return found ? cloneManualSearchProfile(found) : null;
    },

    save(profile: ManualSearchProfile): ManualSearchProfile {
      const existing = records.get(profile.id);
      if (!existing && records.size >= MAX_MANUAL_PROFILES) {
        throw new Error("manual_profile_limit_reached");
      }
      const next = cloneManualSearchProfile(profile);
      // `createdAt` und `id` sind unveraenderlich; ein Save darf sie nicht
      // ueberschreiben, auch wenn der Aufrufer andere Werte liefert.
      if (existing) next.createdAt = existing.createdAt;
      next.updatedAt = profile.updatedAt || new Date(options.now?.() ?? Date.now()).toISOString();
      records.set(next.id, next);
      return cloneManualSearchProfile(next);
    },

    delete(id: string): boolean {
      return records.delete(id);
    },
  };
}

/**
 * Deterministische Kriterienpruefung eines Stellenangebots gegen ein manuelles
 * Suchprofil.
 *
 * WICHTIG: Das ist NICHT das ATS-Matching. Es entstehen keine Prozentwerte und
 * keine Gewichtung; geprueft werden ausschliesslich harte Muss-Kriterien und
 * Ausschluesse auf Basis der vorhandenen Jobtexte.
 */
export type ManualProfileMatchStatus = "match" | "mismatch" | "unknown";

export interface ManualProfileMatchResult {
  status: ManualProfileMatchStatus;
  matchedRequired: string[];
  missingRequired: string[];
  preferredFound: string[];
  excludedFound: string[];
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function jobHaystack(job: Job): string {
  return [
    job.title,
    ...(job.tags ?? []),
    job.descriptionPlain ?? "",
    job.description ?? "",
    ...(job.location ?? []),
    job.company_name,
  ]
    .filter(Boolean)
    .join("\n")
    .toLowerCase();
}

/**
 * Begriffssuche mit Randpruefung, damit "AWS" nicht in "AWSOME" trifft und
 * technische Begriffe wie "C++", "C#" oder ".NET" trotzdem gefunden werden.
 */
export function containsJobTerm(haystack: string, term: string): boolean {
  const needle = term.trim().toLowerCase();
  if (!needle) return false;
  const pattern = new RegExp(
    `(^|[^\\p{L}\\p{N}_])${escapeRegExp(needle)}([^\\p{L}\\p{N}_]|$)`,
    "u"
  );
  return pattern.test(haystack);
}

export function evaluateManualProfileMatch(
  profile: Pick<ManualSearchProfile, "matchingPreferences">,
  job: Job
): ManualProfileMatchResult {
  const haystack = jobHaystack(job);
  const required = normalizeManualProfileTerms(profile.matchingPreferences?.requiredSkills);
  const preferred = normalizeManualProfileTerms(profile.matchingPreferences?.preferredSkills);
  const excluded = normalizeManualProfileTerms(profile.matchingPreferences?.excludedTerms);

  if (!haystack.trim()) {
    return {
      status: "unknown",
      matchedRequired: [],
      missingRequired: [...required],
      preferredFound: [],
      excludedFound: [],
    };
  }

  const matchedRequired = required.filter((term) => containsJobTerm(haystack, term));
  const missingRequired = required.filter((term) => !matchedRequired.includes(term));
  const preferredFound = preferred.filter((term) => containsJobTerm(haystack, term));
  const excludedFound = excluded.filter((term) => containsJobTerm(haystack, term));

  if (excludedFound.length > 0 || missingRequired.length > 0) {
    return { status: "mismatch", matchedRequired, missingRequired, preferredFound, excludedFound };
  }

  return {
    status: required.length > 0 ? "match" : "unknown",
    matchedRequired,
    missingRequired,
    preferredFound,
    excludedFound,
  };
}

/** Suchkonfiguration fuer den bestehenden Suchpfad (defensive Kopie). */
export function toSearchProfile(profile: ManualSearchProfile): Profile {
  return cloneProfile(profile.searchConfig);
}
