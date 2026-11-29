// CV-FILESIZE-DISPLAY-01 (Upload-Guard):
// Gemeinsame Validierung fuer alle CV-Upload-Einstiegspunkte
// (CvUpload.tsx Single-Upload, CvDocumentList/App Mehrfach-Upload).
//
// Vorher pruefte nur der Single-Upload (CvUpload) Dateityp und Groesse; der
// Mehrfach-Upload in App.handleAddCvFiles uebernahm jede Datei ungeprueft —
// auch 0-Byte-Dateien, die anschliessend als "verarbeitungsbereit" galten.

export const MAX_CV_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB (bestehendes Limit)

export type CvFileRejection = "not-pdf" | "too-large" | "empty";

export interface RejectedCvFile {
  file: File;
  reason: CvFileRejection;
}

export interface CvFilePartition {
  accepted: File[];
  rejected: RejectedCvFile[];
}

// JM-CV-MOBILE-UPLOAD-01: Mobile Filepicker liefern fuer PDFs nicht immer
// `application/pdf`. Android Chrome meldet bei Attachment-/Cloud-Providern
// `application/octet-stream`, iOS Safari haeufig einen leeren Typ. Beide sind
// "unbekannte Binärdaten" und werden wie bisher ueber die `.pdf`-Endung
// erkannt. Ein ausdrücklich anderer MIME-Typ bleibt ein harter Ausschluss.
const PDF_MIME_TYPES = new Set(["application/pdf", "application/x-pdf"]);
const GENERIC_BINARY_MIME_TYPES = new Set([
  "",
  "application/octet-stream",
  "binary/octet-stream",
]);

/** PDF-Erkennung inklusive der MIME-Eigenheiten mobiler Filepicker. */
export function isPdfFile(file: File): boolean {
  const mime = (file.type || "").trim().toLowerCase();
  const hasPdfExtension = file.name.toLowerCase().endsWith(".pdf");

  // Ein expliziter PDF-MIME-Typ ist ausreichend, auch wenn ein Provider die
  // Endung aus dem Anzeigenamen entfernt hat.
  if (PDF_MIME_TYPES.has(mime)) return true;

  // Unbekannte/generische Binärtypen brauchen weiterhin die `.pdf`-Endung.
  return GENERIC_BINARY_MIME_TYPES.has(mime) && hasPdfExtension;
}

/**
 * Prueft eine einzelne Datei gegen die bestehenden Grenzen.
 * Rueckgabe `null` bedeutet: Datei ist annehmbar.
 *
 * Wichtig: Eine kleine, aber gueltige PDF wird NICHT abgelehnt — nur exakt
 * 0 Bytes gelten als leer/nicht verarbeitbar.
 */
export function validateCvFile(file: File): CvFileRejection | null {
  if (!isPdfFile(file)) return "not-pdf";
  if (file.size > MAX_CV_FILE_SIZE_BYTES) return "too-large";
  if (file.size === 0) return "empty";
  return null;
}

/** Teilt eine Datei-Auswahl in annehmbare und abgelehnte Dateien. */
export function partitionCvFiles(files: Iterable<File>): CvFilePartition {
  const accepted: File[] = [];
  const rejected: RejectedCvFile[] = [];
  for (const file of files) {
    const reason = validateCvFile(file);
    if (reason) rejected.push({ file, reason });
    else accepted.push(file);
  }
  return { accepted, rejected };
}
