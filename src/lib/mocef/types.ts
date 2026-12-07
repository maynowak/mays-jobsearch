import type {
  ApplicationChannel,
  ApplicationContactV1,
  ApplicationFollowUpV1,
  ApplicationSalaryContextV1,
  ApplicationStatus,
  CoverLetterVersionV1,
  ISODateTime,
  ApplicationJobReferenceV1,
} from "../applications/contractTypes";

export const MOCEF_APPLICATION_FORMAT = "mays.application-exchange" as const;
export const MOCEF_CAREER_FORMAT = "mays.career-context" as const;
export const MOCEF_SCHEMA_VERSION = 1 as const;
export const MOCEF_MAX_BYTES = 1024 * 1024;
export const MOCEF_MAX_OPERATIONS = 100;
export const MOCEF_MAX_SNAPSHOT = 250;

export type MocefKind = "template" | "changes" | "portfolio" | "conflict";
export type MocefExportScope = "template" | "changes_only" | "selected_fields" | "full_authorized" | "conflict_report";
export type MocefStorage = "session" | "ris" | "external";

export interface MocefTarget {
  storage: MocefStorage;
  id: string;
}

export interface MocefJob extends ApplicationJobReferenceV1 {}
export interface MocefDocuments {
  coverLetterDraft?: string;
  coverLetterVersions?: CoverLetterVersionV1[];
  cvReference?: {
    cvId: string;
    documentId?: string;
    label?: string;
    cvSource?: "uploaded" | "builder";
  };
  documentStatus?: "missing" | "draft" | "ready";
}

export interface MocefSnapshot {
  applicationId: string;
  version: number;
  job: MocefJob;
  status: ApplicationStatus;
  applicationDate?: ISODateTime;
  applicationChannel?: ApplicationChannel;
  documents?: MocefDocuments;
  contact?: ApplicationContactV1;
  notes?: string;
  salary?: ApplicationSalaryContextV1;
  followUp?: ApplicationFollowUpV1;
  statusHistory?: unknown[];
  history?: unknown[];
  createdAt?: ISODateTime;
  updatedAt?: ISODateTime;
}

export interface MocefPlanning {
  applicationDeadline?: string;
  source?: string;
  verification?: "user_review_required" | "user_confirmed" | "not_supported";
}

export type MocefHistoryEvent =
  | { kind: "feedback"; id: string; at: ISODateTime; text: string }
  | { kind: "interview"; id: string; at: ISODateTime; scheduledAt: ISODateTime; note?: string }
  | { kind: "note"; id: string; at: ISODateTime; text: string };

export type MocefOperation =
  | {
      operationId: string;
      op: "create";
      input: {
        job: MocefJob;
        documents?: MocefDocuments;
        applicationDate?: ISODateTime;
        applicationChannel?: ApplicationChannel;
        contact?: ApplicationContactV1;
        notes?: string;
        salary?: ApplicationSalaryContextV1;
        followUp?: ApplicationFollowUpV1;
      };
      planning?: MocefPlanning;
    }
  | {
      operationId: string;
      op: "update";
      target: MocefTarget;
      expectedVersion: number;
      changes: {
        documents?: MocefDocuments;
        applicationDate?: ISODateTime;
        applicationChannel?: ApplicationChannel;
        contact?: ApplicationContactV1;
        notes?: string;
        salary?: ApplicationSalaryContextV1;
        followUp?: ApplicationFollowUpV1 | null;
      };
    }
  | {
      operationId: string;
      op: "transition_status";
      target: MocefTarget;
      expectedVersion: number;
      to: ApplicationStatus;
      at?: ISODateTime;
      note?: string;
      confirmed?: boolean;
    }
  | {
      operationId: string;
      op: "append_history";
      target: MocefTarget;
      expectedVersion: number;
      event: MocefHistoryEvent;
    }
  | {
      operationId: string;
      op: "set_follow_up";
      target: MocefTarget;
      expectedVersion: number;
      followUp: ApplicationFollowUpV1 | null;
    }
  | {
      operationId: string;
      op: "add_cover_letter_version";
      target: MocefTarget;
      expectedVersion: number;
      version: CoverLetterVersionV1;
    };

export interface MocefApplicationDocument {
  format: typeof MOCEF_APPLICATION_FORMAT;
  schemaVersion: typeof MOCEF_SCHEMA_VERSION;
  kind: MocefKind;
  documentId: string;
  generatedAt: ISODateTime;
  language?: "de" | "en";
  producer?: { kind: "human" | "ai" | "jobsearch" | "external"; name?: string };
  exportScope: MocefExportScope;
  snapshot: MocefSnapshot[];
  operations: MocefOperation[];
  conflict?: {
    target: MocefTarget;
    expectedVersion?: number;
    actualVersion?: number;
    operationId?: string;
    safeReason?: string;
  };
  extensions?: Record<string, unknown>;
}

export interface MocefCareerDocument {
  format: typeof MOCEF_CAREER_FORMAT;
  schemaVersion: typeof MOCEF_SCHEMA_VERSION;
  kind: "context-draft" | "context";
  documentId: string;
  language: "de" | "en";
  asOf: string;
  sources: unknown[];
  facts: unknown[];
  derivedMetrics: unknown[];
  researchReferences: unknown[];
  researchFindings: unknown[];
  recommendations: unknown[];
  openQuestions: string[];
  reviewStatus: "pending_user_review" | "accepted" | "rejected" | "superseded";
  extensions?: Record<string, unknown>;
}

export type MocefDocument = MocefApplicationDocument | MocefCareerDocument;

export class MocefError extends Error {
  readonly code: string;
  readonly path: string;
  constructor(code: string, message: string, path = "$") {
    super(message);
    this.name = "MocefError";
    this.code = code;
    this.path = path;
  }
}
