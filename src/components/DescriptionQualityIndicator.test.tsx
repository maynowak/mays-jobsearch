import { describe, expect, it, afterEach } from "vitest";
import { render, screen, cleanup, fireEvent, act } from "@testing-library/react";
import { readFileSync } from "node:fs";
import { resolve } from "node:path";
import DescriptionQualityIndicator from "./DescriptionQualityIndicator";
import { LangProvider } from "../i18n";

function renderIndicator(
  integrity: "complete" | "truncated" | "suspected" | "unknown",
  lang: "de" | "en" = "de"
) {
  try {
    localStorage.setItem("mj-lang", lang);
  } catch {
    /* noop */
  }
  return render(
    <LangProvider>
      <DescriptionQualityIndicator integrity={integrity} />
    </LangProvider>
  );
}

const stylesCss = readFileSync(resolve(process.cwd(), "src/styles.css"), "utf8")
  // Strip comments so a preceding comment never becomes part of a selector.
  .replace(/\/\*[\s\S]*?\*\//g, "");

/** All `selector { declarations }` pairs of the stylesheet (nested at-rules
 *  contribute their inner rules only). */
function cssRules(): Array<{ selector: string; body: string }> {
  return [...stylesCss.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((match) => ({
    selector: match[1].trim(),
    body: match[2],
  }));
}

describe("DescriptionQualityIndicator - verdict handling", () => {
  afterEach(() => {
    cleanup();
    try {
      localStorage.clear();
    } catch {
      /* noop */
    }
  });

  it("renders nothing for a complete description (never asserts a problem)", () => {
    const { container } = renderIndicator("complete");
    expect(container.querySelector(".desc-quality")).toBeNull();
    expect(screen.queryByRole("button")).toBeNull();
    expect(screen.queryByRole("tooltip")).toBeNull();
  });

  it("renders nothing when the ending is not determinable (unknown)", () => {
    const { container } = renderIndicator("unknown");
    expect(container.querySelector(".desc-quality")).toBeNull();
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("shows a yellow info glyph with a screenreader label for truncated", () => {
    renderIndicator("truncated");
    const trigger = screen.getByRole("button", {
      name: "Die Stellenbeschreibung ist unvollständig.",
    });
    expect(trigger.closest(".desc-quality")).toHaveAttribute(
      "data-description-integrity",
      "truncated"
    );
    // Never colour-only: the glyph carries an accessible text alternative.
    expect(trigger.querySelector(".desc-quality__glyph")).toHaveAttribute("aria-hidden", "true");
    expect(trigger.getAttribute("aria-label")).toBe("Die Stellenbeschreibung ist unvollständig.");
  });

  it("says 'possibly incomplete' for suspected (never a hard verdict)", () => {
    renderIndicator("suspected");
    expect(
      screen.getByRole("button", {
        name: "Die Stellenbeschreibung ist möglicherweise unvollständig.",
      })
    ).toBeInTheDocument();
  });

  it("uses the EN i18n label when the app language is English", () => {
    renderIndicator("truncated", "en");
    expect(
      screen.getByRole("button", { name: "The job description is incomplete." })
    ).toBeInTheDocument();
    renderIndicator("suspected", "en");
    expect(
      screen.getByRole("button", { name: "The job description may be incomplete." })
    ).toBeInTheDocument();
  });
});

describe("DescriptionQualityIndicator - popover accessibility", () => {
  afterEach(() => {
    cleanup();
    try {
      localStorage.clear();
    } catch {
      /* noop */
    }
  });

  it("opens on keyboard focus with aria-describedby and closes on Escape", () => {
    renderIndicator("truncated");
    const trigger = screen.getByRole("button", {
      name: "Die Stellenbeschreibung ist unvollständig.",
    });
    // LOW-1: a tooltip trigger is not a disclosure — no aria-expanded.
    expect(trigger.hasAttribute("aria-expanded")).toBe(false);
    expect(trigger.getAttribute("aria-describedby")).toBeNull();

    act(() => {
      trigger.focus();
    });
    const tip = screen.getByRole("tooltip");
    expect(trigger.hasAttribute("aria-expanded")).toBe(false);
    expect(trigger).toHaveAttribute("aria-describedby", tip.id);
    expect(tip).toHaveTextContent("Die Stellenbeschreibung ist unvollständig.");
    expect(tip).toHaveTextContent("Details in der Jobdetail-Ansicht.");

    fireEvent.keyDown(trigger, { key: "Escape" });
    expect(screen.queryByRole("tooltip")).toBeNull();
    expect(trigger.getAttribute("aria-describedby")).toBeNull();
    // Escape never moves or steals focus.
    expect(trigger).toHaveFocus();
  });

  it("opens on touch/click (tap) and dismisses on the next tap", () => {
    renderIndicator("suspected");
    const trigger = screen.getByRole("button", {
      name: "Die Stellenbeschreibung ist möglicherweise unvollständig.",
    });

    // Real tap sequence: pointer-down focuses the button before the click.
    fireEvent.mouseDown(trigger);
    act(() => {
      trigger.focus();
    });
    fireEvent.click(trigger);
    expect(screen.getByRole("tooltip")).toBeInTheDocument();

    fireEvent.mouseDown(trigger);
    fireEvent.click(trigger);
    expect(screen.queryByRole("tooltip")).toBeNull();
  });

  it("HIGH-2: a touch tap stays open even after a compatibility mouseenter", () => {
    renderIndicator("suspected");
    const wrap = document.querySelector(".desc-quality") as HTMLElement;
    const trigger = screen.getByRole("button", {
      name: "Die Stellenbeschreibung ist möglicherweise unvollständig.",
    });

    // Real order on a touch screen: pointer events, then the compatibility
    // mouseenter, then the click of the same tap.
    fireEvent.pointerEnter(wrap, { pointerType: "touch" });
    fireEvent.pointerDown(trigger, { pointerType: "touch" });
    fireEvent.mouseEnter(wrap);
    // The compatibility mouseenter must not pre-open (and so pre-close) it.
    expect(screen.queryByRole("tooltip")).toBeNull();

    act(() => {
      trigger.focus();
    });
    fireEvent.click(trigger, { pointerType: "touch" });
    expect(screen.getByRole("tooltip")).toBeInTheDocument();
    expect(trigger).toHaveAttribute("aria-describedby");

    // A second tap dismisses it.
    fireEvent.pointerDown(trigger, { pointerType: "touch" });
    fireEvent.click(trigger, { pointerType: "touch" });
    expect(screen.queryByRole("tooltip")).toBeNull();
  });

  it("D03: compatibility mouseleave after a touch tap does not close the tooltip", () => {
    renderIndicator("suspected");
    const wrap = document.querySelector(".desc-quality") as HTMLElement;
    const trigger = screen.getByRole("button", {
      name: "Die Stellenbeschreibung ist möglicherweise unvollständig.",
    });

    // Measured Chromium touch-emulation order: pointerenter(touch),
    // pointerdown(touch), focus, click(touch), then mouseleave (no pointerType).
    fireEvent.pointerEnter(wrap, { pointerType: "touch" });
    fireEvent.pointerDown(trigger, { pointerType: "touch" });
    fireEvent.mouseDown(trigger);
    act(() => {
      trigger.focus();
    });
    fireEvent.click(trigger, { pointerType: "touch" });
    expect(screen.getByRole("tooltip")).toBeInTheDocument();

    fireEvent.mouseOut(wrap);
    fireEvent.mouseLeave(wrap);
    expect(screen.getByRole("tooltip")).toBeInTheDocument();

    // The documented second tap still dismisses it.
    fireEvent.pointerDown(trigger, { pointerType: "touch" });
    fireEvent.click(trigger, { pointerType: "touch" });
    expect(screen.queryByRole("tooltip")).toBeNull();
  });

  it("D03: keyboard focus plus Enter/Space activation keeps the tooltip open", () => {
    renderIndicator("truncated");
    const trigger = screen.getByRole("button", {
      name: "Die Stellenbeschreibung ist unvollständig.",
    });
    act(() => {
      trigger.focus();
    });
    expect(screen.getByRole("tooltip")).toBeInTheDocument();

    // Native Enter/Space activation fires click without a preceding pointerdown.
    fireEvent.click(trigger);
    expect(screen.getByRole("tooltip")).toBeInTheDocument();
    fireEvent.click(trigger);
    expect(screen.getByRole("tooltip")).toBeInTheDocument();

    // Escape remains the keyboard close action.
    fireEvent.keyDown(trigger, { key: "Escape" });
    expect(screen.queryByRole("tooltip")).toBeNull();
  });

  it("HIGH-2: a hover-open survives the click that follows it", () => {
    renderIndicator("truncated");
    const wrap = document.querySelector(".desc-quality") as HTMLElement;
    const trigger = screen.getByRole("button", {
      name: "Die Stellenbeschreibung ist unvollständig.",
    });

    fireEvent.pointerEnter(wrap, { pointerType: "mouse" });
    expect(screen.getByRole("tooltip")).toBeInTheDocument();

    fireEvent.mouseDown(trigger);
    act(() => {
      trigger.focus();
    });
    fireEvent.click(trigger);
    expect(screen.getByRole("tooltip")).toBeInTheDocument();
  });

  it("LOW-1: the tooltip text never joins the summary accessible name", () => {
    renderIndicator("truncated");
    const trigger = screen.getByRole("button", {
      name: "Die Stellenbeschreibung ist unvollständig.",
    });
    act(() => {
      trigger.focus();
    });
    const tip = screen.getByRole("tooltip");
    // role="tooltip" stays (MatchCard/RemainingCard contract), but its text is
    // hidden from name computation so it is not part of <summary>'s name.
    expect(tip.querySelectorAll('[aria-hidden="true"]')).toHaveLength(2);
    expect(tip.textContent).toContain("Die Stellenbeschreibung ist unvollständig.");
  });

  it("dismisses on blur (tap outside) without trapping focus", () => {
    renderIndicator("truncated");
    const trigger = screen.getByRole("button", {
      name: "Die Stellenbeschreibung ist unvollständig.",
    });
    act(() => {
      trigger.focus();
    });
    expect(screen.getByRole("tooltip")).toBeInTheDocument();

    act(() => {
      trigger.blur();
    });
    expect(screen.queryByRole("tooltip")).toBeNull();

    // The popover contains no focusable element: focus stays on the trigger.
    act(() => {
      trigger.focus();
    });
    const tip = screen.getByRole("tooltip");
    expect(
      tip.querySelectorAll("button, a, input, select, textarea, [tabindex]").length
    ).toBe(0);
    expect(trigger).toHaveFocus();
  });

  it("opens on hover and closes when the pointer leaves", () => {
    const { container } = renderIndicator("truncated");
    const wrap = container.querySelector(".desc-quality") as HTMLElement;
    fireEvent.pointerEnter(wrap, { pointerType: "mouse" });
    expect(screen.getByRole("tooltip")).toBeInTheDocument();
    fireEvent.pointerLeave(wrap, { pointerType: "mouse" });
    expect(screen.queryByRole("tooltip")).toBeNull();
  });

  it("never hover-opens for a touch pointer (HIGH-2)", () => {
    const { container } = renderIndicator("truncated");
    const wrap = container.querySelector(".desc-quality") as HTMLElement;
    fireEvent.pointerEnter(wrap, { pointerType: "touch" });
    expect(screen.queryByRole("tooltip")).toBeNull();
  });
});

describe("DescriptionQualityIndicator - card styles (source assertions)", () => {
  const rules = cssRules();

  it("keeps the indicator inline and layout-agnostic (grid and list identical)", () => {
    const own = rules.find((rule) => rule.selector === ".desc-quality");
    expect(own).toBeDefined();
    expect(own?.body).toMatch(/position:\s*relative/);
    expect(own?.body).toMatch(/display:\s*inline-flex/);
    // Not scoped to a list/grid layout class (A9).
    expect(
      rules.filter((rule) => /desc-quality/.test(rule.selector) && /match-list|remaining-list|--grid/.test(rule.selector))
    ).toHaveLength(0);
    // The popover is absolutely positioned, so it adds no card height (A5).
    const tip = rules.find((rule) => rule.selector === ".desc-quality__tip");
    expect(tip?.body).toMatch(/position:\s*absolute/);
  });

  it("keeps the in-card hint quiet instead of a filled warning block", () => {
    const hint = rules.find((rule) => rule.selector === ".job-description-hint");
    expect(hint).toBeDefined();
    expect(hint?.body).toMatch(/background:\s*transparent/);
    expect(hint?.body).not.toMatch(/color-mix/);
  });

  it("renders the load error with its own class, icon and red token (A7)", () => {
    const error = rules.find((rule) => rule.selector === ".remaining-detail-error");
    expect(error?.body).toMatch(/color:\s*var\(--red\)/);
    const icon = rules.find((rule) => rule.selector === ".remaining-detail-error__icon");
    expect(icon?.body).toMatch(/background:\s*var\(--red\)/);
    // The data-quality hint keeps the amber rule — the two never share styling.
    const hint = rules.find((rule) => rule.selector === ".job-description-hint");
    expect(hint?.body).toMatch(/border-left:\s*3px solid var\(--amber\)/);
  });

  it("wraps long company names instead of ellipsising or overflowing (D11)", () => {
    const companyRules = rules.filter(
      (rule) => /(^|[\s,])\.company\b|remaining-company/.test(rule.selector)
    );
    expect(companyRules.length).toBeGreaterThan(0);
    expect(
      companyRules.some((rule) => /overflow-wrap:\s*anywhere/.test(rule.body))
    ).toBe(true);
    expect(
      companyRules.some((rule) => /max-width:\s*100%/.test(rule.body))
    ).toBe(true);
    for (const rule of companyRules) {
      expect(rule.body).not.toMatch(/text-overflow:\s*ellipsis/);
      expect(rule.body).not.toMatch(/white-space:\s*nowrap/);
    }
  });

  it("aligns card actions in one flex row that wraps gracefully (D12)", () => {
    const layout = rules.find(
      (rule) => /\.match-card \.job-actions/.test(rule.selector) && /display:\s*flex/.test(rule.body)
    );
    expect(layout).toBeDefined();
    expect(layout?.body).toMatch(/flex-wrap:\s*wrap/);
    expect(layout?.body).not.toMatch(/grid-template-columns/);
    // Items share the row where they fit and wrap otherwise.
    const children = rules.find(
      (rule) =>
        /\.match-card \.job-actions > \*/.test(rule.selector) &&
        /flex:\s*1 1 auto/.test(rule.body)
    );
    expect(children).toBeDefined();
    // No forced two-column grid for the card action bars any more.
    for (const rule of rules.filter((r) => /\.job-actions/.test(r.selector))) {
      expect(rule.body).not.toMatch(/grid-template-columns/);
    }
  });

  it("uses a tighter grid gap without forcing card heights (D13)", () => {
    const gridRules = rules.filter((rule) => /match-list--grid/.test(rule.selector));
    expect(gridRules.some((rule) => /gap:\s*14px/.test(rule.body))).toBe(true);
    for (const rule of gridRules) {
      expect(rule.body).not.toMatch(/height:\s*100%/);
      expect(rule.body).not.toMatch(/height:\s*\d+px/);
    }
    // The content-driven height rule is still in charge.
    expect(
      gridRules.some((rule) => /height:\s*auto/.test(rule.body))
    ).toBe(true);
  });
});
