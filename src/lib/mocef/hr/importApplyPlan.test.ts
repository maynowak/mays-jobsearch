import { describe, expect, it } from 'vitest';
import {
  createHrCommunicationDemoValues,
  createHrCommunicationTemplates,
} from '../../hrCommunicationTemplates';
import { createHrDeadlineExample } from '../../hrDeadlineIntelligence';
import { createHrProcessExample } from '../../hrProcessAnalysis';
import type { HrMocefExchangeV1 } from './types';
import { SYNTHETIC_HR_MOCEF_EXCHANGE_V1 } from './fixtures';
import {
  planHrMocefImportApplication,
  type HrMocefApplyCommand,
  type HrMocefApplyContext,
} from './importApplyPlan';

function fixtureDocument(): HrMocefExchangeV1 {
  return structuredClone(SYNTHETIC_HR_MOCEF_EXCHANGE_V1) as unknown as HrMocefExchangeV1;
}

function createContext(): HrMocefApplyContext {
  const original = createHrProcessExample();
  const proposal = createHrProcessExample();
  const deadlineDraft = createHrDeadlineExample(original);
  const templates = createHrCommunicationTemplates('en');
  const values = createHrCommunicationDemoValues('en');
  return {
    jobDescription: {
      title: '',
      originalDescription: '',
      responsibilities: '',
      requiredQualifications: '',
      optionalQualifications: '',
      employmentConditions: '',
      benefits: '',
    },
    process: {
      original,
      proposal,
      deadlineDraft,
      approval: null,
      originalEdited: false,
      proposalEdited: false,
      deadlineEdited: false,
    },
    communication: {
      templates: templates.map((template) => ({
        template,
        subject: template.subject,
        body: template.body,
        placeholderValues: { ...values },
        edited: false,
      })),
      selectedTemplateId: 'applicationAcknowledgement',
    },
  };
}

function applyCommandToContext(
  context: HrMocefApplyContext,
  command: HrMocefApplyCommand,
): HrMocefApplyContext {
  const next = structuredClone(context);
  if (command.jobDescription) next.jobDescription = { ...command.jobDescription };
  if (command.process && next.process) {
    if (command.process.original) {
      next.process.original = structuredClone(command.process.original);
      next.process.originalEdited = true;
    }
    if (command.process.proposal) {
      next.process.proposal = structuredClone(command.process.proposal);
      next.process.proposalEdited = true;
    }
    if (command.process.deadlineDraft) {
      next.process.deadlineDraft = structuredClone(command.process.deadlineDraft);
      next.process.deadlineEdited = true;
    }
  }
  if (command.communication && next.communication) {
    for (const update of command.communication.templates) {
      const entry = next.communication.templates.find(({ template }) => template.id === update.templateId);
      if (!entry) continue;
      entry.subject = update.subject;
      entry.body = update.body;
      entry.placeholderValues = { ...update.placeholderValues };
      entry.edited = true;
    }
  }
  return next;
}

function documentWithOnly(...categories: string[]): HrMocefExchangeV1 {
  const document = fixtureDocument();
  document.datasets = document.datasets.filter((dataset) => categories.includes(dataset.category));
  return document;
}

