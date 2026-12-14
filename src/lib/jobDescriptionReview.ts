import type { Job } from "../types";
import { decodeHtmlEntities, htmlToText } from "../../api/_lib/htmlText.mjs";

// JM-COVER-LETTER-02
// Deterministic job-description review. No AI call, no network access and no
// persistence. The result is a session-only input for the later CL-04 flow.

export const MAX_DESCRIPTION_INPUT_LENGTH = 20000;

export type DescriptionCompleteness = "sufficient" | "limited" | "missing";
export type DescriptionPlausibility = "plausible" | "uncertain" | "mismatch";
export type DescriptionOrigin = "original" | "enriched" | "user_supplied";
export type ReviewConfirmation = "none" | "required" | "confirmed";

export type ReviewReason =
  | "company_match"
  | "title_match"
  | "location_match"
  | "tag_match"
  | "shared_terms"
  | "company_mismatch"
  | "role_mismatch"
  | "no_signals";

export interface DescriptionEvaluation {
  completeness: DescriptionCompleteness;
  wordCount: number;
  hasResponsibilities: boolean;
  hasRequirements: boolean;
  hasPlaceholder: boolean;
  repetitive: boolean;
  marketingOnly: boolean;
  reasons: Array<
    | "tasks"
    | "requirements"
    | "placeholder"
    | "repetitive"
    | "marketing"
    | "short"
    | "truncated"
    | "suspected"
  >;
  /**
   * JM-UX-JOB-DETAIL-POLISH-04: four-state ending assessment. Optional so the
   * existing `completeness` consumers keep their contract.
   */
  integrity?: DescriptionIntegrity;
  /** Deterministic signals behind `integrity`; no AI, no provider call. */
  integritySignals?: DescriptionEndingSignal[];
}

/**
 * Four distinct ending states:
 * - `complete`: confidently complete (terminal punctuation or terminal block).
 * - `truncated`: confidently cut (strong syntactic evidence of an open ending).
 * - `suspected`: ambiguous hint only; never asserts truncation.
 * - `unknown`: not determinable (empty/too short, or provider says unknown).
 */
export type DescriptionIntegrity = "complete" | "truncated" | "suspected" | "unknown";

/**
 * Explicit provider completeness. When present it takes precedence over every
 * text heuristic (B07). Boolean provider flags are mapped by
 * `providerCompletenessFromJob`.
 */
export type DescriptionProviderCompleteness = DescriptionIntegrity;

export type DescriptionEndingSignal =
  | "provider"
  | "terminal_punctuation"
  | "postal_address"
  | "contact_block"
  | "complete_list_item"
  | "trailing_ellipsis"
  | "internal_ellipsis"
  | "closed_clause_before_ellipsis"
  | "dangling_connector"
  | "trailing_comma"
  | "open_grouping"
  | "trailing_hyphen"
  | "fragment_token"
  | "missing_terminal_punctuation"
  | "lowercase_ending";

export interface DescriptionEndingAnalysis {
  integrity: DescriptionIntegrity;
  source: "provider" | "heuristic";
  signals: DescriptionEndingSignal[];
}

/**
 * German/English function words that cannot end a complete sentence or list
 * item. Only used when the text has no terminal punctuation and no terminal
 * block, so a complete address or contact line is never affected.
 *
 * MEDIUM-1: the ambiguous single-word English connectors ("a", "an", "on",
 * "as", "to", "your", "this") were removed. They matched legitimate German
 * endings such as "Plan A" or "Team Lead on" and turned a complete ad into a
 * truncation claim.
 */
const DANGLING_CONNECTORS = new Set([
  "und", "oder", "sowie", "mit", "ohne", "für", "fuer", "von", "vom", "bei",
  "beim", "im", "in", "an", "am", "auf", "aus", "zu", "zur", "zum", "über",
  "ueber", "unter", "durch", "gegen", "nach", "seit", "als", "wie", "dass",
  "daß", "der", "die", "das", "den", "dem", "des", "ein", "eine", "einen",
  "einem", "einer", "eines", "unser", "unsere", "unseren", "unserem",
  "unserer", "dein", "deine", "deinen", "deinem", "deiner", "ihr", "ihre",
  "ihren", "ihrem", "ihrer", "the", "and", "or", "with", "for", "of",
  "at", "by", "from", "our", "their", "these", "those", "into",
  "dann", "damit", "weil", "wenn",
]);

/**
 * HIGH-1(a): terminal-block patterns are anchored to the END of the text.
 * A URL, e-mail, phone number or apply phrase that is followed by more words
 * ("Weitere Infos unter https://firma.de/jobs und") is not a clean ending and
 * must never mask the dangling connector after it.
 */
