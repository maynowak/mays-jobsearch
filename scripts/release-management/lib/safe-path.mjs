// Safe report-path resolution (JM-REL-02, REL-F20).
//
// Report references come from PR bodies and the release ledger — untrusted text.
// A reference must stay canonically inside `docs/reports/`, must not traverse
// (`..`), must not be absolute and must not resolve through a symlink.
//
// Read-only: filesystem stats/realpath only.
import { existsSync, lstatSync, realpathSync } from "node:fs";
import { isAbsolute, relative, resolve, sep } from "node:path";

const REPORTS_PREFIX = ["docs", "reports"];

export function checkReportPath(root, candidate, { requireExists = true } = {}) {
  if (typeof candidate !== "string" || candidate.trim() === "") {
    return { ok: false, reason: "empty path" };
  }
  const value = candidate.trim();
  if (isAbsolute(value)) return { ok: false, reason: "absolute paths are not allowed" };

  const reportsRoot = resolve(root, ...REPORTS_PREFIX);
  const resolved = resolve(root, value);
  const rel = relative(reportsRoot, resolved);
  const segments = rel.split(sep);

  if (rel === "" || rel.startsWith("..") || isAbsolute(rel) || segments.includes("..")) {
    return { ok: false, reason: "escapes docs/reports" };
  }

  const canonical = `${REPORTS_PREFIX.join("/")}/${segments.join("/")}`;
  if (value !== canonical) {
    return { ok: false, reason: `is not a canonical docs/reports path (expected "${canonical}")` };
  }
  if (!value.endsWith(".md")) return { ok: false, reason: "must be a markdown file" };
  if (!existsSync(resolved)) {
    return requireExists ? { ok: false, reason: "does not exist" } : { ok: true, path: canonical };
  }
  try {
    if (lstatSync(resolved).isSymbolicLink()) {
      return { ok: false, reason: "is a symlink (not allowed)" };
    }
    const realReportsRoot = realpathSync(reportsRoot);
    const realTarget = realpathSync(resolved);
    const realRel = relative(realReportsRoot, realTarget);
    if (realRel === "" || realRel.startsWith("..") || isAbsolute(realRel)) {
      return { ok: false, reason: "resolved path escapes docs/reports" };
    }
  } catch (error) {
    return { ok: false, reason: `cannot verify path: ${error.message}` };
  }
  return { ok: true, path: canonical };
}
