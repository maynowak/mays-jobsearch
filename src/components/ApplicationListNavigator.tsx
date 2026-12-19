import {
  useCallback,
  useEffect,
  useId,
  useRef,
  useState,
  type JSX,
  type KeyboardEvent as ReactKeyboardEvent,
  type RefObject,
} from "react";
import "../application-list-navigator.css";
import {
  activeNavigatorTargetId,
  layoutRadarLabels,
  scrollNavigatorTarget,
  type NavigatorTarget,
} from "../lib/navigation/radarNavigator";
import {
  APPLICATION_LIST_FALLBACK_HEIGHT,
  APPLICATION_LIST_MIN_GAP,
  applicationListMaxDots,
  applicationListRailHeight,
  applicationListRawDotTops,
  applicationListRowElements,
  bucketApplicationListEntries,
  bucketIndexForApplication,
  measureApplicationListTargets,
  rowOffsetsFromContainer,
  type ApplicationListDot,
} from "../lib/navigation/applicationListNavigator";

export interface ApplicationListNavigatorItem {
  id: string;
  title: string;
  companyName: string;
}

export interface ApplicationListNavigatorProps {
  items: readonly ApplicationListNavigatorItem[];
  listRef: RefObject<HTMLUListElement | null>;
  className?: string;
}

type NavigatorLanguage = "de" | "en";

function currentLanguage(): NavigatorLanguage {
  if (typeof document !== "undefined") {
    const lang = (document.documentElement.lang || "").toLowerCase();
    if (lang.startsWith("en")) return "en";
  }
  return "de";
}

function navigatorText(lang: NavigatorLanguage) {
  if (lang === "en") {
    return {
      aria: "Application list quick navigation",
      dot: (title: string, companyName: string, extraCount: number) =>
        `Go to ${title} at ${companyName}${
          extraCount > 0 ? ` (+${extraCount} more applications)` : ""
        }`,
    };
  }
  return {
    aria: "Schnellnavigation Bewerbungsliste",
    dot: (title: string, companyName: string, extraCount: number) =>
      `Zu ${title} bei ${companyName} springen${
        extraCount > 0 ? ` (+${extraCount} weitere Bewerbungen)` : ""
      }`,
  };
}

function clampTooltipIndex(index: number | null, length: number): number | null {
  if (index === null || index < 0 || index >= length) return null;
  return index;
}

