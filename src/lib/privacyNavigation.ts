// JM-PRIVACY-CONSENT-CENTER-01 — shared navigation for the central privacy
// area. Every consent hint in the app must land on the matching section, not
// only on the settings tab.

export type PrivacySectionId =
  | "privacy-application"
  | "privacy-cv"
  | "privacy-search-profiles"
  | "privacy-ai";

export const PRIVACY_SECTION_IDS: readonly PrivacySectionId[] = [
  "privacy-application",
  "privacy-cv",
  "privacy-search-profiles",
  "privacy-ai",
];

export const PRIVACY_SECTION_EVENT = "jm:open-privacy-section";

export function isPrivacySectionId(value: unknown): value is PrivacySectionId {
  return (
    typeof value === "string" &&
    (PRIVACY_SECTION_IDS as readonly string[]).includes(value)
  );
}

export function privacySectionHref(id: PrivacySectionId): string {
  return `/profil?tab=settings#${id}`;
}

export function privacySectionFromHash(hash?: string): PrivacySectionId | null {
  const raw = (hash ?? (typeof window !== "undefined" ? window.location.hash : "")).replace(/^#/, "");
  return isPrivacySectionId(raw) ? raw : null;
}

/**
 * Opens the central privacy area and focuses the requested section.
 * Outside the profile route it performs a normal navigation; inside it uses
 * history + a custom event so the SPA can switch to settings without reload.
 */
export function openPrivacySection(id: PrivacySectionId): void {
  if (typeof window === "undefined") return;
  if (window.location.pathname !== "/profil") {
    window.location.assign(privacySectionHref(id));
    return;
  }
  const href = privacySectionHref(id);
  if (`${window.location.pathname}${window.location.search}${window.location.hash}` !== href) {
    window.history.replaceState(null, "", href);
  }
  window.dispatchEvent(new CustomEvent(PRIVACY_SECTION_EVENT, { detail: id }));
}
