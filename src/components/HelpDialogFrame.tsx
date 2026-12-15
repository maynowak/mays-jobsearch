import { useEffect, useRef } from "react";
import type { ReactNode, RefObject } from "react";
import { createPortal } from "react-dom";
import { acquireBodyScrollLock, releaseBodyScrollLock } from "../lib/scrollLock";

/**
 * CONTEXTUAL-USER-HELP-01: shared accessible help-dialog shell.
 *
 * Extracted from the established MocefHelpDialog behavior so that MOCEF help
 * and the new user help documents use the same single dialog system:
 * portal, modal dialog semantics, focus trap, Escape close, scroll lock and
 * focus restoration to the triggering element.
 */

const FOCUSABLE_SELECTOR = [
  "a[href]",
  "button:not([disabled])",
  "input:not([disabled])",
  "select:not([disabled])",
  "textarea:not([disabled])",
  "summary",
  '[tabindex]:not([tabindex="-1"])',
].join(", ");

export interface HelpDialogFrameProps {
  title: string;
  intro?: string;
  titleId: string;
  introId?: string;
  closeLabel: string;
  onClose: () => void;
  backdropClassName: string;
  dialogClassName: string;
  headClassName?: string;
  closeButtonClassName: string;
  /** Optional explicit focus target for closing (defaults to the previously active element). */
  returnFocusRef?: RefObject<HTMLElement | null>;
  children: ReactNode;
}

export default function HelpDialogFrame({
  title,
  intro,
  titleId,
  introId,
  closeLabel,
  onClose,
  backdropClassName,
  dialogClassName,
  headClassName,
  closeButtonClassName,
  returnFocusRef,
  children,
}: HelpDialogFrameProps) {
  const closeRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLElement>(null);
  const onCloseRef = useRef(onClose);
  onCloseRef.current = onClose;

  useEffect(() => {
    const previousFocus = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    acquireBodyScrollLock();

    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onCloseRef.current();
        return;
      }
      if (event.key !== "Tab" || !dialogRef.current) return;
      const focusable = [...dialogRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)]
        .filter(
          (element) =>
            !element.hasAttribute("disabled") &&
            !element.hasAttribute("hidden") &&
            element.getAttribute("aria-hidden") !== "true"
        );
      if (focusable.length === 0) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (!dialogRef.current.contains(document.activeElement)) {
        event.preventDefault();
        first.focus();
        return;
      }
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
      releaseBodyScrollLock();
      const explicit = returnFocusRef?.current;
      const target = explicit?.isConnected ? explicit : previousFocus;
      if (target?.isConnected) target.focus({ preventScroll: true });
    };
  }, [returnFocusRef]);

  const dialog = (
    <div
      className={`help-dialog-backdrop ${backdropClassName}`}
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <section
        ref={dialogRef}
        className={`help-dialog ${dialogClassName}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={intro ? introId : undefined}
      >
        <header className={`help-dialog__head ${headClassName ?? ""}`.trim()}>
          <div>
            <h2 id={titleId} className="help-dialog__title">
              {title}
            </h2>
            {intro ? (
              <p id={introId} className="help-dialog__intro">
                {intro}
              </p>
            ) : null}
          </div>
          <button
            ref={closeRef}
            type="button"
            className={`help-dialog__close ${closeButtonClassName}`}
            onClick={onClose}
            aria-label={closeLabel}
          >
            ×
          </button>
        </header>
        {children}
      </section>
    </div>
  );

  return typeof document === "undefined" ? dialog : createPortal(dialog, document.body);
}
