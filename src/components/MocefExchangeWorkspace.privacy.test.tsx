import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { LangProvider } from "../i18n";
import MocefExchangeWorkspace from "./MocefExchangeWorkspace";
import { createSessionApplicationRepository } from "../lib/applications/sessionRepository";

const labels = [
  "Kontaktdaten",
  "Freitextnotizen",
  "Anschreiben",
  "Verlauf und Statusverlauf",
  "CV-Referenz (keine PDF- oder CV-Rohdaten)",
];

describe("MOCEF optional export checkboxes", () => {
  beforeEach(() => localStorage.setItem("mj-lang", "de"));
  afterEach(() => { cleanup(); localStorage.removeItem("mj-lang"); });

  it("starts fully disabled and survives rapid consecutive toggles", () => {
    const repository = createSessionApplicationRepository({ initial: [] });
    const view = render(
      <LangProvider>
        <MocefExchangeWorkspace repository={repository} applications={[]} storageMode="session" />
      </LangProvider>
    );
    fireEvent.click(screen.getByRole("button", { name: "MOCEF-Arbeitsbereich öffnen" }));
    const boxes = labels.map((label) => screen.getByLabelText(label) as HTMLInputElement);
    expect(screen.getByText("Noch keine Bewerbungen in diesem Repository.")).toBeInTheDocument();
    boxes.forEach((box) => expect(box.checked).toBe(false));
    fireEvent.click(boxes[0]);
    expect(boxes[0].checked).toBe(true);
    boxes.slice(1).forEach((box) => expect(box.checked).toBe(false));
    boxes.slice(1).forEach((box) => fireEvent.click(box));
    boxes.forEach((box) => expect(box.checked).toBe(true));
    boxes.forEach((box) => fireEvent.click(box));
    boxes.forEach((box) => expect(box.checked).toBe(false));
    fireEvent.click(boxes[1]);
    view.rerender(
      <LangProvider>
        <MocefExchangeWorkspace repository={repository} applications={[]} storageMode="session" />
      </LangProvider>
    );
    expect((screen.getByLabelText(labels[1]) as HTMLInputElement).checked).toBe(true);
  });

  it("keeps the same safe behavior in synthetic remote mode", () => {
    const repository = createSessionApplicationRepository({ initial: [] });
    render(
      <LangProvider>
        <MocefExchangeWorkspace repository={repository} applications={[]} storageMode="remote" />
      </LangProvider>
    );
    fireEvent.click(screen.getByRole("button", { name: "MOCEF-Arbeitsbereich öffnen" }));
    fireEvent.click(screen.getByRole("tab", { name: "Import-Vorschau" }));
    expect(
      screen.getByText(
        /Remote-Schreiboperationen blockiert: Die automatische Übernahme in deinen RIS-Speicher ist derzeit nicht aktiviert\. Der autorisierte RIS-Export bleibt verfügbar; deine bestehenden Daten bleiben unverändert und es gibt keine automatische Teilübernahme\./,
      ),
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("tab", { name: "Export" }));
    const boxes = labels.map((label) => screen.getByLabelText(label) as HTMLInputElement);
    boxes.forEach((box) => { expect(box.checked).toBe(false); fireEvent.click(box); expect(box.checked).toBe(true); });
  });
});
