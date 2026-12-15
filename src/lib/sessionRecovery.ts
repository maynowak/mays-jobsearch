import type {
  AnonymizationMode,
  EmploymentType,
  ProcessingGoal,
  Profile,
  SuggestedProfile,
  WorkMode,
} from "../types";
import { UNVERIFIED_AUTH_KEY } from "./authIdentity";
import type {
  CvAtsProfileEntry,
  CvProfileLists,
  CvSearchProfileEntry,
} from "./cvProfileStore";
import { MAX_MANUAL_PROFILES, type ManualSearchProfile } from "./manualSearchProfiles";
import { JOB_WATCHLIST_ENTRY_MAX_LENGTH } from "./jobWatchlist";

/**
 * JM-MOBILE-SESSION-CONTINUITY-01 / MOBILE-SESSION-RECOVERY-CONTRACT-01.
 *
 * Tab-local sessionStorage recovery for approved derived session data only.
 * Never localStorage/IndexedDB, never raw PDF/File/Blob, extracted CV text,
 * letter text, tokens or application data. The full allowlist, retention and
 * deletion matrix are documented in
 * docs/contracts/MOBILE-SESSION-RECOVERY-CONTRACT-01.md.
 */

export const SESSION_RECOVERY_SCHEMA_VERSION = 1 as const;
export const SESSION_RECOVERY_KEY_PREFIX = "mays.session-recovery.v1";
export const SESSION_RECOVERY_TTL_MS = 12 * 60 * 60 * 1000;
export const SESSION_RECOVERY_GUEST_IDENTITY = "guest";
export const SESSION_RECOVERY_MAX_SERIALIZED_LENGTH = 512 * 1024;

export type SessionRecoveryConsentPurpose =
  | "cv-storage"
  | "search-profile-storage"
  | "application-storage"
  | "ai-processing";

export interface RecoveredCvDocumentV1 {
  id: string;
  name: string;
  size: number;
  selected: boolean;
  hash?: string;
  processedAt?: number;
  risCvId?: string;
  skills?: string[];
}

export interface SessionRecoveryDataV1 {
  documents: RecoveredCvDocumentV1[];
  selectedDocumentIds: string[];
  consentGiven: boolean;
  anonymizationMode: AnonymizationMode;
  processingGoal: ProcessingGoal;
  selectedSkills: string[];
  suggestedProfile: SuggestedProfile | null;
  cvProfile: Profile | null;
  selectedProfile: Profile | null;
  selectedSavedSearchId: string | null;
  activeAtsEntryId: string | null;
  cvBuckets: Record<string, CvProfileLists & { expiresAt: number }>;
  manualProfiles: ManualSearchProfile[];
  watchlist?: string[];
}

export interface SessionRecoveryRecordV1 {
  schemaVersion: typeof SESSION_RECOVERY_SCHEMA_VERSION;
  createdAt: number;
  expiresAt: number;
  identityKey: string;
  data: SessionRecoveryDataV1;
}

class RecoveryValidationError extends Error {
  constructor() {
    super("invalid session recovery payload");
    this.name = "RecoveryValidationError";
  }
}

function invalid(): never {
  throw new RecoveryValidationError();
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function assertAllowedKeys(value: Record<string, unknown>, allowed: readonly string[]): void {
  for (const key of Object.keys(value)) {
    if (!allowed.includes(key)) invalid();
  }
}

function parseString(value: unknown, maxLength: number, allowEmpty = true): string {
  if (typeof value !== "string" || value.length > maxLength) invalid();
  // Strip non-whitespace control characters; stored strings are always plain
  // text rendered through React escaping (never HTML/eval).
  const cleaned = value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "");
  if (!allowEmpty && cleaned.trim().length === 0) invalid();
  return cleaned;
}

function parseOptionalString(value: unknown, maxLength: number): string | undefined {
  if (value === undefined) return undefined;
  if (value === null) return undefined;
  return parseString(value, maxLength);
}

