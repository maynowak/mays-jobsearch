// JM-CV-MOBILE-UPLOAD-02 — robustes Datei-Lesen fuer mobile Content-Provider
//
// Auf echten Android-Geraeten kann Chrome beim Auswaehlen einer PDF aus einem
// Cloud-/Content-Provider (z. B. Google Drive) beim Lesen einen
// `NotReadableError` werfen oder das Lesen hängen bleiben
// (Chromium-Issue 40123366, nur auf realen Geraeten reproduzierbar, nicht in
// der Desktop-Emulation). Bisher landete jeder solche Fehler in einer
// generischen Verarbeitungsmeldung ohne Handlungshinweis, und der direkte
// Zweitversuch der Werkstatt-Import-Schleife las dieselbe Datei doppelt.
//
// Diese kleine Helfer-Module liefert:
// - einen Leseversuch mit Timeout (verhindert endlose Spinner),
// - genau einen erneuten Versuch bei transienten Provider-Fehlern,
// - einen klar gekennzeichneten, abfangbaren Fehlschlag (`file_read_failed`).

export const CV_FILE_READ_ERROR_CODE = "file_read_failed";
export const CV_FILE_READ_TIMEOUT_MS = 20_000;
export const CV_FILE_READ_RETRY_DELAY_MS = 300;

// Provider-/Browser-Fehler, die sich typischerweise durch einen erneuten
// Versuch beheben lassen. Alles andere (z. B. TypeErrors) wird nicht
// sinnlos wiederholt.
const TRANSIENT_READ_ERROR_NAMES = new Set([
  "NotReadableError",
  "SecurityError",
  "NotAllowedError",
  "UnknownError",
  "TimeoutError",
  "AbortError",
]);

export class CvFileReadError extends Error {
  readonly code = CV_FILE_READ_ERROR_CODE;

  constructor(message: string, cause?: unknown) {
    super(message);
    this.name = "CvFileReadError";
    if (cause !== undefined) {
      // Ohne ES2022-`cause`-Lib-Abhaengigkeit explizit halten.
      (this as { cause?: unknown }).cause = cause;
    }
  }
}

export function isCvFileReadError(error: unknown): boolean {
  if (error instanceof CvFileReadError) return true;
  return (
    typeof error === "object" &&
    error !== null &&
    (error as { code?: unknown }).code === CV_FILE_READ_ERROR_CODE
  );
}

function transientReadErrorNames(error: unknown): boolean {
  const name =
    error instanceof Error
      ? error.name
      : String((error as { name?: unknown } | null)?.name ?? "");
  return TRANSIENT_READ_ERROR_NAMES.has(name);
}

function withTimeout<T>(promise: Promise<T>, timeoutMs: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const timeout = new Promise<never>((_, reject) => {
    timer = setTimeout(() => {
      const error = new Error(`file read timed out after ${timeoutMs}ms`);
      error.name = "TimeoutError";
      reject(error);
    }, timeoutMs);
  });
  return Promise.race([promise, timeout]).finally(() => {
    if (timer !== undefined) clearTimeout(timer);
  });
}

async function readOnce(file: File, timeoutMs: number): Promise<ArrayBuffer> {
  // `Promise.resolve().then(...)` faengt auch synchrone Throws ab.
  const read = Promise.resolve().then(() => file.arrayBuffer());
  return withTimeout(read, timeoutMs);
}

/**
 * Liest die Datei-Bytes mit Timeout und genau einem Wiederholungsversuch bei
 * transienten Fehlern. Schlaegt auch der Zweitversuch fehl, wird
 * {@link CvFileReadError} mit `code: "file_read_failed"` geworfen, damit UI
 * und Importpfade eine konkrete Meldung statt einer generischen zeigen koennen.
 */
export async function readFileBytes(
  file: File,
  options?: { timeoutMs?: number; retries?: number; retryDelayMs?: number }
): Promise<ArrayBuffer> {
  const timeoutMs = options?.timeoutMs ?? CV_FILE_READ_TIMEOUT_MS;
  const retries = options?.retries ?? 1;
  const retryDelayMs = options?.retryDelayMs ?? CV_FILE_READ_RETRY_DELAY_MS;

  let lastError: unknown;
  for (let attempt = 0; attempt <= retries; attempt += 1) {
    try {
      return await readOnce(file, timeoutMs);
    } catch (error) {
      lastError = error;
      const transient = transientReadErrorNames(error);
      if (!transient || attempt === retries) break;
      await new Promise((resolveWait) => setTimeout(resolveWait, retryDelayMs));
    }
  }

  const detail =
    lastError instanceof Error && lastError.name
      ? ` (${lastError.name})`
      : "";
  throw new CvFileReadError(
    `The file could not be read from this device${detail}.`,
    lastError
  );
}
