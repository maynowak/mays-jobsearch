import { useEffect, useRef, useState } from 'react';
import type { KeyboardEvent as ReactKeyboardEvent, MouseEvent as ReactMouseEvent } from 'react';
import { createPortal } from 'react-dom';
import { useLang } from '../i18n';
import { fileSizeLocale, formatFileSize } from '../lib/fileSize';
import {
  acquireBodyScrollLock,
  releaseBodyScrollLock,
} from '../lib/scrollLock';
import type {
  DetectedExchangeImport,
  ExchangeImportFilePayload,
  ExchangeImportKind,
  ExchangeImportTarget,
} from '../lib/import/exchangeImportDetection';

/**
 * JM-MOCEF-REAL-WORLD-ROUNDTRIP-01F: shared compact import dialog.
 *
 * Shown after a file was selected in either exchange area. It presents the
 * file name/size as metadata only, the detected format/kind/target from the
 * VALIDATED content and the next explicit action. Nothing is imported or
 * submitted automatically: the primary action opens/reviews the target area,
 * where the existing review + confirmation flow stays in charge.
 */

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  'summary',
  '[tabindex]:not([tabindex="-1"])',
].join(', ');

const KIND_KEYS: Record<ExchangeImportKind, string> = {
  portfolio: 'exchangeImport.kind.portfolio',
  changes: 'exchangeImport.kind.changes',
  template: 'exchangeImport.kind.template',
  conflict: 'exchangeImport.kind.conflict',
  'career-context': 'exchangeImport.kind.careerContext',
};

const TARGET_KEYS: Record<ExchangeImportTarget, string> = {
  mocef: 'exchangeImport.target.mocef',
  'career-context': 'exchangeImport.target.careerContext',
};

export interface ExchangeImportDialogProps {
  file: ExchangeImportFilePayload;
  detection: DetectedExchangeImport;
  /** The exchange area that selected the file. */
  currentTarget: ExchangeImportTarget;
  onOpenTarget: (target: ExchangeImportTarget) => void;
  onCancel: () => void;
  /** Optional alias for onCancel (used by shared close affordances). */
  onClose?: () => void;
}

function actionKeyFor(detection: DetectedExchangeImport, currentTarget: ExchangeImportTarget): string | null {
  if (detection.status !== 'valid' || !detection.target) return null;
  const sameTarget = detection.target === currentTarget;
  if (detection.target === 'mocef') {
    return sameTarget ? 'exchangeImport.action.reviewMocef' : 'exchangeImport.action.openMocef';
  }
  return sameTarget ? 'exchangeImport.action.reviewCareer' : 'exchangeImport.action.openCareer';
}

function hintKeyFor(detection: DetectedExchangeImport, currentTarget: ExchangeImportTarget): string {
  if (detection.status !== 'valid') return 'exchangeImport.hint.invalid';
  if (detection.target !== currentTarget) return 'exchangeImport.hint.wrongTarget';
  if (detection.kind === 'portfolio' || detection.kind === 'conflict') {
    return 'exchangeImport.hint.readOnly';
  }
  if (detection.kind === 'template') return 'exchangeImport.hint.template';
  return 'exchangeImport.hint.valid';
}

