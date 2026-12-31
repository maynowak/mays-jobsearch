import { describe, expect, it } from 'vitest';
import { deepClone, loadCampaignRegistries } from '../../scripts/campaign/lib/registry.mjs';
import {
  CampaignGateError,
  assertReleaseApproved,
  assertRoutePublicEligible,
  evaluateGate,
  evaluateRegistry,
  evaluateRoute,
} from '../../scripts/campaign/lib/gates.mjs';
import {
  CampaignLifecycleError,
  assertLifecycleState,
  canTransitionLifecycle,
  transitionRouteLifecycle,
} from '../../scripts/campaign/lib/lifecycle.mjs';
import { makeApprovedFixture, loadRealBundle } from './fixtures.mjs';

describe('PG01–PG07 gate evaluation (fail closed)', () => {
  it('treats unknown/missing gate status or PASS without evidence as invalid and excluded', () => {
    const route = deepClone(loadCampaignRegistries().routes.routes.find((r) => r.routeId === 'P01-DE'));
    const release = { approved: true, approvedAt: '2026-12-31', approvalRef: 'TEST', scope: 'TEST' };
    for (const gateId of ['PG01', 'PG02', 'PG03', 'PG04', 'PG05', 'PG06', 'PG07']) {
      route.gates[gateId] = { status: 'PASS', evidenceRefs: [`EV-${gateId}`], note: 'fixture' };
    }
    expect(evaluateRoute(route, release).eligibleForPublication).toBe(true);

    const noEvidence = deepClone(route);
    noEvidence.gates.PG03.evidenceRefs = [];
    const result = evaluateRoute(noEvidence, release);
    expect(result.eligibleForPublication).toBe(false);
    expect(result.excludedReasons.join(' ')).toMatch(/PG03: PASS requires at least one evidence reference/);

    const unknown = deepClone(route);
    unknown.gates.PG04.status = 'DONE';
    const unknownResult = evaluateRoute(unknown, release);
    expect(unknownResult.eligibleForPublication).toBe(false);
    expect(unknownResult.unknownGates).toContain('PG04');

    expect(evaluateGate('PG99', { status: 'PASS' }).valid).toBe(false);
    expect(evaluateGate('PG01', null).valid).toBe(false);
  });

  it('refuses any route when a single gate is OPEN/BLOCKED or release approval is missing', () => {
    const fixture = makeApprovedFixture({ routeIds: ['P01-DE'] });
    const route = fixture.routes.routes.find((r) => r.routeId === 'P01-DE');
    expect(evaluateRoute(route, fixture.routes.releaseApproval).eligibleForPublication).toBe(true);

    for (const gateId of ['PG01', 'PG02', 'PG03', 'PG04', 'PG05', 'PG06', 'PG07']) {
      const broken = deepClone(route);
      broken.gates[gateId] = { status: 'OPEN', note: 'fixture open', evidenceRefs: [] };
      expect(evaluateRoute(broken, fixture.routes.releaseApproval).eligibleForPublication).toBe(false);
    }
    expect(evaluateRoute(route, { approved: false }).eligibleForPublication).toBe(false);
    expect(evaluateRoute(route, { approved: true, approvalRef: '', approvedAt: '', scope: '' }).eligibleForPublication).toBe(false);
  });

  it('actual Wave B registry stays fail-closed and is not mutated by evaluation', () => {
    const bundle = loadRealBundle();
    const before = JSON.stringify(bundle.routes);
    const evaluated = evaluateRegistry(bundle.routes);
    expect(evaluated.summary.publicationEligible).toBe(0);
    expect(evaluated.summary.sitemapEligible).toBe(0);
    expect(evaluated.summary.indexNowEligible).toBe(0);
    expect(JSON.stringify(bundle.routes)).toBe(before);
    expect(() => assertReleaseApproved(bundle.routes.releaseApproval)).toThrow(CampaignGateError);
    expect(() => assertRoutePublicEligible(bundle.routes.routes[0], bundle.routes.releaseApproval)).toThrow(/excluded from publication/);
  });

  it('maps P01 PG02, P13 PG05 and EN PG06 blockers without auto-promotion', () => {
    const { routes, releaseApproval } = loadCampaignRegistries();
    for (const id of ['P01-DE', 'P01-EN']) {
      const result = evaluateRoute(routes.routes.find((r) => r.routeId === id), releaseApproval);
      expect(result.blockedGates).toContain('PG02');
      expect(result.eligibleForPublication).toBe(false);
    }
    for (const id of ['P13-DE', 'P13-EN']) {
      const result = evaluateRoute(routes.routes.find((r) => r.routeId === id), releaseApproval);
      expect(result.blockedGates).toContain('PG05');
      expect(result.eligibleForPublication).toBe(false);
    }
    for (const route of routes.routes.filter((r) => r.language === 'en')) {
      expect(evaluateRoute(route, releaseApproval).blockedGates).toContain('PG06');
    }
    // A route's stale stored snapshot flag is ignored in favor of computed gates.
    const spoofed = deepClone(routes.routes.find((r) => r.routeId === 'P01-DE'));
    spoofed.eligibleForPublication = true;
    spoofed.sitemapEligible = true;
    expect(evaluateRoute(spoofed, releaseApproval).eligibleForPublication).toBe(false);
  });
});

