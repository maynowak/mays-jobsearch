// JM-CV-MOBILE-UPLOAD-02 — Regressionstests fuer den PDF-Extraktionspfad.
import { beforeEach, describe, expect, it, vi } from "vitest";
import { extractPdfDocument, extractPdfText } from "./pdf";
import { isCvFileReadError } from "./cvFileRead";

const getDocumentMock = vi.fn();

vi.mock("pdfjs-dist", () => ({
  getDocument: (options: unknown) => getDocumentMock(options),
  GlobalWorkerOptions: { workerSrc: "" },
}));

function namedError(name: string, message = "failed"): Error {
  const error = new Error(message);
  error.name = name;
  return error;
}

function unreadableFile(name = "cv.pdf"): File {
  return {
    name,
    arrayBuffer: () => Promise.reject(namedError("NotReadableError")),
  } as unknown as File;
}

beforeEach(() => {
  getDocumentMock.mockReset();
});

describe("extractPdfDocument", () => {
  it("zerstoert den PDF-Task auch, wenn task.promise abgelehnt wird", async () => {
    const destroy = vi.fn(() => Promise.resolve(undefined));
    const rejected = Promise.reject(namedError("InvalidPDFException", "bad pdf"));
    // Fruehes Handler-Anhaengen verhindert einen unhandled rejection, wenn der
    // Leseversuch davor noch Zeit braucht (z. B. Retry-Verzoegerung).
    rejected.catch(() => undefined);
    getDocumentMock.mockReturnValue({ promise: rejected, destroy });

    const file = {
      name: "cv.pdf",
      arrayBuffer: () => Promise.resolve(new ArrayBuffer(4)),
    } as unknown as File;
    await expect(extractPdfDocument(file)).rejects.toThrow(/bad pdf/);
    expect(getDocumentMock).toHaveBeenCalledTimes(1);
    expect(destroy).toHaveBeenCalledTimes(1);
  });

  it("wirft einen file_read_failed-Fehler, bevor ein PDF-Task entsteht", async () => {
    let caught: unknown;
    try {
      await extractPdfDocument(unreadableFile());
    } catch (error) {
      caught = error;
    }
    expect(isCvFileReadError(caught)).toBe(true);
    expect(getDocumentMock).not.toHaveBeenCalled();
  });

  it("liest die Bytes nur einmal und zerstoert den Task beim Erfolg", async () => {
    const destroy = vi.fn(() => Promise.resolve(undefined));
    const arrayBuffer = vi.fn(() => Promise.resolve(new ArrayBuffer(4)));
    getDocumentMock.mockReturnValue({
      promise: Promise.resolve({
        numPages: 1,
        getPage: async () => ({
          getTextContent: async () => ({
            items: [
              { str: "Max Mustermann", hasEOL: true, height: 10 },
              { str: "React und TypeScript", hasEOL: true, height: 10 },
            ],
          }),
        }),
      }),
      destroy,
    });

    const file = {
      name: "cv.pdf",
      arrayBuffer,
    } as unknown as File;
    const document = await extractPdfDocument(file);

    expect(document.text).toContain("Max Mustermann");
    expect(arrayBuffer).toHaveBeenCalledTimes(1);
    expect(destroy).toHaveBeenCalledTimes(1);
  });

  it("extractPdfText gibt den Dokumenttext zurueck", async () => {
    const destroy = vi.fn(() => Promise.resolve(undefined));
    getDocumentMock.mockReturnValue({
      promise: Promise.resolve({
        numPages: 1,
        getPage: async () => ({
          getTextContent: async () => ({
            items: [{ str: "Nur Text", hasEOL: true, height: 10 }],
          }),
        }),
      }),
      destroy,
    });

    const file = { name: "cv.pdf", arrayBuffer: () => Promise.resolve(new ArrayBuffer(4)) } as unknown as File;
    await expect(extractPdfText(file)).resolves.toContain("Nur Text");
  });
});
