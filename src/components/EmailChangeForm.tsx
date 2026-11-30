import { useRef, useState } from "react";
import type { FormEvent } from "react";
import { useAuth } from "react-oidc-context";
import { useLang } from "../i18n";
import {
  CognitoAuthError,
  cognitoResendEmailCode,
  cognitoUpdateEmail,
  cognitoVerifyEmail,
} from "../lib/cognitoAuthApi";
import Button from "./ui/Button";

// JM-ACCOUNT-MANAGEMENT-01 / JM-21 — E-Mail-Adresse verwalten und verifizieren.
//
// Schritt 1: neue Adresse anfordern (UpdateUserAttributes, Cognito sendet einen
// Code). Schritt 2: Code bestätigen (VerifyUserAttribute), Code erneut senden.
// Der Bestätigungs-Status im Formular stammt aus den OIDC-Claims und wird
// erst nach der nächsten Anmeldung aktualisiert — das wird ehrlich
// kommuniziert statt ein sofortiges Umschalten zu behaupten.

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface Props {
  onCancel?: () => void;
}

function updateError(err: unknown, t: (key: string) => string): string {
  if (!(err instanceof CognitoAuthError)) return t("auth.errorUnknown");
  switch (err.code) {
    case "not-authorized":
      return t("account.email.errorSession");
    case "invalid-parameter":
      return t("account.email.errorNotChangeable");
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

function verifyError(err: unknown, t: (key: string) => string): string {
  if (!(err instanceof CognitoAuthError)) return t("auth.errorUnknown");
  switch (err.code) {
    case "code-mismatch":
      return t("auth.errorInvalidCode");
    case "code-expired":
      return t("auth.errorExpiredCode");
    case "not-authorized":
      return t("account.email.errorSession");
    case "invalid-parameter":
      return t("account.email.errorInvalid");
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

export default function EmailChangeForm({ onCancel }: Props) {
  const { t } = useLang();
  const auth = useAuth();
  const token = auth.user?.access_token ?? "";
  const profile = auth.user?.profile as Record<string, unknown> | undefined;
  const currentEmail = typeof profile?.email === "string" ? profile.email : "";
  const rawVerified = profile?.email_verified;
  const emailVerified = rawVerified === true || rawVerified === "true";

  const [step, setStep] = useState<1 | 2>(1);
  const [nextEmail, setNextEmail] = useState("");
  const [code, setCode] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({});
  const [done, setDone] = useState(false);
  // Synchroner Doppel-Submit-Schutz (State erst nach Render).
  const submittingRef = useRef(false);

  async function handleUpdate(event: FormEvent) {
    event.preventDefault();
    if (submittingRef.current) return;
    setError(null);
    setNotice(null);
    const errors: Record<string, string> = {};
    if (!nextEmail.trim()) errors.email = t("auth.errorEmailRequired");
    else if (!EMAIL_RE.test(nextEmail.trim())) errors.email = t("auth.errorEmailInvalid");
    else if (nextEmail.trim().toLowerCase() === currentEmail.toLowerCase()) {
      errors.email = t("account.email.errorSame");
    }
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;
    if (!token) {
      setError(t("account.email.errorSession"));
      return;
    }

    submittingRef.current = true;
    setSubmitting(true);
    try {
      await cognitoUpdateEmail({ accessToken: token, email: nextEmail.trim() });
      setNotice(t("account.email.sent"));
      setStep(2);
    } catch (err) {
      setError(updateError(err, t));
    } finally {
      setSubmitting(false);
      submittingRef.current = false;
    }
  }

  async function handleVerify(event: FormEvent) {
    event.preventDefault();
    if (submittingRef.current) return;
    setError(null);
    if (!code.trim()) {
      setFieldErrors({ code: t("auth.errorCodeRequired") });
      return;
    }
    if (!token) {
      setError(t("account.email.errorSession"));
      return;
    }
    setFieldErrors({});
    submittingRef.current = true;
    setSubmitting(true);
    try {
      await cognitoVerifyEmail({ accessToken: token, code: code.trim() });
      setCode("");
      setNotice(null);
      setDone(true);
    } catch (err) {
      setError(verifyError(err, t));
    } finally {
      setSubmitting(false);
      submittingRef.current = false;
    }
  }

  async function handleResend() {
    if (submittingRef.current) return;
    setError(null);
    setNotice(null);
    if (!token) {
      setError(t("account.email.errorSession"));
      return;
    }
    submittingRef.current = true;
    setSubmitting(true);
    try {
      await cognitoResendEmailCode({ accessToken: token });
      setNotice(t("account.email.resent"));
    } catch (err) {
      setError(verifyError(err, t));
    } finally {
      setSubmitting(false);
      submittingRef.current = false;
    }
  }

  if (done) {
    return (
      <div className="account-form" id="account-email-change">
        <h3>{t("account.email.title")}</h3>
        <p className="account-form__success" role="status">
          {t("account.email.success")}
        </p>
        <p className="field-hint">{t("account.email.successHint")}</p>
        <div className="account-section__actions">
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
      <form className="account-form" id="account-email-change" onSubmit={handleUpdate} noValidate>
        <h3>{t("account.email.title")}</h3>
        <p className="field-hint">
          {t("account.email.current")}: <strong>{currentEmail || "-"}</strong> ·{" "}
          {emailVerified ? t("account.email.verified") : t("account.email.unverified")}
        </p>
        <p className="field-hint">{t("account.email.intro")}</p>
        {error && (
          <p className="alert alert-error" role="alert">
            {error}
          </p>
        )}
        <label className="field">
          <span>{t("account.email.new")}</span>
          <input
            type="email"
            autoComplete="email"
            value={nextEmail}
            disabled={submitting}
            onChange={(event) => setNextEmail(event.target.value)}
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
            {submitting ? t("account.email.requestBusy") : t("account.email.request")}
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
    <form className="account-form" id="account-email-change" onSubmit={handleVerify} noValidate>
      <h3>{t("account.email.step2Title")}</h3>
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
      <div className="account-section__actions">
        <Button
          type="submit"
          className="account-section__action"
          disabled={submitting}
          aria-busy={submitting || undefined}
        >
          {submitting ? t("account.email.verifyBusy") : t("account.email.verify")}
        </Button>
        <Button
          type="button"
          variant="ghost"
          className="account-section__action"
          disabled={submitting}
          onClick={() => void handleResend()}
        >
          {t("account.email.resend")}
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
          {t("account.email.back")}
        </Button>
      </div>
    </form>
  );
}
