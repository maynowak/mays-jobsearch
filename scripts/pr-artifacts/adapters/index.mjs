// Source adapter registry for deterministic evidence collection.
import { metadata as prClassification, collect as collectPrClassification } from "./pr-classification.mjs";
import { metadata as workflowRun, collect as collectWorkflowRun } from "./workflow-run.mjs";
import { metadata as vitest, collect as collectVitest } from "./vitest.mjs";
import { metadata as playwright, collect as collectPlaywright } from "./playwright.mjs";
import { metadata as codeql, collect as collectCodeql } from "./codeql.mjs";
import { metadata as taskReports, collect as collectTaskReports } from "./task-reports.mjs";
import { metadata as reviewLifecycle, collect as collectReviewLifecycle } from "./review-lifecycle.mjs";
import { metadata as releaseReadiness, collect as collectReleaseReadiness } from "./release-readiness.mjs";
import { metadata as seoValidator, collect as collectSeoValidator } from "./seo-validator.mjs";

export const ADAPTERS = Object.freeze({
  "pr-classification": Object.freeze({ metadata: prClassification, collect: collectPrClassification }),
  "workflow-run": Object.freeze({ metadata: workflowRun, collect: collectWorkflowRun }),
  vitest: Object.freeze({ metadata: vitest, collect: collectVitest }),
  playwright: Object.freeze({ metadata: playwright, collect: collectPlaywright }),
  codeql: Object.freeze({ metadata: codeql, collect: collectCodeql }),
  "task-reports": Object.freeze({ metadata: taskReports, collect: collectTaskReports }),
  "review-lifecycle": Object.freeze({ metadata: reviewLifecycle, collect: collectReviewLifecycle }),
  "release-readiness": Object.freeze({ metadata: releaseReadiness, collect: collectReleaseReadiness }),
  "seo-validator": Object.freeze({ metadata: seoValidator, collect: collectSeoValidator }),
});

export function listAdapterMetadata() {
  return Object.values(ADAPTERS).map((entry) => entry.metadata);
}
