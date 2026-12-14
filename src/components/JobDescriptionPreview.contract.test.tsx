/**
 * JM-UX-JOB-DETAIL-POLISH-04 — regression contract for the collapsed
 * description preview on the result cards (JDC-05, JDC-06, JDC-07, JDC-14).
 *
 * Scope / assumptions (TRACE: docs/reports/JM-UX-JOB-DETAIL-POLISH-04-COVERAGE-MATRIX.md)
 * - The preview builder is intentionally private in MatchCard.tsx and
 *   RemainingCard.tsx (no shared module by design). These tests therefore
 *   assert the OBSERVABLE summary text of a rendered card, never the private
 *   function.
 * - "Underlying description" means the `description` / `descriptionPlain`
 *   fields of the job object handed to the card. Those objects are the exact
 *   objects the production app passes in (no copy is made by the test before
 *   the immutability snapshot).
 * - All assertions are DOM/string based, deterministic, no network, no timers.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { cleanup, fireEvent, render } from "@testing-library/react";
import type { Job, Match } from "../types";
import { LangProvider } from "../i18n";
import MatchCard from "./MatchCard";
import RemainingCard from "./RemainingCard";
import { analyzeDescriptionEnding, normalizeDescriptionText } from "../lib/jobDescriptionReview";

vi.mock("../api", () => ({
  fetchJobDetails: vi.fn(),
  translateJobDescription: vi.fn(),
  fetchModels: vi.fn().mockResolvedValue({
    models: [],
    defaultModel: null,
    fallbackModel: null,
    recommendedModel: null,
    fallbackMaxAttempts: 3,
  }),
  setFallbackMaxAttempts: vi.fn(),
}));

import { fetchJobDetails } from "../api";

const PREVIEW_LABEL = "Stellenbeschreibung: ";

/** ~330 characters, terminal period, task + requirement signals. */
const LONG_COMPLETE =
  "Wir entwickeln zuverlässige Cloud-Systeme für unser Produkt. " +
  "Du bringst Erfahrung mit TypeScript, React und Node.js mit und unterstützt unser Team bei der Weiterentwicklung der Plattform. " +
  "Wir bieten abwechslungsreiche Aufgaben, moderne Technologien und die Möglichkeit, die Architektur selbst mitzugestalten.";

/** Same text, but the description visibly breaks off mid-sentence. */
const LONG_TRUNCATED = `${LONG_COMPLETE} Außerdem übernimmst du zusätzliche Aufgaben und`;

function makeJob(overrides: Partial<Job> = {}): Job {
  return {
    slug: "preview-job",
    title: "Frontend Engineer",
    company_name: "Nordlicht Systems GmbH",
    location: ["Berlin"],
    remote: false,
    tags: ["React", "TypeScript"],
    url: "https://example.invalid/jobs/preview-job",
    source: ["arbeitnow"],
    created_at: 1_765_000_000_000,
    language: "de",
    description: `<p>${LONG_COMPLETE}</p>`,
    descriptionPlain: LONG_COMPLETE,
    ...overrides,
  } as Job;
}

function makeMatch(overrides: Partial<Match> = {}): Match {
  return {
    score: 88,
    why: "",
    prepare: "",
    job: makeJob(),
    ...overrides,
  } as Match;
}

function deepFreeze<T>(value: T): T {
  if (value && typeof value === "object" && !Object.isFrozen(value)) {
    Object.freeze(value);
    for (const key of Object.keys(value as Record<string, unknown>)) {
      deepFreeze((value as Record<string, unknown>)[key]);
    }
  }
  return value;
}

type CardKind = "match" | "remaining";

function renderCard(kind: CardKind, job: Job) {
  try {
    localStorage.setItem("mj-lang", "de");
  } catch {
    /* noop */
  }
  if (kind === "match") {
    return render(
      <LangProvider>
        <MatchCard
          match={makeMatch({ job })}
          index={0}
          onGenerateLetter={() => undefined}
        />
      </LangProvider>,
    );
  }
  return render(
    <LangProvider>
      <RemainingCard job={job} />
    </LangProvider>,
  );
}

function detailsOf(container: HTMLElement): HTMLDetailsElement | null {
  return container.querySelector(
    "details.match-description, details.remaining-description-wrap",
  ) as HTMLDetailsElement | null;
}

