// @vitest-environment node
import { generateKeyPairSync, sign as cryptoSign } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { __resetJwksCache } from "../../api/_lib/ris/auth.mjs";
import handler from "../../api/_lib/ris/consentsHandler.mjs";
import {
  CONSENT_SPECIAL_CATEGORIES,
  CONSENT_TEXT_SHA256,
  CONSENT_TEXT_VERSION,
} from "../../api/_lib/ris/consentText.mjs";

const { publicKey, privateKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
const jwk = { ...publicKey.export({ format: "jwk" }), kid: "test-key", alg: "RS256", use: "sig" };

const ISSUER = "https://cognito-idp.eu-central-1.amazonaws.com/eu-central-1_TEST";
const CLIENT = "test-client";
const CREDENTIAL = "ris_test_credential";

const ACTIVE_NOTICE = {
  purpose: "application-storage",
  noticeVersion: "1.0",
  noticeState: "ACTIVE",
  noticeApproved: true,
  acceptedForNewGrant: true,
  legalApprovalRef: "internal-legal-ref-must-not-leak",
};

const APPROVED_NOTICE = { ...ACTIVE_NOTICE, noticeState: "APPROVED" };

function b64u(value) {
  return Buffer.from(value).toString("base64url");
}

function token(overrides = {}) {
  const header = b64u(JSON.stringify({ alg: "RS256", kid: "test-key", typ: "JWT" }));
  const payload = b64u(JSON.stringify({
    iss: ISSUER, client_id: CLIENT, token_use: "access", sub: "user-1",
    exp: Math.floor(Date.now() / 1000) + 300, ...overrides,
  }));
  const signature = cryptoSign("RSA-SHA256", Buffer.from(`${header}.${payload}`), privateKey)
    .toString("base64url");
  return `${header}.${payload}.${signature}`;
}

function response(status, body) {
  return { ok: status < 400, status, json: async () => body };
}

function makeRes() {
  return {
    statusCode: 200,
    headers: {},
    body: null,
    setHeader(k, v) { this.headers[k] = v; },
    status(code) { this.statusCode = code; return this; },
    json(payload) { this.body = payload; return this; },
    end() { return this; },
  };
}

function consentItems() {
  return [{ purpose: "application-storage", status: "NOT_GRANTED", noticeVersion: null, version: 0 }];
}

let getResponse;
let postResponse;
let fetchMock;

function risCalls() {
  return fetchMock.mock.calls.filter(([url]) => !String(url).includes("/.well-known/jwks.json"));
}

function callsByMethod(method) {
  return risCalls().filter(
    ([, init]) => String(init?.method ?? "GET").toUpperCase() === method
  );
}

function request(method, { query = {}, body, tokenOverrides, headers } = {}) {
  return {
    method,
    headers: headers ?? { authorization: `Bearer ${token(tokenOverrides ?? {})}` },
    query,
    body,
  };
}

beforeEach(() => {
  __resetJwksCache();
  process.env.RIS_APPLICATION_STORAGE_ENABLED = "false";
  process.env.RIS_CONSENT_SERVICE_ENABLED = "true";
  process.env.RIS_API_BASE_URL = "https://ris.example.invalid";
  process.env.RIS_PARTNER_CREDENTIAL = CREDENTIAL;
  process.env.RIS_COGNITO_ISSUER = ISSUER;
  process.env.RIS_COGNITO_CLIENT_ID = CLIENT;
  process.env.RIS_TEST_USER_ALLOWLIST = `${ISSUER}|user-1`;
  delete process.env.RIS_TEST_USER_ALLOWLIST_ADDITIONAL;
  process.env.RIS_CONSENT_NOTICE_VERSION = "1.0";
  process.env.RIS_CONSENT_TEXT_VERSION = CONSENT_TEXT_VERSION;
  process.env.RIS_CONSENT_TEXT_SHA256 = CONSENT_TEXT_SHA256;
  process.env.RIS_CONSENT_TEXT_STATE = "APPROVED";

  getResponse = response(200, { items: consentItems(), catalog: [ACTIVE_NOTICE] });
  postResponse = response(200, {
    consent: {
      purpose: "application-storage",
      status: "GRANTED",
      noticeVersion: "1.0",
      version: 1,
      specialCategoriesConsent: true,
      specialCategories: [...CONSENT_SPECIAL_CATEGORIES],
      externalTextVersion: CONSENT_TEXT_VERSION,
      externalTextSha256: CONSENT_TEXT_SHA256,
    },
  });

  fetchMock = vi.fn(async (url, init = {}) => {
    if (String(url).includes("/.well-known/jwks.json")) return response(200, { keys: [jwk] });
    if (String(init?.method ?? "GET").toUpperCase() === "GET") return getResponse;
    return postResponse;
  });
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
  for (const key of [
    "RIS_APPLICATION_STORAGE_ENABLED", "RIS_CONSENT_SERVICE_ENABLED", "RIS_API_BASE_URL",
    "RIS_PARTNER_CREDENTIAL", "RIS_COGNITO_ISSUER", "RIS_COGNITO_CLIENT_ID",
    "RIS_TEST_USER_ALLOWLIST", "RIS_TEST_USER_ALLOWLIST_ADDITIONAL",
    "VITE_RIS_TEST_USER_ALLOWLIST", "VITE_RIS_TEST_USER_ALLOWLIST_ADDITIONAL",
    "RIS_CONSENT_NOTICE_VERSION", "RIS_CONSENT_TEXT_VERSION",
    "RIS_CONSENT_TEXT_SHA256", "RIS_CONSENT_TEXT_STATE",
  ]) delete process.env[key];
});

describe("consent regression protection gate (/api/ris/consents)", () => {
  it("R01: primary RIS_TEST_USER_ALLOWLIST identity gets an active approved notice/text", async () => {
    const res = makeRes();
    await handler(request("GET"), res);

    expect(res.statusCode).toBe(200);
    expect(res.body.consent.status).toBe("NOT_GRANTED");
    expect(res.body.noticeState).toBe("ACTIVE");
    expect(res.body.noticeApproved).toBe(true);
    expect(res.body.acceptedForNewGrant).toBe(true);
    expect(res.body.grantAllowed).toBe(true);
    expect(res.body.textState).toBe("APPROVED");
    expect(res.body.textApproved).toBe(true);
    expect(res.body.textMapped).toBe(true);
    expect(res.body.textReason).toBeNull();
    expect(callsByMethod("GET")).toHaveLength(1);
    expect(String(risCalls()[0][0])).toContain("/v1/partner/me/consents?purpose=application-storage");
    expect(JSON.stringify(res.body)).not.toContain("internal-legal-ref-must-not-leak");
  });

  it("R02: RIS_TEST_USER_ALLOWLIST_ADDITIONAL alone allows an identity", async () => {
    delete process.env.RIS_TEST_USER_ALLOWLIST;
    process.env.RIS_TEST_USER_ALLOWLIST_ADDITIONAL = `${ISSUER}|qa-additive`;

    const allowed = makeRes();
    await handler(request("GET", { tokenOverrides: { sub: "qa-additive" } }), allowed);
    expect(allowed.statusCode).toBe(200);
    expect(allowed.body.consent.status).toBe("NOT_GRANTED");
    expect(allowed.body.grantAllowed).toBe(true);
    expect(allowed.body.noticeState).toBe("ACTIVE");
    expect(callsByMethod("GET")).toHaveLength(1);

    const denied = makeRes();
    await handler(request("GET", { tokenOverrides: { sub: "user-1" } }), denied);
    expect(denied.statusCode).toBe(403);
    expect(denied.body.code).toBe("test_user_not_allowed");
    expect(risCalls()).toHaveLength(1);
  });

  it("R03: primary and additive allowlists union both identities", async () => {
    process.env.RIS_TEST_USER_ALLOWLIST_ADDITIONAL = `${ISSUER}|qa-additive`;

    for (const sub of ["user-1", "qa-additive"]) {
      const res = makeRes();
      await handler(request("GET", { tokenOverrides: { sub } }), res);
      expect(res.statusCode).toBe(200);
      expect(res.body.grantAllowed).toBe(true);
      expect(res.body.textApproved).toBe(true);
    }
    expect(callsByMethod("GET")).toHaveLength(2);
  });

  it("R18: additive allowlist config does not remove primary permission", async () => {
    process.env.RIS_TEST_USER_ALLOWLIST = `${ISSUER}|user-1`;
    process.env.RIS_TEST_USER_ALLOWLIST_ADDITIONAL = "malformed,|no-issuer,no-separator";

    const res = makeRes();
    await handler(request("GET"), res);
    expect(res.statusCode).toBe(200);
    expect(res.body.consent.status).toBe("NOT_GRANTED");
    expect(res.body.grantAllowed).toBe(true);
    expect(res.body.noticeState).toBe("ACTIVE");
  });

  it("R04/R07: no allowlist or identity outside the union gets 403 test_user_not_allowed with zero RIS calls", async () => {
    delete process.env.RIS_TEST_USER_ALLOWLIST;
    delete process.env.RIS_TEST_USER_ALLOWLIST_ADDITIONAL;

    let res = makeRes();
    await handler(request("GET"), res);
    expect(res.statusCode).toBe(403);
    expect(res.body.code).toBe("test_user_not_allowed");
    expect(risCalls()).toHaveLength(0);

    process.env.RIS_TEST_USER_ALLOWLIST = `${ISSUER}|user-1`;
    process.env.RIS_TEST_USER_ALLOWLIST_ADDITIONAL = `${ISSUER}|qa-additive`;

    res = makeRes();
    await handler(request("GET", { tokenOverrides: { sub: "intruder" } }), res);
    expect(res.statusCode).toBe(403);
    expect(res.body.code).toBe("test_user_not_allowed");
    expect(risCalls()).toHaveLength(0);
  });

  it("R07: wrong sub is denied with 403 and zero RIS calls", async () => {
    process.env.RIS_TEST_USER_ALLOWLIST = `${ISSUER}|user-1`;
    process.env.RIS_TEST_USER_ALLOWLIST_ADDITIONAL = `${ISSUER}|qa-additive`;

    const res = makeRes();
    await handler(request("GET", { tokenOverrides: { sub: "user-2" } }), res);
    expect(res.statusCode).toBe(403);
    expect(res.body.code).toBe("test_user_not_allowed");
    expect(risCalls()).toHaveLength(0);
  });

  it("R07: wrong issuer is denied without any RIS call", async () => {
    process.env.RIS_TEST_USER_ALLOWLIST = "https://other-issuer.invalid|user-1";
    process.env.RIS_TEST_USER_ALLOWLIST_ADDITIONAL = `${ISSUER}|qa-additive`;

    let res = makeRes();
    await handler(request("GET"), res);
    expect(res.statusCode).toBe(403);
    expect(res.body.code).toBe("test_user_not_allowed");
    expect(risCalls()).toHaveLength(0);

    process.env.RIS_TEST_USER_ALLOWLIST = `${ISSUER}|user-1`;
    res = makeRes();
    await handler(request("GET", { tokenOverrides: { iss: "https://evil.invalid" } }), res);
    expect(res.statusCode).toBe(401);
    expect(res.body.code).toBe("invalid_token");
    expect(risCalls()).toHaveLength(0);
  });

  it("R05: literal * in allowlist entries is not treated as a wildcard", async () => {
    process.env.RIS_TEST_USER_ALLOWLIST = `${ISSUER}|*`;
    delete process.env.RIS_TEST_USER_ALLOWLIST_ADDITIONAL;

    let res = makeRes();
    await handler(request("GET", { tokenOverrides: { sub: "victim" } }), res);
    expect(res.statusCode).toBe(403);
    expect(res.body.code).toBe("test_user_not_allowed");
    expect(risCalls()).toHaveLength(0);

    process.env.RIS_TEST_USER_ALLOWLIST = "";
    process.env.RIS_TEST_USER_ALLOWLIST_ADDITIONAL = `*|user-1,${ISSUER}|user-*`;

    res = makeRes();
    await handler(request("GET"), res);
    expect(res.statusCode).toBe(403);
    expect(res.body.code).toBe("test_user_not_allowed");
    expect(risCalls()).toHaveLength(0);
  });

  it("R06: missing token returns 401 unauthenticated without upstream calls", async () => {
    const res = makeRes();
    await handler(request("GET", { headers: {} }), res);

    expect(res.statusCode).toBe(401);
    expect(res.body.code).toBe("unauthenticated");
    expect(risCalls()).toHaveLength(0);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("R08: allowed identity GET returns APPROVED notice and mapped approved text", async () => {
    getResponse = response(200, { items: consentItems(), catalog: [APPROVED_NOTICE] });

    const res = makeRes();
    await handler(request("GET"), res);

    expect(res.statusCode).toBe(200);
    expect(res.body.noticeState).toBe("APPROVED");
    expect(res.body.noticeApproved).toBe(true);
    expect(res.body.acceptedForNewGrant).toBe(true);
    expect(res.body.grantAllowed).toBe(true);
    expect(res.body.textState).toBe("APPROVED");
    expect(res.body.textApproved).toBe(true);
    expect(res.body.textMapped).toBe(true);
    expect(res.body.textReason).toBeNull();
  });

  it("R17: POST without explicit Art. 9 consent is rejected with 422 and zero RIS POSTs", async () => {
    for (const body of [
      { purpose: "application-storage" },
      { purpose: "application-storage", specialCategoriesConsent: false },
      { purpose: "application-storage", specialCategoriesConsent: "true" },
    ]) {
      const res = makeRes();
      await handler(request("POST", { body }), res);
      expect(res.statusCode).toBe(422);
      expect(res.body.code).toBe("special_categories_consent_required");
      expect(callsByMethod("POST")).toHaveLength(0);
    }
  });

  it("R17: valid manual grant POST sends server-owned notice/text proof and returns GRANTED", async () => {
    const res = makeRes();
    await handler(
      request("POST", {
        body: {
          purpose: "application-storage",
          specialCategoriesConsent: true,
          noticeVersion: "9.9",
          externalTextVersion: "attacker-text",
          externalTextSha256: "attacker-hash",
        },
      }),
      res,
    );

    expect(res.statusCode).toBe(200);
    expect(res.body.consent.status).toBe("GRANTED");
    expect(res.body.consent.specialCategoriesConsent).toBe(true);
    expect(res.body.consent.specialCategories).toEqual([...CONSENT_SPECIAL_CATEGORIES]);
    expect(res.body.consent.externalTextVersion).toBe(CONSENT_TEXT_VERSION);
    expect(res.body.consent.externalTextSha256).toBe(CONSENT_TEXT_SHA256);

    const posts = callsByMethod("POST");
    expect(posts).toHaveLength(1);
    const sent = JSON.parse(posts[0][1].body);
    expect(sent.purpose).toBe("application-storage");
    expect(sent.noticeVersion).toBe("1.0");
    expect(sent.specialCategoriesConsent).toBe(true);
    expect(sent.specialCategories).toEqual([...CONSENT_SPECIAL_CATEGORIES]);
    expect(sent.externalTextVersion).toBe(CONSENT_TEXT_VERSION);
    expect(sent.externalTextSha256).toBe(CONSENT_TEXT_SHA256);
  });
});
