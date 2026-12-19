// @vitest-environment node
import { afterEach, describe, expect, it } from "vitest";

import {
  isAllowedTestUser,
  risAccountErasureConfig,
  risConfig,
  risConsentConfig,
  risCvConfig,
  risSearchProfilesConfig,
} from "../../api/_lib/ris/config.mjs";

const ISSUER = "https://cognito-idp.eu-central-1.amazonaws.com/eu-central-1_TEST";

const SHARED = {
  RIS_API_BASE_URL: "https://ris.example.invalid",
  RIS_PARTNER_CREDENTIAL: "test-credential",
  RIS_COGNITO_ISSUER: ISSUER,
  RIS_COGNITO_CLIENT_ID: "test-client",
  RIS_CONSENT_TEXT_VERSION: "test-text",
  RIS_CONSENT_TEXT_SHA256: "test-hash",
  RIS_CONSENT_TEXT_STATE: "APPROVED",
};

const ENV_KEYS = [
  "RIS_APPLICATION_STORAGE_ENABLED",
  "RIS_CONSENT_SERVICE_ENABLED",
  "RIS_CV_STORAGE_ENABLED",
  "RIS_SEARCH_PROFILE_STORAGE_ENABLED",
  "RIS_ACCOUNT_ERASURE_ENABLED",
  "RIS_API_BASE_URL",
  "RIS_PARTNER_CREDENTIAL",
  "RIS_COGNITO_ISSUER",
  "RIS_COGNITO_CLIENT_ID",
  "RIS_CONSENT_TEXT_VERSION",
  "RIS_CONSENT_TEXT_SHA256",
  "RIS_CONSENT_TEXT_STATE",
  "RIS_TEST_USER_ALLOWLIST",
  "RIS_TEST_USER_ALLOWLIST_ADDITIONAL",
  "VITE_RIS_TEST_USER_ALLOWLIST",
  "VITE_RIS_TEST_USER_ALLOWLIST_ADDITIONAL",
];

function env(overrides = {}) {
  return {
    ...SHARED,
    RIS_APPLICATION_STORAGE_ENABLED: "true",
    RIS_CONSENT_SERVICE_ENABLED: "true",
    ...overrides,
  };
}

function allowlist(config) {
  return config.testUserAllowlist;
}

afterEach(() => {
  for (const key of ENV_KEYS) delete process.env[key];
});

describe("RIS test-user allowlist — primary behaviour preserved", () => {
  it("parses the existing allowlist exactly as before (trim, separators, trailing slash, invalid entries)", () => {
    const config = risConfig(
      env({
        RIS_TEST_USER_ALLOWLIST:
          ` ${ISSUER}/ |user-1,\nno-separator,|no-issuer,${ISSUER}|,   ,\n${ISSUER}|user-2`,
      })
    );

    expect(allowlist(config)).toBeInstanceOf(Set);
    expect([...allowlist(config)].sort()).toEqual([`${ISSUER}|user-1`, `${ISSUER}|user-2`].sort());
    expect(allowlist(config).size).toBe(2);
    expect(isAllowedTestUser({ issuer: ISSUER, sub: "user-1" }, config)).toBe(true);
    expect(isAllowedTestUser({ issuer: ISSUER, sub: "user-2" }, config)).toBe(true);
    expect(isAllowedTestUser({ issuer: ISSUER, sub: "user-3" }, config)).toBe(false);
  });

  it("keeps fail-closed behaviour when both allowlists are empty", () => {
    const config = risConfig(env({ RIS_TEST_USER_ALLOWLIST: "", RIS_TEST_USER_ALLOWLIST_ADDITIONAL: "" }));
    expect(allowlist(config).size).toBe(0);
    expect(isAllowedTestUser({ issuer: ISSUER, sub: "user-1" }, config)).toBe(false);

    const unset = risConfig(env());
    expect(allowlist(unset).size).toBe(0);
    expect(isAllowedTestUser({ issuer: ISSUER, sub: "user-1" }, unset)).toBe(false);
  });
});

