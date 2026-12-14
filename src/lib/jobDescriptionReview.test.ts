import { afterEach, describe, expect, it, vi } from "vitest";
import type { Job } from "../types";
import {
  MAX_DESCRIPTION_INPUT_LENGTH,
  analyzeDescriptionEnding,
  buildDescriptionReview,
  checkPlausibility,
  descriptionTextForEndingReview,
  evaluateDescription,
  looksTruncated,
  normalizeDescriptionText,
  resolveDescriptionIntegrity,
  type DescriptionIntegrity,
} from "./jobDescriptionReview";

const fullOriginal =
  "Du entwickelst React-Anwendungen und betreust unsere Frontend-Plattform. " +
  "Du hast mindestens 3 Jahre Erfahrung mit TypeScript und React. " +
  "Kenntnisse in CSS und barrierefreiem Webdesign sind erforderlich.";

const job: Job = {
  slug: "frontend-role",
  title: "Frontend Engineer",
  company_name: "Example GmbH",
  location: ["Berlin"],
  remote: false,
  tags: ["React", "TypeScript"],
  url: "https://example.invalid/jobs/frontend-role",
  source: ["arbeitnow"],
  description: `<p>${fullOriginal}</p>`,
  descriptionPlain: fullOriginal,
};

describe("JM-COVER-LETTER-02: deterministic description review", () => {
  it("classifies a full description as sufficient", () => {
    expect(evaluateDescription(fullOriginal).completeness).toBe("sufficient");
  });

  it("classifies a short, low-information text as limited", () => {
    expect(evaluateDescription("Great team. Apply now.").completeness).toBe("limited");
  });

  it("classifies an empty description as missing", () => {
    expect(evaluateDescription("").completeness).toBe("missing");
    expect(evaluateDescription("   ").completeness).toBe("missing");
  });

  it("recognizes a few precise requirements as sufficient", () => {
    const text = "Du hast 3 Jahre Erfahrung mit React und TypeScript.";
    expect(evaluateDescription(text).completeness).toBe("sufficient");
  });

  it("does not treat a marketing-only text as sufficient", () => {
    const text = "Wir bieten ein tolles Team, Obstkorb und Team Events. ".repeat(8);
    expect(evaluateDescription(text).completeness).not.toBe("sufficient");
  });

  it("detects placeholders and repetition as limited/missing", () => {
    expect(evaluateDescription("Lorem ipsum TODO").completeness).toBe("missing");
    expect(evaluateDescription("React React React React React React React React React React React React React React React React React React React React React React React React React React React React").completeness).not.toBe("sufficient");
  });

  it("marks a matching enrichment as plausible", () => {
    const result = checkPlausibility(
      job,
      "Position als Frontend Engineer bei Example GmbH in Berlin. Du entwickelst React-Anwendungen und hast Erfahrung mit TypeScript."
    );
    expect(result.status).toBe("plausible");
    expect(result.companyMatch).toBe(true);
    expect(result.titleMatch).toBe(true);
    expect(result.locationMatch).toBe(true);
    expect(result.tagMatches).toBeGreaterThan(0);
  });

  it("does not require an employer name for a plausible match", () => {
    const result = checkPlausibility(
      job,
      "Frontend Engineer in Berlin. Du entwickelst React-Anwendungen und hast Erfahrung mit TypeScript."
    );
    expect(result.status).toBe("plausible");
    expect(result.companyMatch).toBe(false);
  });

  it("flags a clearly different employer as mismatch", () => {
    const result = checkPlausibility(
      job,
      "Position als Frontend Engineer bei Other AG in Berlin. Du entwickelst React-Anwendungen."
    );
    expect(result.status).toBe("mismatch");
    expect(result.explicitCompanyMismatch).toBe(true);
  });

  it("flags a clearly different role as mismatch", () => {
    const result = checkPlausibility(
      job,
      "Position als Backend Engineer bei Example GmbH. Du entwickelst Java-Anwendungen."
    );
    expect(result.status).toBe("mismatch");
    expect(result.explicitRoleMismatch).toBe(true);
  });

  it("returns uncertain when there are not enough signals", () => {
    const result = checkPlausibility(job, "Wir suchen eine motivierte Person mit Erfahrung und Teamgeist.");
    expect(result.status).toBe("uncertain");
  });

  it("selects the original description on a mismatch", () => {
    const review = buildDescriptionReview({
      job,
      enrichedInput: "Position als Backend Engineer bei Other AG. Du entwickelst Java-Anwendungen.",
    });
    expect(review.selected?.origin).toBe("original");
    expect(review.selected?.text).toBe(fullOriginal);
    expect(review.confirmation).toBe("none");
  });

  it("requires confirmation for an uncertain enrichment", () => {
    const review = buildDescriptionReview({
      job,
      enrichedInput: "Wir suchen eine motivierte Person mit Erfahrung und Teamgeist.",
    });
    expect(review.confirmation).toBe("required");
    expect(review.selected?.origin).toBe("original");
  });

  it("uses a confirmed uncertain enrichment as user-supplied", () => {
    const review = buildDescriptionReview({
      job,
      enrichedInput: "Wir suchen eine motivierte Person mit Erfahrung und Teamgeist.",
      confirmed: true,
    });
    expect(review.confirmation).toBe("confirmed");
    expect(review.selected?.origin).toBe("user_supplied");
  });

  it("returns insufficient when both texts lack a usable description", () => {
    const emptyJob = { ...job, description: "", descriptionPlain: "" };
    const review = buildDescriptionReview({ job: emptyJob, enrichedInput: "Kurz." });
    expect(review.insufficient).toBe(true);
    expect(review.selected).toBeNull();
  });

  it("normalizes and strips HTML/script content without executing it", () => {
    const normalized = normalizeDescriptionText(
      "<p>Frontend Engineer bei Example GmbH</p><script>alert('x')</script><img src=x onerror=alert(1)>"
    );
    expect(normalized).toContain("Frontend Engineer");
    expect(normalized).not.toContain("<script");
    expect(normalized).not.toContain("alert");
    expect(normalized).not.toContain("<img");
    expect(normalized.length).toBeLessThanOrEqual(MAX_DESCRIPTION_INPUT_LENGTH);
  });

  it("strips script payloads for all end-tag spellings and decodes entities", () => {
    const normalized = normalizeDescriptionText(
      "<p>A &amp; B</p><script>ALERT_1()</script ><script>ALERT_2()</SCRIPT\n>" +
        "<style>.x{content:'ALERT_3'}</style><noscript>ALERT_4</noscript><iframe src=x>ALERT_5</iframe>"
    );
    expect(normalized).toContain("A & B");
    for (const leaked of ["ALERT_1", "ALERT_2", "ALERT_3", "ALERT_4", "ALERT_5", "<script", "<style"]) {
      expect(normalized).not.toContain(leaked);
    }
  });

  it("keeps plain comparison text instead of dropping it as markup", () => {
    expect(normalizeDescriptionText("<p>2 < 3 und 4 > 1</p>")).toContain("2 < 3 und 4 > 1");
  });

  it("strips double-encoded markup instead of exposing raw tags", () => {
    const normalized = normalizeDescriptionText(
      "&amp;lt;p&amp;gt;AWS &amp;amp; Terraform&amp;lt;/p&amp;gt;&amp;lt;p&amp;gt;Erfahrung mit Kubernetes&amp;lt;/p&amp;gt;"
    );
    expect(normalized).toBe("AWS & Terraform\n\nErfahrung mit Kubernetes");
    expect(normalized).not.toContain("&lt;");
    expect(normalized).not.toContain("<p>");
  });

  it("keeps comparison text without leaking closing tags", () => {
    const normalized = normalizeDescriptionText("<p>Gehalt &lt; 80k.</p><p>Weiter &gt; 3.</p>");
    expect(normalized).toContain("Gehalt < 80k.");
    expect(normalized).toContain("Weiter > 3.");
    expect(normalized).not.toContain("</p>");
  });

  it("handles a multilingual description", () => {
    const result = checkPlausibility(
      job,
      "Frontend Engineer / Frontend-Entwickler in Berlin. You will develop React applications and have experience with TypeScript. Du entwickelst React-Anwendungen."
    );
    expect(result.status).toBe("plausible");
  });
});

