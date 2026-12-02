// JM-ACCOUNT-MANAGEMENT-01 / JM-17 — Cognito-Passwort-Policy (clientseitig).
//
// Aus RegisterForm herausgelöst, damit auch die Passwortänderung dieselbe
// Prüfung nutzt (eine Quelle, kein Drift). Die Serverseite bleibt maßgeblich:
// Cognito validiert zusätzlich und antwortet mit InvalidPasswordException.

/** Min. 8 Zeichen, Groß-, Kleinbuchstaben und Zahlen. */
export function meetsPasswordPolicy(pw: string): boolean {
  return pw.length >= 8 && /[a-z]/.test(pw) && /[A-Z]/.test(pw) && /[0-9]/.test(pw);
}
