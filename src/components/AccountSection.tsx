import { useState } from "react";
import { useLang } from "../i18n";
import Badge from "./ui/Badge";
import Button from "./ui/Button";
import Card from "./ui/Card";
import PasswordChangeForm from "./PasswordChangeForm";
import PasswordResetForm from "./PasswordResetForm";
import EmailChangeForm from "./EmailChangeForm";

// JM-ACCOUNT-MANAGEMENT-01 / JM-16 — Bereich "Mein Konto" in den Einstellungen.
//
// Zeigt ausschließlich tatsächlich vorhandene Kontoinformationen (OIDC-Claims)
// und führt zu den bestehenden Flächen. Beim Öffnen werden KEINE API-Aufrufe
// ausgelöst; es wird keine Funktion behauptet, die die App nicht anbietet.

export interface AccountUser {
  sub?: string;
  email?: string;
  name?: string;
}

interface Props {
  user: AccountUser;
  /** True, wenn `iss + sub` verifiziert sind (gleiche Quelle wie die Consent-Flächen). */
  identityVerified?: boolean;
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

export default function AccountSection({ user, identityVerified = false }: Props) {
  const { t } = useLang();
  // JM-17/JM-18: Formulare nur auf Klick einblenden (kompakte Übersicht);
  // genau eines der beiden ist gleichzeitig geöffnet.
  const [showPasswordChange, setShowPasswordChange] = useState(false);
  const [showPasswordReset, setShowPasswordReset] = useState(false);
  const [showEmailChange, setShowEmailChange] = useState(false);

  // Genau eines der drei Formulare ist gleichzeitig geöffnet.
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

  return (
    <Card className="account-section" id="account-section">
      <div className="dashboard-v2__card-heading">
        <h2 id="account-section-title">{t("account.title")}</h2>
        <Badge tone={identityVerified ? "active" : "soon"}>
          {identityVerified ? t("account.identity.verified") : t("account.identity.unverified")}
        </Badge>
      </div>
      <p className="field-hint">{t("account.intro")}</p>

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

      <div className="account-section__actions">
        {/* JM-18/JM-21 ergänzen hier ihre Formular-Buttons. */}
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
        <Button
          variant="ghost"
          className="account-section__action"
          onClick={() => scrollToAccountTarget("privacy-consent")}
        >
          {t("account.action.privacy")}
        </Button>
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

      {/* JM-23 (Datenexport) bleibt bis zur verifizierten Schnittstelle BLOCKED
          und wird ausdrücklich NICHT als verfügbar dargestellt. */}
      <p className="field-hint" data-testid="account-export-status">
        {t("account.export.status")}
      </p>
    </Card>
  );
}
