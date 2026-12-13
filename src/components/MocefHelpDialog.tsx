import { useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import { useLang } from "../i18n";

interface Props {
  onClose: () => void;
}

export default function MocefHelpDialog({ onClose }: Props) {
  const { t } = useLang();
  const closeRef = useRef<HTMLButtonElement>(null);
  const imageRef = useRef<HTMLImageElement>(null);
  const dialogRef = useRef<HTMLElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    const previousFocus = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onCloseRef.current();
        return;
      }
      if (event.key !== "Tab" || !dialogRef.current) return;
      const focusable = [...dialogRef.current.querySelectorAll<HTMLElement>(
        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
      )].filter((element) => !element.hasAttribute("disabled"));
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("keydown", onKey);
      previousFocus?.focus();
    };
  }, []);

  const fullscreen = () => {
    const image = imageRef.current;
    if (image && typeof image.requestFullscreen === "function") {
      void image.requestFullscreen().catch(() => undefined);
    }
  };

  const dialog = (
    <div className="mocef-help-backdrop" role="presentation" onMouseDown={(event) => {
      if (event.target === event.currentTarget) onClose();
    }}>
      <section ref={dialogRef} className="mocef-help-dialog" role="dialog" aria-modal="true" aria-labelledby="mocef-help-title" aria-describedby="mocef-help-intro">
        <header className="mocef-help-dialog__head">
          <div>
            <h3 id="mocef-help-title">{t("mocef.help.title")}</h3>
            <p id="mocef-help-intro">{t("mocef.help.intro")}</p>
          </div>
          <button ref={closeRef} type="button" className="mocef-help-dialog__close" onClick={onClose} aria-label={t("mocef.help.close")}>
            ×
          </button>
        </header>
        <div className="mocef-help-dialog__body">
          <figure className="mocef-help-dialog__figure">
            <img
              ref={imageRef}
              src="/images/mocef/mocef-career-intelligence-overview.webp"
              alt={t("mocef.help.alt")}
              loading="lazy"
              decoding="async"
            />
            <figcaption>{t("mocef.help.caption")}</figcaption>
          </figure>
          <div className="mocef-help-dialog__actions">
            <button type="button" className="btn-ghost" onClick={fullscreen}>{t("mocef.help.fullscreen")}</button>
            <div className="mocef-help-dialog__note">
              <p className="mocef-help-dialog__note-intro">{t("mocef.help.roadmapIntro")}</p>
              <p id="mocef-released-label" className="mocef-help-dialog__note-label">{t("mocef.help.releasedLabel")}</p>
              <ul className="mocef-help-dialog__roadmap" role="group" aria-labelledby="mocef-released-label">
                <li>{t("mocef.help.releasedMocEF")}</li>
                <li>{t("mocef.help.releasedProduct")}</li>
              </ul>
              <p id="mocef-planned-label" className="mocef-help-dialog__note-label">{t("mocef.help.plannedLabel")}</p>
              <ul className="mocef-help-dialog__roadmap" role="group" aria-labelledby="mocef-planned-label">
                <li>{t("mocef.help.plannedSeo")}</li>
                <li>{t("mocef.help.plannedWorkflow")}</li>
                <li>{t("mocef.help.plannedDashboard")}</li>
                <li>{t("mocef.help.plannedKnowledge")}</li>
                <li>{t("mocef.help.plannedXrepo")}</li>
              </ul>
              <p className="mocef-help-dialog__note-disclaimer">{t("mocef.help.planningDisclaimer")}</p>
            </div>
          </div>
          <div className="mocef-help-dialog__text">
            <h4>{t("mocef.help.howTitle")}</h4>
            <ol>
              <li>{t("mocef.help.stepExport")}</li>
              <li>{t("mocef.help.stepEdit")}</li>
              <li>{t("mocef.help.stepPreview")}</li>
              <li>{t("mocef.help.stepApply")}</li>
            </ol>
            <p>{t("mocef.help.privacy")}</p>
          </div>
        </div>
      </section>
    </div>
  );
  return typeof document === "undefined" ? dialog : createPortal(dialog, document.body);
}
