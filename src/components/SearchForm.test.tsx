import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import { useState } from "react";
import type { Profile } from "../types";
import type { ManualSearchProfile } from "../lib/manualSearchProfiles";
import { LangProvider } from "../i18n";
import SearchForm from "./SearchForm";

beforeEach(() => {
  localStorage.setItem("mj-lang", "de");
});

afterEach(() => {
  cleanup();
});

function renderForm(
  value: Profile,
  onChange: (p: Profile) => void,
  onSubmit: (p: Profile) => void,
  onMatch?: () => void,
  matching = false,
  hasJobs = false,
  phase: "idle" | "searching" | "scoring" | "matching" = "idle"
) {
  return render(
    <LangProvider>
      <SearchForm
        phase={phase}
        value={value}
        onChange={onChange}
        onSubmit={onSubmit}
        onMatch={onMatch}
        matching={matching}
        hasJobs={hasJobs}
        onWorkflowStart={() => undefined}
      />
    </LangProvider>
  );
}

function baseProfile(
  overrides: Partial<Pick<Profile, "skills" | "targetRoles" | "city">> = {}
): Profile {
  return {
    skills: "",
    targetRoles: [],
    city: "",
    radiusKm: null,
    workModes: [],
    employmentTypes: ["full_time"],
    ...overrides,
  };
}

const empty: Profile = baseProfile();

function StatefulForm({
  initial = empty,
  onMatch,
  matching = false,
  hasJobs = false,
  onSubmit,
  manualProfiles = [],
  authenticated = false,
}: {
  initial?: Profile;
  onMatch?: () => void;
  matching?: boolean;
  hasJobs?: boolean;
  onSubmit?: (p: Profile) => void;
  manualProfiles?: ManualSearchProfile[];
  authenticated?: boolean;
}) {
  const [value, setValue] = useState<Profile>(initial);
  return (
    <LangProvider>
      <SearchForm
        phase="idle"
        value={value}
        onChange={setValue}
        onSubmit={onSubmit ?? (() => undefined)}
        onMatch={onMatch}
        matching={matching}
        hasJobs={hasJobs}
        onWorkflowStart={() => undefined}
        manualProfiles={manualProfiles}
        authenticated={authenticated}
      />
    </LangProvider>
  );
}

describe("SearchForm is a controlled component", () => {
  it("meldet Tippen über onChange mit dem aktualisierten Profil", () => {
    const onChange = vi.fn();
    renderForm(empty, onChange, vi.fn());

    fireEvent.change(screen.getByLabelText("Skills"), { target: { value: "aws" } });
    expect(onChange).toHaveBeenCalledWith(baseProfile({ skills: "aws" }));

    fireEvent.change(screen.getByLabelText("Zielrolle"), { target: { value: "Frontend" } });
    expect(onChange).toHaveBeenCalledWith(baseProfile({ targetRoles: ["Frontend"] }));

    fireEvent.change(screen.getByLabelText("Suchort (Stadt oder PLZ)"), { target: { value: "Berlin" } });
    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ city: "Berlin", radiusKm: 5 }));
  });

  it("sendet getrimmte Werte über onSubmit", () => {
    const onSubmit = vi.fn();
    renderForm(
      baseProfile({ skills: " aws ", targetRoles: [" Frontend "], city: " Berlin " }),
      vi.fn(),
      onSubmit
    );

    fireEvent.click(screen.getByRole("button", { name: "Meine Treffer finden" }));
    expect(onSubmit).toHaveBeenCalledWith(baseProfile({ skills: "aws", targetRoles: ["Frontend"], city: "Berlin" }));
  });

  it("zeigt nach einem Remount weiterhin die Werte aus dem value-Prop", () => {
    const value: Profile = baseProfile({ skills: "aws", targetRoles: ["Frontend"], city: "Berlin" });

    const first = renderForm(value, vi.fn(), vi.fn());
    expect((screen.getByLabelText("Skills") as HTMLInputElement).value).toBe("aws");
    first.unmount();

    renderForm(value, vi.fn(), vi.fn());
    expect((screen.getByLabelText("Skills") as HTMLInputElement).value).toBe("aws");
    expect((screen.getByLabelText("Zielrolle") as HTMLInputElement).value).toBe("Frontend");
    expect((screen.getByLabelText("Suchort (Stadt oder PLZ)") as HTMLInputElement).value).toBe("Berlin");
  });
});

