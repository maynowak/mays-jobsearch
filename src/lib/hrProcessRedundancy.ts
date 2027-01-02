import type { HrProcessDraft, HrProcessStep } from './hrAlphaContracts';
import type {
  HrProcessRedundancyAnalysis,
  HrRedundancyIssue,
  HrRedundancyIssueKind,
} from './hrExpansionContracts';

/**
 * Deterministic, local-only redundancy signals over a synthetic or user-edited
 * process draft. Every finding is a heuristic, potential signal and never a
 * proven redundancy: findings are review material, not an instruction to change
 * the process. Nothing here executes, stores, sends or publishes anything, and
 * no mandatory approval or control is ever removed or relaxed by this module.
 */

const normalize = (value: string): string => value.trim().toLocaleLowerCase().replace(/\s+/g, ' ');

interface SourceEntry {
  key: string;
  raw: string;
}

/** Comma / semicolon / newline separated process entries with exact source text. */
const splitEntries = (value: string): SourceEntry[] => value
  .split(/[,;\n]+/)
  .map((raw) => ({ key: normalize(raw), raw: raw.trim() }))
  .filter((entry) => entry.key.length >= 3);

const slug = (value: string): string => value.replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') || 'entry';

const issueId = (kind: HrRedundancyIssueKind, parts: readonly string[]): string =>
  `redundancy-${kind}-${parts.map(slug).join('-')}`;

const titleOf = (step: HrProcessStep): string => step.title.trim() || step.id;

/** Kinds for which a narrow, explicitly confirmed proposal change can be prepared. */
export const HR_REDUNDANCY_TRANSFORMABLE_KINDS: readonly HrRedundancyIssueKind[] = [
  'duplicateActivity',
  'missingResponsibility',
];

/** Potential duplicate activities: identical normalised titles in more than one step. */
const findDuplicateActivities = (steps: readonly HrProcessStep[]): HrRedundancyIssue[] => {
  const byTitle = new Map<string, HrProcessStep[]>();
  steps.forEach((step) => {
    const key = normalize(step.title);
    if (!key) return;
    byTitle.set(key, [...(byTitle.get(key) ?? []), step]);
  });
  const issues: HrRedundancyIssue[] = [];
  byTitle.forEach((group, key) => {
    if (group.length < 2) return;
    issues.push({
      id: issueId('duplicateActivity', group.map((step) => step.id)),
      kind: 'duplicateActivity',
      explanation: `Potential duplicate activity: the activity “${titleOf(group[0])}” appears in ${group.length} steps with the same normalised title (“${key}”). Identical titles are a heuristic signal only and may be an intentional second check rather than a proven redundancy.`,
      sourceStepIds: group.map((step) => step.id),
      sourceText: group.map((step) => step.title),
      suggestion: 'Confirm with the process owner whether these steps are genuinely distinct; only a confirmed duplicate may be consolidated in the proposal and only after explicit confirmation. Mandatory approvals and controls stay unchanged.',
    });
  });
  return issues;
};

/**
 * Potential repeated data entry: the same information is entered as an input in
 * at least two steps while no step produces it as an output, so it may be typed
 * more than once instead of being carried forward.
 */
const findRepeatedDataEntry = (steps: readonly HrProcessStep[]): HrRedundancyIssue[] => {
  const produced = new Set<string>();
  steps.forEach((step) => splitEntries(step.outputs).forEach((entry) => produced.add(entry.key)));
  const owners = new Map<string, { step: HrProcessStep; raw: string }[]>();
  steps.forEach((step) => splitEntries(step.inputs).forEach((entry) => {
    owners.set(entry.key, [...(owners.get(entry.key) ?? []), { step, raw: entry.raw }]);
  }));
  const issues: HrRedundancyIssue[] = [];
  owners.forEach((entries, key) => {
    const distinct: typeof entries = [];
    entries.forEach((entry) => {
      if (!distinct.some((candidate) => candidate.step.id === entry.step.id)) distinct.push(entry);
    });
    if (distinct.length < 2 || produced.has(key)) return;
    issues.push({
      id: issueId('repeatedDataEntry', [key, ...distinct.map((entry) => entry.step.id)]),
      kind: 'repeatedDataEntry',
      explanation: `Potential repeated data entry: “${distinct[0].raw}” is entered as an input in ${distinct.length} steps and is not produced as an output by any step, so the same information may be typed more than once. This is a heuristic signal, not a measured re-entry.`,
      sourceStepIds: distinct.map((entry) => entry.step.id),
      sourceText: distinct.map((entry) => entry.raw),
      suggestion: 'Check whether the information can be captured once and carried forward, or produced once by an earlier step. Any change belongs to the proposal and needs explicit confirmation; required records stay unchanged.',
    });
  });
  return issues;
};

