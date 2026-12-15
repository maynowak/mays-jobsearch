import type { Job } from "../types";

/**
 * WG-D1 / JM-JOB-SEARCH-EXPERIENCE-01 — session watchlist.
 *
 * The approved session recovery contract reserves `watchlist: string[]`
 * (bounded). Each entry is a JSON-encoded minimal job snapshot containing
 * only display data for a bookmarked job: slug, title, company_name,
 * location, url, source and the best available descriptionPlain/description.
 * Never raw CV data, tokens, application data or any additional provider data.
 *
 * Storage stays in the existing tab-local session recovery envelope (12h
 * absolute TTL, identity-bound, sessionStorage only). No new persistence.
 */

export const JOB_WATCHLIST_ENTRY_MAX_LENGTH = 4000;
export const JOB_WATCHLIST_MAX_ENTRIES = 100;
export const JOB_WATCHLIST_MAX_DESCRIPTION_LENGTH = 600;

export interface WatchlistJobSnapshot {
  slug: string;
  title: string;
  company_name: string;
  location: string[];
  url: string;
  source: string[];
  description?: string;
  descriptionPlain?: string;
}

const SNAPSHOT_KEYS = [
  "slug",
  "title",
  "company_name",
  "location",
  "url",
  "source",
  "description",
  "descriptionPlain",
] as const;

function stripControl(value: string): string {
  return value.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "");
}

function truncateCodePoints(value: string, maxLength: number): string {
  if (value.length <= maxLength) return value;
  let end = 0;
  let units = 0;
  for (const char of value) {
    if (units + char.length > maxLength) break;
    units += char.length;
    end += char.length;
  }
  return value.slice(0, end);
}

function cleanString(value: unknown, maxLength: number): string {
  if (typeof value !== "string") return "";
  return truncateCodePoints(stripControl(value).trim(), maxLength);
}

function cleanStringArray(value: unknown, maxItems: number, maxLength: number): string[] {
  if (!Array.isArray(value)) return [];
  const result: string[] = [];
  for (const item of value) {
    const cleaned = cleanString(item, maxLength);
    if (cleaned) result.push(cleaned);
    if (result.length >= maxItems) break;
  }
  return result;
}

function buildDescriptionFields(job: Job, maxLength: number): Pick<
  WatchlistJobSnapshot,
  "description" | "descriptionPlain"
> {
  if (maxLength <= 0) return {};
  const plain = cleanString(job.descriptionPlain, 100_000);
  if (plain) return { descriptionPlain: truncateCodePoints(plain, maxLength) };
  const html = cleanString(job.description, 100_000);
  if (html) return { description: truncateCodePoints(html, maxLength) };
  return {};
}

/**
 * Builds the minimal, allowlisted snapshot for a job. Returns null when the
 * job has no usable slug.
 */
export function buildWatchlistSnapshot(job: Job): WatchlistJobSnapshot | null {
  const slug = cleanString(job.slug, 200);
  if (!slug) return null;
  const base: WatchlistJobSnapshot = {
    slug,
    title: cleanString(job.title, 200),
    company_name: cleanString(job.company_name, 150),
    location: cleanStringArray(job.location, 5, 120),
    url: cleanString(job.url, 600),
    source: cleanStringArray(job.source, 5, 60),
  };
  const snapshot = (descriptionMax: number): WatchlistJobSnapshot => ({
    ...base,
    ...buildDescriptionFields(job, descriptionMax),
  });
  let candidate = snapshot(JOB_WATCHLIST_MAX_DESCRIPTION_LENGTH);
  if (JSON.stringify(candidate).length <= JOB_WATCHLIST_ENTRY_MAX_LENGTH) return candidate;
  candidate = snapshot(0);
  if (JSON.stringify(candidate).length <= JOB_WATCHLIST_ENTRY_MAX_LENGTH) return candidate;
  candidate = {
    ...candidate,
    url: truncateCodePoints(candidate.url, 300),
    title: truncateCodePoints(candidate.title, 120),
    company_name: truncateCodePoints(candidate.company_name, 80),
    location: candidate.location.map((part) => truncateCodePoints(part, 60)),
    source: candidate.source.map((part) => truncateCodePoints(part, 40)),
  };
  if (JSON.stringify(candidate).length <= JOB_WATCHLIST_ENTRY_MAX_LENGTH) return candidate;
  return null;
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === "object" && !Array.isArray(value);
}

