// JM-ACCOUNT-MANAGEMENT-01 / JM-21 — Tests der E-Mail-Verwaltung.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { LangProvider } from "../i18n";
import EmailChangeForm from "./EmailChangeForm";
import {
  CognitoAuthError,
  cognitoResendEmailCode,
  cognitoUpdateEmail,
  cognitoVerifyEmail,
} from "../lib/cognitoAuthApi";

const authState = vi.hoisted(() => ({
  token: "test-token",
  email: "alt@example.invalid",
  emailVerified: true as boolean | string,
}));

vi.mock("react-oidc-context", () => ({
  useAuth: () => ({
    user: authState.token
      ? { access_token: authState.token, profile: { email: authState.email, email_verified: authState.emailVerified } }
      : undefined,
  }),
}));

vi.mock("../lib/cognitoAuthApi", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../lib/cognitoAuthApi")>();
  return {
    ...actual,
    cognitoUpdateEmail: vi.fn(),
    cognitoVerifyEmail: vi.fn(),
    cognitoResendEmailCode: vi.fn(),
  };
});

function renderForm(onCancel?: () => void) {
  localStorage.setItem("mj-lang", "de");
  return render(
    <LangProvider>
      <EmailChangeForm onCancel={onCancel} />
    </LangProvider>
  );
}

async function goToStep2() {
  fireEvent.change(screen.getByLabelText("Neue E-Mail-Adresse"), {
    target: { value: "neu@example.invalid" },
  });
  fireEvent.click(screen.getByRole("button", { name: "Bestätigungscode senden" }));
  await screen.findByRole("heading", { name: "E-Mail-Adresse bestätigen", level: 3 });
}

beforeEach(() => {
  localStorage.setItem("mj-lang", "de");
  authState.token = "test-token";
  authState.email = "alt@example.invalid";
  authState.emailVerified = true;
  vi.mocked(cognitoUpdateEmail).mockReset();
  vi.mocked(cognitoUpdateEmail).mockResolvedValue(undefined);
  vi.mocked(cognitoVerifyEmail).mockReset();
  vi.mocked(cognitoVerifyEmail).mockResolvedValue(undefined);
  vi.mocked(cognitoResendEmailCode).mockReset();
  vi.mocked(cognitoResendEmailCode).mockResolvedValue(undefined);
});

afterEach(() => {
  cleanup();
  localStorage.removeItem("mj-lang");
});

