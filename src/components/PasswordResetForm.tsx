import { useRef, useState } from "react";
import type { FormEvent } from "react";
import { useAuth } from "react-oidc-context";
import { useLang } from "../i18n";
import { signIn } from "../lib/authFlow";
import {
  CognitoAuthError,
  cognitoConfirmForgotPassword,
  cognitoForgotPassword,
} from "../lib/cognitoAuthApi";
import { meetsPasswordPolicy } from "../lib/passwordPolicy";
import Button from "./ui/Button";

// JM-ACCOUNT-MANAGEMENT-01 / JM-18 — Passwort zurücksetzen.
//
// Schritt 1: E-Mail-Adresse → Cognito ForgotPassword (Code an die
// hinterlegte Adresse). Schritt 2: Code + neues Passwort →
// ConfirmForgotPassword. Aus Sicherheitsgründen wird nie verraten, ob ein
// Konto existiert: beide Seiten zeigen dieselbe neutrale Nachricht.
// Die Funktion benötigt keine Anmeldung und ersetzt keine bestehenden
// Cognito-Einstellungen — es wird nur der vorhandene Selbstservice genutzt.

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface Props {
  onCancel?: () => void;
}

function requestError(err: unknown, t: (key: string) => string): string | null {
  if (!(err instanceof CognitoAuthError)) return t("auth.errorUnknown");
  switch (err.code) {
    case "invalid-parameter":
    case "user-not-found":
      // Neutral: kein Konto-Enumeration-Risiko.
      return null;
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

function confirmError(err: unknown, t: (key: string) => string): string {
  if (!(err instanceof CognitoAuthError)) return t("auth.errorUnknown");
  switch (err.code) {
    case "code-mismatch":
      return t("auth.errorInvalidCode");
    case "code-expired":
      return t("auth.errorExpiredCode");
    case "invalid-password":
      return t("auth.errorPasswordPolicy");
    case "invalid-parameter":
    case "user-not-found":
      return t("account.reset.errorInvalid");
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

export default function PasswordResetForm({ onCancel }: Props) {
  const { t } = useLang();
  const auth = useAuth();
  const profileEmail =
    typeof auth.user?.profile?.email === "string" ? auth.user.profile.email : "";
  const [step, setStep] = useState<1 | 2>(1);
  const [email, setEmail] = useState(profileEmail);
  const [code, setCode] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [done, setDone] = useState(false);
  // Synchroner Doppel-Submit-Schutz (State erst nach Render).
  const submittingRef = useRef(false);

  async function handleRequest(event: FormEvent) {
    event.preventDefault();
    if (submittingRef.current) return;
    setError(null);
    setNotice(null);
    const errors: Record<string, string> = {};
    if (!email.trim()) errors.email = t("auth.errorEmailRequired");
    else if (!EMAIL_RE.test(email.trim())) errors.email = t("auth.errorEmailInvalid");
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    submittingRef.current = true;
    setSubmitting(true);
    try {
      await cognitoForgotPassword({ username: email.trim() });
      // Erfolg zeigt ausschließlich die neutrale Nachricht — unabhängig vom
      // Serverergebnis, damit keine Kontenliste erraten werden kann.
      setNotice(t("account.reset.sent"));
      setStep(2);
    } catch (err) {
      const message = requestError(err, t);
      if (message === null) {
        setNotice(t("account.reset.sent"));
        setStep(2);
      } else {
        setError(message);
      }
    } finally {
      setSubmitting(false);
      submittingRef.current = false;
    }
  }

  async function handleConfirm(event: FormEvent) {
    event.preventDefault();
    if (submittingRef.current) return;
    setError(null);
    const errors: Record<string, string> = {};
    if (!code.trim()) errors.code = t("auth.errorCodeRequired");
    if (!password) errors.password = t("auth.errorPasswordRequired");
    else if (!meetsPasswordPolicy(password)) errors.password = t("auth.errorPasswordPolicy");
    if (confirm !== password) errors.confirm = t("auth.errorPasswordMismatch");
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    submittingRef.current = true;
    setSubmitting(true);
    try {
      await cognitoConfirmForgotPassword({
        username: email.trim(),
        code: code.trim(),
        password,
      });
      setCode("");
      setPassword("");
      setConfirm("");
      setFieldErrors({});
      setNotice(null);
      setDone(true);
    } catch (err) {
      setError(confirmError(err, t));
    } finally {
      setSubmitting(false);
      submittingRef.current = false;
    }
  }

  if (done) {
    return (
      <div className="account-form" id="account-password-reset">
        <h3>{t("account.reset.title")}</h3>
        <p className="account-form__success" role="status">
          {t("account.reset.success")}
        </p>
        <div className="account-section__actions">
          <Button
            className="account-section__action"
            onClick={() => void signIn(auth)}
          >
            {t("account.reset.signIn")}
          </Button>
          {onCancel ? (
            <Button variant="ghost" className="account-section__action" onClick={onCancel}>
              {t("account.password.cancel")}
            </Button>
          ) : null}
        </div>
      </div>
    );
  }

  if (step === 1) {
    return (
      <form className="account-form" id="account-password-reset" onSubmit={handleRequest} noValidate>
        <h3>{t("account.reset.title")}</h3>
        <p className="field-hint">{t("account.reset.intro")}</p>
        {error && (
          <p className="alert alert-error" role="alert">
            {error}
          </p>
        )}
        <label className="field">
          <span>{t("account.info.email")}</span>
          <input
            type="email"
            autoComplete="email"
            value={email}
            disabled={submitting}
            onChange={(event) => setEmail(event.target.value)}
          />
        </label>
        {fieldErrors.email && (
          <span className="field-error" role="alert">
            {fieldErrors.email}
          </span>
        )}
        <div className="account-section__actions">
          <Button
            type="submit"
            className="account-section__action"
            disabled={submitting}
            aria-busy={submitting || undefined}
          >
            {submitting ? t("account.reset.requestBusy") : t("account.reset.request")}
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

  return (
    <form className="account-form" id="account-password-reset" onSubmit={handleConfirm} noValidate>
      <h3>{t("account.reset.step2Title")}</h3>
      {notice && (
        <p className="account-form__notice" role="status">
          {notice}
        </p>
      )}
      {error && (
        <p className="alert alert-error" role="alert">
          {error}
        </p>
      )}
      <p className="field-hint">{t("account.reset.sentHint")}</p>
      <label className="field">
        <span>{t("account.reset.code")}</span>
        <input
          type="text"
          inputMode="numeric"
          autoComplete="one-time-code"
          value={code}
          disabled={submitting}
          onChange={(event) => setCode(event.target.value)}
        />
      </label>
      {fieldErrors.code && (
        <span className="field-error" role="alert">
          {fieldErrors.code}
        </span>
      )}
      <label className="field">
        <span>{t("account.password.next")}</span>
        <input
          type="password"
          autoComplete="new-password"
          value={password}
          disabled={submitting}
          onChange={(event) => setPassword(event.target.value)}
        />
      </label>
      {fieldErrors.password && (
        <span className="field-error" role="alert">
          {fieldErrors.password}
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
          {submitting ? t("account.reset.busy") : t("account.reset.submit")}
        </Button>
        <Button
          type="button"
          variant="ghost"
          className="account-section__action"
          disabled={submitting}
          onClick={() => {
            setStep(1);
            setError(null);
            setNotice(null);
          }}
        >
          {t("account.reset.back")}
        </Button>
      </div>
    </form>
  );
}
