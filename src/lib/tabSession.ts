import type { StateStore } from "oidc-client-ts";
import { oidcConfig } from "./oidcConfig";

/**
 * JM-MULTITAB-SESSION-INTEGRITY-01
 *
 * Shared identity without moving credentials into persistent browser storage:
 * the OIDC user stays in the tab's sessionStorage. A same-origin
 * BroadcastChannel is used only to
 *   - answer a new tab's one-time user request,
 *   - announce a login/refresh so already-open tabs can adopt the user,
 *   - announce logout/erasure so every tab drops the identity,
 *   - carry non-personal control events (consent/data changed).
 *
 * The channel never sends CV, application, search or profile content.
 */
const CHANNEL_NAME = "mj-tab-session-integrity-v1";
const USER_KEY_PREFIX = "user:";
const LEGACY_USER_KEY_PREFIX = "oidc.user:";
const REQUEST_TIMEOUT_MS = 300;
const ENDED_MARKER = "mj-tab-session-ended-at";
const LOGIN_INTENT_MARKER = "mj-tab-login-intent-at";

export const CROSS_TAB_CONTROL_EVENT = "mj:cross-tab-control";
export const CROSS_TAB_DATA_EVENT = "mj:data-changed";
export const CROSS_TAB_CONSENT_EVENT = "mj:consent-changed";
export const CROSS_TAB_SESSION_EVENT = "mj:session-ended";

export type TabSessionEvent =
  | { type: "user"; raw: string; loginIntent?: boolean }
  | { type: "logout" }
  | { type: "control"; control: string; detail?: string };

type WireMessage =
  | { kind: "request"; key: string; requestId: string; source: string }
  | { kind: "response"; key: string; requestId: string; raw: string | null; source: string }
  | { kind: "set"; key: string; raw: string; loginIntent?: boolean; source: string }
  | { kind: "remove"; key: string; source: string }
  | { kind: "control"; control: string; detail?: string; source: string };

const tabId =
  typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
    ? crypto.randomUUID()
    : `tab-${Math.random().toString(36).slice(2)}`;