function sanitizeSnapshot(value: unknown): WatchlistJobSnapshot | null {
  if (!isPlainObject(value)) return null;
  for (const key of Object.keys(value)) {
    if (!(SNAPSHOT_KEYS as readonly string[]).includes(key)) return null;
  }
  if (typeof value.slug !== "string") return null;
  if (typeof value.title !== "string" && value.title !== undefined) return null;
  if (typeof value.company_name !== "string" && value.company_name !== undefined) return null;
  if (typeof value.url !== "string" && value.url !== undefined) return null;
  if (!Array.isArray(value.location) && value.location !== undefined) return null;
  if (!Array.isArray(value.source) && value.source !== undefined) return null;
  if (typeof value.description !== "string" && value.description !== undefined) return null;
  if (typeof value.descriptionPlain !== "string" && value.descriptionPlain !== undefined) return null;

  const slug = cleanString(value.slug, 200);
  if (!slug) return null;
  const snapshot: WatchlistJobSnapshot = {
    slug,
    title: cleanString(value.title, 200),
    company_name: cleanString(value.company_name, 150),
    location: cleanStringArray(value.location, 5, 120),
    url: cleanString(value.url, 800),
    source: cleanStringArray(value.source, 5, 60),
  };
  if (typeof value.descriptionPlain === "string") {
    snapshot.descriptionPlain = truncateCodePoints(
      stripControl(value.descriptionPlain),
      JOB_WATCHLIST_MAX_DESCRIPTION_LENGTH
    );
  } else if (typeof value.description === "string") {
    snapshot.description = truncateCodePoints(
      stripControl(value.description),
      JOB_WATCHLIST_MAX_DESCRIPTION_LENGTH
    );
  }
  return snapshot;
}

/** Encodes a snapshot into the contract's `watchlist: string[]` entries. */
export function encodeWatchlistEntry(snapshot: WatchlistJobSnapshot): string | null {
  const sanitized = sanitizeSnapshot(snapshot);
  if (!sanitized) return null;
  const encoded = JSON.stringify(sanitized);
  if (encoded.length > JOB_WATCHLIST_ENTRY_MAX_LENGTH) return null;
  return encoded;
}

export function decodeWatchlistEntry(raw: unknown): WatchlistJobSnapshot | null {
  if (typeof raw !== "string" || raw.length === 0 || raw.length > JOB_WATCHLIST_ENTRY_MAX_LENGTH) {
    return null;
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(raw);
  } catch {
    return null;
  }
  return sanitizeSnapshot(parsed);
}

export function encodeWatchlist(entries: WatchlistJobSnapshot[]): string[] {
  const seen = new Set<string>();
  const encoded: string[] = [];
  for (const entry of entries) {
    const sanitized = sanitizeSnapshot(entry);
    if (!sanitized || seen.has(sanitized.slug)) continue;
    seen.add(sanitized.slug);
    const value = encodeWatchlistEntry(sanitized);
    if (!value) continue;
    encoded.push(value);
    if (encoded.length >= JOB_WATCHLIST_MAX_ENTRIES) break;
  }
  return encoded;
}

export function decodeWatchlist(raw: unknown): WatchlistJobSnapshot[] {
  if (!Array.isArray(raw)) return [];
  const seen = new Set<string>();
  const entries: WatchlistJobSnapshot[] = [];
  for (const item of raw) {
    const snapshot = decodeWatchlistEntry(item);
    if (!snapshot || seen.has(snapshot.slug)) continue;
    seen.add(snapshot.slug);
    entries.push(snapshot);
    if (entries.length >= JOB_WATCHLIST_MAX_ENTRIES) break;
  }
  return entries;
}

export function isJobWatchlisted(entries: WatchlistJobSnapshot[], slug: string): boolean {
  return Boolean(slug) && entries.some((entry) => entry.slug === slug);
}

export function removeWatchlistEntry(
  entries: WatchlistJobSnapshot[],
  slug: string
): WatchlistJobSnapshot[] {
  if (!slug) return entries;
  const next = entries.filter((entry) => entry.slug !== slug);
  return next.length === entries.length ? entries : next;
}

/**
 * Adds a bookmark without duplicates, or removes it when already bookmarked.
 * Never mutates the previous list and never triggers any API/search call.
 */
export function toggleWatchlistEntry(
  entries: WatchlistJobSnapshot[],
  job: Job
): WatchlistJobSnapshot[] {
  const slug = cleanString(job?.slug, 200);
  if (!slug) return entries;
  if (entries.some((entry) => entry.slug === slug)) {
    return entries.filter((entry) => entry.slug !== slug);
  }
  const snapshot = buildWatchlistSnapshot(job);
  if (!snapshot) return entries;
  return [snapshot, ...entries].slice(0, JOB_WATCHLIST_MAX_ENTRIES);
}

/** Rebuilds a display-only Job object from a stored snapshot. */
export function snapshotToJob(snapshot: WatchlistJobSnapshot): Job {
  return {
    slug: snapshot.slug,
    title: snapshot.title,
    company_name: snapshot.company_name,
    location: [...snapshot.location],
    remote: false,
    tags: [],
    url: snapshot.url,
    source: [...snapshot.source],
    ...(snapshot.description ? { description: snapshot.description } : {}),
    ...(snapshot.descriptionPlain ? { descriptionPlain: snapshot.descriptionPlain } : {}),
  };
}
