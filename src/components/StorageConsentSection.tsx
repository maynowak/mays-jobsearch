import { useCallback, useState } from "react";
import { useLang } from "../i18n";
import StorageConsentLive, { type StorageConsentLiveState } from "./StorageConsentLive";
import PrivacyConsentArea, { type PrivacyConsentAreaModel } from "./PrivacyConsentArea";
import AccountErasureAction from "./AccountErasureAction";
import { isRisAccountErasureEnabled } from "../lib/accountErasureApi";
import type { CvConsentState } from "../lib/cvStorageApi";
import type { SearchProfileConsentState } from "../lib/searchProfilesApi";
import {
  openPrivacySection,
  privacySectionHref,
  type PrivacySectionId,
} from "../lib/privacyNavigation";
import {
  STORAGE_CONSENT_BACKEND_UNAVAILABLE,
  STORAGE_CONSENT_PURPOSES,
  type StorageConsentPurpose,
} from "../lib/storageConsent";
import {
  durableStorageAreas,
  hasExtendedDurableStorage,
  sessionOnlyStorageAreas,
  STORAGE_AREA_LABEL_KEYS,
  type DurableStorageFlags,
  type StorageAreaId,
} from "../lib/storageConsentDisplay";
import {
  storageConsentBadgeClassName,
  storageConsentBadgeKey,
  storageConsentNoticeKey,
  storageConsentPurposeStatusKey,
  storageConsentRisTextKey,
  storageConsentRisTitleKey,
  storageConsentSessionTextKey,
  isApplicationStorageGranted,
  type StorageConsentDisplayState,
} from "../lib/storageConsentDisplay";

interface Props {
  /** True only when `iss + sub` were verified for the signed-in account. */
  identityVerified: boolean;
  /**
   * Test/preview override. Production derives this from
   * VITE_RIS_CONSENT_UI_ENABLED and the verified identity.
   */
  liveConsentEnabled?: boolean;
  cvStorageEnabled?: boolean;
  cvConsentStatus?: "NOT_GRANTED" | "GRANTED" | "WITHDRAWN" | null;
  cvConsent?: CvConsentState | null;
  cvConsentLoading?: boolean;
  cvConsentError?: string | null;
  onCvGrant?: () => Promise<unknown>;
  onCvWithdraw?: () => Promise<unknown>;
  onCvReload?: () => Promise<unknown>;
  searchProfileStorageEnabled?: boolean;
  searchProfileConsentStatus?: "NOT_GRANTED" | "GRANTED" | "WITHDRAWN" | null;
  searchProfileConsent?: SearchProfileConsentState | null;
  searchProfileConsentLoading?: boolean;
  searchProfileConsentError?: string | null;
  onSearchGrant?: () => Promise<unknown>;
  onSearchWithdraw?: () => Promise<unknown>;
  onSearchReload?: () => Promise<unknown>;
  /** Authenticated token for read-only consent history. */
  consentToken?: string;
  /** Shared summary from the single App-level application-consent hook. */
  applicationConsent?: StorageConsentLiveState;
  /** Refresh the shared summary after a grant/withdraw. */
  onApplicationConsentChanged?: () => void;
  /**
   * JM-ACCOUNT-MANAGEMENT-01 / JM-22: meldet den Live-Status der
   * Bewerbungsspeicherung an die übergeordnete Ansicht (Mein Konto), damit
   * keine zweite Abfrage ausgelöst wird.
   */
  onApplicationConsentState?: (state: StorageConsentLiveState) => void;
}

const PURPOSE_LABEL_KEYS: Record<StorageConsentPurpose, string> = {
  cv_storage: "privacyStorage.purpose.cv_storage",
  application_storage: "privacyStorage.purpose.application_storage",
  search_profile_storage: "privacyStorage.purpose.search_profile_storage",
};

