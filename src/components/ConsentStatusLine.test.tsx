// JM-CONSENT-MOBILE-UX-01 — Tests für die Consent-Statuszeile.
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { cleanup, render, screen } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { LangProvider } from "../i18n";
import ConsentStatusLine from "./ConsentStatusLine";
import type { ConsentPurposeStatus } from "../lib/consentStatus";

const ALL: ConsentPurposeStatus[] = [
  "checking",
  "required",
  "granted",
  "unknown",
  "not-released",
];

function renderLine(
  props: Partial<React.ComponentProps<typeof ConsentStatusLine>> = {},
  lang: "de" | "en" = "de"
) {
  localStorage.setItem("mj-lang", lang);
  return render(
    <LangProvider>
      <ConsentStatusLine status="required" {...props} />
    </LangProvider>
  );
}

beforeEach(() => {
  localStorage.setItem("mj-lang", "de");
});

afterEach(() => {
  cleanup();
  localStorage.removeItem("mj-lang");
});

describe("ConsentStatusLine", () => {
  it("zeigt für jeden Zustand Label und Erklärung als Text", () => {
    const expected: Record<ConsentPurposeStatus, [string, string]> = {
      checking: ["Wird geprüft", "Deine Datenschutzeinstellungen werden überprüft."],
      required: ["Zustimmung erforderlich", "Für diese Funktion benötigen wir deine Zustimmung."],
      granted: ["Zustimmung vorhanden", "Deine Zustimmung wurde gespeichert."],
      unknown: ["Status unbekannt", "Dein Datenschutzstatus konnte derzeit nicht ermittelt werden."],
      "not-released": [
        "Nicht freigegeben",
        "Diese Funktion steht deinem Konto derzeit nicht zur Verfügung.",
      ],
    };
    for (const status of ALL) {
      const { unmount } = renderLine({ status });
      const line = screen.getByText(expected[status][0]).closest("p");
      expect(line).toBeTruthy();
      expect(line?.getAttribute("data-status")).toBe(status);
      expect(line).toHaveTextContent(expected[status][1]);
      unmount();
    }
  });

  it("unterscheidet unbekannten Status sichtbar von fehlender Zustimmung", () => {
    const { unmount } = renderLine({ status: "unknown" });
    expect(document.querySelector('[data-status="unknown"]')).toBeTruthy();
    expect(screen.queryByText("Zustimmung erforderlich")).toBeNull();
    unmount();

    renderLine({ status: "required" });
    expect(document.querySelector('[data-status="required"]')).toBeTruthy();
    expect(screen.queryByText("Status unbekannt")).toBeNull();
  });

  it("ergänzt den Legacy-Kurzstatus, wenn ihn die Fläche bereits anzeigt", () => {
    renderLine({ status: "required", legacyLabel: "nicht erteilt" });
    const line = document.querySelector('[data-status="required"]');
    expect(line).toHaveTextContent("Status: nicht erteilt");
  });

  it("verwendet role=note, wenn bereits ein status-Bereich existiert", () => {
    renderLine({ status: "granted", role: "note" });
    expect(screen.getByRole("note")).toHaveAttribute("data-status", "granted");
    expect(screen.queryByRole("status")).toBeNull();
  });

  it("markiert Symbole als dekorativ und zeigt nur beim Ladezustand einen Spinner", () => {
    const { unmount } = renderLine({ status: "checking" });
    const icons = document.querySelectorAll(".consent-status-line__icon");
    expect(icons).toHaveLength(1);
    expect(icons[0].getAttribute("aria-hidden")).toBe("true");
    expect(document.querySelector(".consent-status-line__spinner")).toBeTruthy();
    unmount();

    renderLine({ status: "granted" });
    expect(document.querySelector(".consent-status-line__spinner")).toBeNull();
    expect(document.querySelector(".consent-status-line__icon")?.textContent).toBe("✓");
  });

  it("enthält Status-, Dialog- und Touch-Regeln im Stylesheet", () => {
    const css = readFileSync(resolve(process.cwd(), "src/styles.css"), "utf8");
    expect(css).toContain(".consent-status-line[data-status=\"granted\"]");
    expect(css).toContain(".consent-status-line__spinner");
    expect(css).toContain("@media (prefers-reduced-motion: reduce)");
    expect(css).toContain(".consent-policy-dialog");
    expect(css).toContain('.storage-consent__special-categories input[type="checkbox"]');
    expect(css).toContain(".dashboard-v2__manual-consent");
    // Ausreichend große Touch-Flächen für Checkboxen und Aktionen.
    expect(css).toMatch(/\.storage-consent__special-categories,\n\.cv-storage-consent__checkbox \{[^}]*min-height: 44px/s);
  });

  it("liefert die englischen Übersetzungen", () => {
    renderLine({ status: "not-released" }, "en");
    expect(screen.getByText("Not available")).toBeTruthy();
    expect(
      screen.getByText("This feature is not available for your account right now.")
    ).toBeTruthy();
  });
});
