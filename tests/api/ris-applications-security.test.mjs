// @vitest-environment node
import { generateKeyPairSync, sign as cryptoSign } from "node:crypto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { __resetJwksCache } from "../../api/_lib/ris/auth.mjs";
import handler from "../../api/_lib/ris/applicationsHandler.mjs";
import { RisMappingError, toRisStatus } from "../../api/_lib/ris/map.mjs";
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
const NOTICE_VERSION = "1.0";

const ACTIVE_NOTICE = {
  purpose: "application-storage",
  noticeVersion: NOTICE_VERSION,
  noticeState: "ACTIVE",
  noticeApproved: true,
  acceptedForNewGrant: true,
};

const VALID_PROOF = {
  noticeVersion: NOTICE_VERSION,
  externalTextVersion: CONSENT_TEXT_VERSION,
  externalTextSha256: CONSENT_TEXT_SHA256,
  specialCategoriesConsent: true,
  specialCategories: [...CONSENT_SPECIAL_CATEGORIES],
};

function b64u(value) {
  return Buffer.from(value).toString("base64url");
}

function token(overrides = {}) {
  const header = b64u(JSON.stringify({ alg: "RS256", kid: "test-key", typ: "JWT" }));
  const payload = b64u(
    JSON.stringify({
      iss: ISSUER,
      client_id: CLIENT,
      token_use: "access",
      sub: "user-1",
      exp: Math.floor(Date.now() / 1000) + 300,
      ...overrides,
    })
  );
  const signature = cryptoSign("RSA-SHA256", Buffer.from(`${header}.${payload}`), privateKey).toString("base64url");
  return `${header}.${payload}.${signature}`;
}

function response(status, body) {
  return {
    ok: status < 400,
    status,
    json: async () => body,
  };
}

function makeRes() {
  return {
    statusCode: 200,
    headers: {},
    body: null,
    setHeader(key, value) {
      this.headers[key] = value;
    },
    status(code) {
      this.statusCode = code;
      return this;
    },
    json(payload) {
      this.body = payload;
      return this;
    },
    end() {
      return this;
    },
  };
}

function proofItem(overrides = {}) {
  const item = {
    purpose: "application-storage",
    status: "GRANTED",
    ...VALID_PROOF,
    ...overrides,
  };
  for (const key of Object.keys(item)) {
    if (item[key] === undefined) delete item[key];
  }
  return item;
}

function consentBody({ items, catalog } = {}) {
  return {
    items: items ?? [proofItem()],
    catalog: catalog ?? [ACTIVE_NOTICE],
  };
}

function risApplication(overrides = {}) {
  return {
    applicationId: "app-1",
    job: {
      jobId: "job-1",
      title: "Test Software Engineer",
      company: "Synthetic Test Company",
      location: "Darmstadt",
      source: "synthetic",
    },
    documents: { coverLetterDraft: "", coverLetterVersions: [], documentStatus: "missing" },
    status: "DRAFT",
    stage: "draft",
    version: 1,
    createdAt: "2026-11-05T10:00:00Z",
    updatedAt: "2026-11-05T10:00:00Z",
    ...overrides,
  };
}

const CREATE_JOB = {
  jobId: "job-1",
  title: "Test Software Engineer",
  companyName: "Synthetic Test Company",
  location: ["Darmstadt"],
  source: ["synthetic"],
};

function makeReq(method, { query = {}, body, tokenOverride, headers = {} } = {}) {
  return {
    method,
    headers: {
      authorization: `Bearer ${tokenOverride ?? token()}`,
      ...headers,
    },
    query,
    body,
  };
}

function makeStatusReq(body, { id = "app-1", tokenOverride } = {}) {
  return makeReq("POST", {
    query: { id, action: "status" },
    body,
    tokenOverride,
  });
}

let consentResult;
let appResult;
let fetchMock;

function risCalls() {
  return fetchMock.mock.calls.filter(
    ([url]) => !String(url).includes("/.well-known/jwks.json")
  );
}

