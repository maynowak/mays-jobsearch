import { describe, expect, it } from 'vitest';
import type { HrProcessDraft, HrProcessStep } from './hrAlphaContracts';
import {
  analyzeHrProcessRedundancy,
  applyHrRedundancySuggestion,
  HR_REDUNDANCY_TRANSFORMABLE_KINDS,
} from './hrProcessRedundancy';

const step = (partial: Partial<HrProcessStep> & { id: string }): HrProcessStep => ({
  title: '',
  responsibleRole: '',
  inputs: '',
  outputs: '',
  dependsOn: [],
  manual: true,
  approvalRequired: false,
  ...partial,
});

const draft = (steps: HrProcessStep[]): HrProcessDraft => ({
  name: 'Synthetic interview coordination',
  objective: 'Local synthetic objective for review only.',
  steps,
});

const kindsOf = (result: ReturnType<typeof analyzeHrProcessRedundancy>): string[] =>
  result.issues.map((issue) => issue.kind);

describe('HR process redundancy analysis', () => {
  it('flags a potential duplicate activity with exact source step IDs, source text and a hedged explanation', () => {
    const input = draft([
      step({ id: 'intake', title: 'Review interview request', responsibleRole: 'Coordinator', inputs: 'Role', outputs: 'Request' }),
      step({ id: 'intake-again', title: '  review INTERVIEW request ', responsibleRole: 'Planner', inputs: 'Role', outputs: 'Second request' }),
    ]);
    const result = analyzeHrProcessRedundancy(input);
    const issue = result.issues.find((candidate) => candidate.kind === 'duplicateActivity');
    expect(issue).toBeDefined();
    expect(issue?.sourceStepIds).toEqual(['intake', 'intake-again']);
    expect(issue?.sourceText).toEqual(['Review interview request', '  review INTERVIEW request ']);
    expect(issue?.explanation).toContain('Potential duplicate activity');
    expect(issue?.explanation).toContain('heuristic signal only');
    expect(issue?.suggestion).toContain('explicit confirmation');
    expect(issue?.suggestion).toContain('Mandatory approvals and controls stay unchanged');
    expect(JSON.stringify(analyzeHrProcessRedundancy(input))).toBe(JSON.stringify(result));
  });

  it('flags repeated data entry only when no step produces the same information', () => {
    const missingProducer = draft([
      step({ id: 'collect', title: 'Collect availability', inputs: 'Candidate email, Availability', outputs: 'Request sent' }),
      step({ id: 'confirm', title: 'Confirm availability', inputs: 'Candidate email', outputs: 'Slot offered' }),
    ]);
    const issue = analyzeHrProcessRedundancy(missingProducer).issues.find((candidate) => candidate.kind === 'repeatedDataEntry');
    expect(issue).toBeDefined();
    expect(issue?.sourceStepIds).toEqual(['collect', 'confirm']);
    expect(issue?.sourceText).toEqual(['Candidate email', 'Candidate email']);
    expect(issue?.explanation).toContain('Potential repeated data entry');
    expect(issue?.explanation).toContain('heuristic signal, not a measured re-entry');
    expect(issue?.suggestion).toContain('explicit confirmation');

    const withProducer = draft([
      ...missingProducer.steps,
      step({ id: 'store', title: 'Store candidate record', outputs: 'Candidate email' }),
    ]);
    expect(kindsOf(analyzeHrProcessRedundancy(withProducer))).not.toContain('repeatedDataEntry');
  });

  it('flags a pass-through handover and a same-role handover as potential, not fact', () => {
    const passThrough = analyzeHrProcessRedundancy(draft([
      step({ id: 'relay', title: 'Relay the file', responsibleRole: 'Coordinator', inputs: 'Interview plan', outputs: 'Interview plan' }),
    ])).issues.find((candidate) => candidate.explanation.includes('pass work through'));
    expect(passThrough).toBeDefined();
    expect(passThrough?.sourceStepIds).toEqual(['relay']);
    expect(passThrough?.sourceText).toEqual(['Interview plan', 'Interview plan']);
    expect(passThrough?.explanation).toContain('heuristic signal, not a confirmed redundancy');

    const sameRole = analyzeHrProcessRedundancy(draft([
      step({ id: 'plan', title: 'Plan interview', responsibleRole: 'Recruiter', outputs: 'Interview plan' }),
      step({ id: 'review-plan', title: 'Review planned interview', responsibleRole: ' recruiter ', inputs: 'Interview plan, Panel notes' }),
    ])).issues.find((candidate) => candidate.explanation.includes('share the same responsible role'));
    expect(sameRole).toBeDefined();
    expect(sameRole?.sourceStepIds).toEqual(['plan', 'review-plan']);

    const differentRoles = analyzeHrProcessRedundancy(draft([
      step({ id: 'plan', title: 'Plan interview', responsibleRole: 'Recruiter', outputs: 'Interview plan' }),
      step({ id: 'review-plan', title: 'Review planned interview', responsibleRole: 'Hiring manager', inputs: 'Interview plan' }),
    ]));
    expect(kindsOf(differentRoles)).not.toContain('unnecessaryHandoff');
  });

  it('flags approvals by the same role as potential redundancy and never suggests relaxing them', () => {
    const issue = analyzeHrProcessRedundancy(draft([
      step({ id: 'panel', title: 'Confirm interview panel', responsibleRole: 'Hiring manager', inputs: 'Slot', outputs: 'Panel', approvalRequired: true }),
      step({ id: 'panel-again', title: 'Confirm panel budget', responsibleRole: ' hiring MANAGER ', inputs: 'Panel', outputs: 'Budget sign-off', approvalRequired: true }),
    ])).issues.find((candidate) => candidate.kind === 'redundantApproval');
    expect(issue).toBeDefined();
    expect(issue?.sourceStepIds).toEqual(['panel', 'panel-again']);
    expect(issue?.sourceText).toEqual(['Confirm interview panel', 'Confirm panel budget']);
    expect(issue?.explanation).toContain('heuristic signal only');
    expect(issue?.explanation).toContain('do not prove that either approval is unnecessary');
    expect(issue?.suggestion).toContain('Never remove or relax a mandatory approval');

    const separateRoles = analyzeHrProcessRedundancy(draft([
      step({ id: 'panel', title: 'Confirm interview panel', responsibleRole: 'Hiring manager', approvalRequired: true }),
      step({ id: 'budget', title: 'Approve interview budget', responsibleRole: 'Finance partner', approvalRequired: true }),
    ]));
    expect(kindsOf(separateRoles)).not.toContain('redundantApproval');
  });

  it('flags the same expected output in differently named steps as potential repeated document creation', () => {
    const result = analyzeHrProcessRedundancy(draft([
      step({ id: 'screen-a', title: 'Screen applications', responsibleRole: 'Recruiter', inputs: 'Applications', outputs: 'Screening report' }),
      step({ id: 'screen-b', title: 'Second screening pass', responsibleRole: 'Recruiting lead', inputs: 'Shortlist', outputs: 'Screening report' }),
    ]));
    const issue = result.issues.find((candidate) => candidate.kind === 'repeatedDocumentCreation');
    expect(issue).toBeDefined();
    expect(issue?.sourceStepIds).toEqual(['screen-a', 'screen-b']);
    expect(issue?.sourceText).toEqual(['Screening report', 'Screening report']);
    expect(issue?.explanation).toContain('heuristic signal, not a confirmed duplicate');
    expect(issue?.suggestion).toContain('explicit confirmation');

    // Exact duplicates are reported once, as duplicate activities only.
    const exactDuplicates = analyzeHrProcessRedundancy(draft([
      step({ id: 'one', title: 'Screen applications', outputs: 'Screening report' }),
      step({ id: 'two', title: 'Screen applications', outputs: 'Screening report' }),
    ]));
    expect(kindsOf(exactDuplicates)).toContain('duplicateActivity');
    expect(kindsOf(exactDuplicates)).not.toContain('repeatedDocumentCreation');
  });

  it('flags manual steps without defined inputs/outputs or without process connections as potential', () => {
    const undefinedIo = analyzeHrProcessRedundancy(draft([
      step({ id: 'keep', title: 'Keep a process record', responsibleRole: 'Coordinator', inputs: 'Request', outputs: 'Record' }),
      step({ id: 'stray', title: 'Update a spreadsheet', responsibleRole: 'Coordinator', dependsOn: ['keep'] }),
    ])).issues.filter((candidate) => candidate.kind === 'potentiallyAvoidableManualActivity');
    expect(undefinedIo).toHaveLength(1);
    expect(undefinedIo[0].sourceStepIds).toEqual(['stray']);
    expect(undefinedIo[0].explanation).toContain('heuristic signal; it does not mean the activity is unnecessary');

    const defined = analyzeHrProcessRedundancy(draft([
      step({ id: 'keep', title: 'Keep a process record', responsibleRole: 'Coordinator', inputs: 'Request', outputs: 'Record' }),
      step({ id: 'stray', title: 'Update a spreadsheet', responsibleRole: 'Coordinator', inputs: 'Request', outputs: 'Updated sheet', dependsOn: ['keep'] }),
    ]));
    expect(kindsOf(defined)).not.toContain('potentiallyAvoidableManualActivity');

    const automated = analyzeHrProcessRedundancy(draft([
      step({ id: 'empty-auto', title: 'Automatic placeholder', manual: false }),
    ]));
    expect(kindsOf(automated)).not.toContain('potentiallyAvoidableManualActivity');

    const isolated = analyzeHrProcessRedundancy(draft([
      step({ id: 'keep', title: 'Keep a process record', responsibleRole: 'Coordinator', inputs: 'Request', outputs: 'Record' }),
      step({ id: 'linked', title: 'Review the record', responsibleRole: 'Manager', inputs: 'Record', outputs: 'Review note', dependsOn: ['keep'] }),
      step({ id: 'orphan', title: 'Archive old notes', responsibleRole: 'Coordinator', inputs: 'Notes', outputs: 'Archive' }),
    ])).issues.filter((candidate) => candidate.kind === 'potentiallyAvoidableManualActivity');
    expect(isolated).toHaveLength(1);
    expect(isolated[0].sourceStepIds).toEqual(['orphan']);
    expect(isolated[0].explanation).toContain('not a proven redundancy');
  });

  it('flags a missing process responsibility with the exact source text', () => {
    const issue = analyzeHrProcessRedundancy(draft([
      step({ id: 'ownerless', title: 'Book the interview room' }),
      step({ id: 'owned', title: 'Send the invitation', responsibleRole: 'Coordinator' }),
    ])).issues.find((candidate) => candidate.kind === 'missingResponsibility');
    expect(issue).toBeDefined();
    expect(issue?.sourceStepIds).toEqual(['ownerless']);
    expect(issue?.sourceText).toEqual(['Book the interview room']);
    expect(issue?.suggestion).toContain('explicit confirmation');
  });

  it('reports no issues for a clean, fully owned process and never mutates the input', () => {
    const clean = draft([
      step({ id: 'intake', title: 'Review intake', responsibleRole: 'Coordinator', inputs: 'Request form', outputs: 'Intake note' }),
      step({ id: 'schedule', title: 'Schedule interview', responsibleRole: 'Planner', inputs: 'Intake note, Availability', outputs: 'Interview slot', dependsOn: ['intake'] }),
      step({ id: 'approve', title: 'Approve the panel', responsibleRole: 'Hiring manager', inputs: 'Interview slot', outputs: 'Panel approval', dependsOn: ['schedule'], manual: false, approvalRequired: true }),
      step({ id: 'notify', title: 'Send confirmation', responsibleRole: 'Coordinator', inputs: 'Panel approval', outputs: 'Confirmation letter', dependsOn: ['approve'] }),
    ]);
    expect(analyzeHrProcessRedundancy(clean).issues).toEqual([]);

    const before = structuredClone(clean);
    analyzeHrProcessRedundancy(clean);
    expect(clean).toEqual(before);
  });

  it('exposes only duplicate and ownership findings as transformable kinds', () => {
    expect([...HR_REDUNDANCY_TRANSFORMABLE_KINDS]).toEqual(['duplicateActivity', 'missingResponsibility']);
  });

  describe('applyHrRedundancySuggestion', () => {
    const duplicateDraft = draft([
      step({ id: 'plan', title: 'Plan interview', responsibleRole: 'Recruiter', inputs: 'Request', outputs: 'Interview plan' }),
      step({ id: 'plan-copy', title: 'plan interview', responsibleRole: 'recruiter', inputs: 'request', outputs: 'interview plan' }),
    ]);
    const duplicateIssue = analyzeHrProcessRedundancy(duplicateDraft).issues.find((candidate) => candidate.kind === 'duplicateActivity')!;

    it('revalidates against the current proposal and removes only an exact non-approval duplicate', () => {
      const before = structuredClone(duplicateDraft);
      const applied = applyHrRedundancySuggestion(duplicateDraft, duplicateIssue, 'Process owner (review needed)');
      expect(applied.applied).toBe(true);
      expect(applied.changes).toEqual([{
        issueId: duplicateIssue.id,
        kind: 'duplicateActivity',
        action: 'removeDuplicateStep',
        stepId: 'plan-copy',
        stepTitle: 'plan interview',
      }]);
      expect(applied.draft.steps.map((entry) => entry.id)).toEqual(['plan']);
      expect(duplicateDraft).toEqual(before);
      expect(applyHrRedundancySuggestion(applied.draft, duplicateIssue, 'Process owner (review needed)').applied).toBe(false);
    });

    it('refuses to remove a duplicate that carries an approval or whose proposal diverged', () => {
      const approvalDuplicate = draft([
        step({ id: 'panel', title: 'Confirm panel', responsibleRole: 'Manager', inputs: 'Slot', outputs: 'Panel', approvalRequired: true }),
        step({ id: 'panel-copy', title: 'Confirm panel', responsibleRole: 'Manager', inputs: 'Slot', outputs: 'Panel', approvalRequired: true }),
      ]);
      const approvalIssue = analyzeHrProcessRedundancy(approvalDuplicate).issues.find((candidate) => candidate.kind === 'duplicateActivity')!;
      const approvalResult = applyHrRedundancySuggestion(approvalDuplicate, approvalIssue, 'Process owner');
      expect(approvalResult.applied).toBe(false);
      expect(approvalResult.draft).toBe(approvalDuplicate);

      const diverged = { ...duplicateDraft, steps: duplicateDraft.steps.map((entry) => (entry.id === 'plan-copy' ? { ...entry, title: 'Different activity' } : entry)) };
      expect(applyHrRedundancySuggestion(diverged, duplicateIssue, 'Process owner').applied).toBe(false);
    });

    it('assigns a provisional owner only to still-ownerless steps after explicit preparation', () => {
      const ownerless = draft([
        step({ id: 'book', title: 'Book the interview room' }),
        step({ id: 'invite', title: 'Send the invitation', responsibleRole: 'Coordinator' }),
      ]);
      const issue = analyzeHrProcessRedundancy(ownerless).issues.find((candidate) => candidate.kind === 'missingResponsibility')!;
      const applied = applyHrRedundancySuggestion(ownerless, issue, ' Process owner (review needed) ');
      expect(applied.applied).toBe(true);
      expect(applied.draft.steps[0].responsibleRole).toBe('Process owner (review needed)');
      expect(applied.draft.steps[1].responsibleRole).toBe('Coordinator');
      expect(applyHrRedundancySuggestion(ownerless, issue, '   ').applied).toBe(false);
      expect(ownerless.steps[0].responsibleRole).toBe('');
    });

    it('never transforms review-only findings and keeps the proposal draft reference', () => {
      const reviewOnly = draft([
        step({ id: 'panel', title: 'Confirm panel', responsibleRole: 'Manager', inputs: 'Slot', outputs: 'Panel', approvalRequired: true }),
        step({ id: 'budget', title: 'Approve budget', responsibleRole: 'Manager', inputs: 'Panel', outputs: 'Sign-off', approvalRequired: true }),
        step({ id: 'collect', title: 'Collect details', inputs: 'Candidate email', outputs: 'Details collected' }),
        step({ id: 'confirm', title: 'Confirm details', inputs: 'Candidate email', outputs: 'Confirmed details' }),
      ]);
      const issues = analyzeHrProcessRedundancy(reviewOnly).issues;
      const reviewOnlyKinds = issues.filter((issue) => !HR_REDUNDANCY_TRANSFORMABLE_KINDS.includes(issue.kind));
      expect(reviewOnlyKinds.map((issue) => issue.kind)).toEqual(
        expect.arrayContaining(['redundantApproval', 'repeatedDataEntry']),
      );
      reviewOnlyKinds.forEach((issue) => {
        const result = applyHrRedundancySuggestion(reviewOnly, issue, 'Process owner');
        expect(result.applied).toBe(false);
        expect(result.draft).toBe(reviewOnly);
        expect(result.changes).toEqual([]);
      });
    });
  });
});
