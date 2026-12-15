import { CAREER_CONTEXT_FORMAT, CAREER_CONTEXT_SCHEMA_VERSION, validateCareerContext, type CareerContextV1 } from "./knowledge";
import { UNVERIFIED_AUTH_KEY } from "../authIdentity";

/**
 * FA04 session-only persistence. The career context is a draft file exchange;
 * this adapter keeps the current tab's state across a reload without creating
 * a RIS/remote store or a durable browser profile. Closing the tab clears it.
 */
const CAREER_CONTEXT_SESSION_BASE = "mays.career-context.session.v1";

/**
 * R01: the session entry is bound to the actual identity. A different
 * `authProfileKey` must never restore the previous identity's context, even on
 * a React remount or a reload in the same tab.
 */
export function careerContextSessionKey(profileKey: string): string {
  return `${CAREER_CONTEXT_SESSION_BASE}:${profileKey || "anonymous"}`;
}

/** Legacy key from before the identity binding; always removed on access. */
export const CAREER_CONTEXT_SESSION_KEY = CAREER_CONTEXT_SESSION_BASE;

function dropLegacy(store: Storage): void {
  try { store.removeItem(CAREER_CONTEXT_SESSION_BASE); } catch { /* noop */ }
}

function storage(): Storage | null {
  try {
    return typeof sessionStorage === "undefined" ? null : sessionStorage;
  } catch {
    return null;
  }
}

export function readCareerContextSession(profileKey: string): CareerContextV1 | null {
  const store = storage();
  if (!store) return null;
  dropLegacy(store);
  if (profileKey === UNVERIFIED_AUTH_KEY) {
    store.removeItem(careerContextSessionKey(profileKey));
    return null;
  }
  try {
    const raw = store.getItem(careerContextSessionKey(profileKey));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CareerContextV1>;
    if (
      parsed?.format !== CAREER_CONTEXT_FORMAT ||
      parsed.schemaVersion !== CAREER_CONTEXT_SCHEMA_VERSION ||
      validateCareerContext(parsed as CareerContextV1).length > 0
    ) {
      store.removeItem(careerContextSessionKey(profileKey));
      return null;
    }
    return parsed as CareerContextV1;
  } catch {
    store.removeItem(careerContextSessionKey(profileKey));
    return null;
  }
}

export function writeCareerContextSession(profileKey: string, context: CareerContextV1): void {
  const store = storage();
  if (!store) return;
  // authIdentity contract: an unverified identity is never persisted.
  if (profileKey === UNVERIFIED_AUTH_KEY) {
    try { store.removeItem(careerContextSessionKey(profileKey)); } catch { /* noop */ }
    return;
  }
  try {
    store.setItem(careerContextSessionKey(profileKey), JSON.stringify(context));
  } catch {
    /* quota/private mode: keep the in-memory session state */
  }
}

/** Removes every career context of this tab that belongs to another identity. */
export function clearOtherCareerContextSessions(profileKey: string): void {
  const store = storage();
  if (!store) return;
  const keep = careerContextSessionKey(profileKey);
  const victims: string[] = [];
  for (let index = 0; index < store.length; index += 1) {
    const key = store.key(index);
    if (key && key.startsWith(CAREER_CONTEXT_SESSION_BASE) && key !== keep) victims.push(key);
  }
  for (const key of victims) store.removeItem(key);
}

export function clearCareerContextSession(profileKey?: string): void {
  const store = storage();
  if (!store) return;
  try {
    if (profileKey) {
      store.removeItem(careerContextSessionKey(profileKey));
      return;
    }
    // Logout/identity reset without a known key: drop every career context of
    // this tab, so no previous identity can be restored.
    const keys: string[] = [];
    for (let index = 0; index < store.length; index += 1) {
      const key = store.key(index);
      if (key && key.startsWith(CAREER_CONTEXT_SESSION_BASE)) keys.push(key);
    }
    for (const key of keys) store.removeItem(key);
  } catch {
    /* noop */
  }
}
