import type { MocefOperation } from "./types";
import type { MocefPreview, MocefPreviewItem, MocefPreviewStatus } from "./preview";

/**
 * U02: internal presentation model for an import preview. It contains no
 * schema, no API and no new persistence; it only groups the already computed
 * preview items into one common model so the workspace can show recognized
 * proposals, effective operations, policy-blocked proposals, real conflicts
 * and unchanged/unknown outcomes without ever double-counting an operation.
 *
 * Fail-closed rule: anything that is not a recognized status lands in the
 * `unknown` bucket and is never effective, applicable or PASS.
 */
export type MocefImportItemBucket =
  | "proposed"
  | "policyBlocked"
  | "unchanged"
  | "conflict"
  | "unknown";

export interface MocefImportPresentationItem {
  operationId: string;
  op: MocefOperation["op"];
  title: string;
  targetId: string | null;
  bucket: MocefImportItemBucket;
  /** Status shown as the primary label (the planned status for policy blocks). */
  status: MocefPreviewStatus;
  /** Planned status of a policy-blocked proposal (presentation only). */
  proposedStatus?: MocefPreviewStatus;
  policyBlocked: boolean;
  /** Counts as an effective (applicable) operation of the preview. */
  effective: boolean;
  /** May be applied in the current preview; always false for unknown/policy blocks. */
  applicable: boolean;
  reasons: readonly string[];
  /** Underlying preview item (diff/before/after/report metadata stay available). */
  item: MocefPreviewItem;
}

export interface MocefImportCounts {
  /** Operations the document/classifier recognized (excludes unknown items). */
  recognized: number;
  /** Operations that would change data if applied (session previews only). */
  effective: number;
  /** Valid proposals blocked by the RIS mass-import policy. */
  policyBlocked: number;
  /** Verified conflicts, invalid operations and unknown outcomes (fail closed). */
  conflicts: number;
  /** Applied operations; always 0 before an apply run. */
  applied: number;
}

export interface MocefImportPresentation {
  items: MocefImportPresentationItem[];
  proposedItems: MocefImportPresentationItem[];
  policyBlockedItems: MocefImportPresentationItem[];
  unchangedItems: MocefImportPresentationItem[];
  conflictItems: MocefImportPresentationItem[];
  unknownItems: MocefImportPresentationItem[];
  counts: MocefImportCounts;
  /** False as soon as any unrecognized status/reason appears (fail closed). */
  validDocument: boolean;
  beforeCount: number | null;
  afterCount: number | null;
  /** Before/after stock may only be presented as a projection when apply is permissible. */
  afterCountApplicable: boolean;
  /** True when unknown items force every downstream statement to fail closed. */
  failClosed: boolean;
}

const PROPOSAL_STATUSES = new Set<MocefPreviewStatus>(["new", "update", "needs_confirmation"]);
const UNCHANGED_STATUSES = new Set<MocefPreviewStatus>(["unchanged"]);
const CONFLICT_STATUSES = new Set<MocefPreviewStatus>([
  "duplicate",
  "version_conflict",
  "unknown_target",
  "storage_conflict",
  "unsupported",
]);
const POLICY_BLOCK_STATUS: MocefPreviewStatus = "blocked";

function bucketFor(item: MocefPreviewItem): MocefImportItemBucket {
  // Presentation-only policy blocks are marked explicitly; a bare "blocked"
  // status without the marker is unknown and fails closed.
  if (item.policyBlocked === true && item.status === POLICY_BLOCK_STATUS) {
    return "policyBlocked";
  }
  if (PROPOSAL_STATUSES.has(item.status)) return "proposed";
  if (UNCHANGED_STATUSES.has(item.status)) return "unchanged";
  if (CONFLICT_STATUSES.has(item.status)) return "conflict";
  return "unknown";
}

function present(item: MocefPreviewItem): MocefImportPresentationItem {
  const bucket = bucketFor(item);
  const effective = bucket === "proposed";
  return {
    operationId: item.operationId,
    op: item.op,
    title: item.title,
    targetId: item.targetId,
    bucket,
    status: item.status,
    ...(item.proposedStatus !== undefined ? { proposedStatus: item.proposedStatus } : {}),
    policyBlocked: bucket === "policyBlocked",
    effective,
    applicable: effective,
    reasons: item.reasons,
    item,
  };
}

