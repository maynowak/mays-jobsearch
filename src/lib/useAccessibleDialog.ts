import { useEffect, useRef, type RefObject } from 'react';

const FOCUSABLE = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(',');

/** Local confirmation-dialog focus, Escape, tab-loop and background isolation. */
export function useAccessibleDialog(
  dialogRef: RefObject<HTMLElement | null>,
  open: boolean,
  onClose: () => void,
): void {
  const closeRef = useRef(onClose);
  useEffect(() => {
    closeRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!open || !dialog) return undefined;

    const previousFocus = document.activeElement instanceof HTMLElement
      && document.activeElement !== document.body
      && document.activeElement !== document.documentElement
      ? document.activeElement
      : null;
    const returnFocus = dialog.closest('[data-dialog-scope]')
      ?.querySelector<HTMLElement>('[data-dialog-return-focus]') ?? null;
    const inerted: HTMLElement[] = [];
    let node: HTMLElement = dialog;
    while (node.parentElement) {
      const parent = node.parentElement;
      for (const sibling of Array.from(parent.children)) {
        if (!(sibling instanceof HTMLElement) || sibling === node || sibling.hasAttribute('inert')) continue;
        sibling.setAttribute('inert', '');
        inerted.push(sibling);
      }
      if (parent === document.body) break;
      node = parent;
    }

    const focusable = () => Array.from(dialog.querySelectorAll<HTMLElement>(FOCUSABLE))
      .filter((element) => !element.closest('[hidden], [inert]'));
    const preferred = dialog.querySelector<HTMLElement>('[data-dialog-initial-focus]');
    const initial = preferred && !preferred.hasAttribute('disabled')
      ? preferred
      : focusable()[0] ?? dialog;
    initial.focus({ preventScroll: true });

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        event.stopPropagation();
        closeRef.current();
        return;
      }
      if (event.key !== 'Tab') return;
      const elements = focusable();
      if (elements.length === 0) {
        event.preventDefault();
        dialog.focus({ preventScroll: true });
        return;
      }
      const first = elements[0];
      const last = elements[elements.length - 1];
      if (event.shiftKey && (document.activeElement === first || document.activeElement === dialog)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (document.activeElement === last || document.activeElement === dialog)) {
        event.preventDefault();
        first.focus();
      }
    };
    dialog.addEventListener('keydown', onKeyDown);

    return () => {
      dialog.removeEventListener('keydown', onKeyDown);
      inerted.forEach((element) => element.removeAttribute('inert'));
      if (previousFocus?.isConnected && !previousFocus.hasAttribute('disabled') && !previousFocus.closest('[hidden], [inert]')) {
        previousFocus.focus({ preventScroll: true });
      } else if (returnFocus?.isConnected) {
        returnFocus.focus({ preventScroll: true });
      }
    };
  }, [dialogRef, open]);
}
