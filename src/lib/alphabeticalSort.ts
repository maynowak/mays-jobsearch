export type AlphaRange = { from: string; to: string };

export function normalizeAlphaValue(value: string): string {
  return value
    .normalize("NFKD")
    .replace(/\p{M}/gu, "")
    .toUpperCase()
    .replace(/[–—]/g, "-")
    .replace(/\s+/g, "");
}

export function parseAlphaRange(value: string): { range: AlphaRange | null; invalid: boolean } {
  const normalized = normalizeAlphaValue(value);
  if (!normalized) return { range: null, invalid: false };
  const single = normalized.match(/^([A-Z])$/);
  if (single) return { range: { from: single[1], to: single[1] }, invalid: false };
  const span = normalized.match(/^([A-Z])-([A-Z])$/);
  if (!span) return { range: null, invalid: true };
  return {
    range: span[1] <= span[2] ? { from: span[1], to: span[2] } : { from: span[2], to: span[1] },
    invalid: false,
  };
}

/** Strip decorative punctuation throughout; preserve .NET, C++, C#, 3D and technical parts. */
export function alphaSortKey(title: string): string {
  const trimmed = String(title ?? "").trim();
  return normalizeAlphaValue(
    trimmed
      .replace(/[\s"'“”‘’()[\]{}<>•·–—*]/gu, "")
      .replace(/^\.(?=[A-Za-z])/u, ""),
  ) || trimmed;
}

export function compareAlphaTitles(a: string, b: string): number {
  return alphaSortKey(a).localeCompare(alphaSortKey(b), "de", {
    numeric: true,
    sensitivity: "base",
  }) || a.localeCompare(b, "de", { numeric: true, sensitivity: "base" });
}