describe("RIS test-user allowlist — additive source", () => {
  it("works when only the additive variable is set", () => {
    const config = risConfig(
      env({ RIS_TEST_USER_ALLOWLIST_ADDITIONAL: `${ISSUER}|qa-verified` })
    );

    expect(allowlist(config).size).toBe(1);
    expect(isAllowedTestUser({ issuer: ISSUER, sub: "qa-verified" }, config)).toBe(true);
    expect(isAllowedTestUser({ issuer: ISSUER, sub: "someone-else" }, config)).toBe(false);
  });

  it("unions distinct entries from both variables", () => {
    const config = risConfig(
      env({
        RIS_TEST_USER_ALLOWLIST: `${ISSUER}|user-1`,
        RIS_TEST_USER_ALLOWLIST_ADDITIONAL: `${ISSUER}/|qa-verified,\n${ISSUER}|user-2`,
      })
    );

    expect([...allowlist(config)].sort()).toEqual(
      [`${ISSUER}|user-1`, `${ISSUER}|qa-verified`, `${ISSUER}|user-2`].sort()
    );
    for (const sub of ["user-1", "qa-verified", "user-2"]) {
      expect(isAllowedTestUser({ issuer: ISSUER, sub }, config)).toBe(true);
    }
    expect(isAllowedTestUser({ issuer: ISSUER, sub: "user-3" }, config)).toBe(false);
  });

  it("applies the additive source to every RIS config surface", () => {
    const additive = `${ISSUER}|qa-verified`;
    const configs = [
      risConfig(env({ RIS_TEST_USER_ALLOWLIST_ADDITIONAL: additive })),
      risConsentConfig(env({ RIS_TEST_USER_ALLOWLIST_ADDITIONAL: additive })),
      risCvConfig(env({ RIS_CV_STORAGE_ENABLED: "true", RIS_TEST_USER_ALLOWLIST_ADDITIONAL: additive })),
      risSearchProfilesConfig(
        env({ RIS_SEARCH_PROFILE_STORAGE_ENABLED: "true", RIS_TEST_USER_ALLOWLIST_ADDITIONAL: additive })
      ),
      risAccountErasureConfig(
        env({ RIS_ACCOUNT_ERASURE_ENABLED: "true", RIS_TEST_USER_ALLOWLIST_ADDITIONAL: additive })
      ),
    ];

    for (const config of configs) {
      expect(config.enabled).toBe(true);
      expect(isAllowedTestUser({ issuer: ISSUER, sub: "qa-verified" }, config)).toBe(true);
      expect(isAllowedTestUser({ issuer: ISSUER, sub: "user-1" }, config)).toBe(false);
    }
  });

  it("cannot remove, weaken or duplicate existing entries", () => {
    const primaryOnly = risConfig(env({ RIS_TEST_USER_ALLOWLIST: `${ISSUER}|user-1` }));
    const sameEntry = risConfig(
      env({
        RIS_TEST_USER_ALLOWLIST: `${ISSUER}|user-1`,
        RIS_TEST_USER_ALLOWLIST_ADDITIONAL: `${ISSUER}|user-1`,
      })
    );
    const malformed = risConfig(
      env({
        RIS_TEST_USER_ALLOWLIST: `${ISSUER}|user-1`,
        RIS_TEST_USER_ALLOWLIST_ADDITIONAL: "no-separator,|no-issuer,issuer-without-subject|, ,,\n\t",
      })
    );
    const empty = risConfig(
      env({ RIS_TEST_USER_ALLOWLIST: `${ISSUER}|user-1`, RIS_TEST_USER_ALLOWLIST_ADDITIONAL: "" })
    );

    for (const config of [sameEntry, malformed, empty]) {
      expect(allowlist(config).size).toBe(primaryOnly.testUserAllowlist.size);
      expect([...allowlist(config)]).toEqual([...allowlist(primaryOnly)]);
      expect(isAllowedTestUser({ issuer: ISSUER, sub: "user-1" }, config)).toBe(true);
      expect(isAllowedTestUser({ issuer: ISSUER, sub: "no-issuer" }, config)).toBe(false);
      expect(isAllowedTestUser({ issuer: ISSUER, sub: "no-separator" }, config)).toBe(false);
    }
  });

  it("treats a missing additive variable as a no-op", () => {
    const withoutKey = risConfig(env({ RIS_TEST_USER_ALLOWLIST: `${ISSUER}|user-1` }));
    const withUndefined = risConfig(
      env({ RIS_TEST_USER_ALLOWLIST: `${ISSUER}|user-1`, RIS_TEST_USER_ALLOWLIST_ADDITIONAL: undefined })
    );

    expect([...allowlist(withoutKey)]).toEqual([`${ISSUER}|user-1`]);
    expect([...allowlist(withUndefined)]).toEqual([...allowlist(withoutKey)]);
  });

  it("grants no wildcard semantics from either source", () => {
    const additiveWildcards = [
      `${ISSUER}|*`,
      "*|*",
      `*|user-1`,
      `${ISSUER}|user-*`,
      `${ISSUER}|user-1*`,
    ];
    const config = risConfig(
      env({
        RIS_TEST_USER_ALLOWLIST: "*|*",
        RIS_TEST_USER_ALLOWLIST_ADDITIONAL: additiveWildcards.join(","),
      })
    );

    expect(isAllowedTestUser({ issuer: ISSUER, sub: "user-1" }, config)).toBe(false);
    expect(isAllowedTestUser({ issuer: ISSUER, sub: "qa-verified" }, config)).toBe(false);
    expect(isAllowedTestUser({ issuer: "https://other.example.invalid", sub: "user-1" }, config)).toBe(
      false
    );
    // Only the literal `issuer|*` pair from the additive value is a real entry.
    expect(isAllowedTestUser({ issuer: ISSUER, sub: "*" }, config)).toBe(true);
  });

  it("never reads VITE_-prefixed variants", () => {
    const config = risConfig(
      env({
        VITE_RIS_TEST_USER_ALLOWLIST: `${ISSUER}|browser-user`,
        VITE_RIS_TEST_USER_ALLOWLIST_ADDITIONAL: `${ISSUER}|browser-user`,
      })
    );

    expect(allowlist(config).size).toBe(0);
    expect(isAllowedTestUser({ issuer: ISSUER, sub: "browser-user" }, config)).toBe(false);
  });

  it("reads both variables from process.env when no env object is passed", () => {
    process.env.RIS_APPLICATION_STORAGE_ENABLED = "true";
    process.env.RIS_API_BASE_URL = SHARED.RIS_API_BASE_URL;
    process.env.RIS_PARTNER_CREDENTIAL = SHARED.RIS_PARTNER_CREDENTIAL;
    process.env.RIS_COGNITO_ISSUER = SHARED.RIS_COGNITO_ISSUER;
    process.env.RIS_COGNITO_CLIENT_ID = SHARED.RIS_COGNITO_CLIENT_ID;
    process.env.RIS_TEST_USER_ALLOWLIST = `${ISSUER}|user-1`;
    process.env.RIS_TEST_USER_ALLOWLIST_ADDITIONAL = `${ISSUER}|qa-verified`;

    const config = risConfig();

    expect([...allowlist(config)].sort()).toEqual([`${ISSUER}|user-1`, `${ISSUER}|qa-verified`].sort());
    expect(isAllowedTestUser({ issuer: ISSUER, sub: "user-1" }, config)).toBe(true);
    expect(isAllowedTestUser({ issuer: ISSUER, sub: "qa-verified" }, config)).toBe(true);
  });
});
