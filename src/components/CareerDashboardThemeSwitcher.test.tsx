import { useState } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { LangProvider } from "../i18n";
import CareerDashboardThemeSwitcher from "./CareerDashboardThemeSwitcher";
import type {
  CareerDashboardTheme,
  CareerDashboardThemeSelection,
} from "../lib/career/dashboardTheme";

interface HarnessProps {
  initialSelection?: CareerDashboardThemeSelection;
  effectiveTheme?: CareerDashboardTheme;
}

function Harness({
  initialSelection = "auto",
  effectiveTheme = "premium-light-2.5d",
  onChange,
}: HarnessProps & { onChange: (selection: CareerDashboardThemeSelection) => void }) {
  const [selection, setSelection] = useState<CareerDashboardThemeSelection>(initialSelection);
  return (
    <LangProvider>
      <CareerDashboardThemeSwitcher
        selection={selection}
        effectiveTheme={effectiveTheme}
        onChange={(next) => {
          setSelection(next);
          onChange(next);
        }}
      />
    </LangProvider>
  );
}

function renderSwitcher(props: HarnessProps = {}) {
  const onChange = vi.fn<(selection: CareerDashboardThemeSelection) => void>();
  const view = render(<Harness {...props} onChange={onChange} />);
  const trigger = screen.getByRole("combobox") as HTMLButtonElement;
  const list = screen.getByRole("listbox", { hidden: true });
  return { view, onChange, trigger, list };
}

function optionFor(list: HTMLElement, value: string): HTMLElement {
  const option = list.querySelector<HTMLElement>(`[data-career-theme-option="${value}"]`);
  if (!option) throw new Error(`missing option ${value}`);
  return option;
}

