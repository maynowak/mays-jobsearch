// MAYS-MARKETING-CAMPAIGN-01-WAVE-B — explicit route lifecycle machinery.
// No automatic status promotion: every advance requires explicit evidence.

import { GATE_IDS, LIFECYCLE_STATES } from './constants.mjs';
import { evaluateRoute } from './gates.mjs';

export class CampaignLifecycleError extends Error {
  constructor(message, code = 'CAMPAIGN_LIFECYCLE_INVALID') {
    super(message);
    this.name = 'CampaignLifecycleError';
    this.code = code;
  }
}

export function assertLifecycleState(state) {
  if (!LIFECYCLE_STATES.includes(state)) {
    throw new CampaignLifecycleError(`unknown lifecycle state: ${String(state)}`);
  }
  return state;
}

function hasOwnerApprovalEvidence(evidence) {
  const approval = evidence?.ownerApproval;
  if (!approval || typeof approval !== 'object') return false;
  const dimensions = ['content', 'claims', 'legalPrivacy', 'visualAsset', 'hrGate'];
  return dimensions.every((dimension) => approval[dimension] === 'APPROVED')
    && typeof approval.approvedAt === 'string' && approval.approvedAt.trim().length > 0
    && typeof approval.approvalRef === 'string' && approval.approvalRef.trim().length > 0;
}

/**
 * Checks whether a route may move to nextState. Returns { allowed, reasons } and
 * never mutates the route. The caller has to persist the explicit evidence.
 */
export function canTransitionLifecycle(route, nextState, evidence = {}) {
  const reasons = [];
  if (!route || !route.lifecycle || !LIFECYCLE_STATES.includes(route.lifecycle.state)) {
    return { allowed: false, reasons: ['route lifecycle state is missing or unknown'] };
  }
  if (!LIFECYCLE_STATES.includes(nextState)) {
    return { allowed: false, reasons: [`unknown next lifecycle state: ${String(nextState)}`] };
  }
  const fromIndex = LIFECYCLE_STATES.indexOf(route.lifecycle.state);
  const toIndex = LIFECYCLE_STATES.indexOf(nextState);
  if (toIndex <= fromIndex) {
    reasons.push(`transition must advance lifecycle (${route.lifecycle.state} -> ${nextState})`);
  }
  const gateState = (gateId) => route.gates?.[gateId]?.status;
  const gatePass = (gateId) => gateState(gateId) === 'PASS' && Array.isArray(route.gates?.[gateId]?.evidenceRefs) && route.gates[gateId].evidenceRefs.length > 0;

  if (nextState === 'OWNER_APPROVED') {
    if (!hasOwnerApprovalEvidence(evidence)) {
      reasons.push('OWNER_APPROVED requires dated owner approvals for content, claims, legal/privacy, visual asset and HR gate (if applicable)');
    }
  }
  if (nextState === 'PREVIEW_READY') {
    for (const gateId of ['PG01', 'PG02', 'PG03', 'PG04', 'PG05', 'PG06']) {
      if (!gatePass(gateId)) reasons.push(`PREVIEW_READY requires ${gateId} PASS with evidence`);
    }
    if (evidence?.previewApproval?.approved !== true) {
      reasons.push('PREVIEW_READY requires explicit preview approval');
    }
  }
  if (nextState === 'PUBLICATION_READY') {
    const history = Array.isArray(route.lifecycle.history) ? route.lifecycle.history : [];
    for (const requiredState of ['OWNER_APPROVED', 'PREVIEW_READY']) {
      if (!history.includes(requiredState)) reasons.push(`PUBLICATION_READY requires lifecycle history including ${requiredState}`);
    }
    const result = evaluateRoute(route, evidence?.releaseApproval);
    if (!result.eligibleForPublication) {
      reasons.push(...result.excludedReasons, 'PUBLICATION_READY requires PG01–PG07 PASS and explicit release approval');
    }
  }
  if (nextState === 'PUBLISHED') {
    if (!evidence?.postDeploy?.verified || typeof evidence.postDeploy.verificationRef !== 'string' || !evidence.postDeploy.verificationRef.trim()) {
      reasons.push('PUBLISHED requires post-deploy verification evidence');
    }
    if (route.lifecycle.state !== 'PUBLICATION_READY') {
      reasons.push('PUBLISHED requires PUBLICATION_READY state first');
    }
  }
  return { allowed: reasons.length === 0, reasons };
}

export function transitionRouteLifecycle(route, nextState, evidence = {}) {
  const check = canTransitionLifecycle(route, nextState, evidence);
  if (!check.allowed) {
    throw new CampaignLifecycleError(`lifecycle transition refused: ${check.reasons.join(' | ')}`);
  }
  return {
    ...route,
    lifecycle: {
      state: nextState,
      history: [...(route.lifecycle.history || []), nextState],
    },
  };
}

export function lifecycleGateSummary(route) {
  return Object.fromEntries(GATE_IDS.map((gateId) => [gateId, route.gates?.[gateId]?.status ?? 'UNKNOWN']));
}
