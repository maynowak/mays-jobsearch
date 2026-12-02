// JM-CV-MOBILE-UPLOAD-02 — Regressionstests fuer das mobile Datei-Lesen.
import { describe, expect, it } from "vitest";
import {
  CvFileReadError,
  isCvFileReadError,
  readFileBytes,
} from "./cvFileRead";

function namedError(name: string, message = "read failed"): Error {
  const error = new Error(message);
  error.name = name;
  return error;
}

/** Fake-File mit steuerbarer ArrayBuffer-Verkettung (ein Ergebnis je Versuch). */
function fakeFile(
  name: string,
  attempts: Array<() => Promise<ArrayBuffer> | ArrayBuffer>
): File & { calls: () => number } {
  let calls = 0;
  const file = {
    name,
    calls: () => calls,
    arrayBuffer: () => {
      const impl = attempts[Math.min(calls, attempts.length - 1)];
      calls += 1;
      return impl();
    },
  };
  return file as unknown as File & { calls: () => number };
}

const bytes = () => new ArrayBuffer(8);

describe("readFileBytes", () => {
  it("liefert die Bytes bei erfolgreichem Lesen", async () => {
    const file = fakeFile("cv.pdf", [bytes]);
    const buffer = await readFileBytes(file, { timeoutMs: 1000 });
    expect(buffer.byteLength).toBe(8);
    expect(file.calls()).toBe(1);
  });

  it("wiederholt einen transienten NotReadableError genau einmal und erfolgreich danach", async () => {
    const file = fakeFile("cv.pdf", [
      () => Promise.reject(namedError("NotReadableError")),
      bytes,
    ]);
    const buffer = await readFileBytes(file, {
      timeoutMs: 1000,
      retryDelayMs: 1,
    });
    expect(buffer.byteLength).toBe(8);
    expect(file.calls()).toBe(2);
  });

  it("wirft nach erfolglosem Zweitversuch einen CvFileReadError mit code", async () => {
    const file = fakeFile("cv.pdf", [
      () => Promise.reject(namedError("NotReadableError")),
      () => Promise.reject(namedError("NotReadableError")),
    ]);
    let caught: unknown;
    try {
      await readFileBytes(file, { timeoutMs: 1000, retryDelayMs: 1 });
    } catch (error) {
      caught = error;
    }
    expect(caught).toBeInstanceOf(CvFileReadError);
    expect(isCvFileReadError(caught)).toBe(true);
    expect((caught as CvFileReadError).code).toBe("file_read_failed");
    expect(file.calls()).toBe(2);
    expect(((caught as { cause?: Error }).cause)?.name).toBe("NotReadableError");
  });

  it("wiederholt nicht-transiente Fehler nicht", async () => {
    const file = fakeFile("cv.pdf", [
      () => Promise.reject(new TypeError("bad data")),
    ]);
    await expect(
      readFileBytes(file, { timeoutMs: 1000, retryDelayMs: 1 })
    ).rejects.toBeInstanceOf(CvFileReadError);
    expect(file.calls()).toBe(1);
  });

  it("bricht haengende Lesevorgaenge mit Timeout ab und versucht es einmal erneut", async () => {
    const hanging = () => new Promise<ArrayBuffer>(() => undefined);
    const file = fakeFile("cv.pdf", [hanging]);
    let caught: unknown;
    try {
      await readFileBytes(file, {
        timeoutMs: 25,
        retries: 1,
        retryDelayMs: 1,
      });
    } catch (error) {
      caught = error;
    }
    expect(isCvFileReadError(caught)).toBe(true);
    expect(file.calls()).toBe(2);
  });
});

describe("isCvFileReadError", () => {
  it("erkennen Instanz und strukturell gleichwertige Fehler", () => {
    expect(isCvFileReadError(new CvFileReadError("x"))).toBe(true);
    expect(isCvFileReadError({ code: "file_read_failed" })).toBe(true);
    expect(isCvFileReadError(new Error("generic"))).toBe(false);
    expect(isCvFileReadError(null)).toBe(false);
  });
});
