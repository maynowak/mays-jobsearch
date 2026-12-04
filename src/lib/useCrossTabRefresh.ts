import { useEffect } from "react";
import { CROSS_TAB_CONSENT_EVENT, CROSS_TAB_DATA_EVENT } from "./tabSession";

/**
 * Refreshes server-authoritative data when another tab changed it or when a
 * background tab becomes visible again. This is a control refresh only; no
 * personal data or credentials cross the channel.
 */
export function useCrossTabRefresh(
  refresh: () => void | Promise<void>,
  enabled = true,
  includeConsent = false
): void {
  useEffect(() => {
    if (!enabled) return;
    let disposed = false;
    const run = () => {
      if (!disposed) void refresh();
    };
    const onVisibility = () => {
      if (document.visibilityState === "visible") run();
    };
    window.addEventListener(CROSS_TAB_DATA_EVENT, run);
    if (includeConsent) window.addEventListener(CROSS_TAB_CONSENT_EVENT, run);
    window.addEventListener("focus", run);
    document.addEventListener("visibilitychange", onVisibility);
    return () => {
      disposed = true;
      window.removeEventListener(CROSS_TAB_DATA_EVENT, run);
      if (includeConsent) window.removeEventListener(CROSS_TAB_CONSENT_EVENT, run);
      window.removeEventListener("focus", run);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [refresh, enabled, includeConsent]);
}
