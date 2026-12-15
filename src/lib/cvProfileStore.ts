import type { Profile } from "../types";
import { secureRandomIdSuffix } from "./secureRandomId";
import type { ATSCriteriaV1 } from "./profiles/contractTypes";

// CV-PROFILE-LISTS-01 + CV-PROFILE-LISTS-02 (Privacy):
// Benannte Profil-Listen pro CV (Suchprofile/ATS-Profile) — jetzt NUR im
// Speicher der laufenden Session (kein localStorage):
//  - Ein Reload leert den JS-Speicher; dieselbe Session kann die Listen bis
//    zu 12 Stunden tab-lokal aus dem sessionStorage wiederherstellen
//    (JM-MOBILE-SESSION-CONTINUITY-01, kein Fremdnutzer-/Fehler-Fall).
//  - 12 Stunden nach der Verarbeitung eines CVs wird dessen Liste von selbst
//    geleert (Lazy-Purge bei jedem Zugriff) — auch bei offenem Browser.
// Schluessel weiterhin der Inhalts-Hash des anonymisierten CV-Textes.
// Es werden nur anonymisierte/bestaetigte Profildaten gehalten.

export const CV_LISTS_TTL_MS = 12 * 60 * 60 * 1000; // 12 Stunden

const LEGACY_STORE_PREFIX = "mj-cv-lists:"; // v1: localStorage (wird bereinigt)
const MAX_ENTRIES_PER_LIST = 50;
// In-memory caps mirror the sessionRecovery parse allowlist so an in-memory
// session state stays representable in the tab-local recovery envelope.
const MAX_RECOVERY_BUCKETS = 10;
const MAX_RECOVERY_NAME_LENGTH = 200;
const MAX_RECOVERY_DESCRIPTION_LENGTH = 1000;
const MAX_RECOVERY_SKILLS_TEXT_LENGTH = 4000;
const MAX_RECOVERY_CITY_LENGTH = 200;
const MAX_RECOVERY_ROLE_ITEMS = 50;
const MAX_RECOVERY_TERM_ITEMS = 100;
const MAX_RECOVERY_TERM_LENGTH = 200;
const MAX_RECOVERY_MODES = 20;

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

function capRecoveryProfile(profile: Profile): Profile {
  return {
    skills: capText(profile.skills, MAX_RECOVERY_SKILLS_TEXT_LENGTH),
    targetRoles: capTextList(
      profile.targetRoles,
      MAX_RECOVERY_ROLE_ITEMS,
      MAX_RECOVERY_TERM_LENGTH
    ),
    city: capText(profile.city, MAX_RECOVERY_CITY_LENGTH),
    radiusKm:
      typeof profile.radiusKm === "number" &&
      Number.isFinite(profile.radiusKm) &&
      profile.radiusKm >= 0 &&
      profile.radiusKm <= 100000
        ? profile.radiusKm
        : null,
    workModes: [...(profile.workModes ?? [])].slice(0, MAX_RECOVERY_MODES),
    employmentTypes: [...(profile.employmentTypes ?? [])].slice(0, MAX_RECOVERY_MODES),
  };
}

function capRecoveryCriteria(criteria: ATSCriteriaV1 | undefined): ATSCriteriaV1 | undefined {
  if (!criteria) return undefined;
  return {
    schemaVersion: 1,
    ...(criteria.requiredSkills === undefined
      ? {}
      : {
          requiredSkills: capTextList(
            criteria.requiredSkills,
            MAX_RECOVERY_TERM_ITEMS,
            MAX_RECOVERY_TERM_LENGTH
          ),
        }),
    ...(criteria.preferredSkills === undefined
      ? {}
      : {
          preferredSkills: capTextList(
            criteria.preferredSkills,
            MAX_RECOVERY_TERM_ITEMS,
            MAX_RECOVERY_TERM_LENGTH
          ),
        }),
    ...(criteria.excludedTerms === undefined
      ? {}
      : {
          excludedTerms: capTextList(
            criteria.excludedTerms,
            MAX_RECOVERY_TERM_ITEMS,
            MAX_RECOVERY_TERM_LENGTH
          ),
        }),
  };
}