function parseNullableString(value: unknown, maxLength: number): string | null {
  if (value === null || value === undefined) return null;
  return parseString(value, maxLength, false);
}

function parseNumber(
  value: unknown,
  options: { integer?: boolean; min?: number; max?: number } = {}
): number {
  if (typeof value !== "number" || !Number.isFinite(value)) invalid();
  if (options.integer && !Number.isInteger(value)) invalid();
  if (options.min !== undefined && value < options.min) invalid();
  if (options.max !== undefined && value > options.max) invalid();
  return value;
}

function parseBoolean(value: unknown): boolean {
  if (typeof value !== "boolean") invalid();
  return value;
}

function parseStringArray(value: unknown, maxItems: number, maxLength: number): string[] {
  if (!Array.isArray(value) || value.length > maxItems) invalid();
  return value.map((item) => parseString(item, maxLength));
}

function parseEnumValue<T extends string>(value: unknown, allowed: readonly T[]): T {
  if (typeof value !== "string" || !allowed.includes(value as T)) invalid();
  return value as T;
}

function parseEnumArray<T extends string>(
  value: unknown,
  allowed: readonly T[],
  maxItems = 20
): T[] {
  if (!Array.isArray(value) || value.length > maxItems) invalid();
  return value.map((item) => parseEnumValue(item, allowed));
}

const WORK_MODES: readonly WorkMode[] = ["remote", "hybrid", "onsite"];
const EMPLOYMENT_TYPES: readonly EmploymentType[] = ["full_time", "part_time"];
const ANONYMIZATION_MODES: readonly AnonymizationMode[] = ["anonymized", "not-anonymized"];
const PROCESSING_GOALS: readonly ProcessingGoal[] = ["ats", "ai-search"];

const PROFILE_KEYS = [
  "skills",
  "targetRoles",
  "city",
  "radiusKm",
  "workModes",
  "employmentTypes",
] as const;

function parseProfile(value: unknown): Profile {
  if (!isPlainObject(value)) invalid();
  assertAllowedKeys(value, PROFILE_KEYS);
  return {
    skills: parseString(value.skills, 4000),
    targetRoles: parseStringArray(value.targetRoles, 50, 200),
    city: parseString(value.city, 200),
    radiusKm: value.radiusKm === null || value.radiusKm === undefined
      ? null
      : parseNumber(value.radiusKm, { min: 0, max: 100000 }),
    workModes: parseEnumArray(value.workModes, WORK_MODES),
    employmentTypes: parseEnumArray(value.employmentTypes, EMPLOYMENT_TYPES),
  };
}

function parseNullableProfile(value: unknown): Profile | null {
  if (value === null || value === undefined) return null;
  return parseProfile(value);
}

function parseSuggestedProfile(value: unknown): SuggestedProfile | null {
  if (value === null || value === undefined) return null;
  if (!isPlainObject(value)) invalid();
  assertAllowedKeys(value, ["skills", "experienceLevel", "targetRoles", "location"]);
  return {
    skills: parseStringArray(value.skills, 100, 200),
    experienceLevel: parseString(value.experienceLevel, 200),
    targetRoles: parseStringArray(value.targetRoles, 50, 200),
    location: parseString(value.location, 200),
  };
}

function parseDocument(value: unknown): RecoveredCvDocumentV1 {
  if (!isPlainObject(value)) invalid();
  assertAllowedKeys(value, [
    "id",
    "name",
    "size",
    "selected",
    "hash",
    "processedAt",
    "risCvId",
    "skills",
  ]);
  const document: RecoveredCvDocumentV1 = {
    id: parseString(value.id, 200, false),
    name: parseString(value.name, 500, false),
    size: parseNumber(value.size, { integer: true, min: 0, max: 100 * 1024 * 1024 }),
    selected: parseBoolean(value.selected),
  };
  const hash = parseOptionalString(value.hash, 256);
  if (hash) document.hash = hash;
  if (value.processedAt !== undefined && value.processedAt !== null) {
    document.processedAt = parseNumber(value.processedAt, { integer: true, min: 0 });
  }
  const risCvId = parseOptionalString(value.risCvId, 200);
  if (risCvId) document.risCvId = risCvId;
  if (value.skills !== undefined) {
    document.skills = parseStringArray(value.skills, 100, 200);
  }
  return document;
}