export function ExchangeImportDialog({
  file,
  detection,
  currentTarget,
  onOpenTarget,
  onCancel,
  onClose,
}: ExchangeImportDialogProps) {
  const { t, lang } = useLang();
  const [rawOpen, setRawOpen] = useState(false);
  const closeRef = useRef<HTMLButtonElement>(null);
  const dialogRef = useRef<HTMLElement>(null);
  const close = onClose ?? onCancel;
  const closeRefValue = useRef(close);
  closeRefValue.current = close;

  useEffect(() => {
    const previousFocus = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    acquireBodyScrollLock();

    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeRefValue.current();
        return;
      }
      if (event.key !== 'Tab' || !dialogRef.current) return;
      const focusable = [...dialogRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)].filter(
        (element) =>
          !element.hasAttribute('disabled') &&
          !element.hasAttribute('hidden') &&
          element.getAttribute('aria-hidden') !== 'true',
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

    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      releaseBodyScrollLock();
      if (previousFocus?.isConnected) previousFocus.focus({ preventScroll: true });
    };
  }, []);

  const actionKey = actionKeyFor(detection, currentTarget);
  const hintKey = hintKeyFor(detection, currentTarget);
  const wrongTarget =
    detection.status === 'valid' && detection.target !== null && detection.target !== currentTarget;

  const onBackdropMouseDown = (event: ReactMouseEvent<HTMLDivElement>) => {
    // Closing never applies or stores anything, so a backdrop click behaves
    // like X/Cancel/Escape in every state (valid, wrong target, invalid).
    if (event.target === event.currentTarget) close();
  };
  const onKeyDown = (event: ReactKeyboardEvent<HTMLElement>) => {
    // Keep the handler local as well so the dialog also works without the
    // document-level listener (e.g. nested dialog frames).
    if (event.key === 'Escape' && event.target === event.currentTarget) {
      event.preventDefault();
      close();
    }
  };

  const dialog = (
    <div
      className="exchange-import-dialog-backdrop"
      role="presentation"
      onMouseDown={onBackdropMouseDown}
    >
      <section
        ref={dialogRef}
        id="exchange-import-dialog"
        className="exchange-import-dialog"
        role="dialog"
        aria-modal="true"
        aria-labelledby="exchange-import-dialog-title"
        aria-describedby="exchange-import-dialog-hint"
        data-import-status={detection.status}
        data-import-kind={detection.kind ?? 'unknown'}
        data-import-target={detection.target ?? 'unknown'}
        data-import-current-target={currentTarget}
        onKeyDown={onKeyDown}
      >
        <header className="exchange-import-dialog__head">
          <h2 id="exchange-import-dialog-title" className="exchange-import-dialog__title">
            {t('exchangeImport.title')}
          </h2>
          <button
            ref={closeRef}
            type="button"
            className="exchange-import-dialog__close"
            aria-label={t('exchangeImport.close')}
            data-import-close=""
            onClick={close}
          >
            ×
          </button>
        </header>
        <div className="exchange-import-dialog__body">
          <p className="exchange-import-dialog__file">
            <strong>{t('exchangeImport.file')}:</strong>{' '}
            <span className="exchange-import-dialog__file-name">{file.name}</span>{' '}
            <span className="exchange-import-dialog__file-size">
              ({formatFileSize(file.size, fileSizeLocale(lang))})
            </span>
          </p>
          <dl className="exchange-import-dialog__facts">
            <div className="exchange-import-dialog__fact">
              <dt>{t('exchangeImport.formatLabel')}</dt>
              <dd>
                {detection.format === 'mocef'
                  ? t('exchangeImport.format.mocef')
                  : detection.format === 'career-context'
                    ? t('exchangeImport.format.careerContext')
                    : t('exchangeImport.format.unknown')}
              </dd>
            </div>
            <div className="exchange-import-dialog__fact">
              <dt>{t('exchangeImport.kindLabel')}</dt>
              <dd data-import-kind-label="">
                {detection.kind ? t(KIND_KEYS[detection.kind]) : t('exchangeImport.kind.unknown')}
              </dd>
            </div>
            <div className="exchange-import-dialog__fact">
              <dt>{t('exchangeImport.targetLabel')}</dt>
              <dd>
                {detection.target ? t(TARGET_KEYS[detection.target]) : t('exchangeImport.target.unknown')}
              </dd>
            </div>
            <div className="exchange-import-dialog__fact">
              <dt>{t('exchangeImport.currentTargetLabel')}</dt>
              <dd>{t(TARGET_KEYS[currentTarget])}</dd>
            </div>
          </dl>
          {detection.status === 'invalid' ? (
            <p className="exchange-import-dialog__error" role="alert">
              {t(detection.errorKey ?? 'mocef.import.invalid')}
            </p>
          ) : null}
          <p
            id="exchange-import-dialog-hint"
            className={`exchange-import-dialog__hint${wrongTarget ? ' exchange-import-dialog__hint--wrong' : ''}`}
          >
            {t(hintKey)}
          </p>
          <p className="exchange-import-dialog__hint exchange-import-dialog__hint--safety">
            {t('exchangeImport.hint.safety')}
          </p>
          <details className="exchange-import-dialog__raw">
            <summary onClick={() => setRawOpen((open) => !open)}>
              <span className="exchange-import-dialog__raw-chevron" aria-hidden="true">
                ▸
              </span>
              <span>{t(rawOpen ? 'exchangeImport.rawSummaryHide' : 'exchangeImport.rawSummary')}</span>
            </summary>
            <pre className="exchange-import-dialog__raw-pre">{file.markdown}</pre>
          </details>
        </div>
        <footer className="exchange-import-dialog__actions">
          <button
            type="button"
            className="btn-ghost"
            data-import-cancel=""
            onClick={close}
          >
            {t('exchangeImport.cancel')}
          </button>
          {actionKey ? (
            <button
              type="button"
              className="letter-btn"
              data-import-action=""
              data-import-action-target={detection.target ?? undefined}
              onClick={() => {
                if (detection.target) onOpenTarget(detection.target);
              }}
            >
              {t(actionKey)}
            </button>
          ) : null}
        </footer>
      </section>
    </div>
  );

  return typeof document === 'undefined' ? dialog : createPortal(dialog, document.body);
}

export default ExchangeImportDialog;
