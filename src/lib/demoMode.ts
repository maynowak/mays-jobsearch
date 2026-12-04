const DEMO_STORAGE_KEY = "mj-demo-mode-open";

function read(storage: Storage | undefined, key: string): string | null {
  try {
    return storage?.getItem(key) ?? null;
  } catch {
    return null;
  }
}

function write(storage: Storage | undefined, key: string, value: string | null): void {
  try {
    if (value === null) storage?.removeItem(key);
    else storage?.setItem(key, value);
  } catch {
    /* storage unavailable */
  }
}

/**
 * JM-MULTITAB-SESSION-INTEGRITY-01: Demo mode is a per-tab workspace mode,
 * not a shared identity. It lives in sessionStorage and survives reload in the
 * same tab. A legacy localStorage value is migrated once into this tab and
 * removed so it cannot switch another tab into demo mode.
 */
export function isDemoMode(): boolean {
  if (typeof window === "undefined") return false;
  if (read(window.sessionStorage, DEMO_STORAGE_KEY) === "true") return true;
  if (read(window.localStorage, DEMO_STORAGE_KEY) === "true") {
    write(window.sessionStorage, DEMO_STORAGE_KEY, "true");
    write(window.localStorage, DEMO_STORAGE_KEY, null);
    return true;
  }
  return false;
}

export function setDemoMode(active: boolean): void {
  if (typeof window === "undefined") return;
  if (active) {
    write(window.sessionStorage, DEMO_STORAGE_KEY, "true");
  } else {
    write(window.sessionStorage, DEMO_STORAGE_KEY, null);
  }
  // Legacy key must never keep another tab in demo mode.
  write(window.localStorage, DEMO_STORAGE_KEY, null);
}

export function clearDemoMode(): void {
  setDemoMode(false);
}
