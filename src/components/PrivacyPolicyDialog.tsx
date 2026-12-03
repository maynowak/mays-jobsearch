import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useLang } from "../i18n";
import { acquireBodyScrollLock, releaseBodyScrollLock } from "../lib/scrollLock";
import PrivacyDocument from "./PrivacyDocument";

// JM-CONSENT-MOBILE-UX-01 (Schritt 2): Datenschutzerklärung als Dialog.
// Die Seite wird NICHT verlassen — Checkbox-Zustand und Scrollposition bleiben
// erhalten; beim Schließen kehrt der Fokus zum auslösenden Element zurück.

const PRIVACY_DOCUMENT_PATH = "/legal/datenschutz.md";

interface Props {
  open: boolean;
  onClose: () => void;
}

const FOCUSABLE =
  'button, [href], input:not([type="hidden"]), select, textarea, [tabindex]:not([tabindex="-1"])';

export default function PrivacyPolicyDialog({ open, onClose }: Props) {
  const { t } = useLang();
  const [documentText, setDocumentText] = useState<string | null>(null);
  const [failed, setFailed] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);
  const previousFocusRef = useRef<HTMLElement | null>(null);

  // Beim Öffnen: Scrollposition sichern (Lock stellt sie beim Schließen wieder
  // her), Fokus in den Dialog. Beim Schließen: Lock lösen, Fokus zurückgeben.
  useEffect(() => {
    if (!open) return;
    previousFocusRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    acquireBodyScrollLock();
    closeRef.current?.focus();
    return () => {
      releaseBodyScrollLock();
      previousFocusRef.current?.focus();
    };
  }, [open]);

  // Dokument nur beim Öffnen laden; alte Ergebnisse nie aus einer früheren
  // Sitzung übernehmen.
  useEffect(() => {
    if (!open) return;
    let active = true;
    setDocumentText(null);
    setFailed(false);
    fetch(PRIVACY_DOCUMENT_PATH)
      .then((response) => {
        if (!response.ok) throw new Error("privacy document unavailable");
        return response.text();
      })
      .then((text) => {
        if (active) setDocumentText(text);
      })
      .catch(() => {
        if (active) setFailed(true);
      });
    return () => {
      active = false;
    };
  }, [open]);

  // Escape schließt; Tab bleibt im Dialog (Fokusfalle).
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key !== "Tab") return;
      const panel = panelRef.current;
      if (!panel) return;
      const focusable = Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE));
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      const current = document.activeElement;
      if (event.shiftKey && current === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && current === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  // Portal auf document.body: feste Dialoge dürfen keinen Elternteil mit
  // backdrop-filter als containing block erben (sonst liegen Bedienelemente
  // außerhalb des Viewports, besonders auf kleinen Displays).
  return createPortal(
    <div
      className="consent-policy-dialog"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        className="consent-policy-dialog__panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby="consent-policy-dialog-title"
        ref={panelRef}
      >
        <div className="consent-policy-dialog__head">
          <h2 id="consent-policy-dialog-title">{t("consentPolicy.title")}</h2>
          <button
            type="button"
            className="btn-ghost consent-policy-dialog__close"
            ref={closeRef}
            onClick={onClose}
          >
            {t("consentPolicy.close")}
          </button>
        </div>
        <div className="consent-policy-dialog__body">
          {documentText ? (
            <PrivacyDocument text={documentText} />
          ) : (
            <p className="legal-placeholder" role={failed ? "alert" : "status"}>
              {failed ? t("consentPolicy.loadError") : t("consentPolicy.loading")}
            </p>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}
