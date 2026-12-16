import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import type { Job } from "../types";
import { LangProvider } from "../i18n";
import { __resetBodyScrollLockForTests } from "../lib/scrollLock";
import Navbar from "./Navbar";
import Results from "./Results";
import UserHelpDialog from "./UserHelpDialog";

const authState = vi.hoisted(() => ({
  value: {
    isAuthenticated: false,
    isLoading: false,
    signoutRedirect: vi.fn(),
  },
}));
const signOutMock = vi.hoisted(() => vi.fn());

vi.mock("react-oidc-context", () => ({
  useAuth: () => authState.value,
}));

vi.mock("../lib/authFlow", () => ({
  signOut: signOutMock,
}));

const css = readFileSync(resolve(process.cwd(), "src/styles.css"), "utf8");

function setMobile(matches: boolean) {
  Object.defineProperty(window, "matchMedia", {
    configurable: true,
    value: vi.fn((query: string) => ({
      matches,
      media: query,
      onchange: null,
      addEventListener: vi.fn(),
      removeEventListener: vi.fn(),
      addListener: vi.fn(),
      removeListener: vi.fn(),
      dispatchEvent: vi.fn(),
    })),
  });
}

function makeJobs(count: number): Job[] {
  return Array.from({ length: count }, (_, index) => ({
    slug: `help-job-${index}`,
    title: `Job ${index}`,
    company_name: `Company ${index}`,
    location: ["Berlin"],
    remote: false,
    tags: ["react"],
    url: `https://example.invalid/${index}`,
    source: ["arbeitnow"],
  }));
}

function renderResultsHarness(count = 3) {
  return render(
    <LangProvider>
      <Results matches={[]} foundJobs={makeJobs(count)} onGenerateLetter={() => undefined} />
    </LangProvider>
  );
}

function NavbarWorkStateHarness() {
  const [note, setNote] = useState("Arbeitsstand");
  return (
    <>
      <Navbar route="matcher" />
      <input
        aria-label="Arbeitsstand"
        value={note}
        onChange={(event) => setNote(event.target.value)}
      />
    </>
  );
}

beforeEach(() => {
  localStorage.setItem("mj-lang", "de");
  window.history.replaceState({}, "", "/search");
  setMobile(false);
  __resetBodyScrollLockForTests();
  authState.value = {
    isAuthenticated: false,
    isLoading: false,
    signoutRedirect: vi.fn(),
  };
  signOutMock.mockClear();
});

afterEach(() => {
  cleanup();
  __resetBodyScrollLockForTests();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
  localStorage.clear();
  setMobile(false);
});

