import { useRef, useState } from "react";
import type { FormEvent } from "react";
import { useAuth } from "react-oidc-context";
import { useLang } from "../i18n";
import { CognitoAuthError, cognitoChangePassword } from "../lib/cognitoAuthApi";
import { meetsPasswordPolicy } from "../lib/passwordPolicy";
import Button from "./ui/Button";

// JM-ACCOUNT-MANAGEMENT-01 / JM-17 — Passwort ändern.
//
// Nutzt die vorhandene OIDC-Sitzung (AccessToken) und die bestehende
// Cognito-RPC-Schicht. Die Identitätsprüfung erfolgt über das aktuelle
// Passwort (Cognito ChangePassword verlangt PreviousPassword). Passwörter
// werden nie geloggt, nie gespeichert und nach Erfolg aus dem Formular
// entfernt. Für extern verwaltete Konten zeigt die Fläche einen verständlichen
// Hinweis statt eines technischen Fehlers.

interface Props {
  onCancel?: () => void;
}

function errorMessage(err: unknown, t: (key: string) => string): string {
  if (err instanceof CognitoAuthError) {
    switch (err.code) {
      case "invalid-password":
        return t("auth.errorPasswordPolicy");
      case "not-authorized":
        // Falsches aktuelles Passwort ODER abgelaufene Sitzung — Cognito
        // liefert denselben Code; die Meldung nennt beide Ursachen ehrlich.
        return t("account.password.errorCurrentOrSession");
      case "invalid-parameter":
        // Extern verwaltete (federated) Konten können das Passwort hier nicht
        // ändern; auch sonst ist die Eingabe ungültig.
        return t("account.password.errorExternal");
      case "too-many-requests":
      case "limit-exceeded":
        return t("auth.errorTooManyAttempts");
      case "network":
        return t("auth.errorNetwork");
      case "config":
        return t("auth.errorConfig");
      default:
        return t("auth.errorUnknown");
    }
  }
  return t("auth.errorUnknown");
}

export default function PasswordChangeForm({ onCancel }: Props) {
  const { t } = useLang();
  const auth = useAuth();
  const token = auth.user?.access_token ?? "";
  const [current, setCurrent] = useState("");
  const [next, setNext] = useState("");
  const [confirm, setConfirm] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [success, setSuccess] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  // Synchroner Doppel-Submit-Schutz: der State aktualisiert erst nach dem
  // Render, der Ref verhindert den zweiten Request sofort.
  const submittingRef = useRef(false);

  function validate(): boolean {
    const errors: Record<string, string> = {};
    if (!current) errors.current = t("account.password.errorCurrentRequired");
    if (!next) errors.next = t("auth.errorPasswordRequired");
    else if (!meetsPasswordPolicy(next)) errors.next = t("auth.errorPasswordPolicy");
    if (confirm !== next) errors.confirm = t("auth.errorPasswordMismatch");
    setFieldErrors(errors);
    return Object.keys(errors).length === 0;
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    if (submittingRef.current) return;
    setError(null);
    setSuccess(false);
    if (!token) {
      setError(t("account.password.errorSession"));
      return;
    }
    if (!validate()) return;
    submittingRef.current = true;
    setSubmitting(true);
    try {
      await cognitoChangePassword({
        accessToken: token,
        previousPassword: current,
        proposedPassword: next,
      });
      setCurrent("");
      setNext("");
      setConfirm("");
      setFieldErrors({});
      setSuccess(true);
    } catch (err) {
      setError(errorMessage(err, t));
    } finally {
      setSubmitting(false);
      submittingRef.current = false;
    }
  }

  return (
    <form className="account-form" onSubmit={handleSubmit} noValidate>
      <h3>{t("account.password.title")}</h3>
      <p className="field-hint">{t("account.password.hint")}</p>
      {error && (
        <p className="alert alert-error" role="alert">
          {error}
        </p>
      )}
      {success && (
        <p className="account-form__success" role="status">
          {t("account.password.success")}
        </p>
      )}

      <label className="field">
        <span>{t("account.password.current")}</span>
        <input
          type="password"
          autoComplete="current-password"
          value={current}
          disabled={submitting}
          onChange={(event) => setCurrent(event.target.value)}
        />
      </label>
      {fieldErrors.current && (
        <span className="field-error" role="alert">
          {fieldErrors.current}
        </span>
      )}

      <label className="field">
        <span>{t("account.password.next")}</span>
        <input
          type="password"
          autoComplete="new-password"
          value={next}
          disabled={submitting}
          onChange={(event) => setNext(event.target.value)}
        />
      </label>
      {fieldErrors.next && (
        <span className="field-error" role="alert">
          {fieldErrors.next}
        </span>
      )}

      <label className="field">
        <span>{t("account.password.confirm")}</span>
        <input
          type="password"
          autoComplete="new-password"
          value={confirm}
          disabled={submitting}
          onChange={(event) => setConfirm(event.target.value)}
        />
      </label>
      {fieldErrors.confirm && (
        <span className="field-error" role="alert">
          {fieldErrors.confirm}
        </span>
      )}

      <div className="account-section__actions">
        <Button
          type="submit"
          className="account-section__action"
          disabled={submitting}
          aria-busy={submitting || undefined}
        >
          {submitting ? t("account.password.busy") : t("account.password.submit")}
        </Button>
        {onCancel ? (
          <Button
            type="button"
            variant="ghost"
            className="account-section__action"
            disabled={submitting}
            onClick={onCancel}
          >
            {t("account.password.cancel")}
          </Button>
        ) : null}
      </div>
    </form>
  );
}
