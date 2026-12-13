import { CAREER_CONTEXT_FORMAT, CAREER_CONTEXT_SCHEMA_VERSION, validateCareerContext, type CareerContextV1 } from "./knowledge";

/**
 * FA04 session-only persistence. The career context is a draft file exchange;
 * this adapter keeps the current tab's state across a reload without creating
 * a RIS/remote store or a durable browser profile. Closing the tab clears it.
 */
export const CAREER_CONTEXT_SESSION_KEY = "mays.career-context.session.v1";

function storage(): Storage | null {
  try {
    return typeof sessionStorage === "undefined" ? null : sessionStorage;
  } catch {
    return null;
  }
}

export function readCareerContextSession(): CareerContextV1 | null {
  const store = storage();
  if (!store) return null;
  try {
    const raw = store.getItem(CAREER_CONTEXT_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CareerContextV1>;
    if (
      parsed?.format !== CAREER_CONTEXT_FORMAT ||
      parsed.schemaVersion !== CAREER_CONTEXT_SCHEMA_VERSION ||
      validateCareerContext(parsed as CareerContextV1).length > 0
    ) {
      store.removeItem(CAREER_CONTEXT_SESSION_KEY);
      return null;
    }
    return parsed as CareerContextV1;
  } catch {
    store.removeItem(CAREER_CONTEXT_SESSION_KEY);
    return null;
  }
}

export function writeCareerContextSession(context: CareerContextV1): void {
  const store = storage();
  if (!store) return;
  try {
    store.setItem(CAREER_CONTEXT_SESSION_KEY, JSON.stringify(context));
  } catch {
    /* quota/private mode: keep the in-memory session state */
  }
}

export function clearCareerContextSession(): void {
  const store = storage();
  if (!store) return;
  try {
    store.removeItem(CAREER_CONTEXT_SESSION_KEY);
  } catch {
    /* noop */
  }
}