function consentCalls() {
  return risCalls().filter(([url]) => String(url).includes("/consents"));
}

function applicationCalls() {
  return risCalls().filter(([url]) => String(url).includes("/v1/partner/me/applications"));
}

function applicationWrites() {
  return applicationCalls().filter(
    ([, init = {}]) => String(init.method ?? "GET").toUpperCase() !== "GET"
  );
}

beforeEach(() => {
  __resetJwksCache();
  process.env.RIS_APPLICATION_STORAGE_ENABLED = "true";
  process.env.RIS_CONSENT_SERVICE_ENABLED = "true";
  process.env.RIS_CONSENT_NOTICE_VERSION = NOTICE_VERSION;
  process.env.RIS_CONSENT_TEXT_VERSION = CONSENT_TEXT_VERSION;
  process.env.RIS_CONSENT_TEXT_SHA256 = CONSENT_TEXT_SHA256;
  process.env.RIS_CONSENT_TEXT_STATE = "APPROVED";
  process.env.RIS_API_BASE_URL = "https://ris.example.invalid";
  process.env.RIS_PARTNER_CREDENTIAL = CREDENTIAL;
  process.env.RIS_COGNITO_ISSUER = ISSUER;
  process.env.RIS_COGNITO_CLIENT_ID = CLIENT;
  process.env.RIS_TEST_USER_ALLOWLIST = [
    `${ISSUER}|user-1`,
    `${ISSUER}|user-A`,
    `${ISSUER}|user-B`,
    `${ISSUER}|user-real`,
  ].join(",");

  consentResult = response(200, consentBody());
  appResult = (_url, init = {}) => {
    const method = String(init.method ?? "GET").toUpperCase();
    if (method === "DELETE") return response(204, null);
    return response(200, { application: risApplication() });
  };

  fetchMock = vi.fn(async (url, init = {}) => {
    if (String(url).includes("/.well-known/jwks.json")) {
      return response(200, { keys: [jwk] });
    }
    if (String(url).includes("/consents")) {
      if (consentResult instanceof Error) throw consentResult;
      return typeof consentResult === "function" ? consentResult(String(url), init) : consentResult;
    }
    if (appResult instanceof Error) throw appResult;
    return typeof appResult === "function" ? appResult(String(url), init) : appResult;
  });
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  vi.unstubAllGlobals();
  for (const key of [
    "RIS_APPLICATION_STORAGE_ENABLED",
    "RIS_CONSENT_SERVICE_ENABLED",
    "RIS_CONSENT_NOTICE_VERSION",
    "RIS_CONSENT_TEXT_VERSION",
    "RIS_CONSENT_TEXT_SHA256",
    "RIS_CONSENT_TEXT_STATE",
    "RIS_API_BASE_URL",
    "RIS_PARTNER_CREDENTIAL",
    "RIS_API_KEY",
    "RIS_API_CREDENTIAL",
    "RIS_COGNITO_ISSUER",
    "RIS_COGNITO_CLIENT_ID",
    "RIS_TEST_USER_ALLOWLIST",
  ]) {
    delete process.env[key];
  }
});

