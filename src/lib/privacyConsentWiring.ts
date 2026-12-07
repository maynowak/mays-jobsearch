import type { StorageConsentLiveState } from "../components/StorageConsentLive";
import type { CvConsentState } from "./cvStorageApi";
import type { SearchProfileConsentState } from "./searchProfilesApi";

/**
 * JM-PRIVACY-CONSENT-CENTER-01 — the single wiring for all existing consent
 * purposes. The App owns the hooks; the settings area and the status overview
 * must read the same values.
 */
export interface PrivacyConsentWiring {
  token: string;
  applicationConsent: StorageConsentLiveState;
  onApplicationConsentChanged: () => void;
  cvConsent: CvConsentState | null;
  cvLoading: boolean;
  cvError: string | null;
  onCvGrant: () => Promise<unknown>;
  onCvWithdraw: () => Promise<unknown>;
  onCvReload: () => Promise<unknown>;
  searchConsent: SearchProfileConsentState | null;
  searchLoading: boolean;
  searchError: string | null;
  onSearchGrant: () => Promise<unknown>;
  onSearchWithdraw: () => Promise<unknown>;
  onSearchReload: () => Promise<unknown>;
}