function parseSearchEntry(value: unknown): CvSearchProfileEntry {
  if (!isPlainObject(value)) invalid();
  assertAllowedKeys(value, ["id", "name", "savedAt", "profile", "description", "origin"]);
  const origin = value.origin;
  if (origin !== undefined && origin !== "session") invalid();
  const entry: CvSearchProfileEntry = {
    id: parseString(value.id, 200, false),
    name: parseString(value.name, 200, false),
    savedAt: parseNumber(value.savedAt, { integer: true, min: 0 }),
    profile: parseProfile(value.profile),
  };
  const description = parseOptionalString(value.description, 1000);
  if (description !== undefined) entry.description = description;
  if (origin === "session") entry.origin = "session";
  return entry;
}

function parseAtsCriteria(value: unknown) {
  if (!isPlainObject(value)) invalid();
  assertAllowedKeys(value, [
    "schemaVersion",
    "requiredSkills",
    "preferredSkills",
    "excludedTerms",
  ]);
  if (parseNumber(value.schemaVersion, { integer: true }) !== 1) invalid();
  const criteria: NonNullable<CvAtsProfileEntry["criteria"]> = { schemaVersion: 1 };
  if (value.requiredSkills !== undefined) {
    criteria.requiredSkills = parseStringArray(value.requiredSkills, 100, 200);
  }
  if (value.preferredSkills !== undefined) {
    criteria.preferredSkills = parseStringArray(value.preferredSkills, 100, 200);
  }
  if (value.excludedTerms !== undefined) {
    criteria.excludedTerms = parseStringArray(value.excludedTerms, 100, 200);
  }
  return criteria;
}

function parseAtsEntry(value: unknown): CvAtsProfileEntry {
  if (!isPlainObject(value)) invalid();
  assertAllowedKeys(value, [
    "id",
    "name",
    "savedAt",
    "targetRoles",
    "skills",
    "searchProfileId",
    "criteria",
    "origin",
  ]);
  const origin = value.origin;
  if (origin !== undefined && origin !== "session") invalid();
  const entry: CvAtsProfileEntry = {
    id: parseString(value.id, 200, false),
    name: parseString(value.name, 200, false),
    savedAt: parseNumber(value.savedAt, { integer: true, min: 0 }),
    targetRoles: parseStringArray(value.targetRoles, 50, 200),
    skills: parseStringArray(value.skills, 100, 200),
  };
  if (value.searchProfileId !== undefined) {
    entry.searchProfileId = parseNullableString(value.searchProfileId, 200);
  }
  if (value.criteria !== undefined && value.criteria !== null) {
    entry.criteria = parseAtsCriteria(value.criteria);
  }
  if (origin === "session") entry.origin = "session";
  return entry;
}

function parseBucket(value: unknown): CvProfileLists & { expiresAt: number } {
  if (!isPlainObject(value)) invalid();
  assertAllowedKeys(value, ["searchProfiles", "atsProfiles", "expiresAt"]);
  if (!Array.isArray(value.searchProfiles) || value.searchProfiles.length > 50) invalid();
  if (!Array.isArray(value.atsProfiles) || value.atsProfiles.length > 50) invalid();
  return {
    expiresAt: parseNumber(value.expiresAt, { integer: true, min: 0 }),
    searchProfiles: value.searchProfiles.map(parseSearchEntry),
    atsProfiles: value.atsProfiles.map(parseAtsEntry),
  };
}