function summaryTextOf(container: HTMLElement): string {
  const summary = detailsOf(container)?.querySelector("summary");
  return (summary?.textContent ?? "").replace(/\s+/g, " ").trim();
}

/**
 * The label + preview live in ONE text node (child 0); the quality indicator is
 * a sibling element and its glyph must never be read as part of the preview.
 */
function labelAndPreviewOf(container: HTMLElement): string {
  const summary = detailsOf(container)?.querySelector("summary");
  const first = summary?.childNodes[0];
  return (first?.textContent ?? "").replace(/\s+/g, " ").trim();
}

/** The preview is the summary text without its i18n label. */
function previewOf(container: HTMLElement): string {
  const text = labelAndPreviewOf(container);
  return text.startsWith(PREVIEW_LABEL) ? text.slice(PREVIEW_LABEL.length) : text;
}

function hasLoneSurrogate(value: string): boolean {
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i);
    if (code >= 0xd800 && code <= 0xdbff) {
      const next = value.charCodeAt(i + 1);
      if (!(next >= 0xdc00 && next <= 0xdfff)) return true;
      i += 1;
    } else if (code >= 0xdc00 && code <= 0xdfff) {
      return true;
    }
  }
  return false;
}

/**
 * Builds a complete text whose first 200 plain-text characters end on the
 * connector word "und" (so the *preview* looks like an aborted sentence) while
 * the full text continues and ends with a period.
 */
function completeTextWithTruncatedLookingPreview(): string {
  const lead = "Du entwickelst React-Anwendungen und betreust die Plattform. "; // 61 chars
  const filler = "a".repeat(127); // one long word, no spaces
  // lead(61) + filler(127) = 188, " und " => the connector sits at 189..191,
  // the next word starts at 193 and crosses the 200 character budget.
  const straddlingWord = "Durchsetzungsvermoegen";
  const head = `${lead}${filler} und ${straddlingWord}`;
  // Budget cut at 200 falls inside `straddlingWord`; the last space <= 200 is
  // the one before it, so the preview ends with "und …".
  expect(head.slice(0, 200).lastIndexOf(" ")).toBe(192);
  return `${head} weitere Aufgaben übernimmst du mit Begeisterung.`;
}

beforeEach(() => {
  vi.mocked(fetchJobDetails).mockReset();
  try {
    localStorage.setItem("mj-lang", "de");
  } catch {
    /* noop */
  }
});

afterEach(() => {
  cleanup();
  try {
    localStorage.clear();
  } catch {
    /* noop */
  }
});

describe("JM-UX-JOB-DETAIL-POLISH-04 JDC-05: the card preview never mutates the description", () => {
  for (const kind of ["match", "remaining"] as CardKind[]) {
    it(`${kind} card: rendering + expanding keeps the job text byte-identical`, () => {
      const job = makeJob();
      const before = JSON.stringify(job);
      // A mutation would throw in strict mode instead of silently changing data.
      deepFreeze(job);

      const { container, unmount } = renderCard(kind, job);

      const preview = previewOf(container);
      expect(preview.endsWith("…")).toBe(true);
      expect(preview).not.toContain("Architektur selbst mitzugestalten");

      // The source fields are untouched: no ellipsis was written back.
      expect(job.description).toBe(`<p>${LONG_COMPLETE}</p>`);
      expect(job.descriptionPlain).toBe(LONG_COMPLETE);
      expect(JSON.stringify(job)).toBe(before);

      // The full text is still available behind the disclosure.
      const details = detailsOf(container);
      expect(details).not.toBeNull();
      fireEvent.click(details!.querySelector("summary") as HTMLElement);
      expect(details!.open).toBe(true);
      expect(details!.querySelector(".html-content")).toHaveTextContent(
        "Architektur selbst mitzugestalten",
      );
      expect(details!.querySelector(".html-content")).toHaveTextContent("Wir entwickeln");
      unmount();
    });
  }
});

