/**
 * JM-PROFILE-AUTH-BOUNDARY-07
 *
 * Stable identity key for temporary profile isolation.
 *
 * `iss` + `sub` is the only accepted stable combination. Email is deliberately
 * NOT used: the same email address is not a unique identity across issuers and
 * must never merge two users' temporary profile contexts.
 *
 * An authenticated session without a verified `sub` gets an explicit
 * `auth:unverified` marker. Callers must treat that as non-persistable and
 * clear temporary profile data on identity transitions.
 */
export const UNVERIFIED_AUTH_KEY = "auth:unverified";
const UNVERIFIED_TRANSITION_PREFIX = `${UNVERIFIED_AUTH_KEY}:`;

export interface AuthIdentityClaims {
  sub?: unknown;
  iss?: unknown;
  email?: unknown;
  [key: string]: unknown;
}

export function deriveAuthProfileKey(
  isAuthenticated: boolean,
  claims: AuthIdentityClaims | null | undefined
): string | null {
  if (!isAuthenticated) return null;
  const sub = typeof claims?.sub === "string" ? claims.sub.trim() : "";
  const iss = typeof claims?.iss === "string" ? claims.iss.trim() : "";
  // Both claims are required. A missing issuer must never produce a key that
  // is treated as verified. The OIDC client validates the token issuer against
  // the configured authority; this function only trusts the validated `iss`
  // claim and does not substitute a configured value.
  if (!sub || !iss) return UNVERIFIED_AUTH_KEY;
  // JSON encoding avoids delimiter ambiguity if either value contains "|".
  return JSON.stringify([iss, sub]);
}

function canonicalizeAuthValue(value: unknown, seen: Set<object>): string {
  if (value === null) return "null";
  const valueType = typeof value;
  if (valueType === "string" || valueType === "number" || valueType === "boolean") {
    return JSON.stringify(value);
  }
  if (valueType === "bigint") return JSON.stringify(String(value));
  if (valueType !== "object") return "undefined";
  if (Array.isArray(value)) {
    if (seen.has(value)) return '"[Circular]"';
    seen.add(value);
    const items = value.map((item) => canonicalizeAuthValue(item, seen));
    seen.delete(value);
    return `[${items.join(",")}]`;
  }
  const objectValue = value as Record<string, unknown>;
  if (seen.has(objectValue)) return '"[Circular]"';
  seen.add(objectValue);
  const entries = Object.keys(objectValue)
    .sort()
    .filter((key) => {
      const entryType = typeof objectValue[key];
      return entryType !== "undefined" && entryType !== "function" && entryType !== "symbol";
    })
    .map(
      (key) =>
        `${JSON.stringify(key)}:${canonicalizeAuthValue(objectValue[key], seen)}`
    );
  seen.delete(objectValue);
  return `{${entries.join(",")}}`;
}

function ephemeralTokenFingerprint(value: unknown): string | undefined {
  if (typeof value !== "string" || value.length === 0) return undefined;
  let hashA = 0x811c9dc5;
  let hashB = 0x01000193;
  for (let index = 0; index < value.length; index += 1) {
    const code = value.charCodeAt(index);
    hashA = Math.imul(hashA ^ code, 0x01000193);
    hashB = Math.imul(hashB ^ code, 0x85ebca6b);
  }
  return `${value.length}:${(hashA >>> 0).toString(16).padStart(8, "0")}:${(hashB >>> 0)
    .toString(16)
    .padStart(8, "0")}`;
}

/**
 * Ephemeral transition key for in-memory state and component boundaries.
 *
 * Verified sessions use the stable `iss`+`sub` profile key unchanged. Two
 * authenticated profiles that both lack a verified `iss`+`sub` must NOT share
 * the same transition key merely because both map to `auth:unverified`.
 * Their available claim/session descriptor differentiates them without
 * promoting any value to a verified identity or persisting it. Tokens are
 * represented only by an in-memory fingerprint, never by raw value.
 */
export function deriveAuthTransitionKey(
  isAuthenticated: boolean,
  claims: AuthIdentityClaims | null | undefined,
  authUser?: object | null
): string | null {
  const profileKey = deriveAuthProfileKey(isAuthenticated, claims);
  if (profileKey === null) return null;
  if (profileKey !== UNVERIFIED_AUTH_KEY) return profileKey;
  const descriptor: Record<string, unknown> = {
    profile: claims && typeof claims === "object" ? claims : null,
  };
  if (authUser && typeof authUser === "object") {
    const user = authUser as Record<string, unknown>;
    for (const key of ["expires_at", "token_type", "scope", "session_state"]) {
      const entry = user[key];
      if (typeof entry === "string" || typeof entry === "number") {
        descriptor[key] = entry;
      }
    }
    const accessTokenFingerprint = ephemeralTokenFingerprint(user.access_token);
    if (accessTokenFingerprint) descriptor.access_token = accessTokenFingerprint;
    const idTokenFingerprint = ephemeralTokenFingerprint(user.id_token);
    if (idTokenFingerprint) descriptor.id_token = idTokenFingerprint;
  }
  return `${UNVERIFIED_TRANSITION_PREFIX}${canonicalizeAuthValue(descriptor, new Set())}`;
}

export function isVerifiedAuthProfileKey(key: string | null): boolean {
  return (
    key !== null &&
    key !== UNVERIFIED_AUTH_KEY &&
    !key.startsWith(UNVERIFIED_TRANSITION_PREFIX)
  );
}