/**
 * Potential unnecessary handovers: a step that passes information through
 * unchanged, or consecutive steps that share the same responsible role and hand
 * the same information directly to each other.
 */
const findUnnecessaryHandoffs = (steps: readonly HrProcessStep[]): HrRedundancyIssue[] => {
  const issues: HrRedundancyIssue[] = [];
  steps.forEach((step) => {
    const inputKey = normalize(step.inputs);
    const outputKey = normalize(step.outputs);
    if (!inputKey || inputKey !== outputKey) return;
    issues.push({
      id: issueId('unnecessaryHandoff', ['passthrough', step.id]),
      kind: 'unnecessaryHandoff',
      explanation: `Potential unnecessary handover: “${titleOf(step)}” lists the same information as input and output, so it may only pass work through without adding content. This is a heuristic signal, not a confirmed redundancy.`,
      sourceStepIds: [step.id],
      sourceText: [step.inputs, step.outputs],
      suggestion: 'Review whether this step adds a distinct decision, control or record; only merge it in the proposal after explicit confirmation, and never remove a step that carries a mandatory approval or control.',
    });
  });
  for (let index = 0; index + 1 < steps.length; index += 1) {
    const first = steps[index];
    const second = steps[index + 1];
    const role = normalize(first.responsibleRole);
    if (!role || role !== normalize(second.responsibleRole)) continue;
    const outputs = new Set(splitEntries(first.outputs).map((entry) => entry.key));
    const shared = splitEntries(second.inputs).filter((entry) => outputs.has(entry.key));
    if (shared.length === 0) continue;
    issues.push({
      id: issueId('unnecessaryHandoff', ['same-role', first.id, second.id]),
      kind: 'unnecessaryHandoff',
      explanation: `Potential unnecessary handover: “${titleOf(first)}” and the following step “${titleOf(second)}” share the same responsible role (“${first.responsibleRole.trim()}”) and pass “${shared[0].raw}” directly between them, so the handover may add no distinct responsibility. This is a heuristic signal, not a confirmed redundancy.`,
      sourceStepIds: [first.id, second.id],
      sourceText: [first.outputs, second.inputs],
      suggestion: 'Confirm whether the intermediate step adds a distinct decision, control or record; merge or keep it only through an explicit proposal decision, and never drop a mandatory approval or control.',
    });
  }
  return issues;
};

/**
 * Potential redundant approvals: more than one approval-gated step with the same
 * responsible role. The signal never proves that an approval is unnecessary and
 * this module never proposes removing or relaxing an approval or control.
 */
const findRedundantApprovals = (steps: readonly HrProcessStep[]): HrRedundancyIssue[] => {
  const byRole = new Map<string, HrProcessStep[]>();
  steps.filter((step) => step.approvalRequired).forEach((step) => {
    const role = normalize(step.responsibleRole);
    if (!role) return;
    byRole.set(role, [...(byRole.get(role) ?? []), step]);
  });
  const issues: HrRedundancyIssue[] = [];
  byRole.forEach((group) => {
    if (group.length < 2) return;
    issues.push({
      id: issueId('redundantApproval', group.map((step) => step.id)),
      kind: 'redundantApproval',
      explanation: `Potential redundant approval: “${group[0].responsibleRole.trim()}” is the responsible role for ${group.length} approval steps (${group.map(titleOf).join(', ')}). Two approvals by the same role are a heuristic signal only; they do not prove that either approval is unnecessary, and no delay or duplication was measured.`,
      sourceStepIds: group.map((step) => step.id),
      sourceText: group.map((step) => step.title),
      suggestion: 'Have the process owner verify whether both approvals cover distinct mandatory or regulatory controls. Never remove or relax a mandatory approval or control automatically; this analysis proposes no such change.',
    });
  });
  return issues;
};

/**
 * Potential repeated document creation: two or more differently named steps
 * expect the same non-empty output. Steps that are already exact duplicates are
 * reported as duplicate activities instead.
 */
