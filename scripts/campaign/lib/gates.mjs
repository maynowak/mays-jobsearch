// MAYS-MARKETING-CAMPAIGN-01-WAVE-B — fail-closed publication gate evaluation.
// Statuses are read from the registry only; nothing here promotes a gate or
// invents an approval. A route is eligible only when every gate is explicitly
// PASS with evidence and the release approval is explicitly recorded.

import { GATE_IDS, VALID_GATE_STATUSES } from './constants.mjs';

export class CampaignGateError extends Error {
  constructor(message, code = 'CAMPAIGN_GATE_ERROR') {
    super(message);
    this.name = 'CampaignGateError';
    this.code = code;
  }
}

function hasValidReleaseApproval(releaseApproval) {
  if (!releaseApproval || typeof releaseApproval !== 'object') return false;
  if (releaseApproval.approved !== true) return false;
  for (const field of ['approvedAt', 'approvalRef', 'scope']) {
    if (typeof releaseApproval[field] !== 'string' || !releaseApproval[field].trim()) return false;
  }
  return true;
}

export function evaluateGate(gateId, gate) {
  if (!GATE_IDS.includes(gateId)) {
    return { gateId, valid: false, passed: false, reason: `${gateId}: unknown gate id` };
  }
  if (!gate || typeof gate !== 'object') {
    return { gateId, valid: false, passed: false, reason: `${gateId}: missing gate assessment` };
  }
  if (!VALID_GATE_STATUSES.includes(gate.status)) {
    return { gateId, valid: false, passed: false, reason: `${gateId}: unknown status "${String(gate.status)}"` };
  }
  if (gate.status === 'PASS') {
    const refs = Array.isArray(gate.evidenceRefs) ? gate.evidenceRefs.filter((ref) => typeof ref === 'string' && ref.trim()) : [];
    if (refs.length === 0) {
      return { gateId, valid: false, passed: false, reason: `${gateId}: PASS requires at least one evidence reference` };
    }
    return { gateId, valid: true, passed: true, reason: null };
  }
  const note = typeof gate.note === 'string' && gate.note.trim() ? gate.note.trim() : 'no recorded evidence/approval';
  return { gateId, valid: true, passed: false, reason: `${gateId}: ${gate.status} — ${note}` };
}

/**
 * Evaluates one route against PG01–PG07 and the registry-level release flag.
 * Any missing, malformed or unknown gate status fails closed.
 */
export function evaluateRoute(route, releaseApproval) {
  if (!route || typeof route !== 'object' || typeof route.routeId !== 'string') {
    throw new CampaignGateError('route record is malformed', 'CAMPAIGN_ROUTE_INVALID');
  }
  const excludedReasons = [];
  const gateStates = {};
  for (const gateId of GATE_IDS) {
    const assessment = evaluateGate(gateId, route.gates?.[gateId]);
    gateStates[gateId] = assessment.passed ? 'PASS' : (VALID_GATE_STATUSES.includes(route.gates?.[gateId]?.status) ? route.gates[gateId].status : 'UNKNOWN');
    if (!assessment.valid || !assessment.passed) excludedReasons.push(assessment.reason || `${gateId}: not passed`);
  }
  if (!hasValidReleaseApproval(releaseApproval)) {
    excludedReasons.push('PG07: explicit release approval (approved=true, approvedAt, approvalRef, scope) is missing');
  }
  const eligible = excludedReasons.length === 0 && hasValidReleaseApproval(releaseApproval);
  return {
    routeId: route.routeId,
    path: route.path,
    language: route.language,
    kind: route.kind,
    gateStates,
    openGates: GATE_IDS.filter((id) => gateStates[id] === 'OPEN'),
    blockedGates: GATE_IDS.filter((id) => gateStates[id] === 'BLOCKED'),
    unknownGates: GATE_IDS.filter((id) => !['OPEN', 'BLOCKED', 'PASS'].includes(gateStates[id])),
    passedGates: GATE_IDS.filter((id) => gateStates[id] === 'PASS'),
    eligibleForPublication: eligible,
    sitemapEligible: eligible,
    indexNowEligible: eligible,
    publicationDecision: eligible ? 'ELIGIBLE_FOR_APPROVED_RELEASE' : 'EXCLUDED_FROM_PUBLICATION',
    excludedReasons,
  };
}

export function evaluateRegistry(registry) {
  if (!registry || !Array.isArray(registry.routes)) {
    throw new CampaignGateError('routes registry is malformed', 'CAMPAIGN_REGISTRY_INVALID');
  }
  const releaseApproval = registry.releaseApproval;
  const routes = registry.routes.map((route) => evaluateRoute(route, releaseApproval));
  const byRouteId = Object.fromEntries(routes.map((result) => [result.routeId, result]));
  const gateCounts = { OPEN: 0, BLOCKED: 0, PASS: 0 };
  for (const result of routes) {
    for (const status of Object.values(result.gateStates)) {
      if (Object.hasOwn(gateCounts, status)) gateCounts[status] += 1;
    }
  }
  return {
    releaseApproved: hasValidReleaseApproval(releaseApproval),
    routes,
    byRouteId,
    summary: {
      totalRoutes: routes.length,
      gateCounts,
      publicationEligible: routes.filter((r) => r.eligibleForPublication).length,
      sitemapEligible: routes.filter((r) => r.sitemapEligible).length,
      indexNowEligible: routes.filter((r) => r.indexNowEligible).length,
    },
  };
}

export function assertRoutePublicEligible(route, releaseApproval) {
  const result = evaluateRoute(route, releaseApproval);
  if (!result.eligibleForPublication) {
    throw new CampaignGateError(
      `route ${route.routeId} is excluded from publication: ${result.excludedReasons.join(' | ')}`,
      'PUBLICATION_GATE_BLOCKED'
    );
  }
  return result;
}

export function assertReleaseApproved(releaseApproval) {
  if (!hasValidReleaseApproval(releaseApproval)) {
    throw new CampaignGateError(
      'publication is NOT_AUTHORIZED: explicit release approval (PG07) is missing',
      'PUBLICATION_NOT_AUTHORIZED'
    );
  }
}