export default function ApplicationListNavigator({
  items,
  listRef,
  className,
}: ApplicationListNavigatorProps): JSX.Element | null {
  const itemsRef = useRef(items);
  itemsRef.current = items;
  const tooltipBaseId = useId();
  const dotRefs = useRef<Array<HTMLButtonElement | null>>([]);
  const scheduleActiveRef = useRef<() => void>(() => undefined);
  const [railHeight, setRailHeight] = useState(APPLICATION_LIST_FALLBACK_HEIGHT);
  const [dots, setDots] = useState<ApplicationListDot[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [tooltipIndex, setTooltipIndex] = useState<number | null>(null);

  const itemSignature = items
    .map((item) => `${item.id}\u0000${item.title}\u0000${item.companyName}`)
    .join("\u0001");

  const updateActive = useCallback(() => {
    const list = listRef.current;
    const currentItems = itemsRef.current;
    if (!list || currentItems.length === 0) {
      setActiveId((previous) => (previous === null ? previous : null));
      return;
    }
    const measured = measureApplicationListTargets(list, currentItems);
    if (measured.length === 0) {
      setActiveId((previous) => (previous === null ? previous : null));
      return;
    }
    const listTop = list.getBoundingClientRect().top;
    const nextActive = activeNavigatorTargetId(measured, 0, listTop);
    setActiveId((previous) => (previous === nextActive ? previous : nextActive));
  }, [listRef]);

  const scrollToApplication = useCallback(
    (dot: ApplicationListDot | undefined) => {
      if (!dot) return;
      const list = listRef.current;
      if (!list) return;
      const currentItems = itemsRef.current;
      const rows = applicationListRowElements(list, currentItems);
      const anchor = rows[dot.startIndex] ?? null;
      if (!anchor) return;
      const target: NavigatorTarget = {
        id: dot.id,
        title: dot.title,
        element: anchor,
      };
      scrollNavigatorTarget(target, {
        scrollContainer: list,
        offset: () => 4,
      });
      updateActive();
      scheduleActiveRef.current();
    },
    [listRef, updateActive]
  );

  useEffect(() => {
    const list = listRef.current;
    const currentItems = itemsRef.current;
    let layoutFrame: number | null = null;
    let activeFrame: number | null = null;
    if (!list || currentItems.length === 0) {
      setDots((previous) => (previous.length === 0 ? previous : []));
      setActiveId((previous) => (previous === null ? previous : null));
      setRailHeight((previous) =>
        previous === APPLICATION_LIST_FALLBACK_HEIGHT
          ? previous
          : APPLICATION_LIST_FALLBACK_HEIGHT
      );
      return undefined;
    }
    const measureLayout = () => {
      const height = applicationListRailHeight(list.clientHeight);
      setRailHeight((previous) => (previous === height ? previous : height));
      const offsets = rowOffsetsFromContainer(list, currentItems);
      const maxDots = applicationListMaxDots(height, APPLICATION_LIST_MIN_GAP);
      const buckets = bucketApplicationListEntries(currentItems, maxDots);
      const rawTops = applicationListRawDotTops(
        buckets,
        offsets,
        height,
        list.scrollHeight
      );
      const tops = layoutRadarLabels(rawTops, height, APPLICATION_LIST_MIN_GAP);
      const nextDots = buckets.map((bucket, index) => ({
        ...bucket,
        top: tops[index] ?? 0,
      }));
      setDots(nextDots);
    };
    const scheduleLayout = () => {
      if (layoutFrame !== null) return;
      layoutFrame = requestAnimationFrame(() => {
        layoutFrame = null;
        measureLayout();
        updateActive();
      });
    };
    const scheduleActive = () => {
      if (activeFrame !== null) return;
      activeFrame = requestAnimationFrame(() => {
        activeFrame = null;
        updateActive();
      });
    };
    scheduleActiveRef.current = scheduleActive;
    measureLayout();
    updateActive();
    const onScroll = () => scheduleActive();
    list.addEventListener("scroll", onScroll, { passive: true });
    const observedRows = applicationListRowElements(list, currentItems);
    const resizeObserver =
      typeof ResizeObserver !== "undefined"
        ? new ResizeObserver(scheduleLayout)
        : null;
    resizeObserver?.observe(list);
    observedRows.forEach((row) => {
      if (row) resizeObserver?.observe(row);
    });
    window.addEventListener("resize", scheduleLayout);
    return () => {
      list.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", scheduleLayout);
      resizeObserver?.disconnect();
      if (layoutFrame !== null) cancelAnimationFrame(layoutFrame);
      if (activeFrame !== null) cancelAnimationFrame(activeFrame);
      scheduleActiveRef.current = () => undefined;
    };
  }, [itemSignature, listRef, updateActive]);

  useEffect(() => {
    setTooltipIndex(null);
  }, [itemSignature]);

  useEffect(() => {
    const safeIndex = clampTooltipIndex(tooltipIndex, dots.length);
    if (safeIndex !== tooltipIndex) setTooltipIndex(safeIndex);
  }, [dots.length, tooltipIndex]);

  useEffect(() => {
    if (tooltipIndex === null) return undefined;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setTooltipIndex(null);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [tooltipIndex]);

  const lang = currentLanguage();
  const text = navigatorText(lang);
  const activeBucketIndex = bucketIndexForApplication(dots, items, activeId);
  const tabStopIndex = activeBucketIndex >= 0 ? activeBucketIndex : 0;
  const safeTooltipIndex = clampTooltipIndex(tooltipIndex, dots.length);

  if (items.length === 0) return null;

  const moveFocus = (index: number) => {
    const next = dots[index];
    if (!next) return;
    dotRefs.current[index]?.focus();
    setTooltipIndex(index);
    scrollToApplication(next);
  };

  const handleKeyDown = (
    event: ReactKeyboardEvent<HTMLButtonElement>,
    index: number
  ) => {
    if (event.key === "Escape") {
      if (safeTooltipIndex === null) return;
      event.preventDefault();
      event.stopPropagation();
      setTooltipIndex(null);
      return;
    }
    let nextIndex: number | null = null;
    if (event.key === "ArrowDown" || event.key === "ArrowRight") {
      nextIndex = (index + 1) % dots.length;
    } else if (event.key === "ArrowUp" || event.key === "ArrowLeft") {
      nextIndex = (index - 1 + dots.length) % dots.length;
    } else if (event.key === "Home") {
      nextIndex = 0;
    } else if (event.key === "End") {
      nextIndex = dots.length - 1;
    }
    if (nextIndex === null) return;
    event.preventDefault();
    moveFocus(nextIndex);
  };

  const rootClassName = ["application-list-dots", className].filter(Boolean).join(" ");

  return (
    <div
      className={rootClassName}
      role="navigation"
      aria-label={text.aria}
      style={{ height: railHeight }}
      data-application-list-navigator="true"
    >
      <span className="application-list-dots__rail" aria-hidden="true" />
      {dots.map((dot, index) => {
        const active = index === activeBucketIndex;
        const extraCount = Math.max(0, dot.count - 1);
        const ariaLabel = text.dot(dot.title, dot.companyName, extraCount);
        const tooltipVisible = safeTooltipIndex === index;
        const tooltipId = `${tooltipBaseId}-tooltip-${index}`;
        return (
          <div
            key={dot.id}
            className="application-list-dots__slot"
            data-application-dot-slot={dot.id}
            style={{ top: dot.top }}
          >
            <button
              ref={(element) => {
                dotRefs.current[index] = element;
              }}
              type="button"
              className={`application-list-dots__dot-button${active ? " is-active" : ""}`}
              data-application-dot-id={dot.id}
              data-application-dot-start={dot.startIndex}
              data-application-dot-count={dot.count}
              aria-label={ariaLabel}
              aria-describedby={tooltipVisible ? tooltipId : undefined}
              aria-current={active ? "true" : undefined}
              tabIndex={index === tabStopIndex ? 0 : -1}
              onClick={() => scrollToApplication(dot)}
              onFocus={() => setTooltipIndex(index)}
              onBlur={() =>
                setTooltipIndex((current) => (current === index ? null : current))
              }
              onPointerEnter={() => setTooltipIndex(index)}
              onPointerLeave={() =>
                setTooltipIndex((current) => (current === index ? null : current))
              }
              onKeyDown={(event) => handleKeyDown(event, index)}
            >
              <span className="application-list-dots__dot" aria-hidden="true" />
            </button>
            {tooltipVisible && (
              <span
                id={tooltipId}
                role="tooltip"
                className="application-list-dots__tooltip"
                data-application-dot-tooltip={dot.id}
              >
                <span className="application-list-dots__tooltip-title">
                  {dot.title}
                </span>
                <span className="application-list-dots__tooltip-company">
                  {dot.companyName}
                </span>
              </span>
            )}
          </div>
        );
      })}
    </div>
  );
}