beforeEach(() => {
  localStorage.setItem("mj-lang", "de");
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("CareerDashboardThemeSwitcher — structure and labels (DE)", () => {
  it("renders one combobox trigger, a hidden listbox and Auto + four theme options with preview swatches", () => {
    const { trigger, list } = renderSwitcher();
    expect(trigger).toHaveAttribute("role", "combobox");
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(trigger).toHaveAttribute("aria-haspopup", "listbox");
    expect(trigger).toHaveAttribute("aria-controls", list.id);
    expect(trigger.className).toContain("career-dashboard-theme-switcher__trigger");
    expect(list.tagName).toBe("UL");
    expect(list.hidden).toBe(true);
    expect(list.className).toContain("career-dashboard-theme-switcher__menu");

    const labelledBy = trigger.getAttribute("aria-labelledby");
    expect(labelledBy).toBeTruthy();
    const labelledByIds = (labelledBy as string).split(/\s+/).filter(Boolean);
    expect(labelledByIds).toHaveLength(2);
    const [labelId, valueId] = labelledByIds;
    const hiddenLabel = document.getElementById(labelId);
    const hiddenValue = document.getElementById(valueId);
    expect(hiddenLabel?.textContent).toBe("Design-Thema des Career Dashboards");
    expect(hiddenValue?.textContent).toBe("Auto · Premium Light 2.5D");
    expect(hiddenValue?.className).toContain("career-dashboard-theme-switcher__visually-hidden");
    expect(list).toHaveAttribute("aria-labelledby", labelId);
    expect(
      screen.getByRole("combobox", {
        name: "Design-Thema des Career Dashboards Auto · Premium Light 2.5D",
      }),
    ).toBe(trigger);

    const options = list.querySelectorAll<HTMLElement>('[role="option"]');
    expect(options).toHaveLength(5);
    expect(Array.from(options).map((option) => option.dataset.careerThemeOption)).toEqual([
      "auto",
      "premium-light",
      "premium-indigo",
      "premium-light-2.5d",
      "premium-dark",
    ]);

    // Each option exposes a small preview swatch with the shared base class.
    for (const option of options) {
      const swatch = option.querySelector<HTMLElement>(".career-dashboard-theme-switcher__swatch");
      expect(swatch).not.toBeNull();
      expect(swatch?.classList.contains("career-dashboard-theme-switcher__swatch--option")).toBe(true);
      expect(swatch?.querySelectorAll(".career-dashboard-theme-switcher__swatch-bar")).toHaveLength(3);
      expect(option.querySelector("img")).toBeNull();
    }
    expect(
      optionFor(list, "premium-light").querySelector(".career-dashboard-theme-switcher__swatch")
        ?.className,
    ).toContain("career-dashboard-theme-switcher__swatch--premium-light");
    expect(
      optionFor(list, "premium-indigo").querySelector(".career-dashboard-theme-switcher__swatch")
        ?.className,
    ).toContain("career-dashboard-theme-switcher__swatch--premium-indigo");
    expect(
      optionFor(list, "premium-light-2.5d").querySelector(".career-dashboard-theme-switcher__swatch")
        ?.className,
    ).toContain("career-dashboard-theme-switcher__swatch--premium-light-2.5d");
    expect(
      optionFor(list, "premium-dark").querySelector(".career-dashboard-theme-switcher__swatch")
        ?.className,
    ).toContain("career-dashboard-theme-switcher__swatch--premium-dark");
    // Auto preview mirrors the effective theme's swatch.
    expect(
      optionFor(list, "auto").querySelector(".career-dashboard-theme-switcher__swatch")?.className,
    ).toContain("career-dashboard-theme-switcher__swatch--premium-light-2.5d");

    expect(optionFor(list, "auto")).toHaveTextContent("Auto");
    expect(optionFor(list, "auto")).toHaveTextContent("Folgt dem System · Premium Light 2.5D");
    expect(optionFor(list, "premium-light")).toHaveTextContent("Premium Light");
    expect(optionFor(list, "premium-light")).toHaveTextContent("Helle, leuchtende Premium-Fläche");
    expect(optionFor(list, "premium-light")).toHaveTextContent("S. 2");
    expect(optionFor(list, "premium-indigo")).toHaveTextContent("Tiefe Indigo-Bühne mit 2.5D-Glow");
    expect(optionFor(list, "premium-indigo")).toHaveTextContent("S. 3");
    expect(optionFor(list, "premium-light-2.5d")).toHaveTextContent("Helle Karten, raumtiefe Analytics-Panels");
    expect(optionFor(list, "premium-light-2.5d")).toHaveTextContent("S. 4");
    expect(optionFor(list, "premium-dark")).toHaveTextContent("Ruhige Graphit-Optik, fokussierte Akzente");
    expect(optionFor(list, "premium-dark")).toHaveTextContent("S. 5");
  });

  it("shows the effective theme in the Auto trigger label and swatch", () => {
    const { trigger } = renderSwitcher({ initialSelection: "auto", effectiveTheme: "premium-light-2.5d" });
    expect(trigger).toHaveTextContent("Auto · Premium Light 2.5D");
    expect(
      screen.getByRole("combobox", {
        name: "Design-Thema des Career Dashboards Auto · Premium Light 2.5D",
      }),
    ).toBe(trigger);
    const swatch = trigger.querySelector(".career-dashboard-theme-switcher__swatch--trigger");
    expect(swatch?.className).toContain("career-dashboard-theme-switcher__swatch--premium-light-2.5d");
  });

  it("shows the manual theme label and marks only the selected option with aria-selected", () => {
    const { trigger, list } = renderSwitcher({
      initialSelection: "premium-indigo",
      effectiveTheme: "premium-indigo",
    });
    expect(trigger).toHaveTextContent("Premium Indigo");
    expect(
      screen.getByRole("combobox", {
        name: "Design-Thema des Career Dashboards Premium Indigo",
      }),
    ).toBe(trigger);
    const labelledByIds = (trigger.getAttribute("aria-labelledby") ?? "").split(/\s+/).filter(Boolean);
    expect(document.getElementById(labelledByIds[1])?.textContent).toBe("Premium Indigo");
    const options = Array.from(list.querySelectorAll<HTMLElement>('[role="option"]'));
    expect(options.map((option) => option.getAttribute("aria-selected"))).toEqual([
      "false",
      "false",
      "true",
      "false",
      "false",
    ]);
    expect(optionFor(list, "premium-indigo").className).toContain(
      "career-dashboard-theme-switcher__option--selected",
    );
    expect(
      optionFor(list, "premium-indigo").querySelector(".career-dashboard-theme-switcher__option-check")
        ?.hasAttribute("hidden"),
    ).toBe(false);
    expect(
      optionFor(list, "premium-dark").querySelector(".career-dashboard-theme-switcher__option-check")
        ?.hasAttribute("hidden"),
    ).toBe(true);
  });
});

describe("CareerDashboardThemeSwitcher — pointer and keyboard interaction", () => {
  it("opens on click, selects an option, calls onChange, closes and returns focus", () => {
    const { trigger, list, onChange } = renderSwitcher();
    fireEvent.click(trigger);
    expect(trigger).toHaveAttribute("aria-expanded", "true");
    expect(list.hidden).toBe(false);

    fireEvent.click(optionFor(list, "premium-dark"));
    expect(onChange).toHaveBeenCalledTimes(1);
    expect(onChange).toHaveBeenCalledWith("premium-dark");
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(list.hidden).toBe(true);
    expect(document.activeElement).toBe(trigger);
    expect(trigger).toHaveTextContent("Premium Dark");
    expect(
      screen.getByRole("combobox", {
        name: "Design-Thema des Career Dashboards Premium Dark",
      }),
    ).toBe(trigger);
  });

  it("can reach all four themes through the switcher", () => {
    const { trigger, list, onChange } = renderSwitcher();
    const themes = ["premium-light", "premium-indigo", "premium-light-2.5d", "premium-dark"] as const;
    for (const theme of themes) {
      fireEvent.click(trigger);
      fireEvent.click(optionFor(list, theme));
    }
    expect(onChange.mock.calls.map((call) => call[0])).toEqual([...themes]);
    expect(trigger).toHaveTextContent("Premium Dark");
  });

  it("supports ArrowDown/ArrowUp/Home/End/Enter/Space/Escape/Tab keyboard navigation", () => {
    const { trigger, list, onChange } = renderSwitcher({
      initialSelection: "premium-indigo",
      effectiveTheme: "premium-indigo",
    });
    trigger.focus();
    fireEvent.keyDown(trigger, { key: "ArrowDown" });
    expect(trigger).toHaveAttribute("aria-expanded", "true");
    expect(list.hidden).toBe(false);
    // Opens on the selected option (premium-indigo = index 2).
    expect(trigger).toHaveAttribute("aria-activedescendant", `${list.id}-option-2`);
    expect(optionFor(list, "premium-indigo").className).toContain(
      "career-dashboard-theme-switcher__option--active",
    );

    fireEvent.keyDown(trigger, { key: "ArrowDown" });
    expect(trigger).toHaveAttribute("aria-activedescendant", `${list.id}-option-3`);
    fireEvent.keyDown(trigger, { key: "ArrowUp" });
    expect(trigger).toHaveAttribute("aria-activedescendant", `${list.id}-option-2`);
    fireEvent.keyDown(trigger, { key: "Home" });
    expect(trigger).toHaveAttribute("aria-activedescendant", `${list.id}-option-0`);
    fireEvent.keyDown(trigger, { key: "End" });
    expect(trigger).toHaveAttribute("aria-activedescendant", `${list.id}-option-4`);

    fireEvent.keyDown(trigger, { key: "ArrowUp" });
    expect(trigger).toHaveAttribute("aria-activedescendant", `${list.id}-option-3`);
    fireEvent.keyDown(trigger, { key: "Enter" });
    expect(onChange).toHaveBeenCalledWith("premium-light-2.5d");
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(document.activeElement).toBe(trigger);

    // Space opens again, Escape closes and keeps focus on the trigger.
    fireEvent.keyDown(trigger, { key: " " });
    expect(trigger).toHaveAttribute("aria-expanded", "true");
    fireEvent.keyDown(trigger, { key: "Escape" });
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(list.hidden).toBe(true);
    expect(document.activeElement).toBe(trigger);
    expect(onChange).toHaveBeenCalledTimes(1);

    // Tab closes the popup while open.
    fireEvent.click(trigger);
    expect(trigger).toHaveAttribute("aria-expanded", "true");
    fireEvent.keyDown(trigger, { key: "Tab" });
    expect(trigger).toHaveAttribute("aria-expanded", "false");
  });

  it("selects the active option with Space when the popup is open", () => {
    const { trigger, list, onChange } = renderSwitcher();
    fireEvent.keyDown(trigger, { key: "ArrowDown" });
    fireEvent.keyDown(trigger, { key: "ArrowDown" });
    expect(trigger).toHaveAttribute("aria-activedescendant", `${list.id}-option-1`);
    fireEvent.keyDown(trigger, { key: " " });
    expect(onChange).toHaveBeenCalledWith("premium-light");
    expect(trigger).toHaveAttribute("aria-expanded", "false");
  });

  it("closes on outside pointer down and updates active option on mouse enter", () => {
    const { trigger, list } = renderSwitcher();
    fireEvent.click(trigger);
    fireEvent.mouseEnter(optionFor(list, "premium-dark"));
    expect(trigger).toHaveAttribute("aria-activedescendant", `${list.id}-option-4`);
    fireEvent.mouseDown(document.body);
    expect(trigger).toHaveAttribute("aria-expanded", "false");
    expect(list.hidden).toBe(true);
  });
});

describe("CareerDashboardThemeSwitcher — English labels", () => {
  it("renders EN copy, descriptions and page abbreviations", () => {
    localStorage.setItem("mj-lang", "en");
    const { trigger, list } = renderSwitcher({ effectiveTheme: "premium-light" });
    const labelledByIds = (trigger.getAttribute("aria-labelledby") ?? "").split(/\s+/).filter(Boolean);
    expect(labelledByIds).toHaveLength(2);
    expect(document.getElementById(labelledByIds[0])?.textContent).toBe(
      "Career Dashboard design theme",
    );
    expect(document.getElementById(labelledByIds[1])?.textContent).toBe("Auto · Premium Light");
    expect(
      screen.getByRole("combobox", {
        name: "Career Dashboard design theme Auto · Premium Light",
      }),
    ).toBe(trigger);
    expect(trigger).toHaveTextContent("Auto · Premium Light");
    expect(optionFor(list, "auto")).toHaveTextContent("Follows the system · Premium Light");
    expect(optionFor(list, "premium-light")).toHaveTextContent("Bright, luminous premium surface");
    expect(optionFor(list, "premium-indigo")).toHaveTextContent("Deep indigo stage with 2.5D glow");
    expect(optionFor(list, "premium-light-2.5d")).toHaveTextContent(
      "Light cards, spatial analytics panels",
    );
    expect(optionFor(list, "premium-dark")).toHaveTextContent("Calm graphite look, focused accents");
    expect(optionFor(list, "premium-light")).toHaveTextContent("p. 2");
    expect(optionFor(list, "premium-dark")).toHaveTextContent("p. 5");
  });
});
