import type { HrNavigationSectionId } from './hrNavigation';

/** Local, temporary and explicitly synthetic HR workspace data only. */
export type HrAlphaNavigationTarget = HrNavigationSectionId;

export type HrDemoActivityStatus = 'pending' | 'inProgress' | 'complete';

export interface HrDemoActivity {
  id: string;
  titleKey: string;
  detailKey: string;
  status: HrDemoActivityStatus;
  statusBeforeCompletion?: Exclude<HrDemoActivityStatus, 'complete'>;
  target: HrAlphaNavigationTarget;
}

export interface HrDemoPosition {
  id: string;
  titleKey: string;
  departmentKey: string;
  status: 'draft' | 'open' | 'review';
}

export interface HrDemoProcessSummary {
  id: string;
  titleKey: string;
  status: HrDemoActivityStatus;
  stepCount: number;
}

export interface HrDemoSnapshot {
  readonly activities: readonly HrDemoActivity[];
  readonly positions: readonly HrDemoPosition[];
  readonly processes: readonly HrDemoProcessSummary[];
}

export interface HrJobDescriptionDraft {
  title: string;
  originalDescription: string;
  responsibilities: string;
  requiredQualifications: string;
  optionalQualifications: string;
  employmentConditions: string;
  benefits: string;
}

export type HrJobDescriptionField = Exclude<keyof HrJobDescriptionDraft, 'title'>;

export interface HrJobDescriptionSuggestion {
  id: string;
  field: HrJobDescriptionField;
  kind: 'completeness' | 'ambiguous-wording' | 'clarity';
  explanation: string;
  sourceText: string;
  proposedText: string;
}

export interface HrJobDescriptionAssessment {
  completenessPercent: number;
  missingFields: readonly HrJobDescriptionField[];
  ambiguousPhrases: readonly {
    phrase: string;
    sourceText: string;
    explanation: string;
  }[];
  suggestions: readonly HrJobDescriptionSuggestion[];
}

export type HrRequirementCategory =
  | 'technicalCompetency'
  | 'professionalExperience'
  | 'education'
  | 'socialCompetency'
  | 'other';

export type HrRequirementImportance = 'mandatory' | 'optional';

export interface HrRequirementItem {
  id: string;
  text: string;
  originalText: string;
  category: HrRequirementCategory;
  importance: HrRequirementImportance;
  sourceField: 'requiredQualifications' | 'optionalQualifications';
  sourceText: string;
}

export interface HrRequirementIssue {
  id: string;
  kind:
    | 'duplicate'
    | 'semanticDuplicate'
    | 'partialOverlap'
    | 'mandatoryOptionalOverlap'
    | 'contradictoryExperience'
    | 'contradictoryWorkingArrangement'
    | 'potentialContradiction'
    | 'ambiguous';
  explanation: string;
  sourceText: string;
  affectedRequirementIds: readonly string[];
  proposedCorrection: string;
  reviewStatus: 'requiresReview' | 'reviewed';
}

export interface HrRequirementsAnalysis {
  requirements: readonly HrRequirementItem[];
  issues: readonly HrRequirementIssue[];
}

export interface HrProcessStep {
  id: string;
  title: string;
  responsibleRole: string;
  inputs: string;
  outputs: string;
  dependsOn: readonly string[];
  manual: boolean;
  approvalRequired: boolean;
}

export interface HrProcessDraft {
  name: string;
  objective: string;
  steps: readonly HrProcessStep[];
}

export interface HrProcessIssue {
  id: string;
  kind: 'duplicateActivity' | 'potentialBottleneck' | 'missingOwner' | 'dependency';
  explanation: string;
  affectedStepIds: readonly string[];
  suggestion: string;
  missingDependencyIds?: readonly string[];
}

export interface HrProcessAnalysis {
  issues: readonly HrProcessIssue[];
  proposedSteps: readonly HrProcessStep[];
}
