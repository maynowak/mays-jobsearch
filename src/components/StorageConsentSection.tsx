import { useCallback, useState } from "react";
import { useLang } from "../i18n";
import StorageConsentLive, { type StorageConsentLiveState } from "./StorageConsentLive";
import AccountErasureAction from "./AccountErasureAction";
import { isRisAccountErasureEnabled } from "../lib/accountErasureApi";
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
  searchProfileStorageEnabled?: boolean;
  searchProfileConsentStatus?: "NOT_GRANTED" | "GRANTED" | "WITHDRAWN" | null;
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
  searchProfileStorageEnabled = false,
  searchProfileConsentStatus = null,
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
    },
    [onApplicationConsentState]
  );
  const display: StorageConsentDisplayState = { liveEnabled, ...liveState };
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

      {liveEnabled && <StorageConsentLive onStateChange={handleLiveState} />}
      {liveEnabled && isRisAccountErasureEnabled() && <AccountErasureAction />}

      <section className="storage-consent__block" aria-labelledby="storage-consent-required-title">
        <h3 id="storage-consent-required-title">{t("privacyStorage.requiredTitle")}</h3>
        <p>{t("privacyStorage.requiredText")}</p>
      </section>

      <section className="storage-consent__block" aria-labelledby="storage-consent-ai-title">
        <h3 id="storage-consent-ai-title">{t("privacyStorage.aiTitle")}</h3>
        <p>{t("privacyStorage.aiText")}</p>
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