function parseBuckets(value: unknown): Record<string, CvProfileLists & { expiresAt: number }> {
  if (!isPlainObject(value)) invalid();
  const entries = Object.entries(value);
  if (entries.length > 10) invalid();
  const result: Record<string, CvProfileLists & { expiresAt: number }> = {};
  for (const [hash, bucket] of entries) {
    const safeHash = parseString(hash, 256, false);
    result[safeHash] = parseBucket(bucket);
  }
  return result;
}

function parseManualProfile(value: unknown): ManualSearchProfile {
  if (!isPlainObject(value)) invalid();
  assertAllowedKeys(value, [
    "id",
    "schemaVersion",
    "name",
    "description",
    "origin",
    "searchConfig",
    "matchingPreferences",
    "createdAt",
    "updatedAt",
  ]);
  if (parseNumber(value.schemaVersion, { integer: true }) !== 1) invalid();
  if (value.origin !== "manual") invalid();
  if (!isPlainObject(value.matchingPreferences)) invalid();
  assertAllowedKeys(value.matchingPreferences, [
    "requiredSkills",
    "preferredSkills",
    "excludedTerms",
  ]);
  const profile: ManualSearchProfile = {
    id: parseString(value.id, 200, false),
    schemaVersion: 1,
    name: parseString(value.name, 200, false),
    origin: "manual",
    searchConfig: parseProfile(value.searchConfig),
    matchingPreferences: {
      requiredSkills: parseStringArray(
        value.matchingPreferences.requiredSkills,
        100,
        200
      ),
      preferredSkills: parseStringArray(
        value.matchingPreferences.preferredSkills,
        100,
        200
      ),
      excludedTerms: parseStringArray(
        value.matchingPreferences.excludedTerms,
        100,
        200
      ),
    },
    createdAt: parseString(value.createdAt, 64, false),
    updatedAt: parseString(value.updatedAt, 64, false),
  };
  const description = parseOptionalString(value.description, 1000);
  if (description !== undefined) profile.description = description;
  return profile;
}

function parseData(value: unknown): SessionRecoveryDataV1 {
  if (!isPlainObject(value)) invalid();
  assertAllowedKeys(value, [
    "documents",
    "selectedDocumentIds",
    "consentGiven",
    "anonymizationMode",
    "processingGoal",
    "selectedSkills",
    "suggestedProfile",
    "cvProfile",
    "selectedProfile",
    "selectedSavedSearchId",
    "activeAtsEntryId",
    "cvBuckets",
    "manualProfiles",
    "watchlist",
  ]);
  if (!Array.isArray(value.documents) || value.documents.length > 10) invalid();
  if (!Array.isArray(value.manualProfiles) || value.manualProfiles.length > MAX_MANUAL_PROFILES) invalid();
  const data: SessionRecoveryDataV1 = {
    documents: value.documents.map(parseDocument),
    selectedDocumentIds: parseStringArray(value.selectedDocumentIds, 10, 200),
    consentGiven: parseBoolean(value.consentGiven),
    anonymizationMode: parseEnumValue(value.anonymizationMode, ANONYMIZATION_MODES),
    processingGoal: parseEnumValue(value.processingGoal, PROCESSING_GOALS),
    selectedSkills: parseStringArray(value.selectedSkills, 100, 200),
    suggestedProfile: parseSuggestedProfile(value.suggestedProfile),
    cvProfile: parseNullableProfile(value.cvProfile),
    selectedProfile: parseNullableProfile(value.selectedProfile),
    selectedSavedSearchId: parseNullableString(value.selectedSavedSearchId, 200),
    activeAtsEntryId: parseNullableString(value.activeAtsEntryId, 200),
    cvBuckets: parseBuckets(value.cvBuckets),
    manualProfiles: value.manualProfiles.map(parseManualProfile),
  };
  if (value.watchlist !== undefined && value.watchlist !== null) {
    // WG-D1: watchlist entries remain bounded strings; the per-entry bound
    // holds one minimal JSON job snapshot for display without a new API call.
    data.watchlist = parseStringArray(value.watchlist, 200, JOB_WATCHLIST_ENTRY_MAX_LENGTH);
  }
  return data;
}

