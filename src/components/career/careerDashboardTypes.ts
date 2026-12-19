import type { ApplicationStatus } from "../../lib/applications/contractTypes";

/**
 * JM-CAREER-DASHBOARD-ANALYTICS-01 (WG-C) — drill-down contract between the
 * Career Dashboard and the existing applications management.
 *
 * The dashboard never navigates, reloads or calls an API: it only reports
 * which existing application filter the caller should activate. ApplicationsSection
 * maps `status` onto its existing `ApplicationFilter` state and focuses the
 * existing list/heading.
 */
export type CareerDashboardDrillDown =
  | {
      /** Drill into the applications list filtered by one exact status. */
      readonly kind: "status";
      readonly status: ApplicationStatus;
      /** Human readable label of the status (DE/EN of the dashboard). */
      readonly label: string;
    }
  | {
      /** Drill into the unfiltered applications list ("all" filter). */
      readonly kind: "all";
      readonly label: string;
    };