describe("MAYS-SEARCH-UX-02: saved profiles and optional fields", () => {
  const manualProfile: ManualSearchProfile = {
    id: "manual-1",
    schemaVersion: 1,
    name: "AWS Cloud Engineer",
    origin: "manual",
    searchConfig: baseProfile({
      skills: 'AWS, Terraform, "Cloud Architecture"',
      targetRoles: ["Cloud Engineer"],
      city: "Darmstadt",
    }),
    matchingPreferences: { requiredSkills: [], preferredSkills: [], excludedTerms: [] },
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
  };

  it("shows saved profiles only when authenticated and selection only prefills the form", () => {
    const onChange = vi.fn();
    const onSubmit = vi.fn();
    const { rerender } = render(
      <LangProvider>
        <SearchForm
          phase="idle"
          value={empty}
          onChange={onChange}
          onSubmit={onSubmit}
          onWorkflowStart={() => undefined}
          manualProfiles={[manualProfile]}
          authenticated={false}
        />
      </LangProvider>
    );
    expect(screen.queryByLabelText("Profil")).toBeNull();

    rerender(
      <LangProvider>
        <SearchForm
          phase="idle"
          value={empty}
          onChange={onChange}
          onSubmit={onSubmit}
          onWorkflowStart={() => undefined}
          manualProfiles={[manualProfile]}
          authenticated
        />
      </LangProvider>
    );
    fireEvent.change(screen.getByLabelText("Profil"), { target: { value: "manual-1" } });
    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({
      skills: 'AWS, Terraform, "Cloud Architecture"',
      targetRoles: ["Cloud Engineer"],
      city: "Darmstadt",
    }));
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("starts compact and keeps optional values when collapsed", () => {
    renderForm(empty, vi.fn(), vi.fn());
    const toggle = screen.getByRole("button", { name: "Such-Einstellungen anzeigen" });
    expect(toggle).toHaveAttribute("aria-expanded", "false");
    fireEvent.click(toggle);
    expect(screen.getByLabelText("Zielrolle")).toBeTruthy();
    fireEvent.change(screen.getByLabelText("Zielrolle"), { target: { value: "Engineer" } });
    fireEvent.click(screen.getByRole("button", { name: "Such-Einstellungen ausblenden" }));
    expect(screen.getByText("Filter aktiv")).toBeTruthy();
  });
});

describe("Eingabefeld löschen (×-Button)", () => {
  it("zeigt ein rotes × pro befülltem Eingabefeld", () => {
    renderForm(baseProfile({ skills: "aws", targetRoles: ["Frontend"], city: "Berlin" }), vi.fn(), vi.fn());
    fireEvent.click(screen.getByRole("button", { name: "Such-Einstellungen anzeigen" }));
    expect(screen.getAllByRole("button", { name: "Eingabe löschen" })).toHaveLength(3);
  });

  it("zeigt kein × bei leeren Eingabefeldern", () => {
    renderForm(empty, vi.fn(), vi.fn());
    expect(screen.queryByRole("button", { name: "Eingabe löschen" })).toBeNull();
  });

  it("Klick auf × leert Skills, Zielrolle und Stadt", () => {
    render(<StatefulForm initial={baseProfile({ skills: "aws", targetRoles: ["Frontend"], city: "Berlin" })} />);
    fireEvent.click(screen.getByRole("button", { name: "Such-Einstellungen anzeigen" }));
    const clears = screen.getAllByRole("button", { name: "Eingabe löschen" });
    expect(clears).toHaveLength(3);
    clears.forEach((btn) => fireEvent.click(btn));
    expect((screen.getByLabelText("Skills") as HTMLInputElement).value).toBe("");
    expect((screen.getByLabelText("Zielrolle") as HTMLInputElement).value).toBe("");
    expect((screen.getByLabelText("Suchort (Stadt oder PLZ)") as HTMLInputElement).value).toBe("");
    expect(screen.queryByRole("button", { name: "Eingabe löschen" })).toBeNull();
  });
});

describe("Explizites AI-Matching UI (Step 22)", () => {
  it("zeigt 'Mit KI bewerten' Button wenn hasJobs=true", () => {
    const onMatch = vi.fn();
    renderForm(baseProfile({ skills: "aws" }), vi.fn(), vi.fn(), onMatch, false, true);

    expect(screen.getByText("Mit KI bewerten")).toBeTruthy();
  });

  it("zeigt 'Mit KI bewerten' Button NICHT wenn hasJobs=false", () => {
    const onMatch = vi.fn();
    renderForm(empty, vi.fn(), vi.fn(), onMatch, false, false);

    expect(screen.queryByText("Mit KI bewerten")).toBeNull();
  });

  it("zeigt 'Stellen werden bewertet …' und deaktiviert Button während matching=true", () => {
    const onMatch = vi.fn();
    renderForm(baseProfile({ skills: "aws" }), vi.fn(), vi.fn(), onMatch, true, true);

    const matchButtons = screen.getAllByRole("button", { name: "Stellen werden bewertet …" });
    expect(matchButtons.length).toBeGreaterThan(0);
    matchButtons.forEach((btn) => expect((btn as HTMLButtonElement).disabled).toBe(true));
  });

  it("ruft onMatch auf beim Klick auf 'Mit KI bewerten'", () => {
    const onMatch = vi.fn();
    renderForm(baseProfile({ skills: "aws" }), vi.fn(), vi.fn(), onMatch, false, true);

    const matchButtons = screen.getAllByRole("button", { name: "Mit KI bewerten" });
    matchButtons.forEach((btn) => fireEvent.click(btn));
    expect(onMatch).toHaveBeenCalledTimes(matchButtons.length);
  });

  it("ruft onMatch NICHT auf wenn Button deaktiviert (matching=true)", () => {
    const onMatch = vi.fn();
    renderForm(baseProfile({ skills: "aws" }), vi.fn(), vi.fn(), onMatch, true, true);

    const matchButtons = screen.getAllByRole("button", { name: "Stellen werden bewertet …" });
    matchButtons.forEach((btn) => fireEvent.click(btn));
    expect(onMatch).not.toHaveBeenCalled();
  });
});

describe("BROWSER-BUG-03: Leerzeichen im manuellen Skill-Input", () => {
  it("ein normales Leerzeichen bleibt beim Tippen stehen und wird nicht entfernt", () => {
    const onChange = vi.fn();
    renderForm(empty, onChange, vi.fn());
    const input = screen.getByLabelText("Skills") as HTMLInputElement;

    fireEvent.change(input, { target: { value: "Spring " } });
    expect(input.value).toBe("Spring ");
    expect(onChange).toHaveBeenLastCalledWith(baseProfile({ skills: "Spring " }));

    fireEvent.change(input, { target: { value: "Spring Boot" } });
    expect(input.value).toBe("Spring Boot");
    expect(onChange).toHaveBeenLastCalledWith(baseProfile({ skills: "Spring Boot" }));
  });

  it("Multi-Word-Skills wie 'Machine Learning' / 'Amazon Web Services' sind tippbar", () => {
    render(<StatefulForm />);
    const input = screen.getByLabelText("Skills") as HTMLInputElement;

    fireEvent.change(input, { target: { value: "Machine Learning" } });
    expect(input.value).toBe("Machine Learning");

    fireEvent.change(input, { target: { value: "Amazon Web Services" } });
    expect(input.value).toBe("Amazon Web Services");
  });

  it("Leerzeichen löst keinen Submit aus; beim Absenden wird kommasepariert normalisiert", () => {
    const onSubmit = vi.fn();
    render(<StatefulForm onSubmit={onSubmit} />);
    const input = screen.getByLabelText("Skills") as HTMLInputElement;

    fireEvent.change(input, { target: { value: "Spring Boot" } });
    // Zwischen dem Tippen darf nichts abgesendet worden sein
    expect(onSubmit).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole("button", { name: "Meine Treffer finden" }));
    expect(onSubmit).toHaveBeenCalledWith(baseProfile({ skills: "Spring, Boot" }));
  });

  it("Anführungszeichen-Phrase bleibt ein Token (kommasepariert vorgefüllt)", () => {
    const onSubmit = vi.fn();
    render(<StatefulForm onSubmit={onSubmit} />);
    const input = screen.getByLabelText("Skills") as HTMLInputElement;

    fireEvent.change(input, { target: { value: 'tokenwordA tokenwordB "token wordX tokenwordZ", nexttoken' } });
    fireEvent.click(screen.getByRole("button", { name: "Meine Treffer finden" }));
    expect(onSubmit).toHaveBeenCalledWith(
      baseProfile({ skills: 'tokenwordA, tokenwordB, "token wordX tokenwordZ", nexttoken' })
    );
  });
});