const findRepeatedDocumentCreation = (steps: readonly HrProcessStep[]): HrRedundancyIssue[] => {
  const byOutput = new Map<string, HrProcessStep[]>();
  steps.forEach((step) => {
    const key = normalize(step.outputs);
    if (!key) return;
    byOutput.set(key, [...(byOutput.get(key) ?? []), step]);
  });
  const issues: HrRedundancyIssue[] = [];
  byOutput.forEach((group) => {
    const distinctTitles = new Set(group.map((step) => normalize(step.title)));
    if (group.length < 2 || distinctTitles.size < 2) return;
    issues.push({
      id: issueId('repeatedDocumentCreation', group.map((step) => step.id)),
      kind: 'repeatedDocumentCreation',
      explanation: `Potential repeated document creation: the expected output “${group[0].outputs.trim()}” is created in ${group.length} differently named steps (${group.map(titleOf).join(', ')}). The same document may therefore be produced more than once; this is a heuristic signal, not a confirmed duplicate.`,
      sourceStepIds: group.map((step) => step.id),
      sourceText: group.map((step) => step.outputs),
      suggestion: 'Confirm whether one step can create the record once and the later step only reference it; keep required records and approvals unchanged and apply any change to the proposal only after explicit confirmation.',
    });
  });
  return issues;
};

/**
 * Potentially avoidable manual activities: a manual step without any defined
 * inputs or outputs, or a manual step that is not connected to the process at
 * all. Neither signal proves that the activity is unnecessary.
 */
const findPotentiallyAvoidableManualActivities = (steps: readonly HrProcessStep[]): HrRedundancyIssue[] => {
  const issues: HrRedundancyIssue[] = [];
  const referenced = new Set<string>();
  steps.forEach((step) => step.dependsOn.forEach((id) => referenced.add(id)));
  steps.forEach((step) => {
    if (!step.manual) return;
    if (!step.inputs.trim() && !step.outputs.trim()) {
      issues.push({
        id: issueId('potentiallyAvoidableManualActivity', ['undefined-io', step.id]),
        kind: 'potentiallyAvoidableManualActivity',
        explanation: `Potentially avoidable manual activity: “${titleOf(step)}” is marked as a manual activity but defines neither inputs nor outputs, so its contribution cannot be traced. This is a heuristic signal; it does not mean the activity is unnecessary.`,
        sourceStepIds: [step.id],
        sourceText: [step.title],
        suggestion: 'Define the required inputs and outputs or review with the process owner whether the step is needed; any removal stays in the proposal and requires explicit confirmation, and mandatory approvals or controls stay untouched.',
      });
    }
    if (steps.length > 1 && step.dependsOn.length === 0 && !referenced.has(step.id)) {
      issues.push({
        id: issueId('potentiallyAvoidableManualActivity', ['isolated', step.id]),
        kind: 'potentiallyAvoidableManualActivity',
        explanation: `Potentially avoidable manual activity: the manual step “${titleOf(step)}” neither depends on another step nor is depended on by any other step, so it sits outside the described process flow. This is a heuristic signal, not a proven redundancy.`,
        sourceStepIds: [step.id],
        sourceText: [step.title],
        suggestion: 'Confirm whether the step belongs to this process, and connect or remove it only through an explicit proposal decision; mandatory approvals or controls stay untouched.',
      });
    }
  });
  return issues;
};

/** Missing process responsibilities: a step without an accountable responsible role. */
const findMissingResponsibilities = (steps: readonly HrProcessStep[]): HrRedundancyIssue[] => {
  const issues: HrRedundancyIssue[] = [];
  steps.forEach((step) => {
    if (step.responsibleRole.trim()) return;
    issues.push({
      id: issueId('missingResponsibility', [step.id]),
      kind: 'missingResponsibility',
      explanation: `Missing process responsibility: “${titleOf(step)}” has no responsible role, so accountability for this activity is undefined. This is a completeness signal about the draft, not a judgement about the people involved.`,
      sourceStepIds: [step.id],
      sourceText: [step.title],
      suggestion: 'Assign a provisional owner in the proposal after explicit confirmation and confirm the responsible person or team with the process owner.',
    });
  });
  return issues;
};

/** Keeps issue ids unique and deterministic even when different signals slug alike. */
const ensureUniqueIds = (issues: readonly HrRedundancyIssue[]): HrRedundancyIssue[] => {
  const seen = new Map<string, number>();
  return issues.map((issue) => {
    const count = seen.get(issue.id) ?? 0;
    seen.set(issue.id, count + 1);
    return count === 0 ? issue : { ...issue, id: `${issue.id}-${count + 1}` };
  });
};