describe('planHrMocefImportApplication', () => {
  it('plans safe source categories, keeps derived categories non-applicable and builds one atomic command', () => {
    const context = createContext();
    const document = fixtureDocument();
    const plan = planHrMocefImportApplication(document, context);

    expect(plan.canApply).toBe(true);
    expect(plan.blockedReason).toBeNull();
    expect(plan.summary.conflict).toBe(0);
    expect(plan.summary.new).toBeGreaterThan(0);
    expect(plan.appliedCategories).toEqual(['HR-JOB', 'HR-PROC', 'HR-DEAD', 'HR-COM']);
    expect(plan.recomputedCategories).toEqual(['HR-REQ', 'HR-NW', 'HR-INT', 'HR-APP', 'HR-REP']);

    const derived = plan.entries.filter((entry) => entry.status === 'NICHT_UEBERNEHMBAR');
    expect(derived.length).toBeGreaterThan(0);
    expect(derived.every((entry) => !entry.blocking)).toBe(true);
    expect(derived.find((entry) => entry.category === 'HR-INT')?.reason).toBe('INTERVIEW_DERIVED_NO_AGENDA_OVERRIDE');
    expect(derived.find((entry) => entry.category === 'HR-REQ')?.reason).toBe('DERIVED_RECOMPUTED');
    expect(plan.entries.some((entry) => entry.datasetId === 'dataset-job-01' && entry.field === 'title' && entry.status === 'NEU')).toBe(true);
    expect(plan.entries.some((entry) => entry.field === 'steps' && entry.status === 'NEU')).toBe(true);
    expect(plan.entries.some((entry) => entry.field === 'activities' && entry.status === 'NEU')).toBe(true);
    expect(plan.entries.some((entry) => entry.field === 'templates[applicationAcknowledgement].subject' && entry.status === 'NEU')).toBe(true);

    const command = plan.application!;
    expect(command.jobDescription?.title).toBe('Cloud Engineer (synthetic)');
    expect(command.jobDescription?.benefits).toBe('');
    expect(command.process?.original?.steps[0]?.id).toBe('step-intake');
    expect(command.process?.original?.objective).toBe(context.process!.original.objective);
    expect(command.process?.proposal).toBeUndefined();
    expect(command.process?.deadlineDraft?.asOfDate).toBe('2026-12-28');
    expect(command.communication?.templates).toHaveLength(1);
    expect(command.communication?.templates[0]?.templateId).toBe('applicationAcknowledgement');
    expect(command.communication?.templates[0]?.subject).toBe('Synthetic acknowledgement');
    expect(command.communication?.templates[0]?.placeholderValues.candidateName).toBe('Alex Example (Synthetic)');

    // Planning itself is side-effect free.
    expect(context.jobDescription.title).toBe('');
    expect(context.process!.original.name).toBe('Synthetic candidate interview coordination');
  });

  it('reports the same document as unchanged after an in-memory apply roundtrip', () => {
    const context = createContext();
    const document = fixtureDocument();
    const first = planHrMocefImportApplication(document, context);
    expect(first.canApply).toBe(true);
    const appliedContext = applyCommandToContext(context, first.application!);

    const second = planHrMocefImportApplication(document, appliedContext);
    expect(second.canApply).toBe(false);
    expect(second.blockedReason).toBe('NO_CHANGES');
    expect(second.summary.new).toBe(0);
    expect(second.summary.conflict).toBe(0);
    expect(second.application).toBeNull();
    expect(second.entries.some((entry) => entry.status === 'NEU')).toBe(false);
    expect(second.entries.some((entry) => entry.status === 'KONFLIKT')).toBe(false);
  });

  it('blocks conflicts against existing edited job data and never returns a partial command', () => {
    const context = createContext();
    context.jobDescription.title = 'Existing authored title';
    const document = fixtureDocument();
    document.datasets.find((dataset) => dataset.category === 'HR-COM')!.includedFields = ['templates'];
    const plan = planHrMocefImportApplication(document, context);

    const conflict = plan.entries.find((entry) => entry.category === 'HR-JOB' && entry.field === 'title');
    expect(conflict?.status).toBe('KONFLIKT');
    expect(conflict?.blocking).toBe(true);
    expect(conflict?.reason).toBe('CONFLICT_EXISTING_EDITED');
    expect(conflict?.before).toBe('Existing authored title');
    expect(conflict?.after).toBe('Cloud Engineer (synthetic)');
    expect(plan.summary.new).toBeGreaterThan(0);
    expect(plan.canApply).toBe(false);
    expect(plan.blockedReason).toBe('CONFLICT');
    expect(plan.application).toBeNull();
  });

  it('replaces pristine process drafts but blocks edited proposal values while preserving untouched fields', () => {
    const document = documentWithOnly('HR-PROC');
    const dataset = document.datasets[0]!;
    if (dataset.category !== 'HR-PROC') throw new Error('Expected process dataset');
    dataset.includedFields = ['source', 'name'];
    dataset.content = { source: 'proposal', name: 'Imported proposal name' };

    const pristine = createContext();
    const plan = planHrMocefImportApplication(document, pristine);
    expect(plan.canApply).toBe(true);
    expect(plan.application?.process?.proposal?.name).toBe('Imported proposal name');
    expect(plan.application?.process?.proposal?.objective).toBe(pristine.process!.proposal.objective);
    expect(plan.application?.process?.proposal?.steps).toEqual(pristine.process!.proposal.steps);
    expect(plan.application?.process?.original).toBeUndefined();

    const edited = createContext();
    edited.process!.proposalEdited = true;
    const blocked = planHrMocefImportApplication(document, edited);
    expect(blocked.canApply).toBe(false);
    expect(blocked.blockedReason).toBe('CONFLICT');
    expect(blocked.application).toBeNull();
    expect(blocked.entries.find((entry) => entry.field === 'name')?.status).toBe('KONFLIKT');
  });

  it('rejects cyclic or self-referencing process dependencies and unresolved deadline references', () => {
    const cyclic = documentWithOnly('HR-PROC');
    const processDataset = cyclic.datasets[0]!;
    if (processDataset.category !== 'HR-PROC') throw new Error('Expected process dataset');
    processDataset.includedFields = ['source', 'steps'];
    processDataset.content = {
      source: 'original',
      steps: [
        { id: 'a', title: 'A', responsibleRole: '', inputs: '', outputs: '', dependsOn: ['b'], manual: true, approvalRequired: false },
        { id: 'b', title: 'B', responsibleRole: '', inputs: '', outputs: '', dependsOn: ['a'], manual: true, approvalRequired: false },
      ],
    };
    const cyclePlan = planHrMocefImportApplication(cyclic, createContext());
    expect(cyclePlan.canApply).toBe(false);
    expect(cyclePlan.blockedReason).toBe('BLOCKED_ENTRY');
    expect(cyclePlan.application).toBeNull();
    expect(cyclePlan.entries.find((entry) => entry.reason === 'INVALID_PROCESS_DEPENDENCY')?.blocking).toBe(true);

    const deadlineDoc = documentWithOnly('HR-PROC', 'HR-DEAD');
    const proc = deadlineDoc.datasets.find((dataset) => dataset.category === 'HR-PROC')!;
    if (proc.category !== 'HR-PROC') throw new Error('Expected process dataset');
    proc.includedFields = ['source', 'steps'];
    proc.content = {
      source: 'original',
      steps: [
        { id: 'step-a', title: 'A', responsibleRole: '', inputs: '', outputs: '', dependsOn: [], manual: true, approvalRequired: false },
      ],
    };
    const dead = deadlineDoc.datasets.find((dataset) => dataset.category === 'HR-DEAD')!;
    if (dead.category !== 'HR-DEAD') throw new Error('Expected deadline dataset');
    dead.includedFields = ['activities'];
    dead.content = {
      activities: [
        { id: 'd1', stepId: 'missing-step', title: 'Due', responsibleRole: '', dueDate: '2027-01-10', expectedDurationDays: 1, dependsOnActivityIds: [], confirmed: false, status: 'pending' },
      ],
    };
    const missingPlan = planHrMocefImportApplication(deadlineDoc, createContext());
    expect(missingPlan.canApply).toBe(false);
    expect(missingPlan.application).toBeNull();
    expect(missingPlan.entries.find((entry) => entry.reason === 'DEADLINE_STEP_REFERENCE_MISSING')?.blocking).toBe(true);

    dead.content = {
      activities: [
        { id: 'd1', stepId: 'step-a', title: 'Due', responsibleRole: '', dueDate: '2027-01-10', expectedDurationDays: 1, dependsOnActivityIds: ['d1'], confirmed: false, status: 'pending' },
      ],
    };
    const cycleDeadlinePlan = planHrMocefImportApplication(deadlineDoc, createContext());
    expect(cycleDeadlinePlan.canApply).toBe(false);
    expect(cycleDeadlinePlan.entries.find((entry) => entry.reason === 'INVALID_DEADLINE_DEPENDENCY')?.blocking).toBe(true);
  });

  it('validates communication template allowlist, category, placeholder names and references', () => {
    const cases: Array<{ mutate: (template: Record<string, unknown>) => void; reason: string }> = [
      { mutate: (template) => { template.templateId = 'unknownTemplate'; }, reason: 'UNKNOWN_COMMUNICATION_TEMPLATE' },
      { mutate: (template) => { template.category = 'internal'; }, reason: 'COMMUNICATION_TEMPLATE_CATEGORY_MISMATCH' },
      { mutate: (template) => { template.placeholderValues = { unknownPlaceholder: 'x' }; }, reason: 'UNKNOWN_COMMUNICATION_PLACEHOLDER' },
      { mutate: (template) => { template.subject = 'Hello {{undeclared}}'; }, reason: 'UNKNOWN_PLACEHOLDER_REFERENCE' },
    ];
    for (const { mutate, reason } of cases) {
      const document = documentWithOnly('HR-COM');
      const dataset = document.datasets[0]!;
      if (dataset.category !== 'HR-COM') throw new Error('Expected communication dataset');
      const template = dataset.content.templates?.[0] as unknown as Record<string, unknown>;
      mutate(template);
      const plan = planHrMocefImportApplication(document, createContext());
      expect(plan.canApply, reason).toBe(false);
      expect(plan.blockedReason, reason).toBe('BLOCKED_ENTRY');
      expect(plan.application, reason).toBeNull();
      expect(plan.entries.some((entry) => entry.reason === reason && entry.blocking), reason).toBe(true);
    }
  });

  it('blocks duplicated job fields, process sources and communication templates', () => {
    const jobDoc = documentWithOnly('HR-JOB');
    const duplicateJob = structuredClone(jobDoc.datasets[0]!);
    duplicateJob.datasetId = 'dataset-job-02';
    jobDoc.datasets.push(duplicateJob);
    const jobPlan = planHrMocefImportApplication(jobDoc, createContext());
    expect(jobPlan.canApply).toBe(false);
    expect(jobPlan.application).toBeNull();
    expect(jobPlan.entries.filter((entry) => entry.reason === 'DUPLICATE_JOB_FIELD')).toHaveLength(4);

    const procDoc = documentWithOnly('HR-PROC');
    const duplicateProc = structuredClone(procDoc.datasets[0]!);
    duplicateProc.datasetId = 'dataset-process-02';
    procDoc.datasets.push(duplicateProc);
    const procPlan = planHrMocefImportApplication(procDoc, createContext());
    expect(procPlan.canApply).toBe(false);
    expect(procPlan.application).toBeNull();
    expect(procPlan.entries.filter((entry) => entry.reason === 'DUPLICATE_PROCESS_SOURCE')).toHaveLength(2);

    const commDoc = documentWithOnly('HR-COM');
    const duplicateComm = structuredClone(commDoc.datasets[0]!);
    duplicateComm.datasetId = 'dataset-communication-02';
    commDoc.datasets.push(duplicateComm);
    const commPlan = planHrMocefImportApplication(commDoc, createContext());
    expect(commPlan.canApply).toBe(false);
    expect(commPlan.application).toBeNull();
    expect(commPlan.entries.filter((entry) => entry.reason === 'DUPLICATE_COMMUNICATION_TEMPLATE')).toHaveLength(2);

    const deadlineDoc = documentWithOnly('HR-DEAD');
    const duplicateDeadline = structuredClone(deadlineDoc.datasets[0]!);
    duplicateDeadline.datasetId = 'dataset-deadline-02';
    deadlineDoc.datasets.push(duplicateDeadline);
    const deadlinePlan = planHrMocefImportApplication(deadlineDoc, createContext());
    expect(deadlinePlan.canApply).toBe(false);
    expect(deadlinePlan.application).toBeNull();
    expect(deadlinePlan.entries.filter((entry) => entry.reason === 'DUPLICATE_DEADLINE_FIELD')).toHaveLength(4);
  });

  it('fails a whole communication dataset when one template is invalid and never applies it partially', () => {
    const document = documentWithOnly('HR-COM');
    const dataset = document.datasets[0]!;
    if (dataset.category !== 'HR-COM') throw new Error('Expected communication dataset');
    dataset.content.templates = [
      {
        templateId: 'applicationAcknowledgement',
        category: 'applicant',
        subject: 'Valid changed subject',
        body: 'Valid body',
      },
      {
        templateId: 'notAllowed',
        category: 'applicant',
        subject: 'Invalid template',
        body: 'Invalid body',
      },
    ];
    const plan = planHrMocefImportApplication(document, createContext());
    expect(plan.canApply).toBe(false);
    expect(plan.application).toBeNull();
    expect(plan.entries).toHaveLength(2);
    expect(plan.entries.find((entry) => entry.reason === 'UNKNOWN_COMMUNICATION_TEMPLATE')?.blocking).toBe(true);
    expect(plan.entries.find((entry) => entry.reason === 'DATASET_HAS_INVALID_ENTRY')?.blocking).toBe(true);
  });

  it('merges imported placeholder values without dropping untouched placeholder names', () => {
    const document = documentWithOnly('HR-COM');
    const dataset = document.datasets[0]!;
    if (dataset.category !== 'HR-COM') throw new Error('Expected communication dataset');
    dataset.includedFields = ['templates'];
    dataset.content = {
      templates: [{
        templateId: 'applicationAcknowledgement',
        category: 'applicant',
        placeholderValues: { candidateName: 'New Synthetic Name' },
      }],
    };
    const context = createContext();
    const plan = planHrMocefImportApplication(document, context);
    expect(plan.canApply).toBe(true);
    const update = plan.application?.communication?.templates[0];
    expect(update?.placeholderValues.candidateName).toBe('New Synthetic Name');
    expect(update?.placeholderValues.roleTitle).toBe(
      context.communication!.templates[0]!.placeholderValues.roleTitle,
    );
    expect(update?.subject).toBe(context.communication!.templates[0]!.subject);
    expect(update?.body).toBe(context.communication!.templates[0]!.body);
    expect(plan.entries.map((entry) => entry.field)).toEqual([
      'templates[applicationAcknowledgement].placeholderValues',
    ]);
  });

  it('blocks edited communication conflicts but allows planner-only pristine replacement', () => {
    const document = documentWithOnly('HR-COM');
    const pristine = createContext();
    const pristinePlan = planHrMocefImportApplication(document, pristine);
    expect(pristinePlan.canApply).toBe(true);

    const edited = createContext();
    edited.communication!.templates[0]!.edited = true;
    const editedPlan = planHrMocefImportApplication(document, edited);
    expect(editedPlan.canApply).toBe(false);
    expect(editedPlan.blockedReason).toBe('CONFLICT');
    expect(editedPlan.application).toBeNull();
    expect(editedPlan.entries.every((entry) => entry.status === 'KONFLIKT')).toBe(true);
  });

  it('keeps derived-only documents and missing targets fail-closed', () => {
    const derivedDoc = documentWithOnly('HR-REQ', 'HR-INT');
    const derivedPlan = planHrMocefImportApplication(derivedDoc, createContext());
    expect(derivedPlan.canApply).toBe(false);
    expect(derivedPlan.blockedReason).toBe('NO_CHANGES');
    expect(derivedPlan.application).toBeNull();
    expect(derivedPlan.entries.every((entry) => entry.status === 'NICHT_UEBERNEHMBAR' && !entry.blocking)).toBe(true);
    expect(derivedPlan.recomputedCategories).toEqual(['HR-REQ', 'HR-INT']);

    const missingTargets = createContext();
    delete missingTargets.process;
    delete missingTargets.communication;
    const targetPlan = planHrMocefImportApplication(documentWithOnly('HR-PROC', 'HR-DEAD', 'HR-COM'), missingTargets);
    expect(targetPlan.canApply).toBe(false);
    expect(targetPlan.blockedReason).toBe('BLOCKED_ENTRY');
    expect(targetPlan.application).toBeNull();
    expect(targetPlan.entries.every((entry) => entry.reason === 'TARGET_UNAVAILABLE' && entry.blocking)).toBe(true);
  });
});