function emptyData(): SessionRecoveryDataV1 {
  return {
    documents: [],
    selectedDocumentIds: [],
    consentGiven: false,
    anonymizationMode: "anonymized",
    processingGoal: "ats",
    selectedSkills: [],
    suggestedProfile: null,
    cvProfile: null,
    selectedProfile: null,
    selectedSavedSearchId: null,
    activeAtsEntryId: null,
    cvBuckets: {},
    manualProfiles: [],
  };
}

function hasProfileContent(profile: Profile | null): boolean {
  if (!profile) return false;
  return (
    profile.skills.trim().length > 0 ||
    profile.city.trim().length > 0 ||
    profile.targetRoles.length > 0 ||
    profile.radiusKm !== null ||
    profile.workModes.length > 0
  );
}

export function isEmptySessionRecoveryData(data: SessionRecoveryDataV1): boolean {
  return (
    data.documents.length === 0 &&
    data.selectedDocumentIds.length === 0 &&
    Object.keys(data.cvBuckets).length === 0 &&
    data.manualProfiles.length === 0 &&
    (data.watchlist?.length ?? 0) === 0 &&
    data.suggestedProfile === null &&
    data.cvProfile === null &&
    data.selectedSavedSearchId === null &&
    data.activeAtsEntryId === null &&
    !hasProfileContent(data.selectedProfile)
  );
}

function clampBucketsToExpiry(
  data: SessionRecoveryDataV1,
  expiresAt: number,
  now: number
): SessionRecoveryDataV1 {
  const buckets: SessionRecoveryDataV1["cvBuckets"] = {};
  for (const [hash, bucket] of Object.entries(data.cvBuckets)) {
    const capped = Math.min(bucket.expiresAt, expiresAt);
    if (capped <= now) continue;
    buckets[hash] = { ...bucket, expiresAt: capped };
  }
  return { ...data, cvBuckets: buckets };
}

function parseEnvelope(raw: string): SessionRecoveryRecordV1 {
  if (typeof raw !== "string" || raw.length > SESSION_RECOVERY_MAX_SERIALIZED_LENGTH) {
    invalid();
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    invalid();
  }
  if (!isPlainObject(parsed)) invalid();
  assertAllowedKeys(parsed, [
    "schemaVersion",
    "createdAt",
    "expiresAt",
    "identityKey",
    "data",
  ]);
  if (parsed.schemaVersion !== SESSION_RECOVERY_SCHEMA_VERSION) invalid();
  const createdAt = parseNumber(parsed.createdAt, { integer: true, min: 1 });
  const expiresAt = parseNumber(parsed.expiresAt, { integer: true, min: 1 });
  const identityKey = parseString(parsed.identityKey, 1000, false);
  return {
    schemaVersion: SESSION_RECOVERY_SCHEMA_VERSION,
    createdAt,
    expiresAt,
    identityKey,
    data: parseData(parsed.data),
  };
}

function getStorage(): Storage | null {
  try {
    return typeof sessionStorage === "undefined" ? null : sessionStorage;
  } catch {
    return null;
  }
}

function safeGet(store: Storage, key: string): string | null {
  try {
    return store.getItem(key);
  } catch {
    return null;
  }
}

function safeRemove(store: Storage, key: string): void {
  try {
    store.removeItem(key);
  } catch {
    /* storage unavailable */
  }
}

function safeSet(store: Storage, key: string, value: string): boolean {
  try {
    store.setItem(key, value);
    return true;
  } catch {
    return false;
  }
}

function recoveryKeys(store: Storage): string[] {
  try {
    return Object.keys(store).filter((key) =>
      key.startsWith(`${SESSION_RECOVERY_KEY_PREFIX}:`)
    );
  } catch {
    return [];
  }
}

