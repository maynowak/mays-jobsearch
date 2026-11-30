// JM-ACCOUNT-MANAGEMENT-01 / JM-17 — Tests des Passwortänderungsformulars.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { LangProvider } from "../i18n";
import PasswordChangeForm from "./PasswordChangeForm";
import { CognitoAuthError, cognitoChangePassword } from "../lib/cognitoAuthApi";

const authState = vi.hoisted(() => ({ token: "test-token" }));

vi.mock("react-oidc-context", () => ({
  useAuth: () => ({
    user: authState.token ? { access_token: authState.token } : undefined,
  }),
}));

vi.mock("../lib/cognitoAuthApi", async (importOriginal) => {
  const actual = await importOriginal<typeof import("../lib/cognitoAuthApi")>();
  return { ...actual, cognitoChangePassword: vi.fn() };
});

function renderForm(onCancel?: () => void) {
  localStorage.setItem("mj-lang", "de");
  return render(
    <LangProvider>
      <PasswordChangeForm onCancel={onCancel} />
    </LangProvider>
  );
}

function fillValidForm() {
  fireEvent.change(screen.getByLabelText("Aktuelles Passwort"), {
    target: { value: "Current123" },
  });
  fireEvent.change(screen.getByLabelText("Neues Passwort"), {
    target: { value: "Proposed456" },
  });
  fireEvent.change(screen.getByLabelText("Neues Passwort bestätigen"), {
    target: { value: "Proposed456" },
  });
}

beforeEach(() => {
  localStorage.setItem("mj-lang", "de");
  authState.token = "test-token";
  vi.mocked(cognitoChangePassword).mockReset();
  vi.mocked(cognitoChangePassword).mockResolvedValue(undefined);
});

afterEach(() => {
  cleanup();
  localStorage.removeItem("mj-lang");
});

describe("PasswordChangeForm (JM-17)", () => {
  it("erklärt die Anforderungen und zeigt alle drei Felder", () => {
    renderForm();
    expect(screen.getByRole("heading", { name: "Passwort ändern", level: 3 })).toBeInTheDocument();
    expect(screen.getByText(/aktuelles Passwort bestätigt die Änderung/i)).toBeInTheDocument();
    expect(screen.getByLabelText("Aktuelles Passwort")).toBeInTheDocument();
    expect(screen.getByLabelText("Neues Passwort")).toBeInTheDocument();
    expect(screen.getByLabelText("Neues Passwort bestätigen")).toBeInTheDocument();
  });

  it("validiert Pflichtfelder, Policy und Bestätigung vor dem Versand", () => {
    renderForm();
    fireEvent.click(screen.getByRole("button", { name: "Passwort speichern" }));
    expect(screen.getByText("Bitte gib dein aktuelles Passwort ein.")).toBeInTheDocument();
    expect(screen.getByText("Bitte gib ein Passwort ein.")).toBeInTheDocument();
    expect(cognitoChangePassword).not.toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText("Aktuelles Passwort"), {
      target: { value: "Current123" },
    });
    fireEvent.change(screen.getByLabelText("Neues Passwort"), { target: { value: "weak" } });
    fireEvent.change(screen.getByLabelText("Neues Passwort bestätigen"), {
      target: { value: "weak" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Passwort speichern" }));
    expect(screen.getByText(/Das Passwort muss mindestens 8 Zeichen lang sein/)).toBeInTheDocument();
    expect(cognitoChangePassword).not.toHaveBeenCalled();

    fireEvent.change(screen.getByLabelText("Neues Passwort"), {
      target: { value: "Proposed456" },
    });
    fireEvent.change(screen.getByLabelText("Neues Passwort bestätigen"), {
      target: { value: "Proposed457" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Passwort speichern" }));
    expect(screen.getByText("Die Passwörter stimmen nicht überein.")).toBeInTheDocument();
    expect(cognitoChangePassword).not.toHaveBeenCalled();
  });

  it("ändert das Passwort und räumt das Formular nach Erfolg auf", async () => {
    renderForm();
    fillValidForm();
    fireEvent.click(screen.getByRole("button", { name: "Passwort speichern" }));

    expect(await screen.findByRole("status")).toHaveTextContent(
      "Das Passwort wurde erfolgreich geändert."
    );
    expect(cognitoChangePassword).toHaveBeenCalledTimes(1);
    expect(cognitoChangePassword).toHaveBeenCalledWith({
      accessToken: "test-token",
      previousPassword: "Current123",
      proposedPassword: "Proposed456",
    });
    expect(screen.getByLabelText("Aktuelles Passwort")).toHaveValue("");
    expect(screen.getByLabelText("Neues Passwort")).toHaveValue("");
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("sendet trotz schneller Doppelklicks nur eine Anfrage", () => {
    vi.mocked(cognitoChangePassword).mockReturnValue(new Promise(() => undefined));
    renderForm();
    fillValidForm();
    const submit = screen.getByRole("button", { name: "Passwort speichern" });
    fireEvent.click(submit);
    fireEvent.click(submit);
    expect(cognitoChangePassword).toHaveBeenCalledTimes(1);
  });

  it("zeigt während der Verarbeitung einen sichtbaren Ladezustand", async () => {
    vi.mocked(cognitoChangePassword).mockReturnValue(new Promise(() => undefined));
    renderForm();
    fillValidForm();
    fireEvent.click(screen.getByRole("button", { name: "Passwort speichern" }));
    const busy = await screen.findByRole("button", { name: "Passwort wird geändert …" });
    expect(busy).toBeDisabled();
    expect(busy).toHaveAttribute("aria-busy", "true");
  });

  it("erklärt ein falsches aktuelles Passwort oder eine abgelaufene Sitzung", async () => {
    vi.mocked(cognitoChangePassword).mockRejectedValue(
      new CognitoAuthError("not-authorized", "x")
    );
    renderForm();
    fillValidForm();
    fireEvent.click(screen.getByRole("button", { name: "Passwort speichern" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      /aktuelle Passwort stimmt nicht oder deine Sitzung ist abgelaufen/
    );
    expect(screen.queryByRole("status")).toBeNull();
  });

  it("zeigt für extern verwaltete Konten einen verständlichen Hinweis", async () => {
    vi.mocked(cognitoChangePassword).mockRejectedValue(
      new CognitoAuthError("invalid-parameter", "federated")
    );
    renderForm();
    fillValidForm();
    fireEvent.click(screen.getByRole("button", { name: "Passwort speichern" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Dieses Konto wird extern verwaltet. Das Passwort kann hier nicht geändert werden."
    );
    expect(screen.queryByRole("status")).toBeNull();
  });

  it("verlangt ohne aktive Anmeldung eine erneute Anmeldung", async () => {
    authState.token = "";
    renderForm();
    fillValidForm();
    fireEvent.click(screen.getByRole("button", { name: "Passwort speichern" }));
    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Für die Passwortänderung ist eine aktuelle Anmeldung erforderlich."
    );
    expect(cognitoChangePassword).not.toHaveBeenCalled();
  });

  it("bietet Abbrechen an und liefert die englischen Labels", () => {
    const onCancel = vi.fn();
    localStorage.setItem("mj-lang", "en");
    render(
      <LangProvider>
        <PasswordChangeForm onCancel={onCancel} />
      </LangProvider>
    );
    expect(screen.getByText("Current password")).toBeInTheDocument();
    expect(screen.getByText("New password")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Cancel" }));
    expect(onCancel).toHaveBeenCalledTimes(1);
  });
});
