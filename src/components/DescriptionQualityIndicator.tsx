import { useId, useRef, useState } from "react";
import { useLang } from "../i18n";
import type { DescriptionIntegrity } from "../lib/jobDescriptionReview";

interface Props {
  /**
   * Deterministic ending verdict produced by `analyzeDescriptionEnding` /
   * `evaluateDescription` in `src/lib/jobDescriptionReview.ts`. The card
   * computes it once and passes it in, so the component never re-implements
   * the heuristics (JM-UX-JOB-DETAIL-POLISH-04).
   */
  integrity: DescriptionIntegrity;
}

/** Pointer types that are taps, not hovers. */
function isTouchLikePointer(pointerType: string | undefined): boolean {
  return pointerType === "touch" || pointerType === "pen";
}

/**
 * JM-UX-JOB-DETAIL-POLISH-04 (A): compact, quiet quality indicator that lives
 * inline in the collapsed summary row of MatchCard and RemainingCard.
 *
 * - `truncated` and `suspected` render a small yellow info glyph with an i18n
 *   (DE + EN) accessible name — never colour-only communication.
 * - `complete` and `unknown` render nothing: the card never asserts a
 *   completeness it cannot determine.
 * - The popover opens on hover (mouse only), keyboard focus and tap, and is
 *   dismissible via Escape, blur, pointer leave or a second activation. It
 *   never traps focus and never moves focus.
 * - HIGH-2: hover-open is restricted to a real mouse pointer. Touch browsers
 *   emit a compatibility mouseenter before the tap; opening there made the
 *   tap close the popover in the same gesture.
 * - LOW-1: the trigger is a tooltip trigger, not a disclosure, so it carries
 *   no `aria-expanded`. The tip text is marked `aria-hidden` so it never joins
 *   the accessible name of the surrounding `<summary>`; the trigger is only
 *   `aria-describedby` the tip while it is open.
 * - The detailed explanation stays in the job detail dialog.
 */
export default function DescriptionQualityIndicator({ integrity }: Props) {
  const { t } = useLang();
  const [open, setOpen] = useState(false);
  const pointerDownRef = useRef(false);
  const hoverOpenedRef = useRef(false);
  const lastPointerTypeRef = useRef<string | undefined>(undefined);
  const tipId = useId();

  if (integrity !== "truncated" && integrity !== "suspected") return null;

  const label =
    integrity === "truncated"
      ? t("jobDetail.descriptionQualityTruncated")
      : t("jobDetail.descriptionQualitySuspected");

  const openForHover = () => {
    // HIGH-2: a tap also emits a compatibility mouseenter. It must not open
    // the popover, otherwise the following click closes it again.
    if (isTouchLikePointer(lastPointerTypeRef.current)) return;
    hoverOpenedRef.current = true;
    setOpen(true);
  };

  return (
    <span
      className="desc-quality"
      data-description-integrity={integrity}
      onPointerEnter={(event) => {
        lastPointerTypeRef.current = event.pointerType;
        if (event.pointerType !== "mouse") return;
        hoverOpenedRef.current = true;
        setOpen(true);
      }}
      onPointerLeave={(event) => {
        if (isTouchLikePointer(event.pointerType)) return;
        hoverOpenedRef.current = false;
        setOpen(false);
      }}
      onMouseEnter={openForHover}
      onMouseLeave={(event) => {
        // D03 (measured event order): after a touch tap Chromium dispatches a
        // compatibility mouseout/mouseleave (pointerType is not provided on
        // mouse events) a few milliseconds after the click that opened the
        // tooltip. That synthetic leave must never dismiss a touch-opened
        // tooltip; a real mouse leave still closes normally.
        if (isTouchLikePointer(lastPointerTypeRef.current)) return;
        const nativeType = (event.nativeEvent as MouseEvent & { pointerType?: string }).pointerType;
        if (isTouchLikePointer(nativeType)) return;
        hoverOpenedRef.current = false;
        setOpen(false);
      }}
      onKeyDown={(event) => {
        if (event.key !== "Escape") return;
        // Escape only dismisses the popover; it must not bubble into an
        // ancestor dialog or disclosure.
        event.stopPropagation();
        setOpen(false);
      }}
    >
      <button
        type="button"
        className="desc-quality__trigger"
        aria-label={label}
        aria-describedby={open ? tipId : undefined}
        onPointerDown={(event) => {
          lastPointerTypeRef.current = event.pointerType;
          pointerDownRef.current = true;
        }}
        onMouseDown={() => {
          pointerDownRef.current = true;
        }}
        onFocus={() => {
          // Pointer interaction focuses the button just before the click; the
          // click then owns the state change so a tap cannot open and close
          // the popover in the same gesture. Keyboard focus opens it directly.
          if (pointerDownRef.current) return;
          setOpen(true);
        }}
        onBlur={() => {
          pointerDownRef.current = false;
          hoverOpenedRef.current = false;
          setOpen(false);
        }}
        onClick={(event) => {
          // The trigger sits inside a native <summary>; keep the click from
          // toggling the disclosure and switch the popover instead.
          event.preventDefault();
          event.stopPropagation();
          const pointerActivation = pointerDownRef.current;
          pointerDownRef.current = false;
          const nativeType = (event.nativeEvent as MouseEvent & { pointerType?: string }).pointerType;
          if (nativeType) lastPointerTypeRef.current = nativeType;
          const openedByHover = hoverOpenedRef.current;
          hoverOpenedRef.current = false;
          if (!pointerActivation) {
            // Keyboard activation (Enter/Space) behaves consistently: focus
            // already opened the tooltip, so activating the focused trigger
            // keeps it open instead of toggling it closed. Escape or blur
            // dismiss it.
            setOpen(true);
            return;
          }
          // HIGH-2: a click that follows a hover-open must keep the popover
          // open instead of toggling it shut.
          setOpen((prev) => (openedByHover ? true : !prev));
        }}
      >
        <span className="desc-quality__glyph" aria-hidden="true">
          i
        </span>
      </button>
      {open && (
        <span className="desc-quality__tip" id={tipId} role="tooltip">
          {/* LOW-1: aria-hidden keeps the tip text out of the <summary>
              accessible name; it is still announced through the trigger's
              aria-describedby while open. */}
          <span className="desc-quality__tip-state" aria-hidden="true">
            {label}
          </span>
          <span className="desc-quality__tip-more" aria-hidden="true">
            {t("jobDetail.descriptionQualityMore")}
          </span>
        </span>
      )}
    </span>
  );
}
