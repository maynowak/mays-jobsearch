// JM-ACCOUNT-MANAGEMENT-01 / JM-18 — Tests des Passwort-Reset-Dialogs.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { LangProvider } from "../i18n";
import PasswordResetForm from "./PasswordResetForm";
import {
  CognitoAuthError,
  cognitoConfirmForgotPassword,
  cognitoForgotPassword,
} from "../lib/cognitoAuthApi";
import { signIn } from "../lib/authFlow";

const authState = vi.hoisted(() => ({ email: "alt@example.invalid" }));

vi.mock("react-oidc-context", () => ({
  useAuth: () => ({
    user: authState.email ? { profile: { email: authState.email } } : undefined,
    signinRedirect: vi.fn(),
  }),
}));

vi.mock("../lib/cognitoAuthApi", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../lib/cognitoAuthApi")>();
  return {
    ...actual,
    cognitoForgotPassword: vi.fn(),
    cognitoConfirmForgotPassword: vi.fn(),
  };
});

vi.mock("../lib/authFlow", () => ({
  signIn: vi.fn(async () => undefined),
}));

function renderForm(onCancel?: () => void) {
  localStorage.setItem("mj-lang", "de");
  return render(
    <LangProvider>
      <PasswordResetForm onCancel={onCancel} />
    </LangProvider>
  );
}

beforeEach(() => {
  localStorage.setItem("mj-lang", "de");
  authState.email = "alt@example.invalid";
  vi.mocked(cognitoForgotPassword).mockReset();
  vi.mocked(cognitoForgotPassword).mockResolvedValue(undefined);
  vi.mocked(cognitoConfirmForgotPassword).mockReset();
  vi.mocked(cognitoConfirmForgotPassword).mockResolvedValue(undefined);
  vi.mocked(signIn).mockClear();
});

afterEach(() => {
  cleanup();
  localStorage.removeItem("mj-lang");
});

