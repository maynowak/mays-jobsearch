// Security/privacy sanitization for PR Artifact evidence text and rendering.
// This module never executes or dereferences evidence content.

import { MAX_TEXT_LENGTH } from "./constants.mjs";

// C0/C1 controls, line breaks, bidi overrides and zero-width/invisible format characters.
const CONTROL_CHARS_RE =
  /[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u2069\ufeff]/;

const ACTIVE_CONTENT_PATTERNS = [
  /<\s*\/?\s*(script|iframe|object|embed|style|link|meta|svg|math|form|img|video|audio|source|details|template|base|body|html)\b/i,
  /<!--/,
  /\bon[a-z]{3,}\s*=/i,
  /\b(?:javascript|vbscript)\s*:/i,
  /\bdata\s*:\s*(?:text\/html|image\/svg|application\/|[\w.+-]+\/[\w.+-]+)/i,
  /\bfile\s*:\s*\/\//i,
  /\b(?:https?|ftp):\/\/[^\s]+/i,
  /\bwww\.[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b/i,
  /\bmailto\s*:/i,
  /!?\s*\[[^\]]*\]\s*\([^)]*\)/, // Markdown links/images are not accepted as evidence text.
];

const SECRET_PATTERNS = [
  /-----BEGIN [A-Z ]*PRIVATE KEY-----/i,
  /\bgh[pousr]_[A-Za-z0-9]{20,}\b/,
  /\bgithub_pat_[A-Za-z0-9_]{20,}\b/,
  /\bAKIA[0-9A-Z]{16}\b/,
  /\bsk-[A-Za-z0-9_-]{20,}\b/,
  /\bglpat-[A-Za-z0-9_-]{20,}\b/,
  /\bAIza[0-9A-Za-z_-]{35}\b/,
  /\bxox[baprs]-[A-Za-z0-9-]{10,}\b/,
  /\beyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\b/,
  /\bBearer\s+[A-Za-z0-9._~+/-]{20,}=*/i,
  /\b(?:password|passwd|secret|api[_-]?key|access[_-]?token|auth[_-]?token|private[_-]?key|client[_-]?secret)\s*[:=]\s*["']?[^\s"']{4,}/i,
  /\b(?:aws[_\s-]*(?:account|acct)|account[_\s-]*id)\s*[:=#]?\s*\d{12}\b/i,
  /\b\d{12}\b/,
];

const PII_PATTERNS = [
  /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/i,
  /(?:\+|\b0)[1-9][0-9 .()/-]{7,}[0-9]\b/,
];

export function isPlainObject(value) {
  if (value === null || typeof value !== "object" || Array.isArray(value)) return false;
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

export function isValidUtf8String(value) {
  if (typeof value !== "string") return false;
  // Detect lone surrogates / invalid UTF-16 sequences by round-tripping UTF-8.
  return Buffer.from(value, "utf8").toString("utf8") === value;
}

export function containsSensitivePattern(value) {
  if (typeof value !== "string") return false;
  return [...SECRET_PATTERNS, ...PII_PATTERNS].some((pattern) => pattern.test(value));
}

export function containsSecretPattern(value) {
  if (typeof value !== "string") return false;
  return SECRET_PATTERNS.some((pattern) => pattern.test(value));
}

export function containsUnsafeMarkdown(value) {
  if (typeof value !== "string") return false;
  return ACTIVE_CONTENT_PATTERNS.some((pattern) => pattern.test(value));
}

export function checkSafeString(
  value,
  {
    maxLength = MAX_TEXT_LENGTH,
    allowEmpty = false,
    checkSensitive = true,
  } = {}
) {
  if (typeof value !== "string") {
    return { ok: false, code: "INVALID_TYPE", message: "Expected a string" };
  }
  if (!allowEmpty && value.trim() === "") {
    return { ok: false, code: "MISSING_FIELD", message: "Must not be empty" };
  }
  if (value.length > maxLength) {
    return { ok: false, code: "FIELD_TOO_LONG", message: `Exceeds maximum length of ${maxLength} characters` };
  }
  if (!isValidUtf8String(value)) {
    return { ok: false, code: "INVALID_UTF8", message: "Must be valid UTF-8 text" };
  }
  if (CONTROL_CHARS_RE.test(value)) {
    return { ok: false, code: "INVALID_CONTROL_CHAR", message: "Must not contain control characters or line breaks" };
  }
  if (containsUnsafeMarkdown(value)) {
    return { ok: false, code: "UNSAFE_MARKDOWN_CONTENT", message: "Unsafe links or embedded active Markdown/HTML content are not allowed" };
  }
  if (checkSensitive && containsSensitivePattern(value)) {
    return { ok: false, code: "SECRET_OR_PII_DETECTED", message: "Sensitive secret or personal data pattern detected; value was not echoed" };
  }
  return { ok: true, value };
}

// Escape all user-controlled text before inserting it into Markdown tables/lists.
// Evidence is always rendered as escaped text; raw HTML and untrusted links are never emitted.
export function escapeMarkdownText(value) {
  const escaped = String(value)
    .replace(/\\/g, "\\\\")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/\|/g, "\\|")
    .replace(/\*/g, "\\*")
    .replace(/`/g, "\\`")
    .replace(/\[/g, "\\[")
    .replace(/\]/g, "\\]")
    .replace(/~/g, "\\~")
    .replace(/#/g, "\\#");
  // Escape underscore emphasis boundaries while keeping enum identifiers like NOT_RUN readable.
  return escaped.replace(/_/g, (match, offset, source) => {
    const prev = source[offset - 1] ?? "";
    const next = source[offset + 1] ?? "";
    return /[A-Za-z0-9]/.test(prev) && /[A-Za-z0-9]/.test(next) ? "_" : "\\_";
  });
}

export function renderStatus(value) {
  const text = String(value);
  if (/^[A-Z_]+$/.test(text)) return `**${text}**`;
  return escapeMarkdownText(text);
}
