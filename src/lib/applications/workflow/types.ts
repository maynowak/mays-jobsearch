import type { SessionApplicationV1 } from "../sessionApplications";
import type { MocefOperation } from "../../mocef/types";

export type ApplicationWorkflowMode = "REVIEW_STEP_BY_STEP" | "CONFIRMED_SEQUENTIAL";
export type ApplicationWorkflowState =
  | "IDLE"
  | "RUNNING"
  | "PAUSED"
  | "COMPLETED"
  | "BLOCKED"
  | "CANCELLED";

export type ApplicationWorkflowItemState =
  | "PENDING"
  | "REVIEW_REQUIRED"
  | "PROCESSING"
  | "COMPLETED"
  | "CONFLICT"
  | "FAILED"
  | "SKIPPED"
  | "PAUSED";

export type ApplicationWorkflowConflictCode =
  | "VERSION_CONFLICT"
  | "TARGET_MISSING"
  | "STORAGE_MISMATCH"
  | "CONSENT_REQUIRED"
  | "OWNER_FORBIDDEN"
  | "UNSUPPORTED_FIELD"
  | "UNSUPPORTED_OPERATION"
  | "DUPLICATE_OPERATION"
  | "PREVIEW_STALE"
  | "WRITE_OUTCOME_UNKNOWN"
  | "VALIDATION_ERROR"
  | "BLOCKED"
  | "FAILED";

export interface ApplicationWorkflowConflict {
  code: ApplicationWorkflowConflictCode;
  message: string;
  operationId?: string;
  targetId?: string;
  expectedVersion?: number;
  actualVersion?: number;
}

export interface ApplicationWorkflowOperation {
  operationId: string;
  op: MocefOperation["op"];
  source: MocefOperation;
  state: ApplicationWorkflowItemState;
  conflict?: ApplicationWorkflowConflict;
  writeOutcomeUnknown?: boolean;
}

export interface ApplicationWorkflowApplication {
  /** Stable workflow key: target id for edits, operation id for creates. */
  key: string;
  title: string;
  targetId: string | null;
  isCreate: boolean;
  state: ApplicationWorkflowItemState;
  operations: ApplicationWorkflowOperation[];
  before?: SessionApplicationV1;
  after?: Partial<SessionApplicationV1>;
  confirmed: boolean;
  conflict?: ApplicationWorkflowConflict;
  writeOutcomeUnknown?: boolean;
}

export interface ApplicationWorkflowCounts {
  applicationsTotal: number;
  applicationsCompleted: number;
  applicationsPending: number;
  applicationsSkipped: number;
  applicationsConflict: number;
  applicationsFailed: number;
  operationsTotal: number;
  operationsCompleted: number;
}

export interface ApplicationWorkflowSnapshot {
  mode: ApplicationWorkflowMode;
  state: ApplicationWorkflowState;
  applications: ApplicationWorkflowApplication[];
  currentIndex: number;
  counts: ApplicationWorkflowCounts;
  confirmedAll: boolean;
  documentFingerprint: string;
  lastError?: string;
  canResume: boolean;
}

export interface ApplicationWorkflowOptions {
  mode: ApplicationWorkflowMode;
  documentId: string;
  documentFingerprint: string;
  previewFingerprint: string;
  /** Identity/context key bound into the preview fingerprint. */
  contextKey?: string;
  now?: () => string;
  idempotencySalt?: string;
}