describe("PasswordResetForm (JM-18)", () => {
  it("fordert den Code für die vorhandene Konto-E-Mail an", async () => {
    renderForm();
    expect(screen.getByRole("heading", { name: "Passwort zurücksetzen", level: 3 })).toBeInTheDocument();
    expect(screen.getByText(/Wir senden einen Bestätigungscode/)).toBeInTheDocument();
    // E-Mail aus den vorhandenen Claims vorausgefüllt.
    expect(screen.getByLabelText("E-Mail-Adresse")).toHaveValue("alt@example.invalid");

    fireEvent.click(screen.getByRole("button", { name: "Code anfordern" }));
    expect(await screen.findByRole("status")).toHaveTextContent(
      "Wenn ein Konto mit dieser E-Mail-Adresse existiert, wurde ein Bestätigungscode an die Adresse gesendet."
    );
    expect(cognitoForgotPassword).toHaveBeenCalledTimes(1);
    expect(cognitoForgotPassword).toHaveBeenCalledWith({ username: "alt@example.invalid" });
    expect(
      screen.getByRole("heading", { name: "Code und neues Passwort", level: 3 })
    ).toBeInTheDocument();
  });

  it("validiert die E-Mail-Adresse vor dem Versand", () => {
    renderForm();
    fireEvent.change(screen.getByLabelText("E-Mail-Adresse"), {
      target: { value: "keine-adresse" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Code anfordern" }));
    expect(screen.getByText("Bitte gib eine gültige E-Mail-Adresse ein.")).toBeInTheDocument();
    expect(cognitoForgotPassword).not.toHaveBeenCalled();
  });

  it("behauptet keinem unbekannten Konto gegenüber, dass es existiert", async () => {
    vi.mocked(cognitoForgotPassword).mockRejectedValue(
      new CognitoAuthError("invalid-parameter", "federated or unknown")
    );
    renderForm();
    fireEvent.click(screen.getByRole("button", { name: "Code anfordern" }));
    // Neutrale Nachricht + Weiter zu Schritt 2, ohne Kontenliste.
    expect(await screen.findByRole("status")).toHaveTextContent(
      "Wenn ein Konto mit dieser E-Mail-Adresse existiert, wurde ein Bestätigungscode an die Adresse gesendet."
    );
    expect(screen.queryByRole("alert")).toBeNull();
    expect(
      screen.getByRole("heading", { name: "Code und neues Passwort", level: 3 })
    ).toBeInTheDocument();
  });

  it("zeigt bei zu vielen Versuchen einen klaren Fehler und bleibt in Schritt 1", async () => {
    vi.mocked(cognitoForgotPassword).mockRejectedValue(
      new CognitoAuthError("too-many-requests", "x")
    );
    renderForm();
    fireEvent.click(screen.getByRole("button", { name: "Code anfordern" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Zu viele Versuche. Bitte warte einen Moment und versuche es erneut."
    );
    expect(screen.queryByRole("heading", { name: "Code und neues Passwort", level: 3 })).toBeNull();
  });

  it("validiert Code, Passwort-Policy und Bestätigung in Schritt 2", async () => {
    renderForm();
    fireEvent.click(screen.getByRole("button", { name: "Code anfordern" }));
    await screen.findByRole("heading", { name: "Code und neues Passwort", level: 3 });

    fireEvent.click(screen.getByRole("button", { name: "Passwort zurücksetzen" }));
    expect(screen.getByText("Bitte gib den Bestätigungscode ein.")).toBeInTheDocument();
    expect(screen.getByText("Bitte gib ein Passwort ein.")).toBeInTheDocument();
    expect(cognitoConfirmForgotPassword).not.toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText("Bestätigungscode"), { target: { value: "123456" } });
    fireEvent.change(screen.getByLabelText("Neues Passwort"), { target: { value: "weak" } });
    fireEvent.change(screen.getByLabelText("Neues Passwort bestätigen"), {
      target: { value: "weak" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Passwort zurücksetzen" }));
    expect(screen.getByText(/Das Passwort muss mindestens 8 Zeichen lang sein/)).toBeInTheDocument();
    expect(cognitoConfirmForgotPassword).not.toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText("Neues Passwort"), {
      target: { value: "Proposed456" },
    });
    fireEvent.change(screen.getByLabelText("Neues Passwort bestätigen"), {
      target: { value: "Proposed457" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Passwort zurücksetzen" }));
    expect(screen.getByText("Die Passwörter stimmen nicht überein.")).toBeInTheDocument();
    expect(cognitoConfirmForgotPassword).not.toHaveBeenCalled();
  });

  it("setzt das Passwort zurück und führt zur Anmeldung", async () => {
    renderForm();
    fireEvent.click(screen.getByRole("button", { name: "Code anfordern" }));
    await screen.findByRole("heading", { name: "Code und neues Passwort", level: 3 });

    fireEvent.change(screen.getByLabelText("Bestätigungscode"), { target: { value: "123456" } });
    fireEvent.change(screen.getByLabelText("Neues Passwort"), {
      target: { value: "Proposed456" },
    });
    fireEvent.change(screen.getByLabelText("Neues Passwort bestätigen"), {
      target: { value: "Proposed456" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Passwort zurücksetzen" }));

    expect(
      await screen.findByText(
        "Das Passwort wurde zurückgesetzt. Du kannst dich jetzt mit dem neuen Passwort anmelden."
      )
    ).toBeInTheDocument();
    expect(cognitoConfirmForgotPassword).toHaveBeenCalledWith({
      username: "alt@example.invalid",
      code: "123456",
      password: "Proposed456",
    });

    fireEvent.click(screen.getByRole("button", { name: "Zur Anmeldung" }));
    expect(signIn).toHaveBeenCalledTimes(1);
  });

  it("erklärt einen ungültigen Bestätigungscode", async () => {
    vi.mocked(cognitoConfirmForgotPassword).mockRejectedValue(
      new CognitoAuthError("code-mismatch", "x")
    );
    renderForm();
    fireEvent.click(screen.getByRole("button", { name: "Code anfordern" }));
    await screen.findByRole("heading", { name: "Code und neues Passwort", level: 3 });
    fireEvent.change(screen.getByLabelText("Bestätigungscode"), { target: { value: "000000" } });
    fireEvent.change(screen.getByLabelText("Neues Passwort"), {
      target: { value: "Proposed456" },
    });
    fireEvent.change(screen.getByLabelText("Neues Passwort bestätigen"), {
      target: { value: "Proposed456" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Passwort zurücksetzen" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Der Bestätigungscode ist ungültig. Bitte prüfe ihn und versuche es erneut."
    );
    expect(
      screen.queryByText(/Das Passwort wurde zurückgesetzt/)
    ).toBeNull();
  });

  it("sendet trotz Doppelklick nur eine Anfrage und zeigt einen Ladezustand", async () => {
    vi.mocked(cognitoForgotPassword).mockReturnValue(new Promise(() => undefined));
    renderForm();
    const submit = screen.getByRole("button", { name: "Code anfordern" });
    fireEvent.click(submit);
    fireEvent.click(submit);
    expect(cognitoForgotPassword).toHaveBeenCalledTimes(1);
    expect(await screen.findByRole("button", { name: "Code wird angefordert …" })).toBeDisabled();
  });

  it("erlaubt den Rückweg zu Schritt 1 und liefert englische Labels", async () => {
    localStorage.setItem("mj-lang", "en");
    render(
      <LangProvider>
        <PasswordResetForm />
      </LangProvider>
    );
    expect(screen.getByText("Request code")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Request code" }));
    await screen.findByRole("heading", { name: "Code and new password", level: 3 });
    fireEvent.click(screen.getByRole("button", { name: "Back" }));
    expect(
      screen.getByRole("heading", { name: "Reset password", level: 3 })
    ).toBeInTheDocument();
  });
});