/**
 * Unverified auth must never be persisted/restored. `null` means the explicit
 * guest identity; an authenticated identity keeps its exact profile key.
 */
export function sessionRecoveryIdentityKey(
  profileKey: string | null | undefined
): string | null {
  if (profileKey === null || profileKey === undefined) {
    return SESSION_RECOVERY_GUEST_IDENTITY;
  }
  if (profileKey === UNVERIFIED_AUTH_KEY) return null;
  if (typeof profileKey !== "string" || profileKey.length === 0) return null;
  return profileKey;
}

export function sessionRecoveryKey(profileKey: string | null | undefined): string | null {
  const identity = sessionRecoveryIdentityKey(profileKey);
  return identity === null ? null : `${SESSION_RECOVERY_KEY_PREFIX}:${identity}`;
}

/**
 * A duplicated/opened tab or a fresh navigation can inherit a copy of the
 * opener/tab sessionStorage. Restore only in the original tab's reload or
 * history traversal; discard copied payloads instead of restoring them.
 *
 * Conservatively any `window.opener` counts as a copy context. The Navigation
 * Timing check intentionally treats `navigate` as a copy context as well:
 * full-document navigations (including an OIDC redirect return to the app)
 * discard a pre-redirect recovery record fail-safe instead of restoring it.
 * Only reload / back-forward (including mobile tab discard restore) restores;
 * browser-restored tabs still pass identity binding and the absolute TTL.
 */
export function isSessionRecoveryCopyContext(): boolean {
  try {
    if (typeof window !== "undefined" && window.opener && window.opener !== window) {
      return true;
    }
  } catch {
    /* ignore */
  }
  try {
    if (
      typeof performance !== "undefined" &&
      typeof performance.getEntriesByType === "function"
    ) {
      const entries = performance.getEntriesByType("navigation") as Array<{ type?: unknown }>;
      const type = entries?.[0]?.type;
      if (type === "navigate") return true;
    }
  } catch {
    /* ignore */
  }
  return false;
}

export function readSessionRecovery(
  profileKey: string | null | undefined,
  now: number = Date.now()
): SessionRecoveryRecordV1 | null {
  const store = getStorage();
  if (!store) return null;
  const identity = sessionRecoveryIdentityKey(profileKey);
  if (identity === null) {
    // Fail safe: an unverifiable identity may not see any recovery data.
    for (const key of recoveryKeys(store)) safeRemove(store, key);
    return null;
  }
  const key = `${SESSION_RECOVERY_KEY_PREFIX}:${identity}`;
  const raw = safeGet(store, key);
  if (!raw) return null;
  if (isSessionRecoveryCopyContext()) {
    safeRemove(store, key);
    return null;
  }
  try {
    const record = parseEnvelope(raw);
    if (record.identityKey !== identity) invalid();
    if (record.expiresAt !== record.createdAt + SESSION_RECOVERY_TTL_MS) invalid();
    if (record.createdAt > now) invalid();
    if (now >= record.expiresAt) {
      safeRemove(store, key);
      return null;
    }
    return record;
  } catch {
    // Corrupt or mismatching payload: discard completely, never partially restore.
    safeRemove(store, key);
    return null;
  }
}