function pruneExpiredBuckets(now: number): void {
  for (const [hash, bucket] of [...buckets.entries()]) {
    if (now > bucket.expiresAt) buckets.delete(hash);
  }
}

function canCreateBucket(hash: string, now: number): boolean {
  pruneExpiredBuckets(now);
  return buckets.has(hash) || buckets.size < MAX_RECOVERY_BUCKETS;
}

// JM-PROFILE-CAPACITY-02-LIMIT: product limit for CV search profiles.
// ATS entries keep their separate per-parent limit (5) and list cap (50).
export const MAX_SEARCH_PROFILES_PER_CV = 2;

/** Grandfathering: existing entries may still be updated; new ones are blocked. */
export function canCreateCvSearchProfile(existingCount: number, isExisting: boolean): boolean {
  return isExisting || existingCount < MAX_SEARCH_PROFILES_PER_CV;
}

export interface CvSearchProfileEntry {
  id: string;
  name: string;
  savedAt: number;
  profile: Profile;
  description?: string;
  // Hydration-01: entries loaded read-only from the durable RIS account are
  // marked explicitly. Session entries keep the field undefined.
  origin?: "session" | "persistent";
}

export interface CvAtsProfileEntry {
  id: string;
  name: string;
  savedAt: number;
  targetRoles: string[];
  skills: string[];
  searchProfileId?: string | null;
  criteria?: ATSCriteriaV1;
  origin?: "session" | "persistent";
}

export interface CvProfileLists {
  searchProfiles: CvSearchProfileEntry[];
  atsProfiles: CvAtsProfileEntry[];
}

interface CvListsBucket extends CvProfileLists {
  // Festes Fenster: wird bei der ersten Verarbeitung des CVs gesetzt und von
  // weiteren Saves NICHT verlaengert (vorhersehbarer Privacy-Ablauf).
  expiresAt: number;
}

const buckets = new Map<string, CvListsBucket>();

const changeListeners = new Set<() => void>();

/**
 * Lets the app persist/recover the session-only profile buckets when they
 * change. Listeners receive no payload; they only trigger a state revision.
 */
export function subscribeCvProfileStore(listener: () => void): () => void {
  changeListeners.add(listener);
  return () => {
    changeListeners.delete(listener);
  };
}

function notifyChange(): void {
  for (const listener of changeListeners) listener();
}

function emptyLists(): CvProfileLists {
  return { searchProfiles: [], atsProfiles: [] };
}

function cloneSearchEntry(entry: CvSearchProfileEntry): CvSearchProfileEntry {
  return {
    id: entry.id,
    name: entry.name,
    savedAt: entry.savedAt,
    profile: {
      ...entry.profile,
      targetRoles: [...(entry.profile.targetRoles ?? [])],
      workModes: [...(entry.profile.workModes ?? [])],
      employmentTypes: [...(entry.profile.employmentTypes ?? [])],
    },
    ...(entry.description === undefined ? {} : { description: entry.description }),
    ...(entry.origin === undefined ? {} : { origin: entry.origin }),
  };
}

function cloneAtsEntry(entry: CvAtsProfileEntry): CvAtsProfileEntry {
  return {
    id: entry.id,
    name: entry.name,
    savedAt: entry.savedAt,
    targetRoles: [...(entry.targetRoles ?? [])],
    skills: [...(entry.skills ?? [])],
    ...(entry.searchProfileId !== undefined ? { searchProfileId: entry.searchProfileId } : {}),
    ...(entry.criteria === undefined
      ? {}
      : {
          criteria: {
            ...entry.criteria,
            ...(entry.criteria.requiredSkills === undefined
              ? {}
              : { requiredSkills: [...entry.criteria.requiredSkills] }),
            ...(entry.criteria.preferredSkills === undefined
              ? {}
              : { preferredSkills: [...entry.criteria.preferredSkills] }),
            ...(entry.criteria.excludedTerms === undefined
              ? {}
              : { excludedTerms: [...entry.criteria.excludedTerms] }),
          },
        }),
    ...(entry.origin === undefined ? {} : { origin: entry.origin }),
  };
}

