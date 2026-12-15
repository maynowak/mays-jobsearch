import { privacySectionFromHash } from "./privacyNavigation";

/**
 * C13: navigation/back and route restoration for the profile cockpit.
 *
 * The profile workspace state is kept in the URL/history entry (the existing
 * `?tab=` contract is extended with transient workspace parameters). This is
 * navigation state only, never a recovery payload and never browser storage:
 * the WG-A recovery contract still owns all tab-local session storage.
 */

export const PROFILE_TABS = [
  "overview",
  "profile",
  "cv",
  "applications",
  "preferences",
  "settings",
] as const;

export type ProfileTab = (typeof PROFILE_TABS)[number];

export const PROFILE_APPLICATION_TABS = [
  "overview",
  "communication",
  "documents",
  "history",
] as const;

export type ProfileApplicationTab = (typeof PROFILE_APPLICATION_TABS)[number];

export type ProfileMocefTab = "export" | "import";

export interface ProfileRouteState {
  tab: ProfileTab;
  applicationId: string | null;
  applicationView: ProfileApplicationTab;
  mocefTab: ProfileMocefTab | null;
  mocefSelectedIds: string[];
}

const MAX_ROUTE_ID_LENGTH = 200;
const MAX_ROUTE_SELECTED_IDS = 50;
const CONTROL_CHARS = /[\u0000-\u001F\u007F]/;

function parseRouteId(value: string | null | undefined): string | null {
  if (typeof value !== "string") return null;
  const trimmed = value.trim();
  if (trimmed.length === 0 || trimmed.length > MAX_ROUTE_ID_LENGTH) return null;
  if (CONTROL_CHARS.test(trimmed)) return null;
  return trimmed;
}

function parseTab(value: string | null): ProfileTab {
  return value && (PROFILE_TABS as readonly string[]).includes(value)
    ? (value as ProfileTab)
    : "overview";
}

function parseApplicationView(value: string | null): ProfileApplicationTab {
  return value && (PROFILE_APPLICATION_TABS as readonly string[]).includes(value)
    ? (value as ProfileApplicationTab)
    : "overview";
}

function parseMocefTab(value: string | null): ProfileMocefTab | null {
  return value === "export" || value === "import" ? value : null;
}

function parseSelectedIds(value: string | null): string[] {
  if (!value) return [];
  const seen = new Set<string>();
  const ids: string[] = [];
  for (const part of value.split(",")) {
    const id = parseRouteId(part);
    if (!id || seen.has(id)) continue;
    seen.add(id);
    ids.push(id);
    if (ids.length >= MAX_ROUTE_SELECTED_IDS) break;
  }
  return ids;
}

export function defaultProfileRouteState(): ProfileRouteState {
  return {
    tab: "overview",
    applicationId: null,
    applicationView: "overview",
    mocefTab: null,
    mocefSelectedIds: [],
  };
}

export function parseProfileRouteState(
  location: { pathname: string; search: string; hash?: string } = window.location
): ProfileRouteState {
  const params = new URLSearchParams(location.search);
  const privacyHash = privacySectionFromHash(location.hash ?? "");
  const tab: ProfileTab = privacyHash ? "settings" : parseTab(params.get("tab"));
  if (tab !== "applications") {
    return { ...defaultProfileRouteState(), tab };
  }
  return {
    tab,
    applicationId: parseRouteId(params.get("app")),
    applicationView: parseApplicationView(params.get("view")),
    mocefTab: parseMocefTab(params.get("mocef")),
    mocefSelectedIds: parseSelectedIds(params.get("mocefSel")),
  };
}

export function buildProfileHref(state: ProfileRouteState, hash = ""): string {
  const params = new URLSearchParams();
  if (state.tab !== "overview") params.set("tab", state.tab);
  if (state.tab === "applications") {
    if (state.applicationId) params.set("app", state.applicationId);
    if (state.applicationView !== "overview") params.set("view", state.applicationView);
    if (state.mocefTab) {
      params.set("mocef", state.mocefTab);
      if (state.mocefSelectedIds.length > 0) {
        params.set("mocefSel", state.mocefSelectedIds.join(","));
      }
    }
  }
  const query = params.toString();
  const safeHash = hash && hash !== "#" ? (hash.startsWith("#") ? hash : `#${hash}`) : "";
  return `/profil${query ? `?${query}` : ""}${safeHash}`;
}

export type ProfileRouteHistoryMode = "push" | "replace";

/**
 * Merge a partial route-state patch into the current profile URL using the
 * History API. Never touches web storage. Returns true when the URL changed.
 */
export function writeProfileRouteState(
  patch: Partial<ProfileRouteState>,
  mode: ProfileRouteHistoryMode = "replace",
  options: { hash?: string; preserveHash?: boolean } = {}
): boolean {
  if (typeof window === "undefined") return false;
  if (window.location.pathname !== "/profil") return false;
  const current = parseProfileRouteState();
  const next: ProfileRouteState = { ...current, ...patch };
  if (next.tab !== "applications") {
    next.applicationId = null;
    next.applicationView = "overview";
    next.mocefTab = null;
    next.mocefSelectedIds = [];
  }
  if (!next.mocefTab) {
    next.mocefSelectedIds = [];
  }
  let hash = options.hash ?? "";
  if (options.preserveHash) {
    hash = window.location.hash;
  } else if (next.tab === "settings") {
    hash = privacySectionFromHash(window.location.hash) ? window.location.hash : "";
  }
  const href = buildProfileHref(next, hash);
  const currentHref = `${window.location.pathname}${window.location.search}${window.location.hash}`;
  if (href === currentHref) return false;
  if (mode === "push") window.history.pushState({}, "", href);
  else window.history.replaceState({}, "", href);
  return true;
}