const PURPOSE_DESCRIPTION_KEYS: Record<StorageConsentPurpose, string> = {
  cv_storage: "privacyStorage.purpose.cv_storage.description",
  application_storage: "privacyStorage.purpose.application_storage.description",
  search_profile_storage: "privacyStorage.purpose.search_profile_storage.description",
};

export default function StorageConsentSection({
  identityVerified,
  liveConsentEnabled,
  cvStorageEnabled = false,
  cvConsentStatus = null,
  cvConsent = null,
  cvConsentLoading = false,
  cvConsentError = null,
  onCvGrant,
  onCvWithdraw,
  onCvReload,
  searchProfileStorageEnabled = false,
  searchProfileConsentStatus = null,
  searchProfileConsent = null,
  searchProfileConsentLoading = false,
  searchProfileConsentError = null,
  onSearchGrant,
  onSearchWithdraw,
  onSearchReload,
  consentToken = "",
  applicationConsent,
  onApplicationConsentChanged,
  onApplicationConsentState,
}: Props) {
  const { t, lang } = useLang();
  const unavailable = STORAGE_CONSENT_BACKEND_UNAVAILABLE;
  const envEnabled = import.meta.env.VITE_RIS_CONSENT_UI_ENABLED === "true";
  const liveEnabled = (liveConsentEnabled ?? envEnabled) && identityVerified;
  const [liveState, setLiveState] = useState<StorageConsentLiveState>({
    status: "NOT_GRANTED",
    loaded: false,
    error: false,
  });
  const handleLiveState = useCallback(
    (state: StorageConsentLiveState) => {
      setLiveState(state);
      onApplicationConsentState?.(state);
      onApplicationConsentChanged?.();
    },
    [onApplicationConsentChanged, onApplicationConsentState]
  );
  // Single source of truth: use the shared App-level summary until the local
  // live panel has its own authoritative answer.
  const effectiveLiveState =
    liveState.loaded || liveState.error
      ? liveState
      : (applicationConsent ?? liveState);
  const display: StorageConsentDisplayState = { liveEnabled, ...effectiveLiveState };
  const cvGranted = cvStorageEnabled && cvConsentStatus === "GRANTED";
  const searchProfileGranted =
    searchProfileStorageEnabled && searchProfileConsentStatus === "GRANTED";
  const flags: DurableStorageFlags = {
    applicationGranted: isApplicationStorageGranted(display),
    cvGranted,
    searchProfileGranted,
  };
  const durableAreas = durableStorageAreas(flags);
  const sessionAreas = sessionOnlyStorageAreas(flags);
  const extendedSummary = hasExtendedDurableStorage(flags);
  const areaText = (areas: StorageAreaId[]) =>
    new Intl.ListFormat(lang === "de" ? "de-DE" : "en-US", {
      style: "long",
      type: "conjunction",
    }).format(areas.map((area) => t(STORAGE_AREA_LABEL_KEYS[area])));
  const noticeKey = extendedSummary
    ? "privacyStorage.notice.durableActive"
    : cvGranted
      ? "privacyStorage.notice.activeCv"
      : storageConsentNoticeKey(display);
  const risTitleKey = extendedSummary || cvGranted
    ? "privacyStorage.risTitle.active"
    : storageConsentRisTitleKey(display);
  const risTextKey = extendedSummary
    ? "privacyStorage.risText.durableActive"
    : cvGranted
      ? "privacyStorage.risText.activeCv"
      : storageConsentRisTextKey(display);
  const sessionTextKey = extendedSummary
    ? "privacyStorage.sessionText.durableActive"
    : cvGranted
      ? "privacyStorage.sessionText.activeCv"
      : storageConsentSessionTextKey(display);

  const cvModel: PrivacyConsentAreaModel = {
    id: "privacy-cv",
    titleKey: "privacyCenter.cv.title",
    purposeKey: "privacyCenter.cv.purpose",
    locationKey: "privacyCenter.cv.location",
    dataKey: "privacyCenter.cv.data",
    privacyHref: "/datenschutz",
    enabled: cvStorageEnabled,
    loading: cvConsentLoading,
    error: cvConsentError,
    checked: cvConsent !== null,
    status: cvConsent?.consent?.status ?? null,
    grantAllowed: cvConsent?.grantAllowed === true,
    noticeVersion: cvConsent?.noticeVersion ?? null,
    noticeState: cvConsent?.noticeState ?? null,
    noticeApproved: cvConsent?.noticeApproved === true,
    textVersion: cvConsent?.textVersion ?? null,
    textHash: cvConsent?.textHash ?? null,
    textState: cvConsent?.textState ?? null,
    textApproved: cvConsent?.textApproved === true,
    grantedAt: cvConsent?.consent?.grantedAt ?? null,
    withdrawnAt: cvConsent?.consent?.withdrawnAt ?? null,
    externalTextVersion:
      cvConsent?.consent?.externalTextVersion ?? cvConsent?.externalTextVersion ?? null,
    externalTextSha256:
      cvConsent?.consent?.externalTextSha256 ?? cvConsent?.externalTextSha256 ?? null,
    specialCategoriesConsent:
      cvConsent?.consent?.specialCategoriesConsent === true,
    art9CheckboxKey: "cvStorage.consentCheckbox",
    token: consentToken,
    historyPath: "/api/ris/cv-consents",
    onGrant: onCvGrant,
    onWithdraw: onCvWithdraw,
    onReload: onCvReload,
  };

  const searchModel: PrivacyConsentAreaModel = {
    id: "privacy-search-profiles",
    titleKey: "privacyCenter.searchProfiles.title",
    purposeKey: "privacyCenter.searchProfiles.purpose",
    locationKey: "privacyCenter.searchProfiles.location",
    dataKey: "privacyCenter.searchProfiles.data",
    privacyHref: "/datenschutz",
    enabled: searchProfileStorageEnabled,
    loading: searchProfileConsentLoading,
    error: searchProfileConsentError,
    checked: searchProfileConsent !== null,
    status: searchProfileConsent?.consent?.status ?? null,
    grantAllowed: searchProfileConsent?.grantAllowed === true,
    noticeVersion: searchProfileConsent?.noticeVersion ?? null,
    noticeState: searchProfileConsent?.noticeState ?? null,
    noticeApproved: searchProfileConsent?.noticeApproved === true,
    textVersion: searchProfileConsent?.textVersion ?? null,
    textHash: searchProfileConsent?.textHash ?? null,
    textState: searchProfileConsent?.textState ?? null,
    textApproved: searchProfileConsent?.textApproved === true,
    grantedAt: searchProfileConsent?.consent?.grantedAt ?? null,
    withdrawnAt: searchProfileConsent?.consent?.withdrawnAt ?? null,
    externalTextVersion:
      searchProfileConsent?.consent?.externalTextVersion ??
      searchProfileConsent?.externalTextVersion ??
      null,
    externalTextSha256:
      searchProfileConsent?.consent?.externalTextSha256 ??
      searchProfileConsent?.externalTextSha256 ??
      null,
    specialCategoriesConsent:
      searchProfileConsent?.consent?.specialCategoriesConsent === true,
    token: consentToken,
    historyPath: "/api/ris/search-profile-consents",
    onGrant: onSearchGrant,
    onWithdraw: onSearchWithdraw,
    onReload: onSearchReload,
  };

  const navItems: Array<{ id: PrivacySectionId; key: string }> = [
    { id: "privacy-application", key: "privacyCenter.nav.application" },
    { id: "privacy-cv", key: "privacyCenter.nav.cv" },
    { id: "privacy-search-profiles", key: "privacyCenter.nav.searchProfiles" },
    { id: "privacy-ai", key: "privacyCenter.nav.ai" },
  ];

  return (
    <section
      id="privacy-consent"
      tabIndex={-1}
      className="aurora-card storage-consent"
      aria-labelledby="storage-consent-title"
    >
      <div className="storage-consent__head">
        <div>
          <h2 id="storage-consent-title">{t("privacyStorage.title")}</h2>
          <p className="storage-consent__status">
            <span className={storageConsentBadgeClassName(display)}>
              {t(storageConsentBadgeKey(display))}
            </span>
          </p>
        </div>
      </div>

      <p className="storage-consent__notice" role="note">
        {extendedSummary ? t(noticeKey, { areas: areaText(durableAreas) }) : t(noticeKey)}
      </p>

      <p className="storage-consent__identity" role="status">
        {identityVerified
          ? t("privacyStorage.identity.verified")
          : t("privacyStorage.identity.unverified")}
      </p>

      <nav className="privacy-center-nav" aria-label={t("privacyCenter.navLabel")}>
        <ul>
          {navItems.map((item) => (
            <li key={item.id}>
              <a
                href={privacySectionHref(item.id)}
                onClick={(event) => {
                  if (
                    event.metaKey ||
                    event.ctrlKey ||
                    event.shiftKey ||
                    event.altKey
                  ) {
                    return;
                  }
                  event.preventDefault();
                  openPrivacySection(item.id);
                }}
              >
                {t(item.key)}
              </a>
            </li>
          ))}
        </ul>
      </nav>

      <section className="storage-consent__block" aria-labelledby="storage-consent-purposes-title">
        <h3 id="storage-consent-purposes-title">{t("privacyStorage.purposesTitle")}</h3>
        <ul className="storage-consent__purposes">
          {STORAGE_CONSENT_PURPOSES.map((purpose) => (
            <li key={purpose} className="storage-consent__purpose">
              <div>
                <strong>{t(PURPOSE_LABEL_KEYS[purpose])}</strong>
                <p>{t(PURPOSE_DESCRIPTION_KEYS[purpose])}</p>
              </div>
              <span className="storage-consent__not-granted">
                {purpose === "cv_storage" && cvStorageEnabled
                  ? (cvConsentStatus === "GRANTED"
                    ? t("privacyStorage.purpose.granted")
                    : cvConsentStatus === "WITHDRAWN"
                      ? t("privacyStorage.purpose.withdrawn")
                      : t("privacyStorage.purpose.pending"))
                  : purpose === "search_profile_storage" && searchProfileStorageEnabled
                    ? (searchProfileConsentStatus === "GRANTED"
                      ? t("privacyStorage.purpose.granted")
                      : searchProfileConsentStatus === "WITHDRAWN"
                        ? t("privacyStorage.purpose.withdrawn")
                        : t("privacyStorage.purpose.pending"))
                    : t(storageConsentPurposeStatusKey(display, purpose))}
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section
        id="privacy-application"
        tabIndex={-1}
        className="privacy-consent-area"
        aria-labelledby="privacy-application-title"
      >
        <div className="privacy-consent-area__head">
          <h3 id="privacy-application-title">{t("privacyCenter.application.title")}</h3>
          <span className={storageConsentBadgeClassName(display)}>
            {t(storageConsentBadgeKey(display))}
          </span>
        </div>
        <dl className="privacy-consent-area__facts">
          <div>
            <dt>{t("privacyCenter.factPurpose")}</dt>
            <dd>{t("privacyCenter.application.purpose")}</dd>
          </div>
          <div>
            <dt>{t("privacyCenter.factLocation")}</dt>
            <dd>{t("privacyCenter.application.location")}</dd>
          </div>
          <div>
            <dt>{t("privacyCenter.factData")}</dt>
            <dd>{t("privacyCenter.application.data")}</dd>
          </div>
        </dl>
        {liveEnabled ? (
          <StorageConsentLive onStateChange={handleLiveState} />
        ) : null}
        <p className="field-hint">
          <a href="/datenschutz">{t("privacyCenter.privacyInfo")}</a>
        </p>
      </section>

      {cvStorageEnabled ? <PrivacyConsentArea model={cvModel} /> : null}
      {searchProfileStorageEnabled ? <PrivacyConsentArea model={searchModel} /> : null}

      <section
        id="privacy-ai"
        tabIndex={-1}
        className="privacy-consent-area"
        aria-labelledby="privacy-ai-title"
      >
        <div className="privacy-consent-area__head">
          <h3 id="privacy-ai-title">{t("privacyCenter.ai.title")}</h3>
          <span className="ui-badge ui-badge-soon">{t("privacyCenter.ai.status")}</span>
        </div>
        <p className="field-hint" role="note">
          {t("privacyCenter.ai.note")}
        </p>
        <dl className="privacy-consent-area__facts">
          <div>
            <dt>{t("privacyCenter.factPurpose")}</dt>
            <dd>{t("privacyCenter.ai.purpose")}</dd>
          </div>
          <div>
            <dt>{t("privacyCenter.factLocation")}</dt>
            <dd>{t("privacyCenter.ai.location")}</dd>
          </div>
          <div>
            <dt>{t("privacyCenter.factData")}</dt>
            <dd>{t("privacyCenter.ai.data")}</dd>
          </div>
        </dl>
        <p className="field-hint">
          <a href="/datenschutz">{t("privacyCenter.privacyInfo")}</a>
        </p>
      </section>

      {liveEnabled && isRisAccountErasureEnabled() && <AccountErasureAction />}

      <section className="storage-consent__block" aria-labelledby="storage-consent-required-title">
        <h3 id="storage-consent-required-title">{t("privacyStorage.requiredTitle")}</h3>
        <p>{t("privacyStorage.requiredText")}</p>
      </section>

      <section className="storage-consent__block" aria-labelledby="storage-consent-session-title">
        <h3 id="storage-consent-session-title">{t("privacyStorage.sessionTitle")}</h3>
        <p>
          {extendedSummary
            ? t(sessionTextKey, { areas: areaText(sessionAreas) })
            : t(sessionTextKey)}
        </p>
      </section>

      <section className="storage-consent__block" aria-labelledby="storage-consent-ris-title">
        <h3 id="storage-consent-ris-title">{t(risTitleKey)}</h3>
        <p>
          {extendedSummary ? t(risTextKey, { areas: areaText(durableAreas) }) : t(risTextKey)}
        </p>
      </section>

      <section className="storage-consent__block" aria-labelledby="storage-consent-rights-title">
        <h3 id="storage-consent-rights-title">{t("privacyStorage.rightsTitle")}</h3>
        <p>{t("privacyStorage.rightsText")}</p>
        <p className="storage-consent__links">
          <a href="/datenschutz">{t("privacyStorage.privacyLink")}</a>
          <span aria-hidden="true"> · </span>
          <a href="/datenschutzprinzipien">{t("privacyStorage.principlesLink")}</a>
        </p>
      </section>

      {!liveEnabled && (
        <section className="storage-consent__block" aria-labelledby="storage-consent-actions-title">
          <h3 id="storage-consent-actions-title">{t("privacyStorage.actionsTitle")}</h3>
          <div className="storage-consent__actions">
            {[
              "privacyStorage.actions.show",
              "privacyStorage.actions.export",
              "privacyStorage.actions.erasure",
              "privacyStorage.actions.withdraw",
            ].map((key) => (
              <button
                key={key}
                type="button"
                className="btn-ghost"
                disabled
                aria-describedby="storage-consent-actions-unavailable"
              >
                {t(key)}
              </button>
            ))}
          </div>
          <p id="storage-consent-actions-unavailable" className="field-hint">
            {t("privacyStorage.actions.unavailable")}
          </p>
          <p className="visually-hidden">
            {`backend: ${unavailable.reason}; consent text ${unavailable.consentTextVersion}; privacy notice ${unavailable.privacyNoticeVersion}`}
          </p>
        </section>
      )}
    </section>
  );
}