export interface CvProfileBucketSnapshot extends CvProfileLists {
  expiresAt: number;
}

/**
 * Recovery read: returns deep copies of the non-expired session profile
 * buckets. Persistent (RIS-hydrated) entries are never written into the
 * session buckets and are excluded defensively.
 */
export function snapshotCvProfileBuckets(
  now: number = Date.now()
): Record<string, CvProfileBucketSnapshot> {
  const result: Record<string, CvProfileBucketSnapshot> = {};
  for (const [hash, bucket] of [...buckets.entries()]) {
    if (now > bucket.expiresAt) {
      buckets.delete(hash);
      continue;
    }
    result[hash] = {
      expiresAt: bucket.expiresAt,
      searchProfiles: bucket.searchProfiles
        .filter((entry) => entry.origin !== "persistent")
        .map(cloneSearchEntry),
      atsProfiles: bucket.atsProfiles
        .filter((entry) => entry.origin !== "persistent")
        .map(cloneAtsEntry),
    };
  }
  return result;
}

/**
 * Recovery hydrate: restores one session bucket with its absolute expiry.
 * Existing live buckets are never overwritten by a recovered copy.
 */
export function restoreCvProfileBucket(
  hash: string | null | undefined,
  lists: CvProfileLists,
  expiresAt: number,
  now: number = Date.now()
): boolean {
  if (!hash || !Number.isFinite(expiresAt) || expiresAt <= now) return false;
  if (getBucket(hash, now)) return false;
  pruneExpiredBuckets(now);
  if (buckets.size >= MAX_RECOVERY_BUCKETS) return false;
  buckets.set(hash, {
    expiresAt,
    searchProfiles: (lists.searchProfiles ?? [])
      .filter((entry) => entry.origin !== "persistent")
      .map(cloneSearchEntry),
    atsProfiles: (lists.atsProfiles ?? [])
      .filter((entry) => entry.origin !== "persistent")
      .map(cloneAtsEntry),
  });
  notifyChange();
  return true;
}

function generateEntryId(): string {
  return `entry-${Date.now()}-${secureRandomIdSuffix()}`;
}

function getBucket(hash: string, now: number): CvListsBucket | null {
  const bucket = buckets.get(hash);
  if (!bucket) return null;
  if (now > bucket.expiresAt) {
    buckets.delete(hash); // 12h-Fenster abgelaufen -> leeren
    return null;
  }
  return bucket;
}

function getOrCreateBucket(hash: string, now: number): CvListsBucket {
  return (
    getBucket(hash, now) ?? {
      expiresAt: now + CV_LISTS_TTL_MS,
      ...emptyLists(),
    }
  );
}

export function readCvProfileLists(
  hash: string | null | undefined,
  now: number = Date.now()
): CvProfileLists {
  if (!hash) return emptyLists();
  const bucket = getBucket(hash, now);
  return bucket
    ? { searchProfiles: bucket.searchProfiles, atsProfiles: bucket.atsProfiles }
    : emptyLists();
}

export function findSavedSearchProfile(
  lists: CvProfileLists | null | undefined,
  id: string | null | undefined
): CvSearchProfileEntry | null {
  if (!lists || !id) return null;
  return lists.searchProfiles.find((e) => e.id === id) ?? null;
}

