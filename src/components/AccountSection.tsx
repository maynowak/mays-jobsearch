import { useState } from "react";
import { useLang } from "../i18n";
import Badge from "./ui/Badge";
import Button from "./ui/Button";
import Card from "./ui/Card";
import PasswordChangeForm from "./PasswordChangeForm";
import PasswordResetForm from "./PasswordResetForm";
import EmailChangeForm from "./EmailChangeForm";
import type { StorageConsentLiveState } from "./StorageConsentLive";
import { isRisAccountErasureEnabled } from "../lib/accountErasureApi";

// JM-ACCOUNT-MANAGEMENT-01 / JM-16 + JM-22 — Bereich "Mein Konto" in den
// Einstellungen: vorhandene Kontodaten (OIDC-Claims), Selbstverwaltungs-
// Funktionen (Passwort/E-Mail) und die Verwaltung der Datenschutz- und
// Einwilligungsflächen. Beim Öffnen werden KEINE API-Aufrufe ausgelöst; es
// wird keine Funktion behauptet, die die App nicht anbietet.

export interface AccountUser {
  sub?: string;
  email?: string;
  name?: string;
}

interface Props {
  user: AccountUser;
  /** True, wenn `iss + sub` verifiziert sind (gleiche Quelle wie die Consent-Flächen). */
  identityVerified?: boolean;
  cvStorageEnabled?: boolean;
  cvStorageConsentStatus?: "NOT_GRANTED" | "GRANTED" | "WITHDRAWN" | null;
  searchProfileStorageEnabled?: boolean;
  searchProfileConsentStatus?: "NOT_GRANTED" | "GRANTED" | "WITHDRAWN" | null;
  /** Live-Status der Bewerbungsspeicherung aus der Datenschutzfläche. */
  applicationConsent?: StorageConsentLiveState | null;
}

type PrivacySummary = "granted" | "required" | "unknown" | "not-available" | "checking";

const SUMMARY_KEYS: Record<PrivacySummary, string> = {
  granted: "granted",
  required: "required",
  unknown: "unknown",
  "not-available": "notAvailable",
  checking: "checking",
};

/**
 * Ableitung aus den vorhandenen Consent-Statuswerten — ohne eigene Abfrage.
 * Ein unbekannter Status wird NICHT als fehlende Zustimmung dargestellt.
 */
function summarizePurpose(
  enabled: boolean,
  status: "NOT_GRANTED" | "GRANTED" | "WITHDRAWN" | null
): PrivacySummary {
  if (!enabled) return "not-available";
  if (status === "GRANTED") return "granted";
  if (status === "NOT_GRANTED" || status === "WITHDRAWN") return "required";
  return "unknown";
}

function summarizeApplication(state: StorageConsentLiveState | null): PrivacySummary | null {
  if (!state) return null;
  if (!state.loaded && !state.error) return "checking";
  if (state.error) return "unknown";
  if (state.status === "GRANTED") return "granted";
  return "required";
}

/** Scrollt sanft zu einer Ankerfläche und gibt ihr den Fokus (Tastatur/Nutzer). */
export function scrollToAccountTarget(id: string): void {
  const target = document.getElementById(id);
  if (!target) return;
  if (typeof target.scrollIntoView === "function") {
    target.scrollIntoView({ behavior: "smooth", block: "start" });
  }
  target.focus({ preventScroll: true });
}

function PrivacySummaryRow({ labelKey, state }: { labelKey: string; state: PrivacySummary }) {
  const { t } = useLang();
  return (
    <li className="account-section__privacy-row" data-state={state}>
      <span className="account-section__privacy-label">{t(labelKey)}</span>
      <span className="account-section__privacy-state">
        {t(`account.privacy.state.${SUMMARY_KEYS[state]}`)}
      </span>
    </li>
  );
}