/** Deterministic, side-effect-free review of potential process redundancies. */
export const analyzeHrProcessRedundancy = (draft: HrProcessDraft): HrProcessRedundancyAnalysis => {
  const steps = draft.steps;
  const issues = ensureUniqueIds([
    ...findDuplicateActivities(steps),
    ...findRepeatedDataEntry(steps),
    ...findUnnecessaryHandoffs(steps),
    ...findRedundantApprovals(steps),
    ...findRepeatedDocumentCreation(steps),
    ...findPotentiallyAvoidableManualActivities(steps),
    ...findMissingResponsibilities(steps),
  ]);
  return { issues };
};

export interface HrRedundancyProposalChange {
  issueId: string;
  kind: HrRedundancyIssueKind;
  action: 'removeDuplicateStep' | 'assignProvisionalOwner';
  stepId: string;
  stepTitle: string;
  assignedRole?: string;
}

export interface HrRedundancyProposalApplication {
  draft: HrProcessDraft;
  applied: boolean;
  changes: readonly HrRedundancyProposalChange[];
}

const unchanged = (draft: HrProcessDraft): HrRedundancyProposalApplication => ({ draft, applied: false, changes: [] });

const stepsMatchExactly = (left: HrProcessStep, right: HrProcessStep): boolean =>
  normalize(left.title) === normalize(right.title)
  && normalize(left.responsibleRole) === normalize(right.responsibleRole)
  && normalize(left.inputs) === normalize(right.inputs)
  && normalize(left.outputs) === normalize(right.outputs)
  && left.manual === right.manual
  && left.approvalRequired === right.approvalRequired;

/**
 * Revalidate an issue against the current proposal at confirmation time and, if
 * it still applies, prepare the narrow proposal change. The result is a draft
 * value only: nothing is applied until the caller explicitly confirms it.
 *
 * Safety rules: approval-gated steps are never removed, approval flags are never
 * flipped, and only an exact, non-approval duplicate can be removed. All other
 * issue kinds are review-only and return `applied: false`.
 */
export const applyHrRedundancySuggestion = (
  draft: HrProcessDraft,
  issue: HrRedundancyIssue,
  provisionalOwner: string,
): HrRedundancyProposalApplication => {
  if (issue.kind === 'duplicateActivity') {
    const affectedIds = new Set(issue.sourceStepIds);
    const byTitle = new Map<string, HrProcessStep[]>();
    draft.steps.forEach((step) => {
      if (!affectedIds.has(step.id)) return;
      const key = normalize(step.title);
      if (!key) return;
      byTitle.set(key, [...(byTitle.get(key) ?? []), step]);
    });
    let target: HrProcessStep | undefined;
    const duplicateGroups = [...byTitle.values()].filter((group) => group.length > 1);
    for (const group of duplicateGroups) {
      for (let index = group.length - 1; index >= 1; index -= 1) {
        const candidate = group[index];
        const counterpart = group.slice(0, index).find((step) => stepsMatchExactly(step, candidate));
        if (counterpart && !candidate.approvalRequired) {
          target = candidate;
          break;
        }
      }
      if (target) break;
    }
    if (!target) return unchanged(draft);
    const removed: HrProcessStep = target;
    return {
      draft: { ...draft, steps: draft.steps.filter((step) => step.id !== removed.id) },
      applied: true,
      changes: [{
        issueId: issue.id,
        kind: issue.kind,
        action: 'removeDuplicateStep',
        stepId: removed.id,
        stepTitle: titleOf(removed),
      }],
    };
  }

  if (issue.kind === 'missingResponsibility') {
    const owner = provisionalOwner.trim();
    const affectedIds = new Set(issue.sourceStepIds);
    const targets = draft.steps.filter((step) => affectedIds.has(step.id) && !step.responsibleRole.trim());
    if (!owner || targets.length === 0) return unchanged(draft);
    const targetIds = new Set(targets.map((step) => step.id));
    return {
      draft: {
        ...draft,
        steps: draft.steps.map((step) => (targetIds.has(step.id) ? { ...step, responsibleRole: owner } : step)),
      },
      applied: true,
      changes: targets.map((step) => ({
        issueId: issue.id,
        kind: issue.kind,
        action: 'assignProvisionalOwner',
        stepId: step.id,
        stepTitle: titleOf(step),
        assignedRole: owner,
      })),
    };
  }

  return unchanged(draft);
};