export function saveCvSearchProfile(
  hash: string | null | undefined,
  name: string,
  profile: Profile,
  description?: string
): CvSearchProfileEntry | null {
  if (!hash) return null;
  const now = Date.now();
  if (!canCreateBucket(hash, now)) return null;
  const bucket = getOrCreateBucket(hash, now);
  const finalName = capText(
    name.trim() || profile.targetRoles?.[0] || "Suchprofil",
    MAX_RECOVERY_NAME_LENGTH
  );
  const cappedProfile = capRecoveryProfile(profile);
  const cappedDescription =
    description === undefined
      ? undefined
      : capText(description, MAX_RECOVERY_DESCRIPTION_LENGTH);
  // CV-UPLOAD-UX-08: gleicher Name -> vorhandener Eintrag wird ueberschrieben
  // (ID bleibt stabil; der Eintrag wandert nach vorn).
  const existing = bucket.searchProfiles.find((e) => e.name === finalName);
  // JM-PROFILE-CAPACITY-02-LIMIT: block only genuinely new entries. Existing
  // entries remain editable and are never auto-trimmed.
  if (!canCreateCvSearchProfile(bucket.searchProfiles.length, Boolean(existing))) return null;
  const entry: CvSearchProfileEntry = existing
    ? {
        ...existing,
        savedAt: now,
        profile: cappedProfile,
        ...(cappedDescription === undefined ? {} : { description: cappedDescription }),
      }
    : {
        id: generateEntryId(),
        name: finalName,
        savedAt: now,
        profile: cappedProfile,
        ...(cappedDescription === undefined ? {} : { description: cappedDescription }),
      };
  bucket.searchProfiles = [
    entry,
    ...bucket.searchProfiles.filter((e) => e.id !== entry.id),
  ].slice(0, MAX_ENTRIES_PER_LIST);
  buckets.set(hash, bucket);
  notifyChange();
  return entry;
}

export function saveCvAtsProfile(
  hash: string | null | undefined,
  name: string,
  skills: string[],
  targetRoles: string[],
  searchProfileId: string | null = null,
  criteria?: ATSCriteriaV1
): CvAtsProfileEntry | null {
  if (!hash) return null;
  const now = Date.now();
  if (!canCreateBucket(hash, now)) return null;
  const bucket = getOrCreateBucket(hash, now);
  const finalName = capText(
    name.trim() || targetRoles[0] || skills[0] || "ATS-Profil",
    MAX_RECOVERY_NAME_LENGTH
  );
  const cappedSkills = capTextList(
    skills,
    MAX_RECOVERY_TERM_ITEMS,
    MAX_RECOVERY_TERM_LENGTH
  );
  const cappedRoles = capTextList(
    targetRoles,
    MAX_RECOVERY_ROLE_ITEMS,
    MAX_RECOVERY_TERM_LENGTH
  );
  const cappedCriteria = capRecoveryCriteria(criteria);

  // Rule: Prevent accidental re-assignment of an already assigned profile
  const existing = bucket.atsProfiles.find((e) => e.name === finalName);
  if (existing && existing.searchProfileId !== null && existing.searchProfileId !== searchProfileId) {
    return null; // Block re-assignment via name-overwrite
  }

  // Rule: SearchProfile must actually exist in this CV context
  if (searchProfileId && !bucket.searchProfiles.some(sp => sp.id === searchProfileId)) {
    return null;
  }

  // Rule: Max 5 ATS profiles per search profile
  if (searchProfileId) {
    const assignedCount = bucket.atsProfiles.filter(e => e.searchProfileId === searchProfileId).length;
    const isChangingAssignment = existing && existing.searchProfileId !== searchProfileId;
    
    // If it's a new profile for this searchProfile, check cap
    if (!existing || isChangingAssignment) {
      if (assignedCount >= 5) return null;
    }
  }

  const entry: CvAtsProfileEntry = existing
    ? {
        ...existing,
        savedAt: now,
        skills: cappedSkills,
        targetRoles: cappedRoles,
        searchProfileId,
        ...(cappedCriteria ? { criteria: cappedCriteria } : {}),
      }
    : {
        id: generateEntryId(),
        name: finalName,
        savedAt: now,
        targetRoles: cappedRoles,
        skills: cappedSkills,
        searchProfileId,
        ...(cappedCriteria ? { criteria: cappedCriteria } : {}),
      };
  bucket.atsProfiles = [
    entry,
    ...bucket.atsProfiles.filter((e) => e.id !== entry.id),
  ].slice(0, MAX_ENTRIES_PER_LIST);
  buckets.set(hash, bucket);
  notifyChange();
  return entry;
}