function safeSessionGet(key: string): string | null {
  try {
    return sessionStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeSessionSet(key: string, value: string): void {
  try {
    sessionStorage.setItem(key, value);
  } catch {
    /* storage unavailable: identity remains in memory only */
  }
}

function safeSessionRemove(key: string): void {
  try {
    sessionStorage.removeItem(key);
  } catch {
    /* ignore */
  }
}

function isUserKey(key: string): boolean {
  return key.startsWith(USER_KEY_PREFIX) || key.startsWith(LEGACY_USER_KEY_PREFIX);
}

export function isValidTabUserRaw(raw: string): boolean {
  try {
    const parsed = JSON.parse(raw) as {
      access_token?: unknown;
      token_type?: unknown;
      profile?: { iss?: unknown; sub?: unknown };
      expires_at?: unknown;
    };
    return typeof parsed.access_token === "string"
      && typeof parsed.token_type === "string"
      && parsed.profile?.iss === oidcConfig.authority
      && typeof parsed.profile?.sub === "string"
      && typeof parsed.expires_at === "number";
  } catch {
    return false;
  }
}

function isEnded(): boolean {
  return safeSessionGet(ENDED_MARKER) !== null;
}

function markEnded(): void {
  safeSessionSet(ENDED_MARKER, String(Date.now()));
}

export function markLoginIntent(): void {
  safeSessionSet(LOGIN_INTENT_MARKER, String(Date.now()));
}

function legacyUserKey(key: string): string | null {
  return key.startsWith(USER_KEY_PREFIX)
    ? `${LEGACY_USER_KEY_PREFIX}${key.slice(USER_KEY_PREFIX.length)}`
    : null;
}

function isWireMessage(value: unknown): value is WireMessage {
  if (!value || typeof value !== "object") return false;
  const message = value as Record<string, unknown>;
  if (message.source === tabId) return false;
  switch (message.kind) {
    case "request":
      return typeof message.key === "string" && typeof message.requestId === "string";
    case "response":
      return typeof message.key === "string" && typeof message.requestId === "string"
        && (message.raw === null || typeof message.raw === "string");
    case "set":
      return typeof message.key === "string" && typeof message.raw === "string"
        && (message.loginIntent === undefined || typeof message.loginIntent === "boolean");
    case "remove":
      return typeof message.key === "string";
    case "control":
      return typeof message.control === "string"
        && (message.detail === undefined || typeof message.detail === "string");
    default:
      return false;
  }
}

class TabSessionStore implements StateStore {
  private channel: BroadcastChannel | null = null;
  private listeners = new Set<(event: TabSessionEvent) => void>();
  private pending = new Map<string, {
    resolve: (raw: string | null) => void;
    timer: ReturnType<typeof setTimeout>;
  }>();
  private remoteApplyDepth = 0;

  constructor() {
    if (typeof window !== "undefined" && typeof BroadcastChannel !== "undefined") {
      try {
        this.channel = new BroadcastChannel(CHANNEL_NAME);
        this.channel.addEventListener("message", (event) => this.onMessage(event.data));
      } catch {
        this.channel = null;
      }
    }
  }

  subscribe(listener: (event: TabSessionEvent) => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  beginRemoteApply(): void {
    this.remoteApplyDepth += 1;
  }

  endRemoteApply(): void {
    this.remoteApplyDepth = Math.max(0, this.remoteApplyDepth - 1);
  }

  async get(key: string): Promise<string | null> {
    if (isEnded()) return null;
    const legacy = legacyUserKey(key);
    const stored = safeSessionGet(key) ?? (legacy ? safeSessionGet(legacy) : null);
    if (stored) {
      if (legacy && !safeSessionGet(key)) {
        safeSessionSet(key, stored);
        safeSessionRemove(legacy);
      }
      return stored;
    }
    if (!isUserKey(key) || !this.channel) return null;
    return this.requestFromPeer(key);
  }

  async set(key: string, value: string): Promise<void> {
    if (!isUserKey(key) || !isValidTabUserRaw(value)) return;
    const loginIntent = safeSessionGet(LOGIN_INTENT_MARKER) !== null;
    if (isEnded() && !loginIntent) return;
    safeSessionRemove(ENDED_MARKER);
    safeSessionRemove(LOGIN_INTENT_MARKER);
    safeSessionSet(key, value);
    const legacy = legacyUserKey(key);
    if (legacy) safeSessionRemove(legacy);
    if (!isUserKey(key) || this.remoteApplyDepth > 0) return;
    this.post({ kind: "set", key, raw: value, loginIntent, source: tabId });
  }

  async remove(key: string): Promise<string | null> {
    markEnded();
    const legacy = legacyUserKey(key);
    const previous = safeSessionGet(key) ?? (legacy ? safeSessionGet(legacy) : null);
    safeSessionRemove(key);
    if (legacy) safeSessionRemove(legacy);
    if (isUserKey(key) && this.remoteApplyDepth === 0) {
      this.post({ kind: "remove", key, source: tabId });
    }
    return previous;
  }

  async getAllKeys(): Promise<string[]> {
    try {
      return Object.keys(sessionStorage).filter(isUserKey);
    } catch {
      return [];
    }
  }

  /** Drop every OIDC user copy after a remote logout/erasure. */
  applyRemoteLogout(): void {
    markEnded();
    this.beginRemoteApply();
    try {
      for (const key of Object.keys(sessionStorage)) {
        if (isUserKey(key)) safeSessionRemove(key);
      }
    } catch {
      /* storage unavailable */
    }
    this.endRemoteApply();
  }

  broadcastControl(control: string, detail?: string): void {
    this.post({ kind: "control", control, detail, source: tabId });
  }

  private post(message: WireMessage): void {
    try {
      this.channel?.postMessage(message);
    } catch {
      /* channel closed/unavailable */
    }
  }

  private requestFromPeer(key: string): Promise<string | null> {
    if (!this.channel) return Promise.resolve(null);
    const requestId = `${tabId}-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    return new Promise((resolve) => {
      const timer = setTimeout(() => {
        this.pending.delete(requestId);
        resolve(null);
      }, REQUEST_TIMEOUT_MS);
      this.pending.set(requestId, { resolve, timer });
      this.post({ kind: "request", key, requestId, source: tabId });
    });
  }

  private onMessage(value: unknown): void {
    if (!isWireMessage(value)) return;
    if (value.kind === "request") {
      if (!isUserKey(value.key) || isEnded()) return;
      const raw = safeSessionGet(value.key);
      if (raw) {
        this.post({
          kind: "response",
          key: value.key,
          requestId: value.requestId,
          raw,
          source: tabId,
        });
      }
      return;
    }
    if (value.kind === "response") {
      if (!isUserKey(value.key)) return;
      if (!value.raw || !isValidTabUserRaw(value.raw)) {
        const pending = this.pending.get(value.requestId);
        if (pending) {
          clearTimeout(pending.timer);
          this.pending.delete(value.requestId);
          pending.resolve(null);
        }
        return;
      }
      safeSessionRemove(ENDED_MARKER);
      const pending = this.pending.get(value.requestId);
      if (!pending) return;
      clearTimeout(pending.timer);
      this.pending.delete(value.requestId);
      if (value.raw) safeSessionSet(value.key, value.raw);
      pending.resolve(value.raw ?? null);
      return;
    }
    if (value.kind === "set") {
      if (!isUserKey(value.key) || !isValidTabUserRaw(value.raw)) return;
      if (isEnded() && !value.loginIntent) return;
      safeSessionRemove(ENDED_MARKER);
      safeSessionSet(value.key, value.raw);
      this.emit({ type: "user", raw: value.raw, loginIntent: value.loginIntent === true });
      return;
    }
    if (value.kind === "remove") {
      if (!isUserKey(value.key)) return;
      markEnded();
      safeSessionRemove(value.key);
      this.emit({ type: "logout" });
      return;
    }
    if (value.kind === "control") {
      if (value.control === "consent-changed") {
        window.dispatchEvent(new CustomEvent(CROSS_TAB_CONSENT_EVENT));
      } else if (value.control === "data-changed") {
        window.dispatchEvent(new CustomEvent(CROSS_TAB_DATA_EVENT, {
          detail: { kind: value.detail ?? "unknown" },
        }));
      } else if (value.control === "session-ended") {
        this.emit({ type: "logout" });
      }
      window.dispatchEvent(new CustomEvent(CROSS_TAB_CONTROL_EVENT, {
        detail: { control: value.control, detail: value.detail },
      }));
    }
  }

  private emit(event: TabSessionEvent): void {
    for (const listener of this.listeners) listener(event);
  }
}

export const tabSessionStore = new TabSessionStore();

export function broadcastConsentChanged(): void {
  // Local callers already refreshed their own state; only peers need the event.
  tabSessionStore.broadcastControl("consent-changed");
}

export function broadcastDataChanged(kind: string): void {
  // Local callers already refreshed their own state; only peers need the event.
  tabSessionStore.broadcastControl("data-changed", kind);
}

export function broadcastSessionEnded(): void {
  window.dispatchEvent(new CustomEvent(CROSS_TAB_SESSION_EVENT));
  tabSessionStore.broadcastControl("session-ended");
}