// JM-UX-JOB-DETAIL-POLISH-04 — WG-B description quality contract.
// B01–B12 are bound regressions from docs/reports/JM-UX-JOB-DETAIL-POLISH-04-QA-PLAN.md.
const QUALITY_BODY =
  "Du entwickelst React-Anwendungen und betreust unsere Frontend-Plattform. " +
  "Du hast mindestens 3 Jahre Erfahrung mit TypeScript und React sowie Kenntnisse in CSS.";

function integrityOf(value: string): DescriptionIntegrity | undefined {
  return evaluateDescription(value).integrity;
}

afterEach(() => {
  vi.restoreAllMocks();
});

describe("JM-UX-JOB-DETAIL-POLISH-04: description quality contract", () => {
  it("B01: treats a postal-address ending as complete", () => {
    const text = `${QUALITY_BODY}\n\nKontakt\nMusterstraße 12\n10115 Berlin`;
    const evaluation = evaluateDescription(text);

    expect(evaluation.integrity).toBe("complete");
    expect(evaluation.completeness).toBe("sufficient");
    expect(evaluation.integritySignals).toContain("postal_address");
  });

  it("B02: treats a contact-data ending as complete", () => {
    const endings = [
      `${QUALITY_BODY}\n\nJetzt bewerben: jobs@example.de`,
      `${QUALITY_BODY}\n\nFragen? Telefon: +49 30 1234567`,
      `${QUALITY_BODY}\n\nMehr unter https://example.de/karriere`,
    ];

    for (const text of endings) {
      const evaluation = evaluateDescription(text);
      expect(evaluation.integrity).toBe("complete");
      expect(evaluation.integritySignals).toContain("contact_block");
    }
  });

  it("B03: treats a complete enumeration without a final period as complete", () => {
    const text =
      `${QUALITY_BODY}\n\nDeine Aufgaben:\n` +
      "• React-Komponenten entwickeln\n" +
      "• TypeScript-Schnittstellen pflegen\n" +
      "• Code-Reviews durchführen";
    const evaluation = evaluateDescription(text);

    expect(evaluation.integrity).toBe("complete");
    expect(evaluation.completeness).toBe("sufficient");
    expect(evaluation.integritySignals).toContain("complete_list_item");
  });

  it("B04: ignores an ellipsis inside the text", () => {
    const text = `${QUALITY_BODY}\n\nWeitere Aufgaben wie … und weitere Benefits folgen.`;
    const evaluation = evaluateDescription(text);

    expect(evaluation.integrity).toBe("complete");
    expect(evaluation.integrity).not.toBe("truncated");
    expect(evaluation.integritySignals).toContain("internal_ellipsis");
    expect(evaluation.integritySignals).not.toContain("trailing_ellipsis");
  });

  it("B05: caps a trailing ellipsis after a complete statement at suspected", () => {
    const texts = [
      `${QUALITY_BODY} Wir freuen uns auf deine Bewerbung. …`,
      `${QUALITY_BODY} Der Betrieb erfolgt rund um die Uhr …`,
    ];

    for (const text of texts) {
      const evaluation = evaluateDescription(text);
      expect(evaluation.integrity).toBe("suspected");
      expect(evaluation.integrity).not.toBe("truncated");
      expect(evaluation.integritySignals).toContain("trailing_ellipsis");
    }
  });

  it("B06: classifies a mid-sentence cut as truncated", () => {
    const betweenWords = evaluateDescription(
      `${QUALITY_BODY} Außerdem arbeitest du mit modernen Frameworks und`
    );
    expect(betweenWords.integrity).toBe("truncated");
    expect(betweenWords.completeness).toBe("limited");
    expect(betweenWords.integritySignals).toContain("dangling_connector");

    const midWord = evaluateDescription(
      `${QUALITY_BODY} Du arbeitest mit modernen Frameworks der Frontend-`
    );
    expect(midWord.integrity).toBe("truncated");
    expect(midWord.integritySignals).toContain("trailing_hyphen");
  });

  it("B07: provider completeness takes precedence over text heuristics", () => {
    const dangling = `${QUALITY_BODY} Außerdem arbeitest du mit modernen Frameworks und`;
    const providerComplete = evaluateDescription(dangling, { providerCompleteness: "complete" });
    expect(providerComplete.integrity).toBe("complete");
    expect(providerComplete.completeness).toBe("sufficient");
    expect(providerComplete.integritySignals).toEqual(["provider"]);

    const providerTruncated = evaluateDescription(QUALITY_BODY, { providerCompleteness: "truncated" });
    expect(providerTruncated.integrity).toBe("truncated");
    expect(providerTruncated.completeness).toBe("limited");

    const jobWithFlag = { ...job, descriptionCompleteness: "truncated" } as unknown as Job;
    const flagged = buildDescriptionReview({ job: jobWithFlag, enrichedInput: "" });
    expect(flagged.original.integrity).toBe("truncated");
    expect(flagged.original.integritySignals).toEqual(["provider"]);

    const enrichedText =
      "Position als Frontend Engineer bei Example GmbH in Berlin. Du entwickelst React-Anwendungen und";
    const enrichedReview = buildDescriptionReview({
      job,
      enrichedInput: enrichedText,
      enrichedProviderCompleteness: "complete",
    });
    expect(enrichedReview.enriched?.integrity).toBe("complete");
    expect(analyzeDescriptionEnding(dangling, { providerCompleteness: "complete" }).source).toBe(
      "provider"
    );
  });

  // B08/B09 provider routing is integration-tested in
  // src/components/JobDetailDialog.completeness.test.tsx (T02, dialog workgroup).
  // At unit level this file asserts that the review itself never loads anything.
  it("B08 (unit scope): an empty Arbeitsagentur text is missing/unknown without a request", () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    const emptyBa = {
      ...job,
      source: ["arbeitsagentur"],
      description: "",
      descriptionPlain: "",
    } as Job;
    const review = buildDescriptionReview({ job: emptyBa, enrichedInput: "" });

    expect(review.original.completeness).toBe("missing");
    expect(review.original.integrity).toBe("unknown");
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("B09 (unit scope): an Adzuna-like truncated text triggers no request", () => {
    const fetchSpy = vi.spyOn(globalThis, "fetch");
    const text = `${QUALITY_BODY} Der Betrieb erfolgt rund um die Uhr …`;
    const adzuna = { ...job, source: ["adzuna"], description: text, descriptionPlain: text } as Job;
    const review = buildDescriptionReview({ job: adzuna, enrichedInput: "" });

    expect(review.original.integrity).toBe("suspected");
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("B10: re-evaluates a loaded text anew instead of caching a verdict per slug", () => {
    const truncatedText = `${QUALITY_BODY} Außerdem arbeitest du mit modernen Frameworks und`;
    const completeText =
      "Position als Frontend Engineer bei Example GmbH in Berlin. " +
      "Du entwickelst React-Anwendungen und betreust die Frontend-Plattform. " +
      "Du hast Erfahrung mit TypeScript und React.";

    const first = buildDescriptionReview({ job, enrichedInput: truncatedText, confirmed: true });
    const second = buildDescriptionReview({ job, enrichedInput: completeText, confirmed: true });

    expect(first.jobSlug).toBe(second.jobSlug);
    expect(first.enriched?.integrity).toBe("truncated");
    expect(second.enriched?.integrity).toBe("complete");
    expect(second.enriched).not.toBe(first.enriched);
  });

  it("B11: a single ambiguous signal never yields truncated", () => {
    const missingPeriod = evaluateDescription(
      `${QUALITY_BODY} Das Team arbeitet agil mit modernen React`
    );
    expect(missingPeriod.integrity).toBe("suspected");
    expect(missingPeriod.integrity).not.toBe("truncated");
    expect(missingPeriod.integritySignals).toContain("missing_terminal_punctuation");
    expect(missingPeriod.integritySignals).not.toContain("dangling_connector");

    const trailingEllipsis = evaluateDescription(`${QUALITY_BODY} Wir freuen uns …`);
    expect(trailingEllipsis.integrity).toBe("suspected");
    expect(trailingEllipsis.integrity).not.toBe("truncated");
  });

  it("B12: the review exposes the best available text for downstream handoff", () => {
    const completeEnriched =
      "Position als Frontend Engineer bei Example GmbH in Berlin. " +
      "Du entwickelst React-Anwendungen und hast Erfahrung mit TypeScript.";
    const plausible = buildDescriptionReview({ job, enrichedInput: completeEnriched });
    expect(plausible.selected?.origin).toBe("enriched");
    expect(plausible.selected?.text).toBe(completeEnriched);
    expect(plausible.selected?.completeness).toBe("sufficient");

    const mismatch = buildDescriptionReview({
      job,
      enrichedInput: "Position als Backend Engineer bei Other AG. Du entwickelst Java-Anwendungen.",
    });
    expect(mismatch.selected?.origin).toBe("original");
    expect(mismatch.selected?.text).toBe(fullOriginal);

    const empty = buildDescriptionReview({ job, enrichedInput: "" });
    expect(empty.selected?.text).toBe(fullOriginal);

    // A confidently cut enrichment must not displace a complete original text.
    const truncatedEnriched = buildDescriptionReview({
      job,
      enrichedInput:
        "Position als Frontend Engineer bei Example GmbH in Berlin. Du entwickelst React-Anwendungen und",
    });
    expect(truncatedEnriched.enriched?.integrity).toBe("truncated");
    expect(truncatedEnriched.selected?.origin).toBe("original");
    expect(truncatedEnriched.selected?.text).toBe(fullOriginal);
  });

  it("classifies a table of realistic German endings", () => {
    const cases: Array<[string, DescriptionIntegrity]> = [
      [`${QUALITY_BODY}\n\nMuster GmbH\nMusterstraße 7\n50667 Köln`, "complete"],
      [`${QUALITY_BODY}\n\nMuster GmbH\nMusterstraße 7\n60486 Frankfurt am Main`, "complete"],
      [`${QUALITY_BODY}\n\nBewerbungen an: bewerbung@muster.de`, "complete"],
      [`${QUALITY_BODY}\n\nTelefon: 030 1234567`, "complete"],
      [`${QUALITY_BODY}\n\n• 30 Tage Urlaub\n• Flexible Arbeitszeiten`, "complete"],
      [`${QUALITY_BODY} … und weitere Aufgaben folgen.`, "complete"],
      [`${QUALITY_BODY} Wir freuen uns auf Sie. …`, "suspected"],
      [`${QUALITY_BODY} Der Betrieb erfolgt rund um die Uhr …`, "suspected"],
      [`${QUALITY_BODY} Außerdem übernimmst du zusätzliche Aufgaben und`, "truncated"],
      ["", "unknown"],
      ["Kurz.", "unknown"],
    ];

    for (const [text, expected] of cases) {
      expect(integrityOf(text), text).toBe(expected);
    }
  });

  it("keeps looksTruncated as a confident-truncation helper", () => {
    expect(looksTruncated(`${QUALITY_BODY} und`)).toBe(true);
    // Suspicious but not a confident cut: the ellipsis follows a closed clause.
    expect(looksTruncated(`${QUALITY_BODY} Wir freuen uns …`)).toBe(false);
    expect(looksTruncated(`${QUALITY_BODY}\n\nJetzt bewerben`)).toBe(false);
  });
});

// Correction round 1 of JM-UX-JOB-DETAIL-POLISH-04 (independent review FAIL).
describe("JM-UX-JOB-DETAIL-POLISH-04 correction 1: false-complete and single-signal defects", () => {
  it("HIGH-1(a): a terminal block followed by more text is never complete", () => {
    const danglingAfterBlock = [
      `${QUALITY_BODY}\n\nWeitere Infos unter https://firma.de/jobs und`,
      `${QUALITY_BODY}\n\nFragen an jobs@example.de oder`,
      `${QUALITY_BODY}\n\nTelefon: +49 30 1234567 und`,
      `${QUALITY_BODY}\n\nJetzt bewerben unter https://example.de/karriere,`,
      `${QUALITY_BODY}\n\nMehr unter https://example.de/karriere -`,
    ];

    for (const text of danglingAfterBlock) {
      const evaluation = evaluateDescription(text);
      expect(evaluation.integrity, text).toBe("truncated");
      expect(evaluation.integritySignals, text).not.toContain("contact_block");
      expect(evaluation.completeness, text).not.toBe("sufficient");
    }
  });

  it("HIGH-1(a): an end-anchored contact block is still a clean ending", () => {
    const endings = [
      `${QUALITY_BODY}\n\nWeitere Infos unter https://firma.de/jobs`,
      `${QUALITY_BODY}\n\nJetzt bewerben: jobs@example.de`,
      `${QUALITY_BODY}\n\nTelefon: +49 30 1234567`,
    ];

    for (const text of endings) {
      const evaluation = evaluateDescription(text);
      expect(evaluation.integrity, text).toBe("complete");
      expect(evaluation.integritySignals, text).toContain("contact_block");
      expect(evaluation.integritySignals, text).not.toContain("dangling_connector");
    }
  });

  it("HIGH-1(b): a list item with a cut-off last word is not complete", () => {
    const cutWord = evaluateDescription(
      `${QUALITY_BODY}\n\nDeine Aufgaben:\n• React-Komponenten entwickeln\n• Erfahrung mit Spring Boo`
    );
    expect(cutWord.integrity).not.toBe("complete");
    expect(cutWord.integritySignals).not.toContain("complete_list_item");
    expect(cutWord.completeness).not.toBe("sufficient");

    const cutHyphen = evaluateDescription(
      `${QUALITY_BODY}\n\nDeine Aufgaben:\n• React-Komponenten entwickeln\n• Erfahrung mit Spring-`
    );
    expect(cutHyphen.integrity).not.toBe("complete");
    expect(cutHyphen.integritySignals).not.toContain("complete_list_item");

    const completeItem = evaluateDescription(
      `${QUALITY_BODY}\n\nDeine Aufgaben:\n• React-Komponenten entwickeln\n• Erfahrung mit Spring Boot`
    );
    expect(completeItem.integrity).toBe("complete");
    expect(completeItem.integritySignals).toContain("complete_list_item");
  });

  it("MEDIUM-1: an English connector word is not a dangling signal any more", () => {
    const planA = evaluateDescription(`${QUALITY_BODY} Das Angebot gilt für Plan A`);
    expect(planA.integrity).toBe("suspected");
    expect(planA.integrity).not.toBe("truncated");
    expect(planA.integritySignals).not.toContain("dangling_connector");

    const teamLeadOn = evaluateDescription(`${QUALITY_BODY} Du berichtest an den Team Lead on`);
    expect(teamLeadOn.integrity).toBe("suspected");
    expect(teamLeadOn.integritySignals).not.toContain("dangling_connector");
  });

  it("MEDIUM-1: a stray bracket in the middle of the text is not truncation", () => {
    const stray = evaluateDescription(
      `${QUALITY_BODY}\n\nRahmenbedingungen (siehe Intranet\n\nDeine Aufgaben\n\nWir freuen uns auf deine Bewerbung`
    );
    expect(stray.integrity).toBe("suspected");
    expect(stray.integrity).not.toBe("truncated");
    expect(stray.integritySignals).not.toContain("open_grouping");
    expect(stray.integritySignals).toContain("missing_terminal_punctuation");
  });

  it("MEDIUM-1: a single termination signal never yields truncated on its own", () => {
    const onlyWeak = evaluateDescription(`${QUALITY_BODY} Das Team arbeitet agil mit modernen React`);
    expect(onlyWeak.integrity).toBe("suspected");
    expect(onlyWeak.integritySignals).toContain("missing_terminal_punctuation");
    expect(onlyWeak.integritySignals).toContain("lowercase_ending");

    // Control: the same termination signal plus one structural signal is a
    // confident cut again.
    const structural = evaluateDescription(`${QUALITY_BODY} Das Team arbeitet agil und`);
    expect(structural.integrity).toBe("truncated");
    expect(structural.integritySignals).toContain("dangling_connector");
    expect(structural.integritySignals).toContain("missing_terminal_punctuation");
  });
});

// Correction round 2 of JM-UX-JOB-DETAIL-POLISH-04 (F-02 HTML verdict).
describe("JM-UX-JOB-DETAIL-POLISH-04 correction 2: HTML must not affect the ending verdict", () => {
  it("F-02: evaluates HTML on its normalised plain text", () => {
    expect(descriptionTextForEndingReview("<p>Wir suchen einen Mitarbeiter und</p>")).toBe(
      "Wir suchen einen Mitarbeiter und"
    );
    expect(descriptionTextForEndingReview("<p>Hallo &amp; Welt.</p>")).toBe("Hallo & Welt.");
  });

  it("F-02: a cut statement inside HTML is truncated, never complete", () => {
    const cut = evaluateDescription("<p>Wir suchen einen Mitarbeiter und</p>");
    expect(["truncated", "suspected"]).toContain(cut.integrity);
    expect(cut.integrity).not.toBe("complete");

    const strongCut = evaluateDescription(`<p>${QUALITY_BODY} Außerdem arbeitest du mit modernen Frameworks und</p>`);
    expect(strongCut.integrity).toBe("truncated");
    expect(strongCut.integritySignals).toContain("dangling_connector");
  });

  it("F-02: a natural HTML ending is complete", () => {
    const natural = evaluateDescription(
      `<p>${QUALITY_BODY} Bewerbung über unsere Webseite.</p>`
    );
    expect(natural.integrity).toBe("complete");
    expect(natural.integritySignals).toContain("terminal_punctuation");
  });

  it("F-02: HTML entities do not hide or fake the ending", () => {
    expect(evaluateDescription(`<p>${QUALITY_BODY} Bewerbung &uuml;ber unsere Webseite.</p>`).integrity).toBe(
      "complete"
    );
    expect(evaluateDescription(`<p>${QUALITY_BODY} Du arbeitest mit Frameworks und&amp;</p>`).integrity).not.toBe(
      "complete"
    );
  });

  it("F-02: HTML ending in a contact block is complete", () => {
    const contact = evaluateDescription(
      `<p>${QUALITY_BODY}</p><p>Jetzt bewerben: <a href="mailto:jobs@example.de">jobs@example.de</a></p>`
    );
    expect(contact.integrity).toBe("complete");
    expect(contact.integritySignals).toContain("contact_block");
  });

  it("F-02: HTML ending in a complete enumeration is complete", () => {
    const list = evaluateDescription(
      `<p>${QUALITY_BODY}</p><ul><li>React-Komponenten entwickeln</li>` +
        "<li>TypeScript-Schnittstellen pflegen</li><li>Code-Reviews durchführen</li></ul>"
    );
    expect(list.integrity).toBe("complete");
    expect(list.integritySignals).toContain("complete_list_item");
  });

  it("F-02: HTML works without descriptionPlain", () => {
    const fromHtmlOnly = evaluateDescription("<p>Wir suchen einen Mitarbeiter und</p>");
    expect(fromHtmlOnly.integrity).toBe("truncated");
    expect(descriptionTextForEndingReview("<p>Wir suchen einen Mitarbeiter und</p>", undefined)).toBe(
      "Wir suchen einen Mitarbeiter und"
    );
  });

  it("F-02: divergent HTML/plain representations are never mixed", () => {
    const cutHtml = "<p>Wir suchen einen Mitarbeiter und</p>";
    const completePlain = `${QUALITY_BODY} Bewerbung über unsere Webseite.`;
    expect(descriptionTextForEndingReview(cutHtml, completePlain)).toBe("Wir suchen einen Mitarbeiter und");

    const completeHtml = `<p>${QUALITY_BODY} Bewerbung über unsere Webseite.</p>`;
    const cutPlain = `${QUALITY_BODY} Außerdem arbeitest du mit modernen Frameworks und`;
    expect(descriptionTextForEndingReview(completeHtml, cutPlain)).toBe(
      `${QUALITY_BODY} Bewerbung über unsere Webseite.`
    );

    // A plain fallback is used only when the HTML variant carries no text.
    expect(descriptionTextForEndingReview("<p> </p>", cutPlain)).toBe(cutPlain);
  });

  it("F-02: explicit provider status wins over the HTML text", () => {
    const cutHtml = `<p>${QUALITY_BODY} Außerdem arbeitest du mit modernen Frameworks und</p>`;
    const providerComplete = evaluateDescription(cutHtml, { providerCompleteness: "complete" });
    expect(providerComplete.integrity).toBe("complete");
    expect(providerComplete.integritySignals).toEqual(["provider"]);

    const completeHtml = `<p>${QUALITY_BODY} Bewerbung über unsere Webseite.</p>`;
    const providerTruncated = evaluateDescription(completeHtml, { providerCompleteness: "truncated" });
    expect(providerTruncated.integrity).toBe("truncated");
    expect(providerTruncated.integritySignals).toEqual(["provider"]);
  });

  it("F-02: keeps the four states for HTML input", () => {
    expect(evaluateDescription("<p>Kurz.</p>").integrity).toBe("unknown");
    expect(evaluateDescription(`<p>${QUALITY_BODY} Bewerbung über unsere Webseite.</p>`).integrity).toBe("complete");
    expect(evaluateDescription(`<p>${QUALITY_BODY} Außerdem arbeitest du mit modernen Frameworks und</p>`).integrity).toBe("truncated");
    expect(evaluateDescription(`<p>${QUALITY_BODY} Wir freuen uns …</p>`).integrity).toBe("suspected");
  });

  it("F-02: leaves the original description value untouched", () => {
    const html = "<p>Wir suchen einen Mitarbeiter und</p>";
    const jobLike = { description: html, descriptionPlain: `${QUALITY_BODY} Bewerbung über unsere Webseite.` };
    const before = JSON.stringify(jobLike);
    descriptionTextForEndingReview(jobLike.description, jobLike.descriptionPlain);
    expect(JSON.stringify(jobLike)).toBe(before);
  });

  it("final round: shares one integrity resolver and respects an explicit provider verdict on missing text", () => {
    // Explicit provider verdict is respected even when no text exists …
    expect(resolveDescriptionIntegrity("", "", "truncated")).toBe("truncated");
    expect(resolveDescriptionIntegrity("", undefined, "complete")).toBe("complete");
    // … but missing text is never equated with confirmed completeness.
    expect(resolveDescriptionIntegrity("", "", null)).toBe("unknown");
    expect(evaluateDescription("", { providerCompleteness: "truncated" }).integrity).toBe("truncated");
    expect(evaluateDescription("", { providerCompleteness: "truncated" }).completeness).toBe("missing");
  });

  it("final round: whitespace-only HTML normalises to missing text", () => {
    expect(descriptionTextForEndingReview("<p>   \n  </p>", "<div>  </div>")).toBe("");
    expect(normalizeDescriptionText("<p>  &nbsp;  </p>")).toBe("");
    expect(resolveDescriptionIntegrity("<p>   </p>", "<div>\n</div>", null)).toBe("unknown");
    expect(resolveDescriptionIntegrity("<p>   </p>", "<div>\n</div>", "truncated")).toBe("truncated");
    expect(evaluateDescription("<p>   </p>", { providerCompleteness: "complete" })).toMatchObject({
      completeness: "missing",
      integrity: "complete",
    });
  });
});
