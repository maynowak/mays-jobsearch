import type { HrJobDescriptionDraft, HrProcessDraft, HrRequirementsAnalysis } from "./hrAlphaContracts";
import type { HrApprovalWorkflowAnalysis, HrDeadlineDraft, HrInterviewPlan } from "./hrExpansionContracts";
import { analyzeHrWorkDimensions } from "./hrWorkIntelligence";
import { buildHrBureaucracyDashboardModel } from "./hrBureaucracyDashboard";
import type { HrCommunicationTemplate, HrCommunicationTemplateId } from "./hrExpansionContracts";
import type {
  HrMocefCategory,
  HrMocefDataset,
  HrMocefMissingData,
  HrMocefRelationship,
} from "./mocef/hr/types";

export interface HrRequirementsWorkspaceSnapshot {
  analysis: HrRequirementsAnalysis;
  analysisState: "notRun" | "current" | "stale";
  reviewedIssueIds: string[];
  reviewedSafetyRequirementIds: string[];
}

export interface HrInterviewWorkspaceSnapshot {
  plan: HrInterviewPlan;
  agenda: HrInterviewPlan["agenda"];
  mode: string;
  suggestedDurationMinutes: number;
  edited: boolean;
}

export interface HrProcessWorkspaceSnapshot {
  original: HrProcessDraft;
  proposal: HrProcessDraft;
  deadlineDraft: HrDeadlineDraft;
  approval: HrApprovalWorkflowAnalysis | null;
  originalEdited: boolean;
  proposalEdited: boolean;
  deadlineEdited: boolean;
}

export interface HrCommunicationWorkspaceSnapshot {
  templates: Array<{
    template: HrCommunicationTemplate;
    subject: string;
    body: string;
    placeholderValues: Record<string, string>;
    edited: boolean;
  }>;
  selectedTemplateId: HrCommunicationTemplateId;
}

/** Local, validated W4 MOCEF import patch for the process workspace (in memory only). */
export interface HrProcessImportRequest {
  generation: number;
  original?: HrProcessDraft;
  proposal?: HrProcessDraft;
  deadlineDraft?: HrDeadlineDraft;
}

/** Local, validated W4 MOCEF import patch for the communication workspace (in memory only). */
export interface HrCommunicationImportTemplate {
  templateId: HrCommunicationTemplateId;
  subject: string;
  body: string;
  placeholderValues: Record<string, string>;
}

export interface HrCommunicationImportRequest {
  generation: number;
  templates: HrCommunicationImportTemplate[];
}

export interface HrWorkspaceDataSnapshot {
  jobDescription: HrJobDescriptionDraft;
  requirements?: HrRequirementsWorkspaceSnapshot;
  interview?: HrInterviewWorkspaceSnapshot;
  process?: HrProcessWorkspaceSnapshot;
  communication?: HrCommunicationWorkspaceSnapshot;
}

export interface HrWorkspaceReadModel {
  datasets: HrMocefDataset[];
  relationships: HrMocefRelationship[];
}

const hasText = (value: string): boolean => value.trim().length > 0;

const makeDataset = <Category extends HrMocefCategory>(input: {
  datasetId: string;
  category: Category;
  title: string;
  origin: HrMocefDataset["origin"];
  sensitivity: HrMocefDataset["sensitivity"];
  content: Record<string, unknown>;
  missingData?: HrMocefMissingData[];
}): HrMocefDataset => ({
  datasetId: input.datasetId,
  category: input.category,
  title: input.title,
  origin: input.origin,
  sensitivity: input.sensitivity,
  includedFields: Object.keys(input.content),
  ...(input.missingData?.length ? { missingData: input.missingData } : {}),
  content: input.content,
} as HrMocefDataset);