export function buildMocefImportPresentation(
  preview: MocefPreview | null,
): MocefImportPresentation | null {
  if (!preview) return null;
  const items = preview.items.map(present);
  const proposedItems = items.filter((entry) => entry.bucket === "proposed");
  const policyBlockedItems = items.filter((entry) => entry.bucket === "policyBlocked");
  const unchangedItems = items.filter((entry) => entry.bucket === "unchanged");
  const conflictItems = items.filter((entry) => entry.bucket === "conflict");
  const unknownItems = items.filter((entry) => entry.bucket === "unknown");
  const failClosed = unknownItems.length > 0;
  const counts: MocefImportCounts = {
    // Recognized = every operation the classifier understood, including
    // verified conflicts and unchanged no-ops; unknown items never count.
    recognized: items.length - unknownItems.length,
    effective: proposedItems.length,
    policyBlocked: policyBlockedItems.length,
    // Real conflicts, invalid operations and unknown outcomes share one metric
    // so no operation is counted twice inside the same metric.
    conflicts: conflictItems.length + unknownItems.length,
    applied: 0,
  };
  return {
    items,
    proposedItems,
    policyBlockedItems,
    unchangedItems,
    conflictItems,
    unknownItems,
    counts,
    validDocument: !failClosed,
    beforeCount: preview.beforeCount ?? null,
    afterCount: preview.afterCount ?? null,
    afterCountApplicable: preview.canApply === true,
    failClosed,
  };
}

export function isPolicyBlockedItem(item: MocefImportPresentationItem): boolean {
  return item.bucket === "policyBlocked";
}

export function isRealConflictItem(item: MocefImportPresentationItem): boolean {
  return item.bucket === "conflict" || item.bucket === "unknown";
}

/** Safe reasons the conflict report contract may carry for this preview. */
export const MOCEF_POLICY_SAFE_REASON = "Import blocked (RIS policy - mass import blocked)";

export type MocefConflictDiagnosisKind =
  | "risPolicy"
  | "duplicate"
  | "version_conflict"
  | "unknown_target"
  | "storage_conflict"
  | "unsupported"
  | "blocked"
  | "unknown";

export interface MocefConflictDiagnosis {
  /** False for anything that is not a known safe reason: fail closed. */
  known: boolean;
  kind: MocefConflictDiagnosisKind;
  /**
   * Canonical allowlisted safe reason for known conflicts only. Unknown or
   * unsupported free-text reasons are never echoed back (null), so callers
   * cannot accidentally render untrusted report text in the UI.
   */
  safeReason: string | null;
  explainKey: string;
  nextKey: string;
}

const KNOWN_SAFE_REASONS: readonly MocefConflictDiagnosisKind[] = [
  "duplicate",
  "version_conflict",
  "unknown_target",
  "storage_conflict",
  "unsupported",
  "blocked",
];

/**
 * U03: inline diagnosis for a read-only conflict report. Known safe reasons
 * map to a cause/next-action pair; unknown, malformed or unsupported reasons
 * fail closed to a fixed unknown diagnostic. The raw input is never returned
 * (safeReason stays null), so free text/PII in a crafted report is never
 * echoed into the UI and a report can never be presented as applicable/PASS.
 */
export function diagnoseConflictSafeReason(
  safeReason: string | undefined | null,
): MocefConflictDiagnosis {
  const raw = typeof safeReason === "string" ? safeReason.trim() : "";
  const match = /^Import blocked \(([^)]{1,160})\)$/.exec(raw);
  const inner = match ? match[1].trim() : "";
  if (inner === "RIS policy - mass import blocked") {
    return {
      known: true,
      kind: "risPolicy",
      safeReason: `Import blocked (${inner})`,
      explainKey: "mocef.conflict.explain.risPolicy",
      nextKey: "mocef.conflict.next.risPolicy",
    };
  }
  if (KNOWN_SAFE_REASONS.includes(inner as MocefConflictDiagnosisKind)) {
    const kind = inner as MocefConflictDiagnosisKind;
    return {
      known: true,
      kind,
      safeReason: `Import blocked (${inner})`,
      explainKey: `mocef.conflict.explain.${kind}`,
      nextKey: `mocef.conflict.next.${kind}`,
    };
  }
  return {
    known: false,
    kind: "unknown",
    safeReason: null,
    explainKey: "mocef.conflict.explain.unknownReason",
    nextKey: "mocef.conflict.next.unknown",
  };
}