describe("G9 server-side submitted confirmation", () => {
  it("A01 rejects submitted without confirmed and creates zero RIS requests", async () => {
    const res = makeRes();
    await handler(
      makeStatusReq({ status: "submitted", expectedVersion: 1 }),
      res
    );
    expect(res.statusCode).toBe(422);
    expect(res.body.code).toBe("confirmation_required");
    expect(risCalls()).toHaveLength(0);
    expect(applicationCalls()).toHaveLength(0);
  });

  it("A02 rejects submitted with confirmed false", async () => {
    const res = makeRes();
    await handler(
      makeStatusReq({ status: "submitted", expectedVersion: 1, confirmed: false }),
      res
    );
    expect(res.statusCode).toBe(422);
    expect(res.body.code).toBe("confirmation_required");
    expect(risCalls()).toHaveLength(0);
  });

  it("A03 rejects submitted with non-boolean confirmed string", async () => {
    for (const confirmed of ["true", 1, null, {}]) {
      const res = makeRes();
      await handler(
        makeStatusReq({ status: "submitted", expectedVersion: 1, confirmed }),
        res
      );
      expect(res.statusCode).toBe(422);
      expect(res.body.code).toBe("confirmation_required");
      expect(risCalls()).toHaveLength(0);
    }
  });

  it("A04 forwards confirmed true to RIS with confirm true and succeeds", async () => {
    appResult = () =>
      response(200, {
        application: risApplication({ status: "SUBMITTED", stage: "submitted", version: 2 }),
      });
    const res = makeRes();
    await handler(
      makeStatusReq({
        status: "submitted",
        expectedVersion: 1,
        confirmed: true,
        note: "sent by owner",
      }),
      res
    );
    expect(res.statusCode).toBe(200);
    expect(consentCalls()).toHaveLength(1);
    expect(applicationWrites()).toHaveLength(1);
    const [url, init] = applicationCalls()[0];
    expect(String(url)).toContain("/v1/partner/me/applications/app-1/status");
    expect(init.method).toBe("POST");
    const payload = JSON.parse(init.body);
    expect(payload).toEqual({
      stage: "submitted",
      expectedVersion: 1,
      confirm: true,
      note: "sent by owner",
    });
  });

  it("A05 allows every non-submitted status transition without confirmed and never derives confirm", async () => {
    for (const status of ["draft", "feedback", "interview", "offer", "rejected", "withdrawn"]) {
      const res = makeRes();
      await handler(
        makeStatusReq({ status, expectedVersion: 1 }),
        res
      );
      expect(res.statusCode).toBe(200);
      const payload = JSON.parse(applicationCalls().at(-1)[1].body);
      expect(payload.stage).toBe(status);
      expect(payload.confirm).toBe(false);
    }

    const res = makeRes();
    await handler(
      makeStatusReq({ status: "draft", expectedVersion: 1, confirmed: true }),
      res
    );
    expect(res.statusCode).toBe(200);
    expect(JSON.parse(applicationCalls().at(-1)[1].body).confirm).toBe(false);
  });

  it("A06 mapping rejects implicit confirmation and accepts only strict boolean true", () => {
    for (const confirmed of [undefined, false, "true", 1, null, {}]) {
      let error;
      try {
        toRisStatus("submitted", 1, undefined, confirmed);
      } catch (err) {
        error = err;
      }
      expect(error).toBeInstanceOf(RisMappingError);
      expect(error.code).toBe("confirmation_required");
      expect(error.status).toBe(422);
    }
    expect(toRisStatus("submitted", 2, "note", true)).toEqual({
      stage: "submitted",
      expectedVersion: 2,
      confirm: true,
      note: "note",
    });
    expect(toRisStatus("interview", 1, undefined, true)).toEqual({
      stage: "interview",
      expectedVersion: 1,
      confirm: false,
    });
  });

  it("A07 preserves expectedVersion and conflict mapping for confirmed submits", async () => {
    const missingVersion = makeRes();
    await handler(
      makeStatusReq({ status: "submitted", confirmed: true }),
      missingVersion
    );
    expect(missingVersion.statusCode).toBe(422);
    expect(missingVersion.body.code).toBe("expected_version_required");
    expect(risCalls()).toHaveLength(0);

    appResult = () => response(409, { error: "conflict", code: "VERSION_CONFLICT" });
    const conflict = makeRes();
    await handler(
      makeStatusReq({ status: "submitted", expectedVersion: 3, confirmed: true }),
      conflict
    );
    expect(conflict.statusCode).toBe(409);
    expect(conflict.body.code).toBe("version_conflict");
    expect(consentCalls()).toHaveLength(1);
    expect(applicationWrites()).toHaveLength(1);
    const payload = JSON.parse(applicationWrites()[0][1].body);
    expect(payload).toMatchObject({
      stage: "submitted",
      expectedVersion: 3,
      confirm: true,
    });
  });

  it("A08 confirmed submit still requires valid server-side consent", async () => {
    consentResult = response(200, consentBody({ items: [proofItem({ status: "WITHDRAWN" })] }));
    const res = makeRes();
    await handler(
      makeStatusReq({ status: "submitted", expectedVersion: 1, confirmed: true }),
      res
    );
    expect(res.statusCode).toBe(403);
    expect(res.body.code).toBe("storage_consent_required");
    expect(consentCalls()).toHaveLength(1);
    expect(applicationCalls()).toHaveLength(0);
  });
});