describe("JM-UX-JOB-DETAIL-POLISH-04 JDC-06: a preview ellipsis never decides the verdict", () => {
  for (const kind of ["match", "remaining"] as CardKind[]) {
    it(`${kind} card: a truncation-looking preview of a complete text stays unlabelled`, () => {
      const text = completeTextWithTruncatedLookingPreview();
      // Control: the lib judges the FULL text, not the first 200 characters.
      expect(analyzeDescriptionEnding(text).integrity).toBe("complete");
      expect(analyzeDescriptionEnding(text.slice(0, 200)).integrity).not.toBe("complete");

      const { container } = renderCard(
        kind,
        makeJob({ description: `<p>${text}</p>`, descriptionPlain: text }),
      );

      const preview = previewOf(container);
      // The preview really does end on a dangling connector…
      expect(preview.endsWith("und …")).toBe(true);
      // …and the card still does not claim a quality problem.
      expect(container.querySelector(".desc-quality")).toBeNull();
      expect(
        container.querySelector('[data-description-integrity="truncated"], [data-description-integrity="suspected"]'),
      ).toBeNull();
    });

    it(`${kind} card: a complete-looking preview of a truncated text keeps the truncated verdict`, () => {
      const { container } = renderCard(
        kind,
        makeJob({ description: `<p>${LONG_TRUNCATED}</p>`, descriptionPlain: LONG_TRUNCATED }),
      );

      const indicator = container.querySelector(".desc-quality");
      expect(indicator).not.toBeNull();
      // Not downgraded to "suspected" just because the preview ends in "…".
      expect(indicator).toHaveAttribute("data-description-integrity", "truncated");
      expect(previewOf(container).endsWith("…")).toBe(true);
    });

    it(`${kind} card: an explicit provider verdict survives the preview derivation`, () => {
      const providerComplete = renderCard(
        kind,
        makeJob({
          description: `<p>${LONG_TRUNCATED}</p>`,
          descriptionPlain: LONG_TRUNCATED,
          // Optional provider field, read by providerCompletenessFromJob().
          descriptionComplete: true,
        } as Partial<Job>),
      );
      expect(providerComplete.container.querySelector(".desc-quality")).toBeNull();
      cleanup();

      const providerTruncated = renderCard(
        kind,
        makeJob({
          description: `<p>${LONG_COMPLETE}</p>`,
          descriptionPlain: LONG_COMPLETE,
          descriptionTruncated: true,
        } as Partial<Job>),
      );
      expect(providerTruncated.container.querySelector(".desc-quality")).toHaveAttribute(
        "data-description-integrity",
        "truncated",
      );
    });
  }
});

describe("JM-UX-JOB-DETAIL-POLISH-04 JDC-07: HTML is not 'the long variant' of plain text", () => {
  const SHORT_TEXT = "Kurze Beschreibung mit React und TypeScript.";
  const MARKUP_HEAVY =
    `<div class="${"x".repeat(400)}" data-note="${"y".repeat(300)}">` +
    `<p><span>${SHORT_TEXT}</span></p></div>`;

  it("the preview budget is measured on text, not on markup", () => {
    // Derivation contract: the HTML and the plaintext variant normalise to the
    // same text, so neither can be "the long one".
    expect(normalizeDescriptionText(MARKUP_HEAVY)).toBe(SHORT_TEXT);
    expect(normalizeDescriptionText(MARKUP_HEAVY)).toBe(normalizeDescriptionText(SHORT_TEXT));
    expect(MARKUP_HEAVY.length).toBeGreaterThan(700);

    for (const kind of ["match", "remaining"] as CardKind[]) {
      const { container, unmount } = renderCard(
        kind,
        makeJob({ description: MARKUP_HEAVY, descriptionPlain: SHORT_TEXT }),
      );

      const preview = previewOf(container);
      // 46 characters of text: the 200 character budget is untouched.
      expect(preview).toBe(SHORT_TEXT);
      expect(preview).not.toContain("…");
      expect(preview).not.toMatch(/<\/?[a-z][^>]*>/i);
      unmount();
    }
  });

  it("HTML and plaintext variants of the same text produce the same preview", () => {
    for (const kind of ["match", "remaining"] as CardKind[]) {
      const fromHtml = renderCard(
        kind,
        makeJob({ description: MARKUP_HEAVY, descriptionPlain: SHORT_TEXT }),
      );
      const htmlSummary = summaryTextOf(fromHtml.container);
      cleanup();

      const fromPlain = renderCard(
        kind,
        makeJob({ description: SHORT_TEXT, descriptionPlain: SHORT_TEXT }),
      );
      const plainSummary = summaryTextOf(fromPlain.container);
      cleanup();

      expect(htmlSummary).toBe(plainSummary);
      expect(htmlSummary).toBe(`${PREVIEW_LABEL}${SHORT_TEXT}`);
    }
  });
});

