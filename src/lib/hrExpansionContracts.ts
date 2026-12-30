import type {
  HrJobDescriptionDraft,
  HrProcessDraft,
  HrRequirementsAnalysis,
} from './hrAlphaContracts';

/** P0 shared interfaces for MAYS-HR-FUNCTIONAL-EXPANSION-ORCHESTRA-02. */

export type HrWorkDimensionId =
  | 'workingTime'
  | 'remoteHybrid'
  | 'flexibility'
  | 'professionalDevelopment'
  | 'benefits'
  | 'roleTransparency'
  | 'responsibilityAutonomy'
  | 'collaborationCulture';

export interface HrWorkDimensionFinding {
  dimension: HrWorkDimensionId;
  status: 'missing' | 'mentioned' | 'ambiguous';
  sourceText: string;
  explanation: string;
  suggestion: string;
}

export type HrInterviewQuestionCategory =
  | 'technical'
  | 'professionalExperience'
  | 'competency'
  | 'followUp';

export interface HrInterviewQuestion {
  id: string;
  category: HrInterviewQuestionCategory;
  question: string;
  followUps: readonly string[];
  requirementId?: string;
  requirementSourceText?: string;
}

export interface HrInterviewAgendaItem {
  id: string;
  title: string;
  durationMinutes: number;
  questionIds: readonly string[];
}

export interface HrInterviewPlan {
  objective: string;
  questions: readonly HrInterviewQuestion[];
  agenda: readonly HrInterviewAgendaItem[];
  suggestedDurationMinutes: number;
  safetyWarnings: readonly HrInterviewSafetyWarning[];
}

export type HrInterviewSafetyClassification = 'BLOCK' | 'REVIEW';

export interface HrInterviewSafetyWarning {
  id: string;
  requirementId: string;
  sourceText: string;
  classification: HrInterviewSafetyClassification;
  explanation: string;
}

export interface HrInterviewInputs {
  jobDescription: HrJobDescriptionDraft;
  requirements: HrRequirementsAnalysis;
}

export type HrRedundancyIssueKind =
  | 'duplicateActivity'
  | 'repeatedDataEntry'
  | 'unnecessaryHandoff'
  | 'redundantApproval'
  | 'repeatedDocumentCreation'
  | 'potentiallyAvoidableManualActivity'
  | 'missingResponsibility';

export interface HrRedundancyIssue {
  id: string;
  kind: HrRedundancyIssueKind;
  explanation: string;
  sourceStepIds: readonly string[];
  sourceText: readonly string[];
  suggestion: string;
}

export interface HrProcessRedundancyAnalysis {
  issues: readonly HrRedundancyIssue[];
}

export type HrApprovalMode = 'sequential' | 'parallel';

export interface HrApprovalStage {
  id: string;
  title: string;
  responsibleRole: string;
  requiredInputs: string;
  dependsOnStageIds: readonly string[];
  mode: HrApprovalMode;
  approvalRequired: boolean;
  sourceStepId: string;
}

export interface HrApprovalWorkflowAnalysis {
  stages: readonly HrApprovalStage[];
  missingResponsibilities: readonly string[];
  potentialBottlenecks: readonly string[];
  suggestions: readonly {
    id: string;
    sourceStageIds: readonly string[];
    explanation: string;
  }[];
}

export interface HrApprovalWorkflowInput {
  process: HrProcessDraft;
  modeByStepId?: Readonly<Record<string, HrApprovalMode>>;
}

export type HrCommunicationTemplateId =
  | 'applicationAcknowledgement'
  | 'interviewInvitation'
  | 'interviewRescheduling'
  | 'missingInformation'
  | 'applicationStatusUpdate'
  | 'respectfulRejection'
  | 'internalCoordination';

export interface HrCommunicationTemplate {
  id: HrCommunicationTemplateId;
  category: 'applicant' | 'internal';
  subject: string;
  body: string;
  placeholders: readonly string[];
}

/** All date strings are ISO calendar dates (YYYY-MM-DD), evaluated locally. */
export interface HrDeadlineActivity {
  id: string;
  stepId: string;
  title: string;
  responsibleRole: string;
  dueDate: string;
  expectedDurationDays: number;
  dependsOnActivityIds: readonly string[];
  confirmed: boolean;
  status: 'pending' | 'complete';
}

export interface HrDeadlineDraft {
  asOfDate: string;
  activities: readonly HrDeadlineActivity[];
}

export type HrDeadlineIssueKind =
  | 'overdue'
  | 'schedulingConflict'
  | 'criticalDependency'
  | 'invalidDependency'
  | 'unconfirmedEstimate';

export interface HrDeadlineIssue {
  id: string;
  kind: HrDeadlineIssueKind;
  activityIds: readonly string[];
  explanation: string;
  suggestion: string;
}

export interface HrDeadlineAnalysis {
  issues: readonly HrDeadlineIssue[];
  evaluatedAsOfDate: string;
  criticalDependencyActivityIds: readonly string[];
}
