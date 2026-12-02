// JM-ACCOUNT-MANAGEMENT-01 / JM-17 — Tests der Cognito-Passwortänderung.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import {
  CognitoAuthError,
  cognitoChangePassword,
  cognitoConfirmForgotPassword,
  cognitoForgotPassword,
  cognitoResendEmailCode,
  cognitoSignUp,
  cognitoUpdateEmail,
  cognitoVerifyEmail,
} from "./cognitoAuthApi";

const fetchMock = vi.fn();

function okResponse(body = "{}"): Response {
  return { ok: true, status: 200, text: async () => body } as unknown as Response;
}

function errorResponse(status: number, body: unknown): Response {
  return {
    ok: false,
    status,
    text: async () => JSON.stringify(body),
  } as unknown as Response;
}

const changeInput = {
  accessToken: "access-token-value",
  previousPassword: "Current123",
  proposedPassword: "Proposed456",
};

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("cognitoChangePassword (JM-17)", () => {
  it("sendet ChangePassword als AccessToken-Operation ohne ClientId", async () => {
    fetchMock.mockResolvedValue(okResponse());
    await cognitoChangePassword(changeInput);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(String(url)).toContain("cognito-idp.");
    expect(String(url)).not.toContain("Proposed456"); // Passwort nie in der URL
    const headers = init.headers as Record<string, string>;
    expect(headers["X-Amz-Target"]).toBe("AWSCognitoIdentityProviderService.ChangePassword");
    expect(headers["Content-Type"]).toBe("application/x-amz-json-1.1");

    const body = JSON.parse(String(init.body)) as Record<string, unknown>;
    expect(body).toEqual({
      AccessToken: "access-token-value",
      PreviousPassword: "Current123",
      ProposedPassword: "Proposed456",
    });
    // AccessToken-Operationen kennen kein ClientId-Feld.
    expect(body).not.toHaveProperty("ClientId");
  });

  it("mappt Cognito-Ablehnungen auf typisierte Codes", async () => {
    fetchMock.mockResolvedValue(
      errorResponse(400, { __type: "InvalidPasswordException", message: "policy" })
    );
    await expect(cognitoChangePassword(changeInput)).rejects.toMatchObject({
      code: "invalid-password",
    });

    fetchMock.mockResolvedValue(
      errorResponse(400, { __type: "NotAuthorizedException", message: "nope" })
    );
    await expect(cognitoChangePassword(changeInput)).rejects.toMatchObject({
      code: "not-authorized",
    });

    fetchMock.mockResolvedValue(
      errorResponse(400, { __type: "InvalidParameterException", message: "federated" })
    );
    await expect(cognitoChangePassword(changeInput)).rejects.toMatchObject({
      code: "invalid-parameter",
    });

    // Cognito-Meldungen werden nicht durchgereicht (nur der typisierte Code).
    fetchMock.mockResolvedValue(
      errorResponse(400, { __type: "NotAuthorizedException", message: "internal detail" })
    );
    const caught = await cognitoChangePassword(changeInput).then(
      () => null,
      (err: unknown) => err as CognitoAuthError
    );
    expect(caught).toBeInstanceOf(CognitoAuthError);
    expect(caught?.message).not.toContain("internal detail");
  });

  it("mappt Netzwerkfehler", async () => {
    fetchMock.mockRejectedValue(new TypeError("network down"));
    await expect(cognitoChangePassword(changeInput)).rejects.toMatchObject({ code: "network" });
  });

  it("SignUp sendet weiterhin die ClientId (Regression der RPC-Option)", async () => {
    fetchMock.mockResolvedValue(okResponse(JSON.stringify({ UserSub: "sub-1" })));
    await cognitoSignUp({ email: "neu@example.invalid", password: "Abcdef12" });
    const body = JSON.parse(String((fetchMock.mock.calls[0][1] as RequestInit).body)) as Record<
      string,
      unknown
    >;
    expect(body.ClientId).toBeTruthy();
    expect(body.Username).toBe("neu@example.invalid");
  });
});