/** Session adapter helpers: mutate only the existing hash bucket. */
export function updateCvSearchProfile(
  hash: string | null | undefined,
  id: string,
  name: string,
  profile: Profile,
  description?: string
): CvSearchProfileEntry | null {
  if (!hash) return null;
  const bucket = getBucket(hash, Date.now());
  const existing = bucket?.searchProfiles.find((entry) => entry.id === id);
  if (!bucket || !existing) return null;
  const updated = {
    ...existing,
    name: capText(name.trim() || existing.name, MAX_RECOVERY_NAME_LENGTH),
    savedAt: Date.now(),
    profile: capRecoveryProfile(profile),
    ...(description === undefined
      ? {}
      : { description: capText(description, MAX_RECOVERY_DESCRIPTION_LENGTH) }),
  };
  bucket.searchProfiles = [updated, ...bucket.searchProfiles.filter((entry) => entry.id !== id)];
  buckets.set(hash, bucket);
  notifyChange();
  return updated;
}

export function deleteCvSearchProfile(hash: string | null | undefined, id: string): boolean {
  if (!hash) return false;
  const bucket = getBucket(hash, Date.now());
  if (!bucket || !bucket.searchProfiles.some((entry) => entry.id === id)) return false;
  bucket.searchProfiles = bucket.searchProfiles.filter((entry) => entry.id !== id);
  bucket.atsProfiles = bucket.atsProfiles.map((entry) =>
    entry.searchProfileId === id ? { ...entry, searchProfileId: null } : entry
  );
  buckets.set(hash, bucket);
  notifyChange();
  return true;
}

export function updateCvAtsProfile(
  hash: string | null | undefined,
  id: string,
  name: string,
  skills: string[],
  targetRoles: string[],
  searchProfileId: string | null,
  criteria?: ATSCriteriaV1
): CvAtsProfileEntry | null {
  if (!hash) return null;
  const bucket = getBucket(hash, Date.now());
  const existing = bucket?.atsProfiles.find((entry) => entry.id === id);
  if (!bucket || !existing) return null;
  if (searchProfileId && !bucket.searchProfiles.some((entry) => entry.id === searchProfileId)) return null;
  if (searchProfileId && existing.searchProfileId !== searchProfileId) {
    const assignedCount = bucket.atsProfiles.filter((entry) => entry.searchProfileId === searchProfileId).length;
    if (assignedCount >= 5) return null;
  }
  const cappedCriteria = capRecoveryCriteria(criteria);
  const updated = {
    ...existing,
    name: capText(name.trim() || existing.name, MAX_RECOVERY_NAME_LENGTH),
    skills: capTextList(skills, MAX_RECOVERY_TERM_ITEMS, MAX_RECOVERY_TERM_LENGTH),
    targetRoles: capTextList(targetRoles, MAX_RECOVERY_ROLE_ITEMS, MAX_RECOVERY_TERM_LENGTH),
    searchProfileId,
    ...(cappedCriteria ? { criteria: cappedCriteria } : {}),
    savedAt: Date.now(),
  };
  bucket.atsProfiles = [updated, ...bucket.atsProfiles.filter((entry) => entry.id !== id)];
  buckets.set(hash, bucket);
  notifyChange();
  return updated;
}

export function deleteCvAtsProfile(hash: string | null | undefined, id: string): boolean {
  if (!hash) return false;
  const bucket = getBucket(hash, Date.now());
  if (!bucket || !bucket.atsProfiles.some((entry) => entry.id === id)) return false;
  bucket.atsProfiles = bucket.atsProfiles.filter((entry) => entry.id !== id);
  buckets.set(hash, bucket);
  notifyChange();
  return true;
}

// Leert alle Listen sofort (Tests + kuenftiger "Alles löschen"-Button).
export function resetCvProfileLists(): void {
  buckets.clear();
  notifyChange();
}