export function buildHrWorkspaceReadModel(snapshot: HrWorkspaceDataSnapshot): HrWorkspaceReadModel {
  const datasets: HrMocefDataset[] = [];
  const job = snapshot.jobDescription;
  const hasJobSource = Object.values(job).some(hasText);

  const jobContent: Record<string, string> = {};
  for (const [field, value] of Object.entries(job)) {
    if (hasText(value)) jobContent[field] = value;
  }
  if (Object.keys(jobContent).length) {
    datasets.push(makeDataset({
      datasetId: "hr-job-description-current",
      category: "HR-JOB",
      title: hasText(job.title) ? job.title : "Local job description draft",
      origin: { kind: "user-authored", module: "recruiting" },
      sensitivity: "internal",
      content: jobContent,
    }));
  }

  if (snapshot.requirements && (snapshot.requirements.analysis.requirements.length || snapshot.requirements.analysis.issues.length)) {
    datasets.push(makeDataset({
      datasetId: "hr-requirements-current",
      category: "HR-REQ",
      title: "Requirements analysis snapshot",
      origin: { kind: "derived", module: "hrIntelligence", sourceDatasetIds: hasJobSource ? ["hr-job-description-current"] : [] },
      sensitivity: "internal",
      content: {
        analysisState: snapshot.requirements.analysisState,
        requirements: snapshot.requirements.analysis.requirements,
        issues: snapshot.requirements.analysis.issues,
        reviewedIssueIds: snapshot.requirements.reviewedIssueIds,
        reviewedSafetyRequirementIds: snapshot.requirements.reviewedSafetyRequirementIds,
      },
      missingData: snapshot.requirements.analysisState === "stale"
        ? [{ field: "analysisSource", reason: "unknown" }]
        : undefined,
    }));
  }

  const workFindings = analyzeHrWorkDimensions(job);
  datasets.push(makeDataset({
    datasetId: "hr-new-work-current",
    category: "HR-NW",
    title: "New Work findings derived from the current job draft",
    origin: { kind: "derived", module: "recruiting", sourceDatasetIds: hasJobSource ? ["hr-job-description-current"] : [] },
    sensitivity: "internal",
    content: { findings: workFindings },
    missingData: hasJobSource ? undefined : [{ field: "jobDescriptionSource", reason: "not-provided" }],
  }));

  if (snapshot.interview && (snapshot.interview.plan.questions.length || snapshot.interview.agenda.length)) {
    datasets.push(makeDataset({
      datasetId: "hr-interview-current",
      category: "HR-INT",
      title: "Interview plan and agenda",
      origin: {
        kind: snapshot.interview.edited ? "user-authored" : "derived",
        module: "hrIntelligence",
        sourceDatasetIds: hasJobSource ? ["hr-job-description-current"] : [],
      },
      sensitivity: snapshot.interview.edited ? "internal" : "synthetic",
      content: {
        objective: snapshot.interview.plan.objective,
        agendaItems: snapshot.interview.agenda,
        questions: snapshot.interview.plan.questions,
        safetyWarnings: snapshot.interview.plan.safetyWarnings,
        mode: snapshot.interview.mode,
        suggestedDurationMinutes: snapshot.interview.suggestedDurationMinutes,
      },
      missingData: hasJobSource ? undefined : [{ field: "jobDescriptionSource", reason: "not-provided" }],
    }));
  }

  if (snapshot.process) {
    datasets.push(makeDataset({
      datasetId: "hr-process-original",
      category: "HR-PROC",
      title: snapshot.process.original.name || "Original process draft",
      origin: { kind: snapshot.process.originalEdited ? "user-authored" : "synthetic", module: "processManagement" },
      sensitivity: snapshot.process.originalEdited ? "internal" : "synthetic",
      content: { source: "original", name: snapshot.process.original.name, objective: snapshot.process.original.objective, steps: snapshot.process.original.steps },
    }));
    datasets.push(makeDataset({
      datasetId: "hr-process-proposal",
      category: "HR-PROC",
      title: snapshot.process.proposal.name || "Process proposal draft",
      origin: { kind: snapshot.process.proposalEdited ? "user-authored" : "synthetic", module: "processManagement", sourceDatasetIds: ["hr-process-original"] },
      sensitivity: snapshot.process.proposalEdited ? "internal" : "synthetic",
      content: { source: "proposal", name: snapshot.process.proposal.name, objective: snapshot.process.proposal.objective, steps: snapshot.process.proposal.steps },
    }));

    const deadlines = snapshot.process.deadlineDraft;
    datasets.push(makeDataset({
      datasetId: "hr-deadlines-current",
      category: "HR-DEAD",
      title: "Deadline draft",
      origin: { kind: snapshot.process.deadlineEdited ? "user-authored" : "derived", module: "processManagement", sourceDatasetIds: ["hr-process-original"] },
      sensitivity: snapshot.process.deadlineEdited ? "internal" : snapshot.process.originalEdited ? "internal" : "synthetic",
      content: { asOfDate: deadlines.asOfDate, activities: deadlines.activities },
      missingData: deadlines.activities.some((activity) => !activity.dueDate)
        ? [{ field: "dueDate", reason: "not-provided" }]
        : undefined,
    }));

    const approval = snapshot.process.approval;
    if (approval) {
      datasets.push(makeDataset({
        datasetId: "hr-approval-current",
        category: "HR-APP",
        title: "Approval workflow analysis",
        origin: { kind: "derived", module: "processManagement", sourceDatasetIds: ["hr-process-original"] },
        sensitivity: snapshot.process.originalEdited ? "internal" : "synthetic",
        content: { stages: approval.stages, missingResponsibilities: approval.missingResponsibilities, potentialBottlenecks: approval.potentialBottlenecks },
      }));
    }

    const report = buildHrBureaucracyDashboardModel(snapshot.process.original, snapshot.process.proposal, deadlines);
    datasets.push(makeDataset({
      datasetId: "hr-report-bureaucracy-current",
      category: "HR-REP",
      title: "Bureaucracy dashboard snapshot",
      origin: { kind: "derived", module: "processManagement", sourceDatasetIds: ["hr-process-original", "hr-process-proposal", "hr-deadlines-current"] },
      sensitivity: snapshot.process.originalEdited || snapshot.process.proposalEdited || snapshot.process.deadlineEdited ? "internal" : "synthetic",
      content: {
        metrics: report.metrics.map((metric) => ({
          id: metric.id,
          label: metric.id,
          value: metric.value,
          unit: metric.unit,
          basis: metric.basis === "measured" ? "measured" : metric.basis,
          sourceDatasetIds: ["hr-process-original", "hr-deadlines-current"],
        })),
      },
    }));
  }

  if (snapshot.communication) {
    for (const entry of snapshot.communication.templates) {
      const hasPlaceholderValue = Object.values(entry.placeholderValues).some(hasText);
      datasets.push(makeDataset({
        datasetId: `hr-communication-${entry.template.id}`,
        category: "HR-COM",
        title: entry.template.subject || entry.template.id,
        origin: { kind: entry.edited ? "user-authored" : "synthetic", module: "communication" },
        sensitivity: entry.edited || hasPlaceholderValue ? "personal" : "synthetic",
        content: {
          templates: [{
            templateId: entry.template.id,
            category: entry.template.category,
            subject: entry.subject,
            body: entry.body,
            placeholderValues: entry.placeholderValues,
          }],
        },
        missingData: hasPlaceholderValue ? undefined : [{ field: "placeholderValues", reason: "not-provided" }],
      }));
    }
  }

  const datasetIds = new Set(datasets.map((dataset) => dataset.datasetId));
  const relationships: HrMocefRelationship[] = [];
  for (const dataset of datasets) {
    for (const sourceDatasetId of dataset.origin.sourceDatasetIds ?? []) {
      if (!datasetIds.has(sourceDatasetId)) continue;
      const relationshipId = `relationship-${dataset.datasetId}-${sourceDatasetId}`;
      relationships.push({ relationshipId, fromDatasetId: dataset.datasetId, toDatasetId: sourceDatasetId, kind: "derived_from" });
    }
  }
  return { datasets, relationships };
}
