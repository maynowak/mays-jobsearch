import { describe, expect, it } from "vitest";
import {
  deriveAuthProfileKey,
  deriveAuthTransitionKey,
  isVerifiedAuthProfileKey,
  UNVERIFIED_AUTH_KEY,
} from "./authIdentity";

describe("JM-PROFILE-AUTH-BOUNDARY-07: identity key", () => {
  it("uses iss + sub as the stable combination", () => {
    const key = deriveAuthProfileKey(true, { iss: "https://issuer.example", sub: "user-a" });
    expect(key).not.toBeNull();
    expect(isVerifiedAuthProfileKey(key)).toBe(true);
    expect(key).toBe(JSON.stringify(["https://issuer.example", "user-a"]));
  });

  it("does not treat a missing issuer as verified", () => {
    const key = deriveAuthProfileKey(true, { sub: "user-a" });
    expect(key).toBe(UNVERIFIED_AUTH_KEY);
    expect(isVerifiedAuthProfileKey(key)).toBe(false);
  });

  it("does not treat a blank issuer as verified", () => {
    expect(deriveAuthProfileKey(true, { iss: "   ", sub: "user-a" })).toBe(UNVERIFIED_AUTH_KEY);
  });

  it("separates users with different subs even when email is identical", () => {
    const a = deriveAuthProfileKey(true, { iss: "iss", sub: "a", email: "same@example.invalid" });
    const b = deriveAuthProfileKey(true, { iss: "iss", sub: "b", email: "same@example.invalid" });
    expect(a).not.toBe(b);
  });

  it("separates the same sub from different issuers", () => {
    const a = deriveAuthProfileKey(true, { iss: "issuer-a", sub: "same" });
    const b = deriveAuthProfileKey(true, { iss: "issuer-b", sub: "same" });
    expect(a).not.toBe(b);
  });

  it("avoids delimiter ambiguity between issuer and subject", () => {
    const a = deriveAuthProfileKey(true, { iss: "issuer|one", sub: "user" });
    const b = deriveAuthProfileKey(true, { iss: "issuer", sub: "one|user" });
    expect(a).not.toBe(b);
  });

  it("never uses email alone as a verified identity", () => {
    expect(deriveAuthProfileKey(true, { email: "only@example.invalid" })).toBe(UNVERIFIED_AUTH_KEY);
    expect(isVerifiedAuthProfileKey(UNVERIFIED_AUTH_KEY)).toBe(false);
  });

  it("returns null for guests", () => {
    expect(deriveAuthProfileKey(false, { sub: "user-a" })).toBeNull();
    expect(isVerifiedAuthProfileKey(null)).toBe(false);
  });
});

describe("JM-RELEASE-2.18.0-R05-FINISH: ephemeral auth transition key", () => {
  it("keeps the verified iss+sub key stable and does not use the user object identity", () => {
    const claims = { iss: "https://issuer.example", sub: "user-a" };
    const userA = { profile: claims, expires_at: 1 };
    const refreshedUser = { profile: claims, expires_at: 2 };
    const first = deriveAuthTransitionKey(true, claims, userA);
    const second = deriveAuthTransitionKey(true, claims, refreshedUser);
    expect(first).toBe(deriveAuthProfileKey(true, claims));
    expect(second).toBe(first);
    expect(isVerifiedAuthProfileKey(first)).toBe(true);
  });

  it("separates two authenticated profiles missing iss without creating a verified key", () => {
    const a = deriveAuthTransitionKey(true, { sub: "user-a" }, {});
    const b = deriveAuthTransitionKey(true, { sub: "user-b" }, {});
    expect(a).not.toBe(UNVERIFIED_AUTH_KEY);
    expect(a).not.toBe(b);
    expect(isVerifiedAuthProfileKey(a)).toBe(false);
    expect(isVerifiedAuthProfileKey(b)).toBe(false);
  });

  it("separates two authenticated profiles missing sub without creating a verified key", () => {
    const a = deriveAuthTransitionKey(true, { iss: "https://issuer.example", email: "a@example.invalid" }, {});
    const b = deriveAuthTransitionKey(true, { iss: "https://issuer.example", email: "b@example.invalid" }, {});
    expect(a).not.toBe(b);
    expect(isVerifiedAuthProfileKey(a)).toBe(false);
    expect(isVerifiedAuthProfileKey(b)).toBe(false);
  });

  it("separates two unverified profiles with identical claims when their session tokens differ", () => {
    const claims = { email: "same@example.invalid" };
    const a = deriveAuthTransitionKey(true, claims, { access_token: "synthetic-token-a" });
    const b = deriveAuthTransitionKey(true, claims, { access_token: "synthetic-token-b" });
    expect(a).not.toBe(b);
    expect(a).not.toContain("synthetic-token-a");
    expect(isVerifiedAuthProfileKey(a)).toBe(false);
  });

  it("stays stable for the same unverified profile across rerenders", () => {
    const first = deriveAuthTransitionKey(true, { email: "a@example.invalid" }, { access_token: "same-token" });
    const second = deriveAuthTransitionKey(true, { email: "a@example.invalid" }, { access_token: "same-token" });
    expect(second).toBe(first);
    expect(isVerifiedAuthProfileKey(first)).toBe(false);
  });

  it("is independent of claim property order and returns null for guests", () => {
    const a = deriveAuthTransitionKey(true, { email: "a@example.invalid", name: "A" }, {});
    const b = deriveAuthTransitionKey(true, { name: "A", email: "a@example.invalid" }, {});
    expect(a).toBe(b);
    expect(deriveAuthTransitionKey(false, { sub: "user-a" }, {})).toBeNull();
  });
});
