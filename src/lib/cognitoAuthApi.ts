/**
 * JOBMATCHER-RIS-COGNITO-INTEGRATION-04 — Cognito self-service API.
 *
 * Ruft die Cognito-User-Pool-Operationen SignUp, ConfirmSignUp,
 * ResendConfirmationCode, ChangePassword, ForgotPassword,
 * ConfirmForgotPassword, UpdateUserAttributes, VerifyUserAttribute und
 * ResendVerificationCode als dokumentierte Operationen
 * direkt über global fetch() auf (AWS-JSON-1.1-RPC, X-Amz-Target-Header).
 * Kein AWS-SDK, kein Amplify, keine neue Abhängigkeit, kein serverseitiger
 * Proxy, keine AWS-Credentials im Browser (AGENTS.md: "prefer global fetch").
 *
 * Sicherheitsregeln:
 * - Passwörter, Bestätigungscodes und Tokens werden NIE geloggt.
 * - Es fließen ausschließlich der public Client-ID und die Region.
 * - Fehler werden typisiert gemappt (Codes ohne sensible Inhalte).
 */

import { REGION, CLIENT_ID } from "./oidcConfig";

const COGNITO_ENDPOINT = `https://cognito-idp.${REGION}.amazonaws.com/`;

export type CognitoAuthErrorCode =
  | "user-exists"
  | "user-not-found"
  | "invalid-password"
  | "invalid-parameter"
  | "code-mismatch"
  | "code-expired"
  | "too-many-requests"
  | "limit-exceeded"
  | "not-authorized"
  | "network"
  | "config"
  | "unknown";

export class CognitoAuthError extends Error {
  code: CognitoAuthErrorCode;
  constructor(code: CognitoAuthErrorCode, message: string) {
    super(message);
    this.code = code;
  }
}

interface CognitoRpcException {
  code?: string;
  /** Cognito sendet den Fehlertyp überwiegend in `__type`. */
  __type?: string;
  message?: string;
}

function mapException(exc: CognitoRpcException, httpStatus: number): CognitoAuthError {
  // JM-ACCOUNT-MANAGEMENT-01: Rohe Cognito-Meldungen werden IMMER verworfen
  // (können Kontodaten enthalten) — nur der typisierte Code ist relevant.
  // Cognito liefert den Typ je nach Operation in `code` oder `__type`.
  switch (exc.code ?? exc.__type) {
    case "UsernameExistsException":
      return new CognitoAuthError("user-exists", "user exists");
    case "UserNotFoundException":
      return new CognitoAuthError("user-not-found", "user not found");
    case "InvalidPasswordException":
      return new CognitoAuthError("invalid-password", "password policy violated");
    case "CodeMismatchException":
      return new CognitoAuthError("code-mismatch", "code mismatch");
    case "ExpiredCodeException":
      return new CognitoAuthError("code-expired", "code expired");
    case "LimitExceededException":
      return new CognitoAuthError("limit-exceeded", "limit exceeded");
    case "TooManyRequestsException":
      return new CognitoAuthError("too-many-requests", "too many requests");
    case "NotAuthorizedException":
      return new CognitoAuthError("not-authorized", "not authorized");
    case "InvalidParameterException":
      return new CognitoAuthError("invalid-parameter", "invalid parameter");
    default:
      // Nie den rohen Cognito-Message-Text durchreichen (könnte Interna enthalten);
      // nur der HTTP-Status ist für die Oberfläche relevant.
      return httpStatus === 400
        ? new CognitoAuthError("invalid-parameter", "bad request")
        : new CognitoAuthError("unknown", "unexpected error");
  }
}

interface CognitoRpcOptions {
  /**
   * JM-ACCOUNT-MANAGEMENT-01 / JM-17: AccessToken-Operationen (ChangePassword)
   * kennen kein ClientId-Feld — ein zusätzliches Feld würde von Cognito mit
   * InvalidParameterException abgelehnt. Default bleibt ClientId (SignUp usw.).
   */
  clientId?: boolean;
}

async function cognitoRpc<T>(
  operation: string,
  payload: Record<string, unknown>,
  options: CognitoRpcOptions = {}
): Promise<T> {
  if (!CLIENT_ID || !REGION) {
    throw new CognitoAuthError("config", "Cognito configuration missing");
  }
  const clientIdField = options.clientId === false ? {} : { ClientId: CLIENT_ID };
  let response: Response;
  try {
    response = await fetch(COGNITO_ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/x-amz-json-1.1",
        "X-Amz-Target": `AWSCognitoIdentityProviderService.${operation}`,
      },
      body: JSON.stringify({ ...clientIdField, ...payload }),
    });
  } catch {
    throw new CognitoAuthError("network", "network request failed");
  }
  const text = await response.text();
  if (!response.ok) {
    let exc: CognitoRpcException = {};
    try {
      exc = JSON.parse(text) as CognitoRpcException;
    } catch {
      // nicht-JSON-Antwort: unbekannter Fehler ohne Inhaltsweitergabe
    }
    throw mapException(exc, response.status);
  }
  try {
    return JSON.parse(text) as T;
  } catch {
    throw new CognitoAuthError("unknown", "invalid response body");
  }
}