export function saveSessionRecovery(
  profileKey: string | null | undefined,
  data: SessionRecoveryDataV1,
  now: number = Date.now()
): boolean {
  const store = getStorage();
  if (!store) return false;
  const identity = sessionRecoveryIdentityKey(profileKey);
  if (identity === null) return false;
  const key = `${SESSION_RECOVERY_KEY_PREFIX}:${identity}`;
  let sanitized: SessionRecoveryDataV1;
  try {
    // Re-validate on write: excluded/unknown fields can never enter storage.
    sanitized = parseData(data);
  } catch {
    // Fail closed: an invalid/over-cap save must not leave a stale record
    // restorable behind it.
    safeRemove(store, key);
    return false;
  }
  if (isEmptySessionRecoveryData(sanitized)) {
    safeRemove(store, key);
    return false;
  }
  let createdAt = now;
  const existingRaw = safeGet(store, key);
  if (existingRaw) {
    try {
      const existing = parseEnvelope(existingRaw);
      if (existing.identityKey !== identity) invalid();
      if (existing.expiresAt !== existing.createdAt + SESSION_RECOVERY_TTL_MS) invalid();
      if (existing.createdAt > now || now >= existing.expiresAt) {
        safeRemove(store, key);
      } else {
        // Absolute createdAt/expiresAt of the existing recovery state: no
        // sliding TTL extension on updates or reloads.
        createdAt = existing.createdAt;
      }
    } catch {
      safeRemove(store, key);
    }
  }
  const expiresAt = createdAt + SESSION_RECOVERY_TTL_MS;
  const clamped = clampBucketsToExpiry(sanitized, expiresAt, now);
  if (isEmptySessionRecoveryData(clamped)) {
    safeRemove(store, key);
    return false;
  }
  const record: SessionRecoveryRecordV1 = {
    schemaVersion: SESSION_RECOVERY_SCHEMA_VERSION,
    createdAt,
    expiresAt,
    identityKey: identity,
    data: clamped,
  };
  let serialized: string;
  try {
    serialized = JSON.stringify(record);
  } catch {
    safeRemove(store, key);
    return false;
  }
  // Write-side size guard symmetric to parseEnvelope: never write a payload
  // that readSessionRecovery would silently reject later.
  if (serialized.length > SESSION_RECOVERY_MAX_SERIALIZED_LENGTH) {
    safeRemove(store, key);
    return false;
  }
  return safeSet(store, key, serialized);
}

export function clearSessionRecovery(): void {
  const store = getStorage();
  if (!store) return;
  for (const key of recoveryKeys(store)) safeRemove(store, key);
}

export function clearSessionRecoveryForProfile(
  profileKey: string | null | undefined
): void {
  const store = getStorage();
  if (!store) return;
  const key = sessionRecoveryKey(profileKey);
  if (key) safeRemove(store, key);
}

/** Removes every recovery key that does not belong to the current identity. */
export function clearOtherSessionRecoveries(
  profileKey: string | null | undefined
): void {
  const store = getStorage();
  if (!store) return;
  const keep = sessionRecoveryKey(profileKey);
  for (const key of recoveryKeys(store)) {
    if (key !== keep) safeRemove(store, key);
  }
}

function pruneForPurpose(
  data: SessionRecoveryDataV1,
  purpose: SessionRecoveryConsentPurpose
): SessionRecoveryDataV1 {
  switch (purpose) {
    case "application-storage":
      // Application data is not part of the recovery allowlist; unrelated
      // CV/search workspaces must not be deleted.
      return data;
    case "cv-storage":
      return {
        ...emptyData(),
        manualProfiles: data.manualProfiles,
        ...(data.watchlist === undefined ? {} : { watchlist: data.watchlist }),
      };
    case "search-profile-storage":
      return {
        ...data,
        cvBuckets: {},
        manualProfiles: [],
        cvProfile: null,
        selectedSkills: [],
        selectedSavedSearchId: null,
        activeAtsEntryId: null,
        selectedProfile: null,
      };
    case "ai-processing":
      return {
        ...data,
        documents: [],
        selectedDocumentIds: [],
        consentGiven: false,
        suggestedProfile: null,
        cvProfile: null,
        selectedSkills: [],
        cvBuckets: {},
        selectedSavedSearchId: null,
        activeAtsEntryId: null,
        selectedProfile: null,
      };
  }
}

