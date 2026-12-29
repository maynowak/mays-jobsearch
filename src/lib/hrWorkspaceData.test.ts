import { describe, expect, it } from 'vitest';
import type { HrJobDescriptionDraft } from './hrAlphaContracts';
import type { HrInterviewPlan } from './hrExpansionContracts';
import { buildHrWorkspaceReadModel } from './hrWorkspaceData';
import { createHrProcessExample } from './hrProcessAnalysis';
import { createHrDeadlineExample } from './hrDeadlineIntelligence';
import { analyzeHrRequirements } from './hrRequirementsAnalysis';
import { buildHrInterviewPlan } from './hrInterviewAssistant';
import { analyzeHrApprovalWorkflow } from './hrApprovalWorkflow';

const jobDraft: HrJobDescriptionDraft = {
  title: 'Synthetic platform engineer',
  originalDescription: 'Synthetic role description',
  responsibilities: 'Own a synthetic platform',
  requiredQualifications: 'Kubernetes\nTerraform',
  optionalQualifications: '',
  employmentConditions: '',
  benefits: '',
};

const interviewPlan: HrInterviewPlan = buildHrInterviewPlan({
  jobDescription: jobDraft,
  requirements: analyzeHrRequirements(jobDraft),
}, 'de');

describe('HR workspace read-only data adapter', () => {
  it('adapts current source, derived and synthetic module data without persistence', () => {
    const process = createHrProcessExample({
      name: 'Synthetic process',
      objective: 'Synthetic test flow',
      steps: [
        { title: 'Review', responsibleRole: 'Coordinator', inputs: 'Request', outputs: 'Note' },
        { title: 'Approve', responsibleRole: 'Manager', inputs: 'Review note', outputs: 'Decision' },
        { title: 'Close', responsibleRole: 'Coordinator', inputs: 'Decision', outputs: 'Closed request' },
      ],
    });
    const model = buildHrWorkspaceReadModel({
      jobDescription: jobDraft,
      requirements: {
        analysis: analyzeHrRequirements(jobDraft),
        analysisState: 'current',
        reviewedIssueIds: [],
        reviewedSafetyRequirementIds: [],
      },
      interview: {
        plan: interviewPlan,
        agenda: interviewPlan.agenda,
        mode: 'standard',
        suggestedDurationMinutes: interviewPlan.suggestedDurationMinutes,
        edited: false,
      },
      process: {
        original: process,
        proposal: process,
        deadlineDraft: createHrDeadlineExample(process),
        approval: analyzeHrApprovalWorkflow({ process }),
        originalEdited: false,
        proposalEdited: false,
        deadlineEdited: false,
      },
    });

    const categories = new Set(model.datasets.map((dataset) => dataset.category));
    expect(categories).toContain('HR-JOB');
    expect(categories).toContain('HR-REQ');
    expect(categories).toContain('HR-NW');
    expect(categories).toContain('HR-INT');
    expect(categories).toContain('HR-PROC');
    expect(categories).toContain('HR-DEAD');
    expect(categories).toContain('HR-APP');
    expect(categories).toContain('HR-REP');
    expect(model.datasets.find((dataset) => dataset.datasetId === 'hr-process-original')?.origin.kind).toBe('synthetic');
    expect(model.datasets.find((dataset) => dataset.datasetId === 'hr-job-description-current')?.sensitivity).toBe('internal');
    expect(model.relationships.every((relationship) => model.datasets.some((dataset) => dataset.datasetId === relationship.fromDatasetId)
      && model.datasets.some((dataset) => dataset.datasetId === relationship.toDatasetId))).toBe(true);
  });

  it('does not present an empty job draft as an available job dataset', () => {
    const model = buildHrWorkspaceReadModel({
      jobDescription: { title: '', originalDescription: '', responsibilities: '', requiredQualifications: '', optionalQualifications: '', employmentConditions: '', benefits: '' },
    });
    expect(model.datasets.some((dataset) => dataset.category === 'HR-JOB')).toBe(false);
    expect(model.datasets.find((dataset) => dataset.category === 'HR-NW')?.missingData).toContainEqual({
      field: 'jobDescriptionSource',
      reason: 'not-provided',
    });
  });

  it('distinguishes edited process and communication data from synthetic fixtures', () => {
    const process = createHrProcessExample({ name: 'Synthetic process', objective: 'Test', steps: [] });
    const model = buildHrWorkspaceReadModel({
      jobDescription: { title: '', originalDescription: '', responsibilities: '', requiredQualifications: '', optionalQualifications: '', employmentConditions: '', benefits: '' },
      process: {
        original: process,
        proposal: { ...process, name: 'Owner-authored proposal' },
        deadlineDraft: createHrDeadlineExample(process),
        approval: null,
        originalEdited: false,
        proposalEdited: true,
        deadlineEdited: false,
      },
      communication: {
        selectedTemplateId: 'applicationAcknowledgement',
        templates: [{
          template: { id: 'applicationAcknowledgement', category: 'applicant', subject: 'Synthetic subject', body: 'Synthetic body', placeholders: ['candidateName'] },
          subject: 'Owner-authored subject',
          body: 'Owner-authored body',
          placeholderValues: { candidateName: 'Synthetic candidate' },
          edited: true,
        }],
      },
    });
    expect(model.datasets.find((dataset) => dataset.datasetId === 'hr-process-original')?.origin.kind).toBe('synthetic');
    expect(model.datasets.find((dataset) => dataset.datasetId === 'hr-process-proposal')?.origin.kind).toBe('user-authored');
    expect(model.datasets.find((dataset) => dataset.datasetId === 'hr-communication-applicationAcknowledgement')?.sensitivity).toBe('personal');
  });
});