describe("EmailChangeForm (JM-21)", () => {
  it("zeigt die aktuelle Adresse mit Verifizierungsstatus aus den Claims", () => {
    renderForm();
    expect(screen.getByRole("heading", { name: "E-Mail-Adresse verwalten", level: 3 })).toBeInTheDocument();
    expect(screen.getByText(/alt@example\.invalid/)).toBeInTheDocument();
    expect(screen.getByText(/Bestätigt/)).toBeInTheDocument();
    expect(screen.getByText(/erst nach Eingabe des Bestätigungscodes wirksam/)).toBeInTheDocument();

    cleanup();
    authState.emailVerified = false;
    renderForm();
    expect(screen.getByText(/Nicht bestätigt/)).toBeInTheDocument();
  });

  it("validiert die neue Adresse vor dem Versand", () => {
    renderForm();
    fireEvent.change(screen.getByLabelText("Neue E-Mail-Adresse"), {
      target: { value: "keine-adresse" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Bestätigungscode senden" }));
    expect(screen.getByText("Bitte gib eine gültige E-Mail-Adresse ein.")).toBeInTheDocument();
    expect(cognitoUpdateEmail).not.toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText("Neue E-Mail-Adresse"), {
      target: { value: "ALT@example.invalid" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Bestätigungscode senden" }));
    expect(
      screen.getByText("Die neue E-Mail-Adresse ist identisch mit der aktuellen.")
    ).toBeInTheDocument();
    expect(cognitoUpdateEmail).not.toHaveBeenCalled();
  });

  it("sendet den Code an die neue Adresse und öffnet den Bestätigungsschritt", async () => {
    renderForm();
    await goToStep2();
    expect(cognitoUpdateEmail).toHaveBeenCalledTimes(1);
    expect(cognitoUpdateEmail).toHaveBeenCalledWith({
      accessToken: "test-token",
      email: "neu@example.invalid",
    });
    expect(screen.getByRole("status")).toHaveTextContent(
      "Wir haben einen Bestätigungscode an die neue Adresse gesendet."
    );
  });

  it("erklärt eine nicht änderbare Adresse ohne Technikfehler", async () => {
    vi.mocked(cognitoUpdateEmail).mockRejectedValue(
      new CognitoAuthError("invalid-parameter", "username attribute")
    );
    renderForm();
    fireEvent.change(screen.getByLabelText("Neue E-Mail-Adresse"), {
      target: { value: "neu@example.invalid" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Bestätigungscode senden" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Die E-Mail-Adresse kann für dieses Konto nicht geändert werden."
    );
    expect(screen.queryByRole("status")).toBeNull();
  });

  it("verlangt bei abgelaufener Sitzung eine erneute Anmeldung", async () => {
    authState.token = "";
    renderForm();
    fireEvent.change(screen.getByLabelText("Neue E-Mail-Adresse"), {
      target: { value: "neu@example.invalid" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Bestätigungscode senden" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Für die E-Mail-Änderung ist eine aktuelle Anmeldung erforderlich."
    );
    expect(cognitoUpdateEmail).not.toHaveBeenCalled();
  });

  it("bestätigt die Adresse mit Code und zeigt den Erfolg", async () => {
    renderForm();
    await goToStep2();

    fireEvent.click(screen.getByRole("button", { name: "Adresse bestätigen" }));
    expect(screen.getByText("Bitte gib den Bestätigungscode ein.")).toBeInTheDocument();
    expect(cognitoVerifyEmail).not.toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText("Bestätigungscode"), { target: { value: "123456" } });
    fireEvent.click(screen.getByRole("button", { name: "Adresse bestätigen" }));

    expect(
      await screen.findByText("Deine E-Mail-Adresse wurde bestätigt.")
    ).toBeInTheDocument();
    expect(cognitoVerifyEmail).toHaveBeenCalledWith({
      accessToken: "test-token",
      code: "123456",
    });
    expect(screen.getByText(/nächsten Anmeldung/)).toBeInTheDocument();
  });

  it("erklärt einen ungültigen Bestätigungscode", async () => {
    vi.mocked(cognitoVerifyEmail).mockRejectedValue(new CognitoAuthError("code-mismatch", "x"));
    renderForm();
    await goToStep2();
    fireEvent.change(screen.getByLabelText("Bestätigungscode"), { target: { value: "000000" } });
    fireEvent.click(screen.getByRole("button", { name: "Adresse bestätigen" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Der Bestätigungscode ist ungültig. Bitte prüfe ihn und versuche es erneut."
    );
    expect(screen.queryByText(/wurde bestätigt/)).toBeNull();
  });

  it("sendet den Bestätigungscode erneut", async () => {
    renderForm();
    await goToStep2();
    fireEvent.click(screen.getByRole("button", { name: "Code erneut senden" }));
    expect(await screen.findByRole("status")).toHaveTextContent(
      "Ein neuer Bestätigungscode wurde gesendet."
    );
    expect(cognitoResendEmailCode).toHaveBeenCalledWith({ accessToken: "test-token" });
  });

  it("sendet trotz Doppelklick nur eine Anfrage", async () => {
    vi.mocked(cognitoUpdateEmail).mockReturnValue(new Promise(() => undefined));
    renderForm();
    fireEvent.change(screen.getByLabelText("Neue E-Mail-Adresse"), {
      target: { value: "neu@example.invalid" },
    });
    const submit = screen.getByRole("button", { name: "Bestätigungscode senden" });
    fireEvent.click(submit);
    fireEvent.click(submit);
    expect(cognitoUpdateEmail).toHaveBeenCalledTimes(1);
    expect(await screen.findByRole("button", { name: "Code wird gesendet …" })).toBeDisabled();
  });

  it("liefert die englischen Labels", () => {
    localStorage.setItem("mj-lang", "en");
    render(
      <LangProvider>
        <EmailChangeForm />
      </LangProvider>
    );
    expect(screen.getByRole("heading", { name: "Manage email address", level: 3 })).toBeInTheDocument();
    expect(screen.getByText("New email address")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Send confirmation code" })).toBeInTheDocument();
  });
});