describe("G4 server-side consent proof gate", () => {
  it("B01 allows a write only with complete matching server proof and notice", async () => {
    const res = makeRes();
    await handler(
      makeReq("POST", {
        body: { job: CREATE_JOB },
        headers: { "Idempotency-Key": "b01" },
      }),
      res
    );
    expect(res.statusCode).toBe(201);
    expect(consentCalls()).toHaveLength(1);
    expect(String(consentCalls()[0][0])).toContain(
      "/v1/partner/me/consents?purpose=application-storage"
    );
    expect(applicationWrites()).toHaveLength(1);
  });

  it("B01 accepts a normalized externalTextSha256 spelling", async () => {
    consentResult = response(
      200,
      consentBody({
        items: [proofItem({ externalTextSha256: `  ${CONSENT_TEXT_SHA256.toUpperCase()}  ` })],
      })
    );
    const res = makeRes();
    await handler(makeReq("POST", { body: { job: CREATE_JOB } }), res);
    expect(res.statusCode).toBe(201);
    expect(applicationWrites()).toHaveLength(1);
  });

  it("B02 rejects a GRANTED item without proof fields and writes nothing", async () => {
    consentResult = response(
      200,
      consentBody({
        items: [{ purpose: "application-storage", status: "GRANTED" }],
      })
    );
    const res = makeRes();
    await handler(makeReq("POST", { body: { job: CREATE_JOB } }), res);
    expect(res.statusCode).toBe(403);
    expect(res.body.code).toBe("storage_consent_required");
    expect(consentCalls()).toHaveLength(1);
    expect(applicationCalls()).toHaveLength(0);
  });

  it("B02 rejects missing or multiple application-storage items with zero write", async () => {
    const cases = [
      { name: "missing item", items: [{ purpose: "cv-storage", ...VALID_PROOF }] },
      {
        name: "multiple application-storage items",
        items: [
          proofItem(),
          proofItem({ noticeVersion: "0.9" }),
        ],
      },
      {
        name: "duplicate valid application-storage items",
        items: [proofItem(), proofItem()],
      },
    ];

    for (const testCase of cases) {
      consentResult = response(200, consentBody({ items: testCase.items }));
      const res = makeRes();
      await handler(makeReq("POST", { body: { job: CREATE_JOB } }), res);
      expect(res.statusCode, testCase.name).toBe(403);
      expect(res.body.code, testCase.name).toBe("storage_consent_required");
      expect(consentCalls(), testCase.name).toHaveLength(1);
      expect(applicationCalls(), testCase.name).toHaveLength(0);
      fetchMock.mockClear();
    }
  });

  it("B03 rejects stale notice version, stale notice state, stale text version and stale hash", async () => {
    const cases = [
      {
        name: "stale item noticeVersion",
        consent: consentBody({ items: [proofItem({ noticeVersion: "0.9" })] }),
      },
      {
        name: "stale text version",
        consent: consentBody({
          items: [proofItem({ externalTextVersion: "application-storage-consent-old" })],
        }),
      },
      {
        name: "stale text hash",
        consent: consentBody({
          items: [proofItem({ externalTextSha256: "0".repeat(64) })],
        }),
      },
      {
        name: "DRAFT notice",
        consent: consentBody({
          catalog: [{ ...ACTIVE_NOTICE, noticeState: "DRAFT" }],
        }),
      },
      {
        name: "SUPERSEDED notice",
        consent: consentBody({
          catalog: [{ ...ACTIVE_NOTICE, noticeState: "SUPERSEDED" }],
        }),
      },
      {
        name: "notice not approved",
        consent: consentBody({
          catalog: [{ ...ACTIVE_NOTICE, noticeApproved: false }],
        }),
      },
      {
        name: "notice not accepted for new grants",
        consent: consentBody({
          catalog: [{ ...ACTIVE_NOTICE, acceptedForNewGrant: false }],
        }),
      },
      {
        name: "unknown notice version",
        consent: consentBody({
          catalog: [{ ...ACTIVE_NOTICE, noticeVersion: "2.0" }],
        }),
      },
    ];

    for (const testCase of cases) {
      consentResult = response(200, testCase.consent);
      const res = makeRes();
      await handler(
        makeReq("PATCH", {
          query: { id: "app-1" },
          body: { expectedVersion: 1, notes: testCase.name },
        }),
        res
      );
      expect(res.statusCode, testCase.name).toBe(403);
      expect(res.body.code, testCase.name).toBe("storage_consent_required");
      expect(applicationCalls(), testCase.name).toHaveLength(0);
    }
  });

  it.each(["NOT_GRANTED", "WITHDRAWN", "REFUSED"])(
    "B04 rejects writes for %s consent even with proof fields present",
    async (status) => {
      consentResult = response(
        200,
        consentBody({ items: [proofItem({ status })] })
      );
      const res = makeRes();
      await handler(makeReq("PATCH", { query: { id: "app-1" }, body: { expectedVersion: 1 } }), res);
      expect(res.statusCode).toBe(403);
      expect(res.body.code).toBe("storage_consent_required");
      expect(consentCalls()).toHaveLength(1);
      expect(applicationCalls()).toHaveLength(0);
    }
  );

  it("B05 rejects partial proof, missing Art. 9 categories and client spoof fields", async () => {
    const cases = [
      { name: "missing noticeVersion", item: { noticeVersion: undefined } },
      { name: "missing externalTextVersion", item: { externalTextVersion: undefined } },
      { name: "missing externalTextSha256", item: { externalTextSha256: undefined } },
      { name: "missing specialCategoriesConsent", item: { specialCategoriesConsent: undefined } },
      { name: "string specialCategoriesConsent", item: { specialCategoriesConsent: "true" } },
      { name: "missing specialCategories", item: { specialCategories: undefined } },
      { name: "non-array specialCategories", item: { specialCategories: "health" } },
      { name: "empty specialCategories", item: { specialCategories: [] } },
      {
        name: "incomplete specialCategories",
        item: { specialCategories: CONSENT_SPECIAL_CATEGORIES.slice(1) },
      },
    ];

    for (const testCase of cases) {
      consentResult = response(
        200,
        consentBody({ items: [proofItem(testCase.item)] })
      );
      const res = makeRes();
      await handler(
        makeReq("POST", {
          body: {
            job: CREATE_JOB,
            noticeVersion: NOTICE_VERSION,
            externalTextVersion: CONSENT_TEXT_VERSION,
            externalTextSha256: CONSENT_TEXT_SHA256,
            specialCategoriesConsent: true,
            specialCategories: [...CONSENT_SPECIAL_CATEGORIES],
          },
        }),
        res
      );
      expect(res.statusCode, testCase.name).toBe(403);
      expect(res.body.code, testCase.name).toBe("storage_consent_required");
      expect(applicationCalls(), testCase.name).toHaveLength(0);
    }
  });

  it("B06 maps upstream consent 401 distinctly to 401 upstream_unauthenticated", async () => {
    consentResult = response(401, { code: "UNAUTHENTICATED" });
    const res = makeRes();
    await handler(makeReq("POST", { body: { job: CREATE_JOB } }), res);
    expect(res.statusCode).toBe(401);
    expect(res.body.code).toBe("upstream_unauthenticated");
    expect(res.body.code).not.toBe("storage_consent_required");
    expect(consentCalls()).toHaveLength(1);
    expect(applicationCalls()).toHaveLength(0);
  });

  it.each([
    [403, { code: "CONSENT_REQUIRED" }, 403, "storage_consent_required"],
    [403, { code: "STORAGE_CONSENT_REQUIRED" }, 403, "storage_consent_required"],
    [403, { code: "storage_consent_required" }, 403, "storage_consent_required"],
    [403, { code: "FORBIDDEN" }, 403, "forbidden"],
    [403, null, 403, "forbidden"],
    [404, { code: "NOT_FOUND" }, 404, "consent_not_found"],
    [400, { code: "BAD_REQUEST" }, 503, "consent_unavailable"],
    [429, { code: "RATE_LIMITED" }, 503, "consent_unavailable"],
    [500, { code: "ERROR" }, 503, "consent_unavailable"],
    [502, { code: "ERROR" }, 503, "consent_unavailable"],
    [503, { code: "ERROR" }, 503, "consent_unavailable"],
  ])(
    "B07 maps consent upstream %s %j to %s %s",
    async (status, body, expectedStatus, expectedCode) => {
      consentResult = response(status, body);
      const res = makeRes();
      await handler(makeReq("POST", { body: { job: CREATE_JOB } }), res);
      expect(res.statusCode).toBe(expectedStatus);
      expect(res.body.code).toBe(expectedCode);
      expect(applicationCalls()).toHaveLength(0);
    }
  );

  it("B07 maps network failures and malformed consent payloads to 503 consent_unavailable", async () => {
    const cases = [
      new Error("network down"),
      response(200, null),
      response(200, { items: "not-an-array", catalog: [ACTIVE_NOTICE] }),
      response(200, { items: [proofItem()], catalog: "not-an-array" }),
      response(200, { items: [proofItem()] }),
    ];

    for (const upstream of cases) {
      consentResult = upstream;
      const res = makeRes();
      await handler(
        makeReq("PATCH", { query: { id: "app-1" }, body: { expectedVersion: 1 } }),
        res
      );
      expect(res.statusCode).toBe(503);
      expect(res.body.code).toBe("consent_unavailable");
      expect(applicationCalls()).toHaveLength(0);
    }
  });

  it("B07 fails closed on missing/invalid server consent configuration without RIS calls", async () => {
    const cases = [
      { name: "text DRAFT", apply: () => { process.env.RIS_CONSENT_TEXT_STATE = "DRAFT"; } },
      {
        name: "text version mismatch",
        apply: () => { process.env.RIS_CONSENT_TEXT_VERSION = "other-version"; },
      },
      {
        name: "text hash mismatch",
        apply: () => { process.env.RIS_CONSENT_TEXT_SHA256 = "0".repeat(64); },
      },
      {
        name: "notice version missing",
        apply: () => { delete process.env.RIS_CONSENT_NOTICE_VERSION; },
      },
    ];

    for (const testCase of cases) {
      process.env.RIS_CONSENT_NOTICE_VERSION = NOTICE_VERSION;
      process.env.RIS_CONSENT_TEXT_VERSION = CONSENT_TEXT_VERSION;
      process.env.RIS_CONSENT_TEXT_SHA256 = CONSENT_TEXT_SHA256;
      process.env.RIS_CONSENT_TEXT_STATE = "APPROVED";
      testCase.apply();
      fetchMock.mockClear();
      const res = makeRes();
      await handler(makeReq("POST", { body: { job: CREATE_JOB } }), res);
      expect(res.statusCode, testCase.name).toBe(503);
      expect(res.body.code, testCase.name).toBe("consent_unavailable");
      expect(risCalls(), testCase.name).toHaveLength(0);
    }
  });

  it("B08 leaves zero application write requests after any rejected write", async () => {
    consentResult = response(
      200,
      consentBody({ items: [proofItem({ noticeVersion: "0.9" })] })
    );
    const res = makeRes();
    await handler(
      makeReq("PATCH", {
        query: { id: "app-1" },
        body: {
          expectedVersion: 1,
          confirmed: true,
          status: "submitted",
          noticeVersion: NOTICE_VERSION,
          externalTextVersion: CONSENT_TEXT_VERSION,
          externalTextSha256: CONSENT_TEXT_SHA256,
          specialCategoriesConsent: true,
          specialCategories: [...CONSENT_SPECIAL_CATEGORIES],
          consentGranted: true,
        },
      }),
      res
    );
    expect(res.statusCode).toBe(403);
    expect(res.body.code).toBe("storage_consent_required");
    expect(consentCalls()).toHaveLength(1);
    expect(applicationCalls()).toHaveLength(0);
    expect(applicationWrites()).toHaveLength(0);
  });

  it("B09 keeps GET, export and DELETE working after WITHDRAWN without consent preflight", async () => {
    consentResult = response(
      200,
      consentBody({ items: [proofItem({ status: "WITHDRAWN" })] })
    );
    appResult = (url, init = {}) => {
      const method = String(init.method ?? "GET").toUpperCase();
      if (method === "DELETE") return response(204, null);
      if (String(url).includes("/export")) {
        return response(200, {
          application: risApplication(),
          history: [],
          coverLetterVersions: [],
        });
      }
      return response(200, { items: [risApplication()], nextCursor: null });
    };

    const list = makeRes();
    await handler(makeReq("GET", { query: {} }), list);
    expect(list.statusCode).toBe(200);
    expect(list.body.items[0].applicationId).toBe("app-1");

    const exported = makeRes();
    await handler(makeReq("GET", { query: { id: "app-1", action: "export" } }), exported);
    expect(exported.statusCode).toBe(200);
    expect(exported.body.application.applicationId).toBe("app-1");

    const deleted = makeRes();
    await handler(
      makeReq("DELETE", { query: { id: "app-1" }, body: { expectedVersion: 1 } }),
      deleted
    );
    expect(deleted.statusCode).toBe(200);
    expect(deleted.body).toEqual({ deleted: true, idempotent: false });

    expect(consentCalls()).toHaveLength(0);
    expect(applicationCalls()).toHaveLength(3);
  });

  it("B10 isolates consent proof per token without cross-identity caching", async () => {
    const withdrawnToken = token({ sub: "user-A" });
    const grantedToken = token({ sub: "user-1" });

    fetchMock.mockImplementation(async (url, init = {}) => {
      if (String(url).includes("/.well-known/jwks.json")) {
        return response(200, { keys: [jwk] });
      }
      if (String(url).includes("/consents")) {
        const authorization = String(init.headers?.Authorization ?? "");
        if (authorization === `Bearer ${withdrawnToken}`) {
          return response(
            200,
            consentBody({ items: [proofItem({ status: "WITHDRAWN" })] })
          );
        }
        if (authorization === `Bearer ${grantedToken}`) {
          return response(200, consentBody());
        }
        return response(401, { code: "UNAUTHENTICATED" });
      }
      return response(201, { application: risApplication() });
    });

    const rejected = makeRes();
    await handler(
      makeReq("POST", { body: { job: CREATE_JOB }, tokenOverride: withdrawnToken }),
      rejected
    );
    expect(rejected.statusCode).toBe(403);
    expect(rejected.body.code).toBe("storage_consent_required");
    expect(applicationCalls()).toHaveLength(0);

    const granted = makeRes();
    await handler(
      makeReq("POST", { body: { job: CREATE_JOB }, tokenOverride: grantedToken }),
      granted
    );
    expect(granted.statusCode).toBe(201);
    expect(consentCalls()).toHaveLength(2);
    expect(consentCalls()[0][1].headers.Authorization).toBe(`Bearer ${withdrawnToken}`);
    expect(consentCalls()[1][1].headers.Authorization).toBe(`Bearer ${grantedToken}`);
    expect(applicationCalls()).toHaveLength(1);
    expect(applicationCalls()[0][1].headers.Authorization).toBe(`Bearer ${grantedToken}`);
  });
});