describe("CONTEXTUAL_USER_HELP_CONTRACT — general help via main navigation", () => {
  it("is reachable from the main navigation for guests, opens and closes with Escape", () => {
    render(
      <LangProvider>
        <Navbar route="matcher" />
      </LangProvider>
    );
    const trigger = screen.getByRole("button", { name: "Hilfe" });
    expect(trigger).toHaveAttribute("aria-haspopup", "dialog");
    fireEvent.click(trigger);

    const dialog = screen.getByRole("dialog", { name: "Ihr Weg zur Bewerbung" });
    expect(within(dialog).getByRole("heading", { level: 3, name: "In sechs Schritten zur Bewerbung" })).toBeInTheDocument();
    expect(dialog.querySelector('[role="note"]')).toBeNull();
    expect(within(dialog).getByRole("heading", { level: 3, name: "Beide Unterlagen in einem Fenster" })).toBeInTheDocument();
    expect(within(dialog).getByText("Ihre gespeicherten Lebensläufe")).toBeInTheDocument();
    expect(within(dialog).getByRole("heading", { level: 3, name: "Häufige Fragen" })).toBeInTheDocument();
    expect(within(dialog).getByText("Was kann ich mit MOCEF machen?")).toBeInTheDocument();
    expect(within(dialog).getByRole("button", { name: "Hilfe schließen" })).toHaveFocus();

    fireEvent.keyDown(document, { key: "Escape" });
    expect(screen.queryByRole("dialog", { name: "Ihr Weg zur Bewerbung" })).toBeNull();
    expect(trigger).toHaveFocus();
  });

  it("is reachable from the main navigation for logged-in users", () => {
    authState.value = {
      isAuthenticated: true,
      isLoading: false,
      signoutRedirect: vi.fn(),
    };
    render(
      <LangProvider>
        <Navbar route="matcher" />
      </LangProvider>
    );
    const trigger = screen.getByRole("button", { name: "Hilfe" });
    fireEvent.click(trigger);
    expect(screen.getByRole("dialog", { name: "Ihr Weg zur Bewerbung" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Hilfe schließen" }));
    expect(screen.queryByRole("dialog", { name: "Ihr Weg zur Bewerbung" })).toBeNull();
    expect(trigger).toHaveFocus();
  });

  it("preserves current work state and triggers no API/search/CV request on open/close", () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);
    window.history.replaceState({}, "", "/search");
    render(
      <LangProvider>
        <NavbarWorkStateHarness />
      </LangProvider>
    );
    const input = screen.getByLabelText("Arbeitsstand");
    fireEvent.change(input, { target: { value: "Geänderter Stand" } });
    fireEvent.click(screen.getByRole("button", { name: "Hilfe" }));
    expect(screen.getByRole("dialog", { name: "Ihr Weg zur Bewerbung" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Hilfe schließen" }));

    expect(input).toHaveValue("Geänderter Stand");
    expect(window.location.pathname).toBe("/search");
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("closes the mobile menu before opening help and returns focus to the burger", async () => {
    setMobile(true);
    render(
      <LangProvider>
        <Navbar route="matcher" glass />
      </LangProvider>
    );
    fireEvent.click(screen.getByRole("button", { name: "Menü öffnen" }));
    const menu = screen.getByRole("dialog", { name: "Hauptnavigation" });
    fireEvent.click(within(menu).getByRole("button", { name: "Hilfe" }));

    expect(screen.queryByRole("dialog", { name: "Hauptnavigation" })).toBeNull();
    expect(screen.getByRole("dialog", { name: "Ihr Weg zur Bewerbung" })).toBeInTheDocument();
    fireEvent.keyDown(document, { key: "Escape" });
    await waitFor(() => expect(screen.getByRole("button", { name: "Menü öffnen" })).toHaveFocus());
  });

  it("keeps keyboard focus trapped inside the help dialog", () => {
    render(
      <LangProvider>
        <Navbar route="matcher" />
      </LangProvider>
    );
    fireEvent.click(screen.getByRole("button", { name: "Hilfe" }));
    const dialog = screen.getByRole("dialog", { name: "Ihr Weg zur Bewerbung" });
    const close = within(dialog).getByRole("button", { name: "Hilfe schließen" });
    expect(close).toHaveFocus();

    fireEvent.keyDown(document, { key: "Tab", shiftKey: true });
    expect(dialog.contains(document.activeElement)).toBe(true);
    expect(document.activeElement).not.toBe(close);
    fireEvent.keyDown(document, { key: "Tab" });
    expect(close).toHaveFocus();
  });
});

describe("CONTEXTUAL_USER_HELP_CONTRACT — contextual workflow help above results", () => {
  it("renders the entry above the results list, opens the workflow content and shows the flow diagram", () => {
    renderResultsHarness();

    const trigger = screen.getByRole("button", { name: "Ablaufhilfe: Von der Stelle zur Bewerbung" });
    expect(trigger).toHaveAttribute("aria-haspopup", "dialog");
    const entry = document.querySelector(".results-help-entry") as HTMLElement;
    const list = document.querySelector(".match-list") as HTMLElement;
    expect(entry).toBeTruthy();
    expect(entry.compareDocumentPosition(list) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
    expect(document.querySelector(".results-toolbar .results-help-entry")).toBeNull();
    expect(document.querySelector(".results-toolbar")?.textContent).not.toContain("Ablaufhilfe");

    fireEvent.click(trigger);
    const dialog = screen.getByRole("dialog", { name: "Von der Stelle zur Bewerbung" });
    expect(within(dialog).getByRole("heading", { level: 3, name: "Ihr Bewerbungsablauf auf einen Blick" })).toBeInTheDocument();
    expect(within(dialog).queryByRole("note")).toBeNull();
    expect(dialog.querySelector(".user-help-flow")).toBeTruthy();
    expect(dialog.querySelectorAll(".user-help-flow__lane")).toHaveLength(3);
    expect(within(dialog).getByRole("group", { name: "Drei mögliche Wege aus der Stellensuche" })).toBeInTheDocument();
    expect(within(dialog).getByRole("heading", { level: 4, name: "Merken" })).toBeInTheDocument();
    expect(within(dialog).getByRole("heading", { level: 4, name: "Anschreiben generieren" })).toBeInTheDocument();
    expect(within(dialog).getByRole("heading", { level: 4, name: "Als beworben eintragen" })).toBeInTheDocument();
    expect(within(dialog).getByText("Vorhandene Bewerbungsmaske", { selector: ".user-help-flow__join" })).toBeInTheDocument();
    expect(within(dialog).getByText("Wichtig:")).toBeInTheDocument();
    expect(within(dialog).getByRole("heading", { level: 3, name: "Welche Aktion ist die richtige?" })).toBeInTheDocument();
  });

  it("provides DE and EN versions of both help documents", () => {
    renderResultsHarness();
    fireEvent.click(screen.getByRole("button", { name: "Ablaufhilfe: Von der Stelle zur Bewerbung" }));
    const deWorkflow = screen.getByRole("dialog", { name: "Von der Stelle zur Bewerbung" });
    expect(within(deWorkflow).getByRole("heading", { level: 4, name: "Merken" })).toBeInTheDocument();
    expect(deWorkflow.textContent).not.toMatch(/help\.(general|workflow)\./);
    cleanup();

    localStorage.setItem("mj-lang", "en");
    renderResultsHarness();
    fireEvent.click(screen.getByRole("button", { name: "Flow help: From job posting to application" }));
    const enWorkflow = screen.getByRole("dialog", { name: "From job posting to application" });
    expect(within(enWorkflow).getByRole("heading", { level: 3, name: "Your application flow at a glance" })).toBeInTheDocument();
    expect(within(enWorkflow).getByRole("group", { name: "Three possible paths from the job search" })).toBeInTheDocument();
    expect(within(enWorkflow).getByRole("heading", { level: 4, name: "Bookmark" })).toBeInTheDocument();
    expect(within(enWorkflow).getByRole("heading", { level: 4, name: "Generate a cover letter" })).toBeInTheDocument();
    expect(within(enWorkflow).getByRole("heading", { level: 4, name: "Mark as applied" })).toBeInTheDocument();
    expect(within(enWorkflow).queryByRole("note")).toBeNull();
    expect(enWorkflow.textContent).not.toMatch(/help\.(general|workflow)\./);
    cleanup();

    render(
      <LangProvider>
        <Navbar route="matcher" />
      </LangProvider>
    );
    fireEvent.click(screen.getByRole("button", { name: "Help" }));
    const enGeneral = screen.getByRole("dialog", { name: "Your path to applying" });
    expect(within(enGeneral).getByRole("heading", { level: 3, name: "Six steps to your application" })).toBeInTheDocument();
    expect(within(enGeneral).queryByRole("note")).toBeNull();
    expect(enGeneral.textContent).not.toMatch(/help\.(general|workflow)\./);
    cleanup();

    localStorage.setItem("mj-lang", "de");
    render(
      <LangProvider>
        <Navbar route="matcher" />
      </LangProvider>
    );
    fireEvent.click(screen.getByRole("button", { name: "Hilfe" }));
    const deGeneral = screen.getByRole("dialog", { name: "Ihr Weg zur Bewerbung" });
    expect(within(deGeneral).getByRole("heading", { level: 3, name: "In sechs Schritten zur Bewerbung" })).toBeInTheDocument();
    expect(within(deGeneral).getByRole("button", { name: "Hilfe schließen" })).toBeInTheDocument();
  });

  it("preserves result filters, sort and pagination and triggers no API/CV request on open/close", () => {
    const fetchSpy = vi.fn();
    vi.stubGlobal("fetch", fetchSpy);
    window.history.replaceState({}, "", "/search");
    renderResultsHarness(25);

    const sort = screen.getByLabelText("Sortieren") as HTMLSelectElement;
    fireEvent.change(sort, { target: { value: "title-desc" } });
    expect(sort).toHaveValue("title-desc");
    fireEvent.click(
      within(screen.getByTestId("results-pagination-top")).getByRole("button", { name: "Nächste Seite" })
    );
    expect(within(screen.getByTestId("results-pagination-top")).getByText("Seite 2 von 2")).toBeInTheDocument();

    const trigger = screen.getByRole("button", { name: "Ablaufhilfe: Von der Stelle zur Bewerbung" });
    fireEvent.click(trigger);
    expect(screen.getByRole("dialog", { name: "Von der Stelle zur Bewerbung" })).toBeInTheDocument();
    fireEvent.keyDown(document, { key: "Escape" });

    expect(screen.queryByRole("dialog", { name: "Von der Stelle zur Bewerbung" })).toBeNull();
    expect(trigger).toHaveFocus();
    expect(sort).toHaveValue("title-desc");
    expect(within(screen.getByTestId("results-pagination-top")).getByText("Seite 2 von 2")).toBeInTheDocument();
    expect(window.location.pathname).toBe("/search");
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});

describe("CONTEXTUAL_USER_HELP_CONTRACT — UX-05 intro appears exactly once", () => {
  const cases = [
    {
      lang: "de",
      variant: "general",
      title: "Ihr Weg zur Bewerbung",
      intro:
        "Passende Stellen finden, Ihre Unterlagen vorbereiten und den Überblick über Ihre Bewerbungen behalten.",
      heading: "In sechs Schritten zur Bewerbung",
      faqQuestion: "Wie übernehme ich eine Stelle in meine Bewerbungsverwaltung?",
    },
    {
      lang: "de",
      variant: "workflow",
      title: "Von der Stelle zur Bewerbung",
      intro:
        "Merken Sie interessante Angebote, bereiten Sie Ihre Unterlagen vor oder erfassen Sie eine bereits abgeschickte Bewerbung – direkt aus Ihrer Stellensuche.",
      heading: "Ihr Bewerbungsablauf auf einen Blick",
      faqQuestion: "Muss ich eine Bewerbung speichern, um meinen Lebenslauf herunterzuladen?",
    },
    {
      lang: "en",
      variant: "general",
      title: "Your path to applying",
      intro: "Find suitable jobs, prepare your documents and keep track of your applications.",
      heading: "Six steps to your application",
      faqQuestion: "How do I add a job to my application management?",
    },
    {
      lang: "en",
      variant: "workflow",
      title: "From job posting to application",
      intro:
        "Bookmark interesting offers, prepare your documents or record an application you have already sent – directly from your job search.",
      heading: "Your application flow at a glance",
      faqQuestion: "Do I have to save an application to download my CV?",
    },
  ] as const;

  it("renders the intro once in the dialog header (DE+EN, both variants) and keeps sections", () => {
    for (const entry of cases) {
      localStorage.setItem("mj-lang", entry.lang);
      render(
        <LangProvider>
          <UserHelpDialog variant={entry.variant} onClose={() => undefined} />
        </LangProvider>
      );
      const dialog = screen.getByRole("dialog", { name: entry.title });
      const introNodes = dialog.querySelectorAll(".help-dialog__intro");
      expect(introNodes).toHaveLength(1);
      expect(introNodes[0]).toHaveAttribute("id", `user-help-${entry.variant}-intro`);
      expect(introNodes[0]).toHaveTextContent(entry.intro);
      expect(dialog).toHaveAttribute("aria-describedby", `user-help-${entry.variant}-intro`);
      expect(dialog.querySelector(".user-help-lede")).toBeNull();
      const text = dialog.textContent ?? "";
      expect(text.split(entry.intro).length - 1).toBe(1);

      // Content stays complete after removing the body duplicate.
      expect(within(dialog).getByRole("heading", { level: 3, name: entry.heading })).toBeInTheDocument();
      expect(dialog.querySelectorAll(".user-help-faq details").length).toBeGreaterThanOrEqual(5);
      expect(within(dialog).getByText(entry.faqQuestion)).toBeInTheDocument();
      if (entry.variant === "general") {
        expect(dialog.querySelectorAll(".user-help-step")).toHaveLength(6);
      } else {
        expect(dialog.querySelector(".user-help-flow")).toBeTruthy();
        expect(dialog.querySelectorAll(".user-help-flow__lane")).toHaveLength(3);
      }
      cleanup();
    }
  });
});

describe("CONTEXTUAL_USER_HELP_CONTRACT — content matches the real integrated features", () => {
  it("describes the existing-form apply flow and omits fields the form does not have", () => {
    render(
      <LangProvider>
        <UserHelpDialog variant="workflow" onClose={() => undefined} />
      </LangProvider>
    );
    const dialog = screen.getByRole("dialog", { name: "Von der Stelle zur Bewerbung" });
    const text = dialog.textContent ?? "";
    expect(text).toContain("Als beworben eintragen");
    expect(text).toContain("Vorhandene Bewerbungsmaske öffnen");
    expect(text).toContain("Mit Anmeldung; Stellendaten sind vorbelegt.");
    expect(text).toContain("Als Entwurf anlegen");
    expect(text).toContain("Gespeicherten Status in der Stellensuche erkennen.");
    expect(text).not.toContain("Bewerbungsdatum und Status prüfen");
    expect(text).not.toContain("Status bestätigen");
    expect(text).not.toMatch(/Beschreibung[^.]*gespeichert/i);
    expect(text).not.toMatch(/Vorschlag für die Produktintegration|fachlicher Abnahme/);
  });

  it("CUH-10 publishes no draft, concept, version or acceptance notes in DE and EN", () => {
    const forbidden = [
      /Entwurf für Version/i,
      /Draft for version/i,
      /Konzept für eine integrierte Hilfe/i,
      /Concept for an integrated help/i,
      /interner Vorschlag/i,
      /internal proposal/i,
      /fachlicher Abnahme/i,
      /specialist acceptance/i,
      /vor Veröffentlichung/i,
      /before publication/i,
      /Schematische Darstellung/i,
      /Schematic illustration/i,
      /2\.15\.0/,
      /role=["']note["']/i,
      /user-help-note/,
    ];
    for (const lang of ["de", "en"] as const) {
      localStorage.setItem("mj-lang", lang);
      for (const variant of ["general", "workflow"] as const) {
        render(
          <LangProvider>
            <UserHelpDialog variant={variant} onClose={() => undefined} />
          </LangProvider>
        );
        const dialog = screen.getByRole("dialog");
        const html = dialog.outerHTML;
        const text = dialog.textContent ?? "";
        for (const pattern of forbidden) {
          expect(text).not.toMatch(pattern);
          expect(html).not.toMatch(pattern);
        }
        expect(dialog.querySelector(".user-help-note")).toBeNull();
        cleanup();
      }
    }
  });

  it("documents only existing capabilities in the general help", () => {
    render(
      <LangProvider>
        <UserHelpDialog variant="general" onClose={() => undefined} />
      </LangProvider>
    );
    const dialog = screen.getByRole("dialog", { name: "Ihr Weg zur Bewerbung" });
    const text = dialog.textContent ?? "";
    expect(text).toContain("Beide Unterlagen in einem Fenster");
    expect(text).toContain("Als beworben eintragen");
    expect(text).toContain("Als Entwurf anlegen");
    expect(text).toContain("MOCEF-Arbeitsbereich öffnen");
    expect(text).toContain("bis zu zwölf Stunden");
    expect(text).toContain("nicht aber die PDF-Datei");
    expect(text).not.toMatch(/Entwurf für Version|Konzept für eine integrierte Hilfe|vor Veröffentlichung/);
    expect(text).not.toContain("Karriere- und Bewerbungsinformationen");
    expect(text).not.toMatch(/Beschreibung[^.]*gespeichert/i);
  });
});

describe("CONTEXTUAL_USER_HELP_CONTRACT — responsive and touch styles", () => {
  it("declares >=44px touch targets for the help entries and close controls", () => {
    const closeBlock = css.match(/\.help-dialog__close\s*\{([^}]*)\}/);
    expect(closeBlock?.[1]).toMatch(/min-width:\s*44px/);
    expect(closeBlock?.[1]).toMatch(/min-height:\s*44px/);
    const navBlock = css.match(/\.nav-help\s*\{([^}]*)\}/);
    expect(navBlock?.[1]).toMatch(/min-height:\s*44px/);
    const resultsBlock = css.match(/\.results-help-entry__button\s*\{([^}]*)\}/);
    expect(resultsBlock?.[1]).toMatch(/min-height:\s*44px/);
    expect(css).toMatch(/\.nav-links a,\s*\.mobile-link\s*\{[^}]*min-height:\s*44px/);
    expect(css).toMatch(/\.mobile-link--help\s*\{[^}]*width:\s*100%/);
    expect(css).toMatch(/\.user-help-faq summary\s*\{[^}]*min-height:\s*44px/);
  });

  it("stacks the diagram and grids on mobile and avoids fixed-width overflow", () => {
    expect(css).toMatch(/\.user-help-steps\s*\{[^}]*grid-template-columns:\s*repeat\(3,\s*minmax\(0,\s*1fr\)\)/);
    expect(css).toMatch(/\.user-help-flow__lanes\s*\{[^}]*grid-template-columns:\s*repeat\(3,\s*minmax\(0,\s*1fr\)\)/);
    expect(css).toMatch(/\.user-help-flow__savepath\s*\{[^}]*grid-template-columns:\s*repeat\(3,\s*minmax\(0,\s*1fr\)\)/);
    expect(css).toMatch(/\.user-help-dialog\s*\{[^}]*width:\s*min\(1040px,\s*calc\(100vw - 24px\)\)/);
    expect(css).toMatch(/\.help-dialog\s*\{[^}]*width:\s*min\(1100px,\s*calc\(100vw - 24px\)\)/);
    const mobileBlocks = [...css.matchAll(/@media \(max-width: 767px\)\s*\{([\s\S]*?)\n\}/g)].map(
      (match) => match[1]
    );
    const userHelpMobile = mobileBlocks.find((block) => block.includes(".user-help-dialog"));
    expect(userHelpMobile).toBeTruthy();
    expect(userHelpMobile).toMatch(
      /\.user-help-steps,\s*\.user-help-how,\s*\.user-help-flow__lanes,\s*\.user-help-flow__savepath,\s*\.user-help-flow__split\s*\{\s*grid-template-columns:\s*minmax\(0,\s*1fr\);/
    );
    expect(userHelpMobile).toMatch(/\.user-help-dialog\s*\{\s*width:\s*calc\(100vw - 24px\)/);
    expect(css).toMatch(/@media \(max-width: 420px\)\s*\{/);
    expect(css).toMatch(/overflow-wrap:\s*anywhere/);
  });

  it("sizes help dialogs to content and applies safe-area insets", () => {
    const dialogBlock = css.match(/\.help-dialog\s*\{([^}]*)\}/);
    expect(dialogBlock?.[1]).toMatch(/height:\s*auto/);
    expect(dialogBlock?.[1]).toMatch(/min-height:\s*0/);
    expect(dialogBlock?.[1]).not.toMatch(/min-height:\s*[1-9]/);
    expect(dialogBlock?.[1]).toMatch(/overflow:\s*auto/);
    const backdropBlock = css.match(/\.help-dialog-backdrop\s*\{([^}]*)\}/);
    expect(backdropBlock?.[1]).toMatch(/env\(safe-area-inset-top/);
    expect(backdropBlock?.[1]).toMatch(/env\(safe-area-inset-bottom/);
    const mocefBlock = css.match(/\.mocef-help-backdrop\s*\{([^}]*)\}/);
    expect(mocefBlock?.[1]).toMatch(/env\(safe-area-inset-top/);
    expect(mocefBlock?.[1]).toMatch(/env\(safe-area-inset-left/);
    const menuBlock = css.match(/\.mobile-menu\s*\{([^}]*)\}/);
    expect(menuBlock?.[1]).toMatch(/env\(safe-area-inset-top/);
    expect(menuBlock?.[1]).toMatch(/env\(safe-area-inset-bottom/);
  });
});