function mutateRecord(
  store: Storage,
  key: string,
  mutate: (data: SessionRecoveryDataV1) => SessionRecoveryDataV1
): boolean {
  const raw = safeGet(store, key);
  if (!raw) return false;
  try {
    const existing = parseEnvelope(raw);
    const nextData = mutate(existing.data);
    if (isEmptySessionRecoveryData(nextData)) {
      safeRemove(store, key);
      return true;
    }
    const clamped = clampBucketsToExpiry(nextData, existing.expiresAt, Date.now());
    if (isEmptySessionRecoveryData(clamped)) {
      safeRemove(store, key);
      return true;
    }
    const record: SessionRecoveryRecordV1 = {
      ...existing,
      data: clamped,
    };
    const serialized = JSON.stringify(record);
    if (serialized.length > SESSION_RECOVERY_MAX_SERIALIZED_LENGTH) {
      safeRemove(store, key);
      return false;
    }
    safeSet(store, key, serialized);
    return true;
  } catch {
    safeRemove(store, key);
    return false;
  }
}

/**
 * Decision 3: purpose-scoped consent purging. Only the matching recovery slice
 * is removed; the absolute createdAt/expiresAt envelope is preserved.
 */
export function clearSessionRecoveryForPurpose(
  purpose: SessionRecoveryConsentPurpose
): number {
  if (purpose === "application-storage") return 0;
  const store = getStorage();
  if (!store) return 0;
  let changed = 0;
  for (const key of recoveryKeys(store)) {
    if (mutateRecord(store, key, (data) => pruneForPurpose(data, purpose))) {
      changed += 1;
    }
  }
  return changed;
}

export interface SessionRecoveryCvDeleteTarget {
  documentId?: string | null;
  hash?: string | null;
}

export function removeCvFromSessionRecovery(
  profileKey: string | null | undefined,
  target: SessionRecoveryCvDeleteTarget
): boolean {
  const store = getStorage();
  if (!store) return false;
  const key = sessionRecoveryKey(profileKey);
  if (!key) return false;
  const documentId = target.documentId ?? null;
  const hash = target.hash ?? null;
  if (!documentId && !hash) return false;
  return mutateRecord(store, key, (data) => {
    const documents = data.documents.filter((doc) => doc.id !== documentId);
    const cvBuckets = { ...data.cvBuckets };
    if (hash) delete cvBuckets[hash];
    const remainingSearchIds = new Set<string>();
    const remainingAtsIds = new Set<string>();
    for (const bucket of Object.values(cvBuckets)) {
      for (const entry of bucket.searchProfiles) remainingSearchIds.add(entry.id);
      for (const entry of bucket.atsProfiles) remainingAtsIds.add(entry.id);
    }
    const next: SessionRecoveryDataV1 = {
      ...data,
      documents,
      selectedDocumentIds: data.selectedDocumentIds.filter((id) => id !== documentId),
      cvBuckets,
      selectedSavedSearchId:
        data.selectedSavedSearchId && remainingSearchIds.has(data.selectedSavedSearchId)
          ? data.selectedSavedSearchId
          : null,
      activeAtsEntryId:
        data.activeAtsEntryId && remainingAtsIds.has(data.activeAtsEntryId)
          ? data.activeAtsEntryId
          : null,
    };
    if (documents.length === 0) {
      next.suggestedProfile = null;
      next.cvProfile = null;
      next.selectedSkills = [];
    }
    return next;
  });
}

/** Lazy cleanup helper for tests and explicit maintenance paths. */
export function purgeExpiredSessionRecoveries(now: number = Date.now()): number {
  const store = getStorage();
  if (!store) return 0;
  let removed = 0;
  for (const key of recoveryKeys(store)) {
    const raw = safeGet(store, key);
    if (!raw) continue;
    try {
      const record = parseEnvelope(raw);
      if (
        record.expiresAt !== record.createdAt + SESSION_RECOVERY_TTL_MS ||
        now >= record.expiresAt ||
        record.createdAt > now
      ) {
        safeRemove(store, key);
        removed += 1;
      }
    } catch {
      safeRemove(store, key);
      removed += 1;
    }
  }
  return removed;
}
