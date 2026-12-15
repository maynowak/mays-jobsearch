import { useRef, useState } from "react";
import { useLang } from "../i18n";
import HelpDialogFrame from "./HelpDialogFrame";

interface Props {
  onClose: () => void;
}

const MIN_ZOOM = 0.5;
const MAX_ZOOM = 3;
const ZOOM_STEP = 0.25;
const PAN_STEP = 24;

function clampZoom(value: number): number {
  return Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, Math.round(value * 100) / 100));
}

export default function MocefHelpDialog({ onClose }: Props) {
  const { t } = useLang();
  const imageRef = useRef<HTMLImageElement>(null);
  const [zoom, setZoom] = useState(1);
  const [pan, setPan] = useState({ x: 0, y: 0 });
  const dragRef = useRef<{ x: number; y: number; startX: number; startY: number } | null>(null);

  const fullscreen = () => {
    const image = imageRef.current;
    if (image && typeof image.requestFullscreen === "function") {
      void image.requestFullscreen().catch(() => undefined);
    }
  };

  const zoomIn = () => {
    setZoom((current) => clampZoom(current + ZOOM_STEP));
  };
  const zoomOut = () => {
    setZoom((current) => clampZoom(current - ZOOM_STEP));
  };
  const resetZoom = () => {
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };
  const panBy = (dx: number, dy: number) => {
    setPan((current) => ({ x: current.x + dx, y: current.y + dy }));
  };

  const onStageKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "+" || event.key === "=") {
      event.preventDefault();
      zoomIn();
    } else if (event.key === "-" || event.key === "_") {
      event.preventDefault();
      zoomOut();
    } else if (event.key === "0") {
      event.preventDefault();
      resetZoom();
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      panBy(-PAN_STEP, 0);
    } else if (event.key === "ArrowRight") {
      event.preventDefault();
      panBy(PAN_STEP, 0);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      panBy(0, -PAN_STEP);
    } else if (event.key === "ArrowDown") {
      event.preventDefault();
      panBy(0, PAN_STEP);
    }
  };

  const onPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return;
    dragRef.current = { x: pan.x, y: pan.y, startX: event.clientX, startY: event.clientY };
    if (typeof event.currentTarget.setPointerCapture === "function") {
      event.currentTarget.setPointerCapture(event.pointerId);
    }
  };
  const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag) return;
    setPan({
      x: drag.x + (event.clientX - drag.startX),
      y: drag.y + (event.clientY - drag.startY),
    });
  };
  const onPointerUp = () => {
    dragRef.current = null;
  };

  return (
    <HelpDialogFrame
      title={t("mocef.help.title")}
      intro={t("mocef.help.intro")}
      titleId="mocef-help-title"
      introId="mocef-help-intro"
      closeLabel={t("mocef.help.close")}
      onClose={onClose}
      backdropClassName="mocef-help-backdrop"
      dialogClassName="mocef-help-dialog"
      headClassName="mocef-help-dialog__head"
      closeButtonClassName="mocef-help-dialog__close"
    >
      <div className="mocef-help-dialog__body">
          <figure className="mocef-help-dialog__figure">
            <div className="mocef-help-dialog__zoom-toolbar" role="group" aria-label={t("mocef.help.zoomControls")}>
              <button type="button" className="btn-ghost" onClick={zoomIn} aria-label={t("mocef.help.zoomIn")}>+</button>
              <button type="button" className="btn-ghost" onClick={zoomOut} aria-label={t("mocef.help.zoomOut")}>−</button>
              <button type="button" className="btn-ghost" onClick={resetZoom} aria-label={t("mocef.help.zoomReset")}>0</button>
              <span className="mocef-help-dialog__zoom-status" role="status" aria-live="polite">
                {t("mocef.help.zoomStatus", { percent: Math.round(zoom * 100) })}
              </span>
            </div>
            <div
              className="mocef-help-dialog__stage"
              tabIndex={0}
              role="group"
              aria-label={t("mocef.help.zoomArea")}
              onKeyDown={onStageKeyDown}
              onPointerDown={onPointerDown}
              onPointerMove={onPointerMove}
              onPointerUp={onPointerUp}
              onPointerCancel={onPointerUp}
            >
              <img
                ref={imageRef}
                src="/images/mocef/mocef-career-intelligence-overview.webp"
                alt={t("mocef.help.alt")}
                loading="lazy"
                decoding="async"
                draggable={false}
                style={{ transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})` }}
              />
            </div>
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
                <li>{t("mocef.help.releasedDashboard")}</li>
              </ul>
              <p id="mocef-planned-label" className="mocef-help-dialog__note-label">{t("mocef.help.plannedLabel")}</p>
              <ul className="mocef-help-dialog__roadmap" role="group" aria-labelledby="mocef-planned-label">
                <li>{t("mocef.help.plannedSeo")}</li>
                <li>{t("mocef.help.plannedWorkflow")}</li>
                <li>{t("mocef.help.plannedKnowledge")}</li>
                <li>{t("mocef.help.plannedXrepo")}</li>
              </ul>
              <p className="mocef-help-dialog__note-disclaimer">{t("mocef.help.planningDisclaimer")}</p>
            </div>
          </div>
          <div className="mocef-help-dialog__text">
            <h3>{t("mocef.help.howTitle")}</h3>
            <ol>
              <li>{t("mocef.help.stepExport")}</li>
              <li>{t("mocef.help.stepEdit")}</li>
              <li>{t("mocef.help.stepPreview")}</li>
              <li>{t("mocef.help.stepApply")}</li>
            </ol>
            <p>{t("mocef.help.privacy")}</p>
          </div>
      </div>
    </HelpDialogFrame>
  );
}
