import type { SessionApplicationV1 } from "../applications/sessionApplications";
import { normalizeMocefApplicationDate } from "./date";
import type { MocefApplicationDocument, MocefExportScope, MocefStorage } from "./types";

export type MocefPortfolioDifferenceKind =
  | "storage_mismatch"
  | "storage_unknown"
  | "metadata_invalid"
  | "duplicate_in_export"
  | "missing_in_repository"
  | "missing_in_export"
  | "changed";

export type MocefPortfolioOptionalGroup =
  | "contact"
  | "notes"
  | "coverLetters"
  | "cvReference"
  | "salary"
  | "followUp"
  | "history";

export const MOCEF_PORTFOLIO_OPTIONAL_GROUPS: readonly MocefPortfolioOptionalGroup[] = [
  "contact",
  "notes",
  "coverLetters",
  "cvReference",
  "salary",
  "followUp",
  "history",
];

export interface MocefPortfolioDifference {
  kind: MocefPortfolioDifferenceKind;
  /** Safe application identifier when the difference concerns one snapshot/app. */
  applicationId?: string;
  /** Safe job title when available; never notes/contact/CV content. */
  title?: string;
  /** Stable field paths (e.g. `job.title`, `applicationDate`) for changed entries. */
  fields: string[];
}

export interface MocefPortfolioComparison {
  readOnly: true;
  exportScope: MocefExportScope;
  documentStorage: MocefStorage | "unknown";
  currentStorage: "session" | "ris";
  storageMatches: boolean;
  part: number;
  totalParts: number;
  multipart: boolean;
  metadataValid: boolean;
  snapshotCount: number;
  repositoryCount: number;
  /** Optional field groups not present in any snapshot entry (never deletions). */
  omittedOptionalGroups: MocefPortfolioOptionalGroup[];
  unchanged: boolean;
  differences: MocefPortfolioDifference[];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function readExtensionRecord(document: MocefApplicationDocument, key: string): Record<string, unknown> | null {
  const extensions = document.extensions;
  if (!isRecord(extensions)) return null;
  const value = extensions[key];
  return isRecord(value) ? value : null;
}

function resolveStorage(document: MocefApplicationDocument): { storage: MocefStorage | "unknown"; metadataValid: boolean } {
  const exchange = readExtensionRecord(document, "mays.exchange");
  const partition = readExtensionRecord(document, "mays.partition");
  const candidates: string[] = [];
  for (const metadata of [exchange, partition]) {
    if (!metadata) continue;
    if (typeof metadata.storage === "string") candidates.push(metadata.storage);
  }
  const unique = [...new Set(candidates)];
  if (unique.length === 1 && (unique[0] === "session" || unique[0] === "ris" || unique[0] === "external")) {
    return { storage: unique[0], metadataValid: true };
  }
  // Missing, invalid or contradictory storage metadata must never look unchanged.
  return { storage: "unknown", metadataValid: false };
}

function resolvePartition(document: MocefApplicationDocument): { part: number; totalParts: number; valid: boolean } {
  const exchange = readExtensionRecord(document, "mays.exchange");
  const partition = readExtensionRecord(document, "mays.partition");
  let part: unknown;
  let totalParts: unknown;
  for (const metadata of [exchange, partition]) {
    if (!metadata) continue;
    if (part === undefined && metadata.part !== undefined) part = metadata.part;
    if (totalParts === undefined && metadata.totalParts !== undefined) totalParts = metadata.totalParts;
  }
  if (part === undefined && totalParts === undefined) {
    // No partition metadata is the normal single-part export shape.
    return { part: 1, totalParts: 1, valid: true };
  }
  const partNumber = part === undefined ? 1 : part;
  const totalNumber = totalParts === undefined ? 1 : totalParts;
  if (
    !Number.isInteger(partNumber) ||
    !Number.isInteger(totalNumber) ||
    (partNumber as number) < 1 ||
    (totalNumber as number) < 1 ||
    (partNumber as number) > (totalNumber as number)
  ) {
    return { part: 1, totalParts: 1, valid: false };
  }
  return { part: partNumber as number, totalParts: totalNumber as number, valid: true };
}

function samePrimitive(left: unknown, right: unknown): boolean {
  return Object.is(left, right);
}

/**
 * Compares only the fields present in the snapshot against the current
 * application. Omitted fields are never interpreted as deletions.
 */
function partialDiff(expected: unknown, actual: unknown, path: string, out: string[]): void {
  if (expected === undefined) return;
  if (Array.isArray(expected)) {
    if (!Array.isArray(actual) || expected.length !== actual.length) {
      out.push(path);
      return;
    }
    for (let index = 0; index < expected.length; index += 1) {
      partialDiff(expected[index], actual[index], `${path}[${index}]`, out);
    }
    return;
  }
  if (isRecord(expected)) {
    if (!isRecord(actual)) {
      out.push(path);
      return;
    }
    for (const key of Object.keys(expected)) {
      if (expected[key] === undefined) continue;
      partialDiff(expected[key], actual[key], path ? `${path}.${key}` : key, out);
    }
    return;
  }
  if (!samePrimitive(expected, actual)) out.push(path);
}

function snapshotFieldsCompared(
  snapshot: Record<string, unknown>,
  application: SessionApplicationV1,
): string[] {
  const fields: string[] = [];
  const current = application as unknown as Record<string, unknown>;
  for (const key of Object.keys(snapshot)) {
    if (key === "applicationId" || snapshot[key] === undefined) continue;
    if (key === "applicationDate") {
      let currentDate: string | undefined;
      try {
        currentDate = normalizeMocefApplicationDate(application.applicationDate, "$.current.applicationDate");
      } catch {
        fields.push(key);
        continue;
      }
      if (currentDate !== snapshot.applicationDate) fields.push(key);
      continue;
    }
    partialDiff(snapshot[key], current[key], key, fields);
  }
  return fields;
}

function omittedOptionalGroups(document: MocefApplicationDocument): MocefPortfolioOptionalGroup[] {
  const present = new Set<MocefPortfolioOptionalGroup>();
  for (const entry of document.snapshot) {
    if (entry.contact !== undefined) present.add("contact");
    if (entry.notes !== undefined) present.add("notes");
    if (entry.salary !== undefined) present.add("salary");
    if (entry.followUp !== undefined) present.add("followUp");
    if (entry.history !== undefined || entry.statusHistory !== undefined) present.add("history");
    if (entry.documents?.coverLetterDraft !== undefined || entry.documents?.coverLetterVersions !== undefined) {
      present.add("coverLetters");
    }
    if (entry.documents?.cvReference !== undefined) present.add("cvReference");
  }
  return MOCEF_PORTFOLIO_OPTIONAL_GROUPS.filter((group) => !present.has(group));
}

/**
 * Read-only comparison of a validated MOCEF `portfolio` document against the
 * current repository projection. It never produces operations or writes.
 */
export function compareMocefPortfolio(
  document: MocefApplicationDocument,
  applications: SessionApplicationV1[],
  storageMode: "session" | "remote",
): MocefPortfolioComparison {
  const currentStorage = storageMode === "remote" ? "ris" : "session";
  const { storage: documentStorage, metadataValid: storageValid } = resolveStorage(document);
  const partition = resolvePartition(document);
  const metadataValid = storageValid && partition.valid;
  const storageMatches = storageValid && documentStorage === currentStorage;
  const multipart = partition.totalParts > 1 || partition.part > 1;
  const differences: MocefPortfolioDifference[] = [];

  if (!storageValid) {
    differences.push({ kind: "storage_unknown", fields: [] });
  } else if (!storageMatches) {
    differences.push({ kind: "storage_mismatch", fields: [] });
  }
  if (!partition.valid) {
    differences.push({ kind: "metadata_invalid", fields: [] });
  }

  const applicationsById = new Map(applications.map((application) => [application.localId, application]));
  const seenIds = new Set<string>();
  for (const entry of document.snapshot) {
    if (seenIds.has(entry.applicationId)) {
      differences.push({
        kind: "duplicate_in_export",
        applicationId: entry.applicationId,
        title: entry.job.title,
        fields: [],
      });
      continue;
    }
    seenIds.add(entry.applicationId);
    const application = applicationsById.get(entry.applicationId);
    if (!application) {
      differences.push({
        kind: "missing_in_repository",
        applicationId: entry.applicationId,
        title: entry.job.title,
        fields: [],
      });
      continue;
    }
    const fields = snapshotFieldsCompared(entry as unknown as Record<string, unknown>, application);
    if (fields.length > 0) {
      differences.push({
        kind: "changed",
        applicationId: entry.applicationId,
        title: entry.job.title,
        fields: [...new Set(fields)].sort(),
      });
    }
  }

  // `full_authorized` single-part exports claim inventory completeness. For a
  // multipart export a single part cannot prove the other parts are absent, and
  // `selected_fields` exports never imply that unexported applications are
  // deletions. Both therefore skip the missing-in-export comparison.
  if (document.exportScope === "full_authorized" && !multipart) {
    for (const application of applications) {
      if (seenIds.has(application.localId)) continue;
      differences.push({
        kind: "missing_in_export",
        applicationId: application.localId,
        title: application.job.title,
        fields: [],
      });
    }
  }

  const unchanged = metadataValid && storageMatches && differences.length === 0;
  return {
    readOnly: true,
    exportScope: document.exportScope,
    documentStorage,
    currentStorage,
    storageMatches,
    part: partition.part,
    totalParts: partition.totalParts,
    multipart,
    metadataValid,
    snapshotCount: document.snapshot.length,
    repositoryCount: applications.length,
    omittedOptionalGroups: omittedOptionalGroups(document),
    unchanged,
    differences,
  };
}