describe("Suchparameter-Erweiterung (UI, Step 7)", () => {
  it("1: Umkreis-Dropdown mit 5/10/25/50/100 km wird angezeigt", () => {
    renderForm(empty, vi.fn(), vi.fn());
    const select = screen.getByLabelText("Umkreis") as HTMLSelectElement;
    expect(Array.from(select.options).map((o) => o.value)).toEqual(["", "5", "10", "25", "50", "100"]);
    expect(screen.getByText("5 km")).toBeTruthy();
    expect(screen.getByText("10 km")).toBeTruthy();
    expect(screen.getByText("25 km")).toBeTruthy();
    expect(screen.getByText("50 km")).toBeTruthy();
    expect(screen.getByText("100 km")).toBeTruthy();
  });

  it("2-5: Umkreis 5/10/25/50/100 km sind auswählbar und werden per onChange gemeldet", () => {
    const onChange = vi.fn();
    renderForm(empty, onChange, vi.fn());
    for (const radius of ["5", "10", "25", "50", "100"]) {
      fireEvent.change(screen.getByLabelText("Umkreis"), { target: { value: radius } });
      expect(onChange).toHaveBeenLastCalledWith(
        expect.objectContaining({ radiusKm: Number(radius) })
      );
    }
  });

  it("6-8: Arbeitsmodell-Checkboxen Remote/Hybrid/Vor Ort vorhanden", () => {
    renderForm(empty, vi.fn(), vi.fn());
    expect(screen.getByLabelText("Remote")).toBeTruthy();
    expect(screen.getByLabelText("Hybrid")).toBeTruthy();
    expect(screen.getByLabelText("Vor Ort")).toBeTruthy();
  });

  it("9: Arbeitsmodell-Mehrfachauswahl funktioniert", () => {
    render(<StatefulForm />);
    fireEvent.click(screen.getByLabelText("Remote"));
    expect((screen.getByLabelText("Remote") as HTMLInputElement).checked).toBe(true);
    fireEvent.click(screen.getByLabelText("Hybrid"));
    expect((screen.getByLabelText("Remote") as HTMLInputElement).checked).toBe(true);
    expect((screen.getByLabelText("Hybrid") as HTMLInputElement).checked).toBe(true);
  });

  it("10: Vollzeit ist standardmäßig aktiviert, Teilzeit nicht", () => {
    renderForm(empty, vi.fn(), vi.fn());
    expect((screen.getByLabelText("Vollzeit") as HTMLInputElement).checked).toBe(true);
    expect((screen.getByLabelText("Teilzeit") as HTMLInputElement).checked).toBe(false);
  });

  it("11: Teilzeit ist auswählbar", () => {
    render(<StatefulForm />);
    fireEvent.click(screen.getByLabelText("Teilzeit"));
    expect((screen.getByLabelText("Teilzeit") as HTMLInputElement).checked).toBe(true);
    expect((screen.getByLabelText("Vollzeit") as HTMLInputElement).checked).toBe(true);
  });

  it("12: Vollzeit + Teilzeit möglich; mindestens eine bleibt aktiv", () => {
    render(<StatefulForm />);
    fireEvent.click(screen.getByLabelText("Teilzeit"));
    expect((screen.getByLabelText("Vollzeit") as HTMLInputElement).checked).toBe(true);
    expect((screen.getByLabelText("Teilzeit") as HTMLInputElement).checked).toBe(true);
    fireEvent.click(screen.getByLabelText("Vollzeit"));
    expect((screen.getByLabelText("Vollzeit") as HTMLInputElement).checked).toBe(false);
    expect((screen.getByLabelText("Teilzeit") as HTMLInputElement).checked).toBe(true);
  });
});