export interface SignUpResult {
  userSub: string;
  confirmed: boolean;
}

export async function cognitoSignUp(input: {
  email: string;
  password: string;
}): Promise<SignUpResult> {
  // EMAIL-ONLY-REGISTRATION-01: Die E-Mail-Adresse ist der Cognito-Username.
  // Es gibt kein separates Benutzername-Feld mehr. Cognito bekommt die E-Mail
  // sowohl als `Username` als auch als `email`-Attribut.
  const result = await cognitoRpc<{ UserSub?: string; UserConfirmed?: boolean }>("SignUp", {
    Username: input.email,
    Password: input.password,
    UserAttributes: [{ Name: "email", Value: input.email }],
  });
  // Passwort wird nach dem Call nirgends referenziert oder geloggt.
  return { userSub: result.UserSub || "", confirmed: Boolean(result.UserConfirmed) };
}

export async function cognitoConfirmSignUp(input: {
  username: string;
  code: string;
}): Promise<void> {
  await cognitoRpc("ConfirmSignUp", {
    Username: input.username,
    ConfirmationCode: input.code,
  });
}

export async function cognitoResendConfirmationCode(input: {
  username: string;
}): Promise<void> {
  await cognitoRpc("ResendConfirmationCode", { Username: input.username });
}

/**
 * JM-ACCOUNT-MANAGEMENT-01 / JM-17 — Passwort ändern (ChangePassword).
 *
 * Cognito verlangt das aktuelle Passwort (Identitätsprüfung) und validiert die
 * neue Version serverseitig gegen die Pool-Policy. Der AccessToken stammt aus
 * der bestehenden OIDC-Sitzung; Passwörter werden nirgends geloggt oder
 * gespeichert. Für extern verwaltete (federated) Konten lehnt Cognito die
 * Operation ab — die Oberfläche meldet das verständlich (siehe Formular).
 */
/**
 * JM-ACCOUNT-MANAGEMENT-01 / JM-18 — Passwort zurücksetzen, Schritt 1.
 *
 * Cognito sendet einen Bestätigungscode an die hinterlegte E-Mail-Adresse.
 * Ob ein Konto existiert, wird aus Sicherheitsgründen NICHT verraten: bei
 * unbekannten/unzulässigen Konten liefert Cognito InvalidParameterException
 * und die Oberfläche zeigt dieselbe neutrale Nachricht.
 */
export async function cognitoForgotPassword(input: { username: string }): Promise<void> {
  await cognitoRpc("ForgotPassword", { Username: input.username });
}

/**
 * JM-ACCOUNT-MANAGEMENT-01 / JM-18 — Passwort zurücksetzen, Schritt 2.
 * Bestätigungscode + neues Passwort; ClientId ist hier Pflicht.
 */
export async function cognitoConfirmForgotPassword(input: {
  username: string;
  code: string;
  password: string;
}): Promise<void> {
  await cognitoRpc("ConfirmForgotPassword", {
    Username: input.username,
    ConfirmationPassword: input.code,
    Password: input.password,
  });
}

/**
 * JM-ACCOUNT-MANAGEMENT-01 / JM-21 — neue E-Mail-Adresse anfordern.
 *
 * Setzt das `email`-Attribut der bestehenden Sitzung; Cognito sendet danach
 * einen Bestätigungscode an die neue Adresse. Erst nach `VerifyUserAttribute`
 * gilt die Adresse als bestätigt. AccessToken-Operation ohne ClientId.
 */
export async function cognitoUpdateEmail(input: {
  accessToken: string;
  email: string;
}): Promise<void> {
  await cognitoRpc(
    "UpdateUserAttributes",
    {
      AccessToken: input.accessToken,
      UserAttributes: [{ Name: "email", Value: input.email }],
    },
    { clientId: false }
  );
}

/** JM-ACCOUNT-MANAGEMENT-01 / JM-21 — Bestätigungscode für die neue Adresse. */
export async function cognitoVerifyEmail(input: {
  accessToken: string;
  code: string;
}): Promise<void> {
  await cognitoRpc(
    "VerifyUserAttribute",
    {
      AccessToken: input.accessToken,
      AttributeName: "email",
      Code: input.code,
    },
    { clientId: false }
  );
}

/** JM-ACCOUNT-MANAGEMENT-01 / JM-21 — Bestätigungscode erneut senden. */
export async function cognitoResendEmailCode(input: { accessToken: string }): Promise<void> {
  await cognitoRpc(
    "ResendVerificationCode",
    { AccessToken: input.accessToken, AttributeName: "email" },
    { clientId: false }
  );
}

export async function cognitoChangePassword(input: {
  accessToken: string;
  previousPassword: string;
  proposedPassword: string;
}): Promise<void> {
  await cognitoRpc(
    "ChangePassword",
    {
      AccessToken: input.accessToken,
      PreviousPassword: input.previousPassword,
      ProposedPassword: input.proposedPassword,
    },
    { clientId: false }
  );
}