// Explicit CV deletion: remove the named search/ATS profiles that belong to
// exactly this CV hash, without touching other CVs in the same tab.
export function deleteCvProfileBucket(hash: string | null | undefined): boolean {
  if (!hash) return false;
  const removed = buckets.delete(hash);
  if (removed) notifyChange();
  return removed;
}

// Einmalige Bereinigung von Altlasten aus CV-PROFILE-LISTS-01 (v1 speicherte
// in localStorage). Laeuft beim App-Start; entfernt alle mj-cv-lists:*-Keys.
export function purgeLegacyCvListsFromLocalStorage(): number {
  let removed = 0;
  try {
    Object.keys(localStorage)
      .filter((k) => k.startsWith(LEGACY_STORE_PREFIX))
      .forEach((k) => {
        localStorage.removeItem(k);
        removed += 1;
      });
  } catch {
    /* noop */
  }
  return removed;
}

export function assignCvAtsProfileToSearchProfile(
  hash: string | null | undefined,
  atsId: string,
  searchProfileId: string | null
): boolean {
  if (!hash) return false;
  const now = Date.now();
  const bucket = getOrCreateBucket(hash, now);
  const entry = bucket.atsProfiles.find((e) => e.id === atsId);
  if (!entry) return false;

  // Rule: Idempotent assignment
  if (entry.searchProfileId === searchProfileId) return true;

  // Rule: SearchProfile must actually exist in this CV context
  if (searchProfileId && !bucket.searchProfiles.some(sp => sp.id === searchProfileId)) {
    return false;
  }

  // Rule: Max 5 ATS profiles per search profile (for new assignment)
  if (searchProfileId) {
    const assignedCount = bucket.atsProfiles.filter(e => e.searchProfileId === searchProfileId).length;
    if (assignedCount >= 5) return false;
  }

  entry.searchProfileId = searchProfileId;
  buckets.set(hash, bucket);
  notifyChange();
  return true;
}

export function updateCvAtsProfileSkills(
  hash: string | null | undefined,
  atsId: string,
  searchProfileId: string | null,
  newSkills: string[]
): boolean {
  if (!hash) return false;
  const now = Date.now();
  const bucket = getOrCreateBucket(hash, now);
  const entryIndex = bucket.atsProfiles.findIndex((e) => e.id === atsId);
  if (entryIndex === -1) return false;

  // Rule: Must belong to the provided searchProfileId (Integrity)
  const existingEntry = bucket.atsProfiles[entryIndex];
  if (existingEntry.searchProfileId !== searchProfileId) return false;

  // Rule: SearchProfile must exist in this context
  if (searchProfileId && !bucket.searchProfiles.some(sp => sp.id === searchProfileId)) {
    return false;
  }

  // Rule: Idempotent update - only save if skills actually changed
  const sortedCurrent = [...(existingEntry.skills || [])].sort().join(",");
  const sortedNew = [...newSkills].sort().join(",");
  if (sortedCurrent === sortedNew) return true;

  // Create new entry to preserve reference semantics (avoid React re-render issues)
  const newEntry: CvAtsProfileEntry = {
    ...existingEntry,
    skills: capTextList(newSkills, MAX_RECOVERY_TERM_ITEMS, MAX_RECOVERY_TERM_LENGTH),
    savedAt: now,
  };
  bucket.atsProfiles[entryIndex] = newEntry;
  buckets.set(hash, bucket);
  notifyChange();
  return true;
}

export function resolveSearchProfileFromAtsProfile(
  hash: string | null | undefined,
  atsProfileId: string | null | undefined
): CvSearchProfileEntry | null {
  if (!hash || !atsProfileId) return null;
  const lists = readCvProfileLists(hash);
  const atsEntry = lists.atsProfiles.find(e => e.id === atsProfileId);
  if (!atsEntry || !atsEntry.searchProfileId) return null;
  return findSavedSearchProfile(lists, atsEntry.searchProfileId);
}