describe("JM-SEARCH-UX-03: skills guidance", () => {
  it("shows the prominent heading, help text and examples while keeping the parser contract", () => {
    const onSubmit = vi.fn();
    render(<StatefulForm onSubmit={onSubmit} />);
    expect(screen.getByText("Welche Fähigkeiten bringst du mit?")).toBeInTheDocument();
    expect(screen.getByText("Gib deine Kenntnisse ein, z. B. Java, Python, AWS oder SQL.")).toBeInTheDocument();
    expect(screen.getByLabelText("Beispiele für Fähigkeiten").textContent).toContain("Java");
    const input = screen.getByLabelText("Skills") as HTMLInputElement;
    expect(input).toHaveAttribute("aria-describedby", "skills-help skills-examples");

    fireEvent.change(input, { target: { value: "Spring Boot" } });
    fireEvent.click(screen.getByRole("button", { name: "Meine Treffer finden" }));
    expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({ skills: "Spring, Boot" }));
  });
});

describe("JM-SEARCH-UX-03: 5 km default and radius intent", () => {
  const manualProfile = (
    id: string,
    radiusKm: number | null,
    city = "Berlin"
  ): ManualSearchProfile => ({
    id,
    schemaVersion: 1,
    name: id,
    origin: "manual",
    searchConfig: { ...baseProfile(), city, radiusKm },
    matchingPreferences: { requiredSkills: [], preferredSkills: [], excludedTerms: [] },
    createdAt: "2026-01-01T00:00:00.000Z",
    updatedAt: "2026-01-01T00:00:00.000Z",
  });

  it("keeps no radius without a location and sets 5 km on first location input", () => {
    const onSubmit = vi.fn();
    render(<StatefulForm onSubmit={onSubmit} />);
    const radius = screen.getByLabelText("Umkreis") as HTMLSelectElement;
    expect(radius.value).toBe("");

    fireEvent.click(screen.getByRole("button", { name: "Meine Treffer finden" }));
    expect(onSubmit).toHaveBeenCalledWith(expect.objectContaining({ city: "", radiusKm: null }));

    fireEvent.change(screen.getByLabelText("Suchort (Stadt oder PLZ)"), { target: { value: "Berlin" } });
    expect(radius.value).toBe("5");
    expect(screen.getByText(/Standardmäßig werden 5 km vorgeschlagen/)).toBeInTheDocument();
  });

  it("never overwrites a consciously selected 10 km radius on later location changes", () => {
    render(<StatefulForm />);
    const city = screen.getByLabelText("Suchort (Stadt oder PLZ)");
    const radius = screen.getByLabelText("Umkreis") as HTMLSelectElement;

    fireEvent.change(city, { target: { value: "Berlin" } });
    fireEvent.change(radius, { target: { value: "10" } });
    fireEvent.change(city, { target: { value: "Hamburg" } });

    expect(radius.value).toBe("10");
    expect(screen.getByText(/Aktuell sind 10 km ausgewählt/)).toBeInTheDocument();
  });

  it("keeps a consciously unlimited radius unlimited", () => {
    render(<StatefulForm />);
    const city = screen.getByLabelText("Suchort (Stadt oder PLZ)");
    const radius = screen.getByLabelText("Umkreis") as HTMLSelectElement;

    fireEvent.change(city, { target: { value: "Berlin" } });
    fireEvent.change(radius, { target: { value: "" } });
    fireEvent.change(city, { target: { value: "München" } });

    expect(radius.value).toBe("");
    expect(screen.getByText(/Aktuell ist die Entfernung nicht begrenzt/)).toBeInTheDocument();
  });

  it("clears an automatic 5 km radius when the location is removed", () => {
    render(<StatefulForm />);
    const city = screen.getByLabelText("Suchort (Stadt oder PLZ)");
    const radius = screen.getByLabelText("Umkreis") as HTMLSelectElement;

    fireEvent.change(city, { target: { value: "Berlin" } });
    expect(radius.value).toBe("5");
    const cityField = city.closest(".field") as HTMLElement;
    fireEvent.click(within(cityField).getByRole("button", { name: "Eingabe löschen" }));

    expect(radius.value).toBe("");
    expect(screen.getByText(/Standardmäßig werden 5 km vorgeschlagen/)).toBeInTheDocument();
  });

  it("preserves saved profile radii and saved unlimited profiles", () => {
    render(
      <StatefulForm
        authenticated
        manualProfiles={[manualProfile("Profil 50", 50), manualProfile("Profil egal", null)]}
      />
    );
    const profileSelect = screen.getByLabelText("Profil") as HTMLSelectElement;
    const city = screen.getByLabelText("Suchort (Stadt oder PLZ)");
    const radius = screen.getByLabelText("Umkreis") as HTMLSelectElement;

    fireEvent.change(profileSelect, { target: { value: "Profil 50" } });
    expect(radius.value).toBe("50");
    fireEvent.change(city, { target: { value: "Potsdam" } });
    expect(radius.value).toBe("50");

    fireEvent.change(profileSelect, { target: { value: "Profil egal" } });
    expect(radius.value).toBe("");
    fireEvent.change(city, { target: { value: "Dresden" } });
    expect(radius.value).toBe("");
  });

  it("disables the skills field while a search is running", () => {
    render(
      <LangProvider>
        <SearchForm
          phase="searching"
          value={empty}
          onChange={vi.fn()}
          onSubmit={vi.fn()}
          onWorkflowStart={() => undefined}
        />
      </LangProvider>
    );
    expect(screen.getByLabelText("Skills")).toBeDisabled();
  });
  it("shows the single activity indicator next to the visible search status and keeps the spinner", () => {
    renderForm(baseProfile({ skills: "aws" }), vi.fn(), vi.fn(), vi.fn(), false, false, "searching");
    expect(document.querySelector("#find-btn .spinner")).not.toBeNull();
    expect(document.querySelectorAll("#find-btn .activity-dots i").length).toBe(3);
    expect(document.querySelectorAll(".activity-dots").length).toBe(1);
  });

});