describe("JM-UX-JOB-DETAIL-POLISH-04 JDC-14: Unicode and markup safety of the preview", () => {
  const UNICODE_HTML =
    "<p>Über uns: 👩🏽‍💻 Team &amp; Kultur — „Grüße“ aus 東京 🚀. " +
    `Kenntnisse in <strong>React</strong> und TypeScript. ${"🌍".repeat(60)}</p>` +
    "<script>ALERT_PREVIEW()</script><img src=x onerror=ALERT_IMG()>";

  it("keeps emoji and non-Latin text, drops markup and keeps entities decoded", () => {
    for (const kind of ["match", "remaining"] as CardKind[]) {
      const { container, unmount } = renderCard(
        kind,
        makeJob({
          description: UNICODE_HTML,
          descriptionPlain: normalizeDescriptionText(UNICODE_HTML),
        }),
      );

      const summary = detailsOf(container)?.querySelector("summary");
      expect(summary).not.toBeNull();
      const text = summaryTextOf(container);
      const preview = previewOf(container);

      // Observable safety: no tag, no entity residue, no script payload.
      expect(text).not.toMatch(/<\/?[a-z][^>]*>/i);
      expect(text).not.toContain("&amp;");
      expect(text).not.toContain("&lt;");
      expect(text).not.toContain("ALERT_PREVIEW");
      expect(text).not.toContain("ALERT_IMG");
      expect(summary!.querySelector("script, img, strong")).toBeNull();

      // Decoded text and Unicode survive the derivation.
      expect(preview).toContain("Team & Kultur");
      expect(preview).toContain("„Grüße“ aus 東京");
      expect(preview).toContain("🚀");
      expect(preview).toContain("👩🏽‍💻");

      // Well-formed UTF-16 and no replacement character at the budget cut.
      expect(hasLoneSurrogate(preview)).toBe(false);
      expect(preview).not.toContain("\uFFFD");

      // Budget still honoured with multi-byte content.
      expect(preview.length).toBeLessThanOrEqual(203);
      unmount();
    }
  });

  it("never renders the tooltip text as part of the preview", () => {
    const suspect = `Über uns: Team & Kultur. ${"🎯".repeat(40)} …`;
    const { container } = renderCard(
      "match",
      makeJob({ description: `<p>${suspect}</p>`, descriptionPlain: suspect }),
    );

    const indicator = container.querySelector(".desc-quality");
    expect(indicator).not.toBeNull();
    fireEvent.focus(indicator!.querySelector("button") as HTMLElement);
    const tip = container.querySelector(".desc-quality__tip");
    expect(tip).not.toBeNull();
    expect(previewOf(container)).not.toContain("Details in der Jobdetail-Ansicht.");
    expect(previewOf(container)).not.toContain("möglicherweise unvollständig");
  });

  it("F-01: cuts the preview on a code point when the 200-unit boundary falls inside an emoji", () => {
    // The 200 UTF-16 unit boundary lands between the high and low surrogate of
    // the rocket emoji (indices 199 and 200).
    const text = `${"a".repeat(199)}🚀 …`;
    expect(text.slice(0, 200).endsWith("\ud83d")).toBe(true);

    for (const kind of ["match", "remaining"] as CardKind[]) {
      const job = makeJob({ description: `<p>${text}</p>`, descriptionPlain: text });
      const before = job.description;
      const { container } = renderCard(kind, job);
      const preview = previewOf(container);

      expect(preview.endsWith("…")).toBe(true);
      expect(preview.length).toBeLessThanOrEqual(203);
      expect(hasLoneSurrogate(preview)).toBe(false);
      expect(preview).not.toContain("\uFFFD");
      // Original text untouched.
      expect(job.description).toBe(before);
      expect(job.descriptionPlain).toBe(text);
      cleanup();
    }
  });
});
