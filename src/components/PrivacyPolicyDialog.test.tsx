// JM-CONSENT-MOBILE-UX-01 — Tests für den Datenschutz-Dialog.
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { useState } from "react";
import { LangProvider } from "../i18n";
import { __resetBodyScrollLockForTests } from "../lib/scrollLock";
import PrivacyPolicyDialog from "./PrivacyPolicyDialog";

const PRIVACY_TEXT = [
  "DATENSCHUTZERKLÄRUNG – MAY’S JOB MATCHER",
  "Version 1.2 · Stand: 8. November 2026",
  "",
  "Website: https://www.mays-job-matcher.app",
  "",
  "18. IHRE RECHTE",
  "",
  "Sie haben Rechte auf Auskunft und Löschung.",
].join("\n");

const fetchMock = vi.fn();

function Harness({ onClosed }: { onClosed?: () => void }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
      >
        Datenschutzerklärung öffnen
      </button>
      <PrivacyPolicyDialog
        open={open}
        onClose={() => {
          setOpen(false);
          onClosed?.();
        }}
      />
    </>
  );
}

function renderDialog(onClosed?: () => void) {
  localStorage.setItem("mj-lang", "de");
  return render(
    <LangProvider>
      <Harness onClosed={onClosed} />
    </LangProvider>
  );
}

beforeEach(() => {
  fetchMock.mockReset();
  fetchMock.mockResolvedValue({ ok: true, text: async () => PRIVACY_TEXT } as unknown as Response);
  vi.stubGlobal("fetch", fetchMock);
  __resetBodyScrollLockForTests();
  window.history.replaceState({}, "", "/profil");
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  __resetBodyScrollLockForTests();
  localStorage.removeItem("mj-lang");
});

describe("PrivacyPolicyDialog", () => {
  it("lädt die Datenschutzerklärung im Dialog, ohne die Seite zu verlassen", async () => {
    renderDialog();
    fireEvent.click(screen.getByRole("button", { name: "Datenschutzerklärung öffnen" }));

    expect(await screen.findByRole("dialog", { name: "Datenschutzerklärung" })).toBeInTheDocument();
    await waitFor(() =>
      expect(screen.getByText(/Version 1\.2 · Stand: 8\. November 2026/)).toBeInTheDocument()
    );
    expect(fetchMock).toHaveBeenCalledWith("/legal/datenschutz.md");
    // Kein Navigationabbruch: die Profilseite bleibt die aktuelle Seite.
    expect(window.location.pathname).toBe("/profil");
    expect(screen.getByRole("heading", { name: "18. IHRE RECHTE" })).toBeInTheDocument();
  });

  it("zeigt Lade- und Fehlzustand verständlich", async () => {
    fetchMock.mockResolvedValue({ ok: false, text: async () => "" } as unknown as Response);
    renderDialog();
    fireEvent.click(screen.getByRole("button", { name: "Datenschutzerklärung öffnen" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(
      "Die Datenschutzerklärung konnte nicht geladen werden."
    );
  });

  it("schließt über Button und Escape und gibt den Fokus zurück", async () => {
    const onClosed = vi.fn();
    renderDialog(onClosed);
    const trigger = screen.getByRole("button", { name: "Datenschutzerklärung öffnen" });
    // Wie im Browser: ein aktivierter Button besitzt den Fokus.
    trigger.focus();
    fireEvent.click(trigger);
    await screen.findByRole("dialog", { name: "Datenschutzerklärung" });

    fireEvent.keyDown(document, { key: "Escape" });
    expect(onClosed).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("dialog")).toBeNull();
    // Fokus zurück zum auslösenden Element — Scrollposition bleibt erhalten.
    expect(document.activeElement).toBe(trigger);

    // Erneutes Öffnen zeigt wieder einen frischen Dialog.
    trigger.focus();
    fireEvent.click(trigger);
    expect(await screen.findByRole("dialog", { name: "Datenschutzerklärung" })).toBeInTheDocument();
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("schließt über den Schließen-Button", async () => {
    const onClosed = vi.fn();
    renderDialog(onClosed);
    fireEvent.click(screen.getByRole("button", { name: "Datenschutzerklärung öffnen" }));
    await screen.findByRole("dialog", { name: "Datenschutzerklärung" });

    fireEvent.click(screen.getByRole("button", { name: "Schließen" }));
    expect(onClosed).toHaveBeenCalledTimes(1);
    expect(screen.queryByRole("dialog")).toBeNull();
  });

  it("sperrt den Hintergrund-Scroll nur während des Dialogs", async () => {
    renderDialog();
    expect(document.documentElement.style.overflow).not.toBe("hidden");

    fireEvent.click(screen.getByRole("button", { name: "Datenschutzerklärung öffnen" }));
    await screen.findByRole("dialog", { name: "Datenschutzerklärung" });
    expect(document.documentElement.style.overflow).toBe("hidden");

    fireEvent.keyDown(document, { key: "Escape" });
    expect(document.documentElement.style.overflow).toBe("");
  });

  it("hält den Fokus beim Tab-Tastendruck im Dialog", async () => {
    renderDialog();
    fireEvent.click(screen.getByRole("button", { name: "Datenschutzerklärung öffnen" }));
    const dialog = await screen.findByRole("dialog", { name: "Datenschutzerklärung" });
    const closeButton = screen.getByRole("button", { name: "Schließen" });
    expect(document.activeElement).toBe(closeButton);

    // Letztes fokussierbares Element → Tab springt auf den ersten.
    const focusable = dialog.querySelectorAll<HTMLElement>("button, a");
    const last = focusable[focusable.length - 1];
    last.focus();
    fireEvent.keyDown(last, { key: "Tab" });
    expect(document.activeElement).toBe(closeButton);
  });
});
