import { useRef } from "react";

export interface PremiumNavigationDotItem {
  id: string;
  label: string;
}

interface Props {
  items: readonly PremiumNavigationDotItem[];
  activeId: string;
  onSelect: (id: string) => void;
  /** Accessible name for the dot navigation rail. */
  ariaLabel: string;
  className?: string;
}

/**
 * JM-CAREER-DASHBOARD-ANALYTICS-01L: accessible premium dot rail with an
 * elongated active pill. Roving tabindex, Arrow/Home/End navigation and
 * 44px hit targets. Styling lives in the scoped 01L section in styles.css.
 */
export default function PremiumNavigationDots({
  items,
  activeId,
  onSelect,
  ariaLabel,
  className = "",
}: Props) {
  const refs = useRef<Array<HTMLButtonElement | null>>([]);
  const activeIndex = Math.max(
    0,
    items.findIndex((item) => item.id === activeId)
  );

  const selectAt = (index: number) => {
    const next = items[index];
    if (!next) return;
    onSelect(next.id);
    refs.current[index]?.focus();
  };

  const handleKeyDown = (
    event: React.KeyboardEvent<HTMLButtonElement>,
    index: number
  ) => {
    let nextIndex: number | null = null;
    if (event.key === "ArrowRight" || event.key === "ArrowDown") {
      nextIndex = (index + 1) % items.length;
    } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
      nextIndex = (index - 1 + items.length) % items.length;
    } else if (event.key === "Home") {
      nextIndex = 0;
    } else if (event.key === "End") {
      nextIndex = items.length - 1;
    }
    if (nextIndex === null) return;
    event.preventDefault();
    selectAt(nextIndex);
  };

  return (
    <nav
      className={`premium-nav-dots${className ? ` ${className}` : ""}`}
      aria-label={ariaLabel}
    >
      <div className="premium-nav-dots__rail">
        {items.map((item, index) => {
          const active = item.id === activeId;
          return (
            <button
              key={item.id}
              ref={(element) => {
                refs.current[index] = element;
              }}
              type="button"
              className={`premium-nav-dots__item${active ? " premium-nav-dots__item--active" : ""}`}
              data-nav-dot={item.id}
              aria-current={active ? "true" : undefined}
              aria-label={item.label}
              tabIndex={index === activeIndex ? 0 : -1}
              onClick={() => selectAt(index)}
              onKeyDown={(event) => handleKeyDown(event, index)}
            >
              <span className="premium-nav-dots__dot" aria-hidden="true" />
              <span className="premium-nav-dots__label">{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
