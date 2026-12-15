import { useEffect, useState } from "react";
import type { MouseEvent } from "react";
import { createPortal } from "react-dom";
import { useLang } from "../i18n";

// WG-D D3: a meaningful scroll distance before the floating action appears.
export const BACK_TO_TOP_SCROLL_THRESHOLD = 480;

// Any modal surface (native dialog, ARIA modal, or one of the known MAYS
// overlays) makes the floating action hidden and inert.
const MODAL_SELECTOR = [
  '[aria-modal="true"]',
  "dialog[open]",
  ".job-detail-overlay",
  ".cv-workflow-overlay",
  ".cv-import-modal",
  ".modal-backdrop",
  ".mobile-overlay",
].join(", ");

interface Props {
  threshold?: number;
}

export default function BackToTopButton({ threshold = BACK_TO_TOP_SCROLL_THRESHOLD }: Props) {
  const { t } = useLang();
  const [visible, setVisible] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);

  useEffect(() => {
    let frame: number | null = null;
    const update = () => {
      frame = null;
      setVisible(window.scrollY > threshold);
    };
    const onScroll = () => {
      if (frame !== null) return;
      frame = window.requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      window.removeEventListener("scroll", onScroll);
      if (frame !== null) window.cancelAnimationFrame(frame);
    };
  }, [threshold]);

  useEffect(() => {
    const updateModalState = () => {
      setModalOpen(Boolean(document.querySelector(MODAL_SELECTOR)));
    };
    updateModalState();
    if (typeof MutationObserver === "undefined") return;
    const observer = new MutationObserver(updateModalState);
    observer.observe(document.body, {
      childList: true,
      subtree: true,
      attributes: true,
      attributeFilter: ["aria-modal", "open", "role"],
    });
    return () => observer.disconnect();
  }, []);

  if (!visible || modalOpen) return null;

  const label = t("nav.backToTop");
  const handleClick = (event: MouseEvent<HTMLButtonElement>) => {
    const reduceMotion = typeof window.matchMedia === "function"
      && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: 0, behavior: reduceMotion ? "auto" : "smooth" });
    // The button disappears at the top; keep keyboard focus in a stable place.
    if (document.activeElement === event.currentTarget) {
      const target = document.getElementById("matches-heading")
        ?? document.querySelector<HTMLElement>("main");
      target?.focus({ preventScroll: true });
    }
  };

  return createPortal(
    <button
      type="button"
      className="back-to-top back-to-top--results"
      aria-label={label}
      title={label}
      onClick={handleClick}
    >
      <span aria-hidden="true">↑</span>
      <span className="back-to-top__label">{label}</span>
    </button>,
    document.body
  );
}