export default function AccountSection({
  user,
  identityVerified = false,
  cvStorageEnabled = false,
  cvStorageConsentStatus = null,
  searchProfileStorageEnabled = false,
  searchProfileConsentStatus = null,
  applicationConsent = null,
}: Props) {
  const { t } = useLang();
  // JM-17/JM-18/JM-21: Formulare nur auf Klick einblenden (kompakte
  // Übersicht); genau eins ist gleichzeitig geöffnet.
  const [showPasswordChange, setShowPasswordChange] = useState(false);
  const [showPasswordReset, setShowPasswordReset] = useState(false);
  const [showEmailChange, setShowEmailChange] = useState(false);

  const exclusiveToggle = (
    open: boolean,
    setter: (value: (current: boolean) => boolean) => void
  ) => {
    // Zuerst alle schließen, dann das Ziel umschalten (Batching-Reihenfolge).
    setShowPasswordChange(false);
    setShowPasswordReset(false);
    setShowEmailChange(false);
    setter(() => !open);
  };

  const applicationSummary = summarizeApplication(applicationConsent);
  // JM-19: spiegelt exakt die Freigabe der bestehenden Löschfläche wider
  // (Consent-UI-Env-Flag + verifizierte Identität + Erasure-Flag), damit nie
  // auf eine nicht gerenderte Fläche gesprungen wird.
  const erasureAvailable =
    identityVerified &&
    isRisAccountErasureEnabled() &&
    import.meta.env.VITE_RIS_CONSENT_UI_ENABLED === "true";

  return (
    <Card className="account-section" id="account-section">
      <div className="dashboard-v2__card-heading">
        <h2 id="account-section-title">{t("account.title")}</h2>
        <Badge tone={identityVerified ? "active" : "soon"}>
          {identityVerified ? t("account.identity.verified") : t("account.identity.unverified")}
        </Badge>
      </div>
      <p className="field-hint">{t("account.intro")}</p>

      <div className="account-section__overview">
      <dl className="account-section__details">
        <div>
          <dt>{t("account.info.email")}</dt>
          <dd data-testid="account-email">{user.email || "-"}</dd>
        </div>
        <div>
          <dt>{t("account.info.name")}</dt>
          <dd>{user.name || "-"}</dd>
        </div>
        <div>
          <dt>{t("account.info.id")}</dt>
          <dd>{user.sub || "-"}</dd>
        </div>
      </dl>
      <div className="account-section__actions account-section__actions--overview">
        <Button
          variant="ghost"
          className="account-section__action"
          aria-expanded={showPasswordChange}
          aria-controls="account-password-change"
          onClick={() => exclusiveToggle(showPasswordChange, setShowPasswordChange)}
        >
          {t("account.action.passwordChange")}
        </Button>
        <Button
          variant="ghost"
          className="account-section__action"
          aria-expanded={showPasswordReset}
          aria-controls="account-password-reset"
          onClick={() => exclusiveToggle(showPasswordReset, setShowPasswordReset)}
        >
          {t("account.action.passwordReset")}
        </Button>
        <Button
          variant="ghost"
          className="account-section__action"
          aria-expanded={showEmailChange}
          aria-controls="account-email-change"
          onClick={() => exclusiveToggle(showEmailChange, setShowEmailChange)}
        >
          {t("account.action.emailChange")}
        </Button>
      </div>
      </div>

      {showPasswordChange && (
        <div id="account-password-change">
          <PasswordChangeForm onCancel={() => setShowPasswordChange(false)} />
        </div>
      )}

      {showPasswordReset && (
        <PasswordResetForm
          onCancel={() => {
            setShowPasswordReset(false);
          }}
        />
      )}

      {showEmailChange && (
        <EmailChangeForm
          onCancel={() => {
            setShowEmailChange(false);
          }}
        />
      )}

      {/* JM-22: Datenschutz- und Einwilligungsverwaltung — Zusammenfassung
          aus den vorhandenen Statuswerten, Verwaltung erfolgt im Bereich
          direkt unterhalb (keine zweite Abfrage, keine Duplikate). */}
      <section
        className="account-section__privacy"
        aria-labelledby="account-privacy-title"
      >
        <div className="dashboard-v2__card-heading">
          <h3 id="account-privacy-title">{t("account.privacy.title")}</h3>
        </div>
        <p className="field-hint">{t("account.privacy.hint")}</p>
        <ul className="account-section__privacy-list">
          <PrivacySummaryRow
            labelKey="account.privacy.purposeCv"
            state={summarizePurpose(cvStorageEnabled, cvStorageConsentStatus)}
          />
          <PrivacySummaryRow
            labelKey="account.privacy.purposeSearch"
            state={summarizePurpose(searchProfileStorageEnabled, searchProfileConsentStatus)}
          />
          {applicationSummary ? (
            <PrivacySummaryRow
              labelKey="account.privacy.purposeApplications"
              state={applicationSummary}
            />
          ) : null}
        </ul>
        <div className="account-section__actions">
          <Button
            variant="ghost"
            className="account-section__action"
            onClick={() => scrollToAccountTarget("privacy-consent")}
          >
            {t("account.action.privacy")}
          </Button>
        </div>
      </section>


      {/* JM-19: Kontolöschung vorbereiten — der eigene, bestätigte Prozess
          bleibt die einzige Löschfläche (kein zweites Löscheingang, kein
          Vollversprechen). */}
      <section className="account-section__erasure" aria-labelledby="account-erasure-heading">
        <div className="dashboard-v2__card-heading">
          <h3 id="account-erasure-heading">{t("account.erasure.title")}</h3>
        </div>
        <p className="field-hint" data-testid="account-erasure-hint">
          {erasureAvailable ? t("account.erasure.hint") : t("account.erasure.notAvailable")}
        </p>
        {erasureAvailable ? (
          <div className="account-section__actions">
            <Button
              variant="ghost"
              className="account-section__action"
              onClick={() => scrollToAccountTarget("account-erasure")}
            >
              {t("account.erasure.open")}
            </Button>
          </div>
        ) : null}
      </section>

      {/* JM-23 (Datenexport) bleibt bis zur verifizierten Schnittstelle BLOCKED
          und wird ausdrücklich NICHT als verfügbar dargestellt. */}
      <p className="field-hint" data-testid="account-export-status">
        {t("account.export.status")}
      </p>
    </Card>
  );
}
