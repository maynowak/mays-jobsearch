import { useEffect, useId, useRef, type ReactNode } from "react";
import { createPortal } from "react-dom";

interface Props {
  title: string;
  description: string;
  closeLabel: string;
  busy?: boolean;
  /** True while a nested confirmation dialog (dirty guard) is on top. */
  blocked?: boolean;
  onClose: () => void;
  children: ReactNode;
}

/**
 * JM-CAREER-DASHBOARD-ANALYTICS-01L: independent edit dialog rendered in a
 * portal outside the applications layout and detail tabpanel. The form body
 * scrolls independently; the header and form actions stay usable.
 */
export default function ApplicationEditMask({
  title,
  description,
  closeLabel,
  busy = false,
  blocked = false,
  onClose,
  children,
}: Props) {
  const titleId = useId();
  const descriptionId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  const bodyRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);
  const blockedRef = useRef(Boolean(blocked));
  const busyRef = useRef(Boolean(busy));
  onCloseRef.current = onClose;
  blockedRef.current = Boolean(blocked);
  busyRef.current = Boolean(busy);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    // 01L review M4: while the dirty guard alertdialog is on top, the edit
    // mask underneath must not be reachable by keyboard/pointer. `inert` keeps
    // role queries intact (no aria-hidden on the dialog element itself).
    if (blocked) dialog.setAttribute("inert", "");
    else dialog.removeAttribute("inert");
  }, [blocked]);

  useEffect(() => {
    const body = bodyRef.current;
    if (!body) return;
    const firstField = body.querySelector<HTMLElement>(
      'input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), button:not([disabled])'
    );
    (firstField ?? dialogRef.current)?.focus({ preventScroll: true });
  }, []);

  useEffect(() => {
    if (typeof document === "undefined") return;
    const dialog = dialogRef.current;
    const maskRoot = dialog?.closest<HTMLElement>(".applications-edit-mask") ?? null;
    const changed: Array<{
      element: Element;
      hadInert: boolean;
      previous: string | null;
    }> = [];
    Array.from(document.body.children).forEach((child) => {
      if (child === maskRoot) return;
      // The guard portal is a sibling on body and must stay interactive.
      if (child.classList.contains("applications-guard-layer")) return;
      changed.push({
        element: child,
        hadInert: child.hasAttribute("inert"),
        previous: child.getAttribute("inert"),
      });
      if (!child.hasAttribute("inert")) child.setAttribute("inert", "");
    });
    return () => {
      changed.forEach(({ element, hadInert, previous }) => {
        if (hadInert) element.setAttribute("inert", previous ?? "");
        else element.removeAttribute("inert");
      });
    };
  }, []);

  useEffect(() => {
    if (typeof document === "undefined") return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        // A pending dirty-guard alertdialog handles Escape first; never close
        // the edit mask underneath it.
        if (blockedRef.current || busyRef.current) return;
        event.preventDefault();
        onCloseRef.current();
        return;
      }
      if (event.key !== "Tab" || blockedRef.current) return;
      const dialog = dialogRef.current;
      if (!dialog) return;
      const focusables = Array.from(
        dialog.querySelectorAll<HTMLElement>(
          'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
        )
      );
      if (focusables.length === 0) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (event.shiftKey) {
        if (document.activeElement === first || !dialog.contains(document.activeElement)) {
          event.preventDefault();
          last.focus();
        }
      } else if (document.activeElement === last || !dialog.contains(document.activeElement)) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);

  if (typeof document === "undefined") return null;

  return createPortal(
    <div className="applications-edit-mask" data-applications-edit-mask="">
      <div className="applications-edit-mask__backdrop" aria-hidden="true" />
      <div
        ref={dialogRef}
        className="applications-edit-mask__dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        tabIndex={-1}
      >
        <header className="applications-edit-mask__header">
          <div className="applications-edit-mask__heading">
            <h2 id={titleId} className="applications-edit-mask__title">
              {title}
            </h2>
            <p id={descriptionId} className="applications-edit-mask__description">
              {description}
            </p>
          </div>
          <button
            type="button"
            className="applications-edit-mask__close"
            aria-label={closeLabel}
            onClick={onClose}
            disabled={busy}
          >
            <span aria-hidden="true">×</span>
          </button>
        </header>
        <div ref={bodyRef} className="applications-edit-mask__body">
          {children}
        </div>
      </div>
    </div>,
    document.body
  );
}