describe("cognitoForgotPassword / cognitoConfirmForgotPassword (JM-18)", () => {
  it("ForgotPassword sendet Username und ClientId, nie in der URL", async () => {
    fetchMock.mockResolvedValue(okResponse());
    await cognitoForgotPassword({ username: "nutzer@example.invalid" });

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect((init.headers as Record<string, string>)["X-Amz-Target"]).toBe(
      "AWSCognitoIdentityProviderService.ForgotPassword"
    );
    expect(String(url)).not.toContain("nutzer@example.invalid");
    expect(JSON.parse(String(init.body))).toEqual({
      ClientId: expect.any(String),
      Username: "nutzer@example.invalid",
    });
  });

  it("ConfirmForgotPassword sendet Code und neues Passwort mit ClientId", async () => {
    fetchMock.mockResolvedValue(okResponse());
    await cognitoConfirmForgotPassword({
      username: "nutzer@example.invalid",
      code: "123456",
      password: "Abcdef12",
    });

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect((init.headers as Record<string, string>)["X-Amz-Target"]).toBe(
      "AWSCognitoIdentityProviderService.ConfirmForgotPassword"
    );
    expect(String(url)).not.toContain("Abcdef12");
    expect(JSON.parse(String(init.body))).toEqual({
      ClientId: expect.any(String),
      Username: "nutzer@example.invalid",
      ConfirmationPassword: "123456",
      Password: "Abcdef12",
    });
  });

  it("mappt unbekannte Konten und ungültige Codes auf typisierte Codes", async () => {
    fetchMock.mockResolvedValue(
      errorResponse(400, { __type: "UserNotFoundException", message: "x" })
    );
    await expect(cognitoForgotPassword({ username: "a@b.de" })).rejects.toMatchObject({
      code: "user-not-found",
    });

    fetchMock.mockResolvedValue(
      errorResponse(400, { __type: "CodeMismatchException", message: "y" })
    );
    await expect(
      cognitoConfirmForgotPassword({ username: "a@b.de", code: "1", password: "Abcdef12" })
    ).rejects.toMatchObject({ code: "code-mismatch" });
  });

  it("gibt rohe Cognito-Meldungen nie weiter", async () => {
    fetchMock.mockResolvedValue(
      errorResponse(400, { __type: "UserNotFoundException", message: "secret-detail" })
    );
    const caught = await cognitoForgotPassword({ username: "a@b.de" }).then(
      () => null,
      (err: unknown) => err as CognitoAuthError
    );
    expect(caught?.message).not.toContain("secret-detail");
  });
});

describe("E-Mail-Verwaltung (JM-21)", () => {
  it("UpdateUserAttributes sendet das neue Attribut ohne ClientId", async () => {
    fetchMock.mockResolvedValue(okResponse());
    await cognitoUpdateEmail({ accessToken: "tok", email: "neu@example.invalid" });

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect((init.headers as Record<string, string>)["X-Amz-Target"]).toBe(
      "AWSCognitoIdentityProviderService.UpdateUserAttributes"
    );
    expect(String(url)).not.toContain("neu@example.invalid");
    expect(JSON.parse(String(init.body))).toEqual({
      AccessToken: "tok",
      UserAttributes: [{ Name: "email", Value: "neu@example.invalid" }],
    });
  });

  it("VerifyUserAttribute und ResendVerificationCode senden AccessToken ohne ClientId", async () => {
    fetchMock.mockResolvedValue(okResponse());
    await cognitoVerifyEmail({ accessToken: "tok", code: "123456" });
    expect(JSON.parse(String((fetchMock.mock.calls[0][1] as RequestInit).body))).toEqual({
      AccessToken: "tok",
      AttributeName: "email",
      Code: "123456",
    });

    fetchMock.mockResolvedValue(okResponse());
    await cognitoResendEmailCode({ accessToken: "tok" });
    expect(JSON.parse(String((fetchMock.mock.calls[1][1] as RequestInit).body))).toEqual({
      AccessToken: "tok",
      AttributeName: "email",
    });
  });

  it("mappt Ablehnungen der E-Mail-Operationen", async () => {
    fetchMock.mockResolvedValue(
      errorResponse(400, { __type: "InvalidParameterException", message: "x" })
    );
    await expect(cognitoUpdateEmail({ accessToken: "tok", email: "a@b.de" })).rejects.toMatchObject(
      { code: "invalid-parameter" }
    );

    fetchMock.mockResolvedValue(
      errorResponse(401, { __type: "NotAuthorizedException", message: "expired" })
    );
    await expect(cognitoVerifyEmail({ accessToken: "tok", code: "1" })).rejects.toMatchObject({
      code: "not-authorized",
    });
  });
});