const TERMINAL_EMAIL = /[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i;
const TERMINAL_URL = /(?:https?:\/\/|www\.)[^\s<>"']+$/i;
const TERMINAL_APPLY_PHRASE =
  /\b(?:jetzt bewerben|online bewerben|bewerben sie sich|zur bewerbung|bewerbung an|apply now|apply here)$/i;
const TERMINAL_PHONE = /(?:\+49|\+43|\+41|0)[\d\s()/.-]{6,}$/;
/** "01.01.2024" looks like a phone number to TERMINAL_PHONE; it is a date. */
const DATE_LIKE_ENDING = /\b\d{1,2}\.\d{1,2}\.\d{2,4}$/u;
const POSTCODE_CITY =
  /\b\d{5}\s+[A-ZÄÖÜ][\p{L}.-]+(?:\s+(?:[A-ZÄÖÜ][\p{L}.-]+|am|an|der|im|ob|vor|bei|zu|zur|zum)){0,4}\s*$/u;
const STREET_LINE =
  /(?:[A-ZÄÖÜ][\p{L}.-]*(?:straße|strasse|str\.|weg|allee|platz|ring|gasse|ufer|damm|chaussee)\s*\d+[a-zA-Z]?)|(?:\b\d{1,4}\s*(?:straße|strasse|str\.|weg|allee|platz|ring|gasse|ufer|damm|chaussee))/u;
const BULLET_LINE = /^\s*(?:[-•*–—▪]|\d{1,2}[.)])\s+(.+)$/u;

function isDescriptionIntegrity(value: unknown): value is DescriptionIntegrity {
  return value === "complete" || value === "truncated" || value === "suspected" || value === "unknown";
}

/**
 * Reads an optional explicit provider completeness field without changing the
 * `Job` contract. Accepted fields (all optional, all absent by default):
 * `descriptionCompleteness` (four-state string), `descriptionTruncated: true`,
 * `descriptionComplete: true`.
 */
export function providerCompletenessFromJob(
  job: Job | null | undefined
): DescriptionProviderCompleteness | null {
  if (!job) return null;
  const record = job as unknown as Record<string, unknown>;
  const declared = record.descriptionCompleteness;
  if (isDescriptionIntegrity(declared)) return declared;
  if (record.descriptionTruncated === true) return "truncated";
  if (record.descriptionComplete === true) return "complete";
  return null;
}

function lastTokenOf(value: string): string {
  const match = value.match(/([\p{L}\p{N}]+)\.?$/u);
  return (match?.[1] ?? "").toLowerCase();
}

/** Last whitespace-separated word, still including a trailing hyphen/comma. */
function lastWordOf(value: string): string {
  return value.trim().match(/(\S+)$/u)?.[1] ?? "";
}

/**
 * MEDIUM-1: an unbalanced bracket only counts near the end of the text (last
 * two non-empty lines, at most 240 characters). A stray "(" somewhere in the
 * middle of a long ad is not evidence of truncation.
 */
function hasOpenGroupingInTail(text: string): boolean {
  const tailLines = text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .slice(-2);
  const tail = (tailLines.join("\n") || text).slice(-240);
  const count = (char: string) => tail.split(char).length - 1;
  const open = count("(") + count("[") + count("{");
  const close = count(")") + count("]") + count("}");
  return open > close;
}

/**
 * A cut mid-word often leaves a consonant-only fragment ("Entwickl",
 * "Frontnd") or ends on a hyphen ("Frontend-").
 */
function isCutFragmentToken(token: string): boolean {
  const clean = token.replace(/["'”’»«()[\],;:.!?]+$/u, "");
  if (!clean) return false;
  if (/[-\u2013\u2014]$/u.test(clean)) return true;
  const letters = clean.replace(/[^\p{L}]/gu, "");
  if (!letters) return false;
  // An all-caps acronym ("CSS", "AWS", "SQL") is a complete token.
  if (letters.length >= 2 && letters === letters.toUpperCase()) return false;
  return letters.length >= 4 && !/[aeiouäöüy]/iu.test(letters);
}

/**
 * Short alphabetic endings that are complete even inside a list item.
 * Everything else with three letters or fewer is treated as a cut word by
 * `looksLikeCutListItem` (HIGH-1(b)).
 */
const SHORT_COMPLETE_TOKENS = new Set([
  "go", "js", "ts", "ai", "ui", "ux", "qa", "hr", "it", "db", "ci", "cd", "c", "r",
]);

/**
 * HIGH-1(b): a bullet item whose last word is visibly cut off ("• Erfahrung
 * mit Spring Boo") is not a clean list ending. Rejecting only connectors let
 * a half word pass as a complete list item.
 */
function looksLikeCutListItem(value: string): boolean {
  const token = lastWordOf(value);
  if (!token) return false;
  if (isCutFragmentToken(token)) return true;
  const letters = token.replace(/[^\p{L}]/gu, "");
  if (!letters) return false;
  if (letters.length === 1) return false; // an initial ("Plan A") is complete
  if (letters === letters.toUpperCase()) return false; // "C#", "AWS"
  return letters.length <= 3 && !SHORT_COMPLETE_TOKENS.has(letters.toLowerCase());
}

/**
 * HIGH-1(a): a contact block only counts when it ends the text. Trailing
 * whitespace and closing brackets/quotes are allowed, an extra word or a
 * trailing comma is not.
 */
function detectTerminalContactBlock(text: string): boolean {
  const core = text.replace(/[\s)\]}"'”’»]+$/u, "").trimEnd();
  if (!core) return false;
  if (TERMINAL_EMAIL.test(core)) return true;
  if (TERMINAL_URL.test(core)) return true;
  if (TERMINAL_APPLY_PHRASE.test(core)) return true;
  const phone = core.match(TERMINAL_PHONE);
  if (!phone) return false;
  if (DATE_LIKE_ENDING.test(phone[0])) return false;
  return phone[0].replace(/\D/g, "").length >= 7;
}

function detectsPostalAddress(lines: string[], text: string): boolean {
  const tail = lines.length > 0 ? lines.slice(-5).join("\n") : text.slice(-240);
  return POSTCODE_CITY.test(tail) && STREET_LINE.test(tail);
}

function detectsCompleteListItem(lines: string[]): boolean {
  const last = lines.length > 0 ? lines[lines.length - 1] : "";
  const match = last.match(BULLET_LINE);
  if (!match) return false;
  const item = (match[1] ?? "").trim();
  if (wordsOf(item).length < 2) return false;
  const content = item.replace(/["'”’»“)\]]+$/u, "").trimEnd();
  if (/[,;:–-]$/u.test(content)) return false;
  if (DANGLING_CONNECTORS.has(lastTokenOf(content))) return false;
  if (looksLikeCutListItem(content)) return false;
  return true;
}

/**
 * Ending signals that can only occur at a cut. They are evidence, never a
 * verdict on their own (MEDIUM-1).
 */
const STRUCTURAL_ENDING_SIGNALS: ReadonlySet<DescriptionEndingSignal> = new Set([
  "dangling_connector",
  "trailing_comma",
  "trailing_hyphen",
  "fragment_token",
  "open_grouping",
]);

/**
 * MEDIUM-1: `truncated` needs at least two independent signals instead of one.
 *
 * - Structural signal: presence of a dangling connector ("… und"), a trailing
 *   comma/semicolon, a trailing hyphen, a fragment token, or an unbalanced
 *   bracket in the tail.
 * - Termination signal: the text is unterminated (`missing_terminal_punctuation`)
 *   or ends in a trailing ellipsis.
 *
 * Two structural signals also qualify. A single ambiguous signal — a missing
 * final period alone, an ellipsis after a closed clause, a bare bracket or a
 * removed English connector — never does.
 */
function hasStrongIncompleteSignal(
  signals: Set<DescriptionEndingSignal>,
  corroboration: "missing_terminal_punctuation" | "trailing_ellipsis"
): boolean {
  let structural = 0;
  for (const signal of signals) {
    if (STRUCTURAL_ENDING_SIGNALS.has(signal)) structural += 1;
  }
  if (structural >= 2) return true;
  return structural === 1 && signals.has(corroboration);
}

/**
 * Deterministic ending analysis. No AI call, no provider, no network.
 *
 * Rules (JM-UX-JOB-DETAIL-POLISH-04):
 * - A missing final period alone is NOT truncation. German ads often end with a
 *   postal address, contact block, URL or a complete list item.
 * - A terminal block only counts when it ENDS the text (HIGH-1(a)); a URL or
 *   e-mail followed by more words never masks the dangling connector after it.
 * - An internal ellipsis ("… und weitere Aufgaben") is not evidence at all.
 * - A trailing ellipsis is at most `suspected` unless the open clause before it
 *   also carries a structural ending signal.
 * - `truncated` needs two independent ending signals (MEDIUM-1): one structural
 *   signal plus the corroborating absence of terminal punctuation (or a trailing
 *   ellipsis), or two structural signals. A single ambiguous signal yields
 *   `suspected` (B11).
 * - Explicit provider information always wins (B07).
 */
export function analyzeDescriptionEnding(
  value: string | null | undefined,
  options: { providerCompleteness?: DescriptionProviderCompleteness | null } = {}
): DescriptionEndingAnalysis {
  const provider = options.providerCompleteness;
  if (provider) return { integrity: provider, source: "provider", signals: ["provider"] };

  const text = normalizeDescriptionForEnding(value);
  if (!text) return { integrity: "unknown", source: "heuristic", signals: [] };
  if (wordsOf(text).length < 3) {
    return { integrity: "unknown", source: "heuristic", signals: [] };
  }

  const signals = new Set<DescriptionEndingSignal>();
  const lines = text.split("\n").map((line) => line.trim()).filter(Boolean);
  const unwrapped = text.replace(/["'”’»“)\]]+$/u, "").trimEnd();
  const trailingEllipsis = /(?:\.{2,}|…)$/u.test(unwrapped);
  const withoutEllipsis = trailingEllipsis
    ? unwrapped.replace(/(?:\.{2,}|…)$/u, "").trimEnd()
    : unwrapped;

  if (trailingEllipsis) signals.add("trailing_ellipsis");
  if (/(?:\.{3,}|…)/u.test(withoutEllipsis)) signals.add("internal_ellipsis");

  const terminalPunctuation = !trailingEllipsis && /[.!?]$/u.test(withoutEllipsis);
  if (terminalPunctuation) signals.add("terminal_punctuation");
  if (trailingEllipsis && /[.!?;:)\]"']$/u.test(withoutEllipsis)) {
    signals.add("closed_clause_before_ellipsis");
  }

  const postalAddress = detectsPostalAddress(lines, text);
  const contactBlock = detectTerminalContactBlock(text);
  const completeListItem = detectsCompleteListItem(lines);
  // HIGH-1(a): a terminal block must never win over a trailing signal. Every
  // block pattern is end-anchored (and the list item is the last line), so a
  // signal after the block can only exist if that invariant breaks; enforce it
  // explicitly instead of trusting it.
  const trailingSignalAfterBlock =
    /[,;]$/u.test(unwrapped) ||
    /[-\u2013\u2014]$/u.test(unwrapped) ||
    DANGLING_CONNECTORS.has(lastTokenOf(unwrapped));
  const terminalBlockDetected =
    (postalAddress || contactBlock || completeListItem) && !trailingSignalAfterBlock;
  if (postalAddress && !trailingSignalAfterBlock) signals.add("postal_address");
  if (contactBlock && !trailingSignalAfterBlock) signals.add("contact_block");
  if (completeListItem && !trailingSignalAfterBlock) signals.add("complete_list_item");
  const hasTerminalBlock = terminalBlockDetected;

  const lastToken = lastTokenOf(withoutEllipsis);
  if (!terminalPunctuation && !hasTerminalBlock && DANGLING_CONNECTORS.has(lastToken)) {
    signals.add("dangling_connector");
  }
  if (!terminalPunctuation && !hasTerminalBlock && /[,;]$/u.test(withoutEllipsis)) {
    signals.add("trailing_comma");
  }
  if (hasOpenGroupingInTail(text)) signals.add("open_grouping");
  if (!terminalPunctuation && !hasTerminalBlock && /[-\u2013\u2014]$/u.test(withoutEllipsis)) {
    signals.add("trailing_hyphen");
  }
  if (!terminalPunctuation && !hasTerminalBlock && isCutFragmentToken(lastWordOf(withoutEllipsis))) {
    signals.add("fragment_token");
  }
  if (!terminalPunctuation && !trailingEllipsis && !hasTerminalBlock) {
    signals.add("missing_terminal_punctuation");
  }
  if (!terminalPunctuation && /[a-zäöüß]$/u.test(withoutEllipsis)) {
    signals.add("lowercase_ending");
  }

  if (hasTerminalBlock) {
    return {
      integrity: trailingEllipsis ? "suspected" : "complete",
      source: "heuristic",
      signals: [...signals],
    };
  }
  if (terminalPunctuation) {
    return { integrity: "complete", source: "heuristic", signals: [...signals] };
  }
  if (trailingEllipsis) {
    // A closed clause followed by an ellipsis is never asserted as truncated.
    if (signals.has("closed_clause_before_ellipsis")) {
      return { integrity: "suspected", source: "heuristic", signals: [...signals] };
    }
    return {
      integrity: hasStrongIncompleteSignal(signals, "trailing_ellipsis")
        ? "truncated"
        : "suspected",
      source: "heuristic",
      signals: [...signals],
    };
  }
  return {
    integrity: hasStrongIncompleteSignal(signals, "missing_terminal_punctuation")
      ? "truncated"
      : "suspected",
    source: "heuristic",
    signals: [...signals],
  };
}

/**
 * Backwards-compatible helper: now reports only confident truncation. An
 * ambiguous trailing ellipsis is `suspected`, not truncated.
 */
export function looksTruncated(value: string): boolean {
  return analyzeDescriptionEnding(value).integrity === "truncated";
}

export interface DescriptionPlausibilityResult {
  status: DescriptionPlausibility;
  companyMatch: boolean;
  titleMatch: boolean;
  locationMatch: boolean;
  tagMatches: number;
  explicitCompanyMismatch: boolean;
  explicitRoleMismatch: boolean;
  reasons: ReviewReason[];
}

export interface SelectedDescription {
  origin: DescriptionOrigin;
  text: string;
  completeness: DescriptionCompleteness;
}

export interface DescriptionReviewState {
  jobSlug: string;
  originalText: string;
  enrichedText: string;
  original: DescriptionEvaluation;
  enriched: DescriptionEvaluation | null;
  plausibility: DescriptionPlausibilityResult | null;
  selected: SelectedDescription | null;
  confirmation: ReviewConfirmation;
  insufficient: boolean;
}

const TASK_SIGNAL =
  /\b(entwickel|betreu|koordinier|verantwort|erstell|analysier|berat|unterstütz|manage|develop|build|maintain|support|lead|design|implement|create|coordinate|organi[sz]e|plan|test|review)\w*/i;
const REQUIREMENT_SIGNAL =
  /\b(erfahrung|kenntnisse|abschluss|studium|qualifikation|voraussetzung|skills?|experience|degree|requirements?|knowledge|qualifications?|profil|ausbildung)\b/i;
const MARKETING_SIGNAL =
  /\b(wir bieten|benefits?|great team|competitive salary|work-life|obstkorb|team events?|kultur|career growth)\b/i;

const PLACEHOLDER_SIGNAL =
  /\b(lorem ipsum|todo|tbd|n\/a|xxx+|platzhalter|placeholder|coming soon|keine beschreibung|no description|mustertext|beispieltext)\b/i;
const LEGAL_ENTITY =
  /\b([A-ZÄÖÜ][\p{L}\d&.'-]+(?:\s+[A-ZÄÖÜ][\p{L}\d&.'-]+){0,3})\s+(GmbH|AG|Inc\.?|Ltd\.?|UG|OHG|KG|SE)\b/gu;
const EMPLOYER_LABEL =
  /\b(?:arbeitgeber|unternehmen|firma|company|employer)\s*[:\-]?\s*([A-ZÄÖÜ][^\n,.;]{2,80})/giu;
const ROLE_CONTEXT =
  /\b(?:position|stelle|rolle|role|job)\s+(?:als|as)\s+([^\n,.;]{3,80})/giu;
const GENERIC_ROLE_WORDS = new Set([
  "engineer",
  "developer",
  "manager",
  "specialist",
  "consultant",
  "architect",
  "analyst",
  "designer",
  "scientist",
  "administrator",
  "coordinator",
]);

function stripHtml(value: string): string {
  // Plain-text extraction only: the result is never rendered as HTML.
  // Decode first so double-encoded markup becomes real tags and is stripped
  // (documented order: decode -> strip -> decode).
  return decodeHtmlEntities(
    htmlToText(decodeHtmlEntities(value), { blockNewlines: true, brNewlines: true })
  );
}

export function normalizeDescriptionText(value: string | null | undefined): string {
  // SECURITY: text-only output. Never use the result as HTML or pass it to
  // innerHTML / dangerouslySetInnerHTML; all rendering paths treat it as text.
  const raw = String(value ?? "").replace(/\r\n?/g, "\n");
  if (!raw.trim()) return "";
  return stripHtml(raw)
    .replace(/\u0000/g, "")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .replace(/[ \t]{2,}/g, " ")
    .trim()
    .slice(0, MAX_DESCRIPTION_INPUT_LENGTH);
}

/**
 * Strips markup like `normalizeDescriptionText`, but keeps HTML list items
 * visible as bullet lines so a complete enumeration still reaches the ending
 * heuristics as a complete list item (F-02).
 */
function normalizeDescriptionForEnding(value: string | null | undefined): string {
  const withBullets = String(value ?? "").replace(/<\s*li\b[^>]*>/gi, "\n• ");
  return normalizeDescriptionText(withBullets);
}

/**
 * JM-UX-JOB-DETAIL-POLISH-04 (F-02): the plain text checked for the ending
 * verdict. The rendered `description` is the primary source; the pre-stripped
 * `descriptionPlain` is only a fallback when `description` yields no readable
 * text. The chosen text is normalised (HTML tags and entities removed) before
 * any heuristic sees it, so a trailing `</p>` never hides the real ending and
 * divergent representations are never mixed. The source object stays untouched.
 */
export function descriptionTextForEndingReview(
  description: string | null | undefined,
  descriptionPlain?: string | null
): string {
  const fromDescription = normalizeDescriptionForEnding(description);
  if (fromDescription) return fromDescription;
  return normalizeDescriptionForEnding(descriptionPlain);
}

/**
 * JM-UX-JOB-DETAIL-POLISH-04 (final correction round): single source of truth
 * for the four-state ending verdict shared by the result cards and the job
 * detail dialog.
 *
 * - Normalises HTML/whitespace-only input to its plain text first, so
 *   `<p>   </p>` is treated as missing text rather than as a short sentence.
 * - Respects an explicit provider verdict even when the text is empty; the
 *   missing text and the completeness status remain separate facts.
 * - Without text and without a provider verdict the result is `unknown`; empty
 *   text is never equated with confirmed completeness.
 */
export function resolveDescriptionIntegrity(
  description: string | null | undefined,
  descriptionPlain: string | null | undefined,
  providerCompleteness?: DescriptionProviderCompleteness | null
): DescriptionIntegrity {
  const text = descriptionTextForEndingReview(description, descriptionPlain);
  return analyzeDescriptionEnding(text, {
    providerCompleteness: providerCompleteness ?? null,
  }).integrity;
}

function wordsOf(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s+#.-]/gu, " ")
    .split(/\s+/)
    .filter((word) => word.length > 0);
}

function significantTokens(value: string): string[] {
  const stop = new Set([
    "und", "oder", "der", "die", "das", "ein", "eine", "mit", "für", "von", "bei", "im",
    "in", "the", "and", "or", "a", "an", "with", "for", "of", "to", "at", "as", "is",
    "are", "we", "you", "your", "our", "senior", "junior", "lead", "m/w/d", "all",
  ]);
  return [...new Set(wordsOf(value).filter((word) => word.length >= 3 && !stop.has(word)))];
}

function normalizeCompany(value: string): string {
  return value
    .toLowerCase()
    .replace(/\b(gmbh|ag|inc\.?|ltd\.?|ug|ohg|kg|se)\b/g, " ")
    .replace(/[^\p{L}\p{N}\s&.-]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function companyVariants(job: Job): string[] {
  const raw = String(job.company_name ?? "").trim();
  if (!raw) return [];
  const variants = [normalizeCompany(raw), ...(raw.match(/[A-ZÄÖÜ][\p{L}\d&.'-]{2,}/gu) ?? [])];
  return [...new Set(variants.map(normalizeCompany).filter((value) => value.length >= 3))];
}

function textHasCompany(text: string, job: Job): boolean {
  const lower = text.toLowerCase();
  return companyVariants(job).some((variant) => lower.includes(variant));
}

function explicitOtherCompany(text: string, job: Job): boolean {
  const original = companyVariants(job);
  if (original.length === 0) return false;
  const candidates = [
    ...[...text.matchAll(LEGAL_ENTITY)].map((match) => `${match[1] ?? ""} ${match[2] ?? ""}`),
    ...[...text.matchAll(EMPLOYER_LABEL)].map((match) => match[1] ?? ""),
  ];
  for (const raw of candidates) {
    const candidate = normalizeCompany(raw);
    if (candidate.length < 4) continue;
    if (/^(der|die|das|dem|den|unserem|unserer|einem|einer|team|arbeit)\b/.test(candidate)) continue;
    if (original.some((variant) => candidate.includes(variant) || variant.includes(candidate))) continue;
    return true;
  }
  return false;
}

function titleTokens(job: Job): string[] {
  return significantTokens(job.title ?? "");
}

function textHasTitle(text: string, job: Job): boolean {
  const lower = text.toLowerCase();
  const tokens = titleTokens(job);
  return tokens.length > 0 && tokens.some((token) => lower.includes(token));
}

function explicitOtherRole(text: string, job: Job): boolean {
  const originalCore = titleTokens(job).filter((token) => !GENERIC_ROLE_WORDS.has(token));
  if (originalCore.length === 0) return false;
  for (const match of text.matchAll(ROLE_CONTEXT)) {
    const candidate = match[1] ?? "";
    const candidateCore = significantTokens(candidate).filter((token) => !GENERIC_ROLE_WORDS.has(token));
    if (candidateCore.length === 0) continue;
    if (candidateCore.some((token) => originalCore.includes(token))) continue;
    return true;
  }
  return false;
}

function textHasLocation(text: string, job: Job): boolean {
  const lower = text.toLowerCase();
  return (job.location ?? []).some((location) => {
    const value = String(location ?? "").toLowerCase().trim();
    return value.length >= 3 && lower.includes(value);
  });
}

function tagMatchCount(text: string, job: Job): number {
  const lower = text.toLowerCase();
  return (job.tags ?? []).filter((tag) => {
    const value = String(tag ?? "").toLowerCase().trim();
    return value.length >= 2 && lower.includes(value);
  }).length;
}

function sharedTermCount(text: string, originalDescription: string): number {
  const enriched = new Set(significantTokens(text));
  return significantTokens(originalDescription).filter((token) => enriched.has(token)).length;
}

export interface DescriptionEvaluationOptions {
  /** Explicit provider verdict; takes precedence over every text heuristic. */
  providerCompleteness?: DescriptionProviderCompleteness | null;
}

export function evaluateDescription(
  value: string | null | undefined,
  options: DescriptionEvaluationOptions = {}
): DescriptionEvaluation {
  const text = normalizeDescriptionForEnding(value);
  const ending = analyzeDescriptionEnding(value, options);
  if (!text) {
    return {
      completeness: "missing",
      wordCount: 0,
      hasResponsibilities: false,
      hasRequirements: false,
      hasPlaceholder: false,
      repetitive: false,
      marketingOnly: false,
      reasons: ["short"],
      integrity: ending.integrity,
      integritySignals: ending.signals,
    };
  }

  const words = wordsOf(text);
  const wordCount = words.length;
  const hasResponsibilities = TASK_SIGNAL.test(text);
  const hasRequirements = REQUIREMENT_SIGNAL.test(text);
  const hasPlaceholder = PLACEHOLDER_SIGNAL.test(text);
  const uniqueRatio = wordCount ? new Set(words).size / wordCount : 0;
  const repetitive = wordCount > 40 && uniqueRatio < 0.34;
  const marketingOnly = wordCount > 30 && !hasResponsibilities && !hasRequirements && MARKETING_SIGNAL.test(text);
  const truncated = ending.integrity === "truncated";
  const suspected = ending.integrity === "suspected";
  const reasons: DescriptionEvaluation["reasons"] = [];
  if (hasResponsibilities) reasons.push("tasks");
  if (hasRequirements) reasons.push("requirements");
  if (hasPlaceholder) reasons.push("placeholder");
  if (repetitive) reasons.push("repetitive");
  if (marketingOnly) reasons.push("marketing");
  if (wordCount < 8) reasons.push("short");
  if (truncated) reasons.push("truncated");
  if (suspected) reasons.push("suspected");

  let completeness: DescriptionCompleteness = "limited";
  if (wordCount < 3 || (hasPlaceholder && wordCount < 8) || !/[\p{L}\p{N}]/u.test(text)) {
    completeness = "missing";
  } else if (
    ending.integrity === "complete" &&
    !hasPlaceholder &&
    !repetitive &&
    !marketingOnly &&
    wordCount >= 8 &&
    (hasResponsibilities || hasRequirements)
  ) {
    completeness = "sufficient";
  }

  return {
    completeness,
    wordCount,
    hasResponsibilities,
    hasRequirements,
    hasPlaceholder,
    repetitive,
    marketingOnly,
    reasons,
    integrity: ending.integrity,
    integritySignals: ending.signals,
  };
}

export function checkPlausibility(job: Job, enrichedInput: string | null | undefined): DescriptionPlausibilityResult {
  const text = normalizeDescriptionText(enrichedInput);
  const originalText = normalizeDescriptionText(job.descriptionPlain || job.description);
  const companyMatch = textHasCompany(text, job);
  const titleMatch = textHasTitle(text, job);
  const locationMatch = textHasLocation(text, job);
  const tagMatches = tagMatchCount(text, job);
  const shared = sharedTermCount(text, originalText);
  const explicitCompanyMismatch = explicitOtherCompany(text, job);
  const explicitRoleMismatch = explicitOtherRole(text, job);

  const reasons: ReviewReason[] = [];
  if (companyMatch) reasons.push("company_match");
  if (titleMatch) reasons.push("title_match");
  if (locationMatch) reasons.push("location_match");
  if (tagMatches > 0) reasons.push("tag_match");
  if (shared >= 3) reasons.push("shared_terms");
  if (explicitCompanyMismatch) reasons.push("company_mismatch");
  if (explicitRoleMismatch) reasons.push("role_mismatch");
  if (reasons.length === 0) reasons.push("no_signals");

  let status: DescriptionPlausibility = "uncertain";
  if (explicitCompanyMismatch || explicitRoleMismatch) {
    status = "mismatch";
  } else {
    const positiveSignals =
      (companyMatch ? 2 : 0) +
      (titleMatch ? 2 : 0) +
      (locationMatch ? 1 : 0) +
      Math.min(tagMatches, 3) +
      (shared >= 3 ? 1 : 0);
    if (positiveSignals >= 2) status = "plausible";
  }

  return {
    status,
    companyMatch,
    titleMatch,
    locationMatch,
    tagMatches,
    explicitCompanyMismatch,
    explicitRoleMismatch,
    reasons,
  };
}

export interface DescriptionReviewInput {
  job: Job;
  enrichedInput?: string | null;
  confirmed?: boolean;
  /** Explicit provider verdict for the original job description. */
  providerCompleteness?: DescriptionProviderCompleteness | null;
  /** Explicit provider verdict for the enriched text passed into the review. */
  enrichedProviderCompleteness?: DescriptionProviderCompleteness | null;
}

export function buildDescriptionReview({
  job,
  enrichedInput,
  confirmed = false,
  providerCompleteness,
  enrichedProviderCompleteness,
}: DescriptionReviewInput): DescriptionReviewState {
  const originalText = normalizeDescriptionText(job.descriptionPlain || job.description);
  const enrichedText = normalizeDescriptionText(enrichedInput);
  const resolvedProviderCompleteness = providerCompleteness ?? providerCompletenessFromJob(job);
  // B10: every call re-evaluates the text it receives. No verdict is cached per
  // slug, so a reloaded description is judged on its own content.
  const original = evaluateDescription(originalText, {
    providerCompleteness: resolvedProviderCompleteness,
  });
  const enriched = enrichedText
    ? evaluateDescription(enrichedText, { providerCompleteness: enrichedProviderCompleteness ?? null })
    : null;
  const plausibility = enrichedText ? checkPlausibility(job, enrichedText) : null;

  if (!enrichedText) {
    const selected =
      original.completeness === "missing"
        ? null
        : { origin: "original" as const, text: originalText, completeness: original.completeness };
    return {
      jobSlug: job.slug,
      originalText,
      enrichedText: "",
      original,
      enriched,
      plausibility,
      selected,
      confirmation: "none",
      insufficient: selected === null,
    };
  }

  if (enriched!.completeness === "missing" || plausibility!.status === "mismatch") {
    const selected =
      original.completeness === "missing"
        ? null
        : { origin: "original" as const, text: originalText, completeness: original.completeness };
    return {
      jobSlug: job.slug,
      originalText,
      enrichedText,
      original,
      enriched,
      plausibility,
      selected,
      confirmation: "none",
      insufficient: selected === null,
    };
  }

  if (plausibility!.status === "uncertain" && !confirmed) {
    const selected =
      original.completeness === "missing"
        ? null
        : { origin: "original" as const, text: originalText, completeness: original.completeness };
    return {
      jobSlug: job.slug,
      originalText,
      enrichedText,
      original,
      enriched,
      plausibility,
      selected,
      confirmation: "required",
      insufficient: selected === null,
    };
  }

  // B12: a confidently truncated enrichment never outranks a confidently
  // complete original text. Ambiguous (`suspected`) text keeps the existing
  // confirmation flow instead of being rejected silently.
  if (
    plausibility!.status === "plausible" &&
    enriched!.integrity === "truncated" &&
    original.integrity === "complete" &&
    original.completeness !== "missing"
  ) {
    return {
      jobSlug: job.slug,
      originalText,
      enrichedText,
      original,
      enriched,
      plausibility,
      selected: { origin: "original" as const, text: originalText, completeness: original.completeness },
      confirmation: "none",
      insufficient: false,
    };
  }

  return {
    jobSlug: job.slug,
    originalText,
    enrichedText,
    original,
    enriched,
    plausibility,
    selected: {
      origin: plausibility!.status === "plausible" ? "enriched" : "user_supplied",
      text: enrichedText,
      completeness: enriched!.completeness,
    },
    confirmation: plausibility!.status === "uncertain" && confirmed ? "confirmed" : "none",
    insufficient: false,
  };
}