describe('route lifecycle machinery', () => {
  it('rejects unknown states and illegal backward/no-evidence transitions', () => {
    expect(() => assertLifecycleState('LIVE_VERIFIED')).toThrow(CampaignLifecycleError);
    const route = deepClone(loadRealBundle().routes.routes.find((r) => r.routeId === 'P01-DE'));
    expect(canTransitionLifecycle(route, 'ROUTE_DEFINED').allowed).toBe(false);
    expect(canTransitionLifecycle(route, 'OWNER_APPROVED').allowed).toBe(false);
    expect(canTransitionLifecycle(route, 'PREVIEW_READY').allowed).toBe(false);
    expect(canTransitionLifecycle(route, 'PUBLICATION_READY').allowed).toBe(false);
    expect(() => transitionRouteLifecycle(route, 'PUBLICATION_READY')).toThrow(/lifecycle transition refused/);
  });

  it('requires explicit dated owner evidence and all gates + release approval for publication-ready', () => {
    const fixture = makeApprovedFixture({ routeIds: ['P01-DE'] });
    const route = fixture.routes.routes.find((r) => r.routeId === 'P01-DE');
    expect(canTransitionLifecycle(route, 'PUBLICATION_READY', {
      releaseApproval: fixture.routes.releaseApproval,
    }).allowed).toBe(false); // already at PUBLICATION_READY; no backward/equal transition

    const pre = deepClone(route);
    pre.lifecycle = { state: 'PREVIEW_READY', history: ['ROUTE_DEFINED', 'TEMPLATE_READY', 'CONTENT_DRAFT', 'ASSET_PENDING', 'OWNER_APPROVED', 'PREVIEW_READY'] };
    const allowed = canTransitionLifecycle(pre, 'PUBLICATION_READY', {
      releaseApproval: fixture.routes.releaseApproval,
    });
    expect(allowed.allowed).toBe(true);
    const next = transitionRouteLifecycle(pre, 'PUBLICATION_READY', {
      releaseApproval: fixture.routes.releaseApproval,
    });
    expect(next.lifecycle.state).toBe('PUBLICATION_READY');
    expect(pre.lifecycle.state).toBe('PREVIEW_READY'); // no mutation

    const noRelease = deepClone(pre);
    expect(canTransitionLifecycle(noRelease, 'PUBLICATION_READY', { releaseApproval: { approved: false } }).allowed).toBe(false);

    const publishedWithoutPostDeploy = canTransitionLifecycle(pre, 'PUBLISHED', {
      releaseApproval: fixture.routes.releaseApproval,
    });
    expect(publishedWithoutPostDeploy.allowed).toBe(false);
    const published = canTransitionLifecycle(route, 'PUBLISHED', {
      postDeploy: { verified: true, verificationRef: 'TEST-POST-DEPLOY' },
    });
    expect(published.allowed).toBe(true);
  });

  it('OWNER_APPROVED requires every owner dimension with date and reference', () => {
    const route = deepClone(loadRealBundle().routes.routes.find((r) => r.routeId === 'P01-DE'));
    const partial = {
      ownerApproval: {
        content: 'APPROVED',
        claims: 'APPROVED',
        legalPrivacy: 'APPROVED',
        visualAsset: 'APPROVED',
        hrGate: 'APPROVED',
        approvedAt: '2026-12-31',
        approvalRef: 'TEST-OWNER',
      },
    };
    expect(canTransitionLifecycle(route, 'OWNER_APPROVED', partial).allowed).toBe(true);
    expect(canTransitionLifecycle(route, 'OWNER_APPROVED', { ownerApproval: { content: 'APPROVED' } }).allowed).toBe(false);
  });
});
