import { useEffect, useRef } from "react";
import { useAuth } from "react-oidc-context";
import { User } from "oidc-client-ts";
import {
  CROSS_TAB_SESSION_EVENT,
  tabSessionStore,
} from "../lib/tabSession";

/**
 * Keeps the tab-local OIDC context in sync with same-origin tabs.
 *
 * It never persists tokens outside sessionStorage and never puts tokens into
 * DOM events or logs. The cross-tab payload is limited to the OIDC user that a
 * tab already needs for its own authenticated requests.
 */
export default function TabSessionSync() {
  const auth = useAuth();
  const authRef = useRef(auth);
  authRef.current = auth;

  useEffect(() => {
    void authRef.current.clearStaleState?.().catch(() => undefined);

    const unsubscribe = tabSessionStore.subscribe((event) => {
      if (event.type === "user") {
        try {
          const user = new User(JSON.parse(event.raw));
          tabSessionStore.beginRemoteApply();
          void authRef.current.events.load(user, true).finally(() => {
            tabSessionStore.endRemoteApply();
          });
        } catch {
          // Ignore malformed/untrusted channel payloads.
        }
        return;
      }
      if (event.type === "logout") {
        tabSessionStore.beginRemoteApply();
        void authRef.current.events.unload().finally(() => {
          tabSessionStore.endRemoteApply();
        });
        window.dispatchEvent(new CustomEvent(CROSS_TAB_SESSION_EVENT));
      }
    });

    const endRemoteSession = () => {
      tabSessionStore.applyRemoteLogout();
      tabSessionStore.beginRemoteApply();
      void authRef.current.events.unload().finally(() => {
        tabSessionStore.endRemoteApply();
      });
      window.dispatchEvent(new CustomEvent(CROSS_TAB_SESSION_EVENT));
    };

    const onVisibility = () => {
      if (document.visibilityState !== "visible") return;
      const current = authRef.current;
      if (current.user?.expired) {
        void current.signinSilent().catch(() => current.removeUser());
      }
    };
    const onPageShow = () => onVisibility();
    const onControl = (event: Event) => {
      const detail = (event as CustomEvent<{ control?: string }>).detail;
      if (detail?.control === "session-ended") endRemoteSession();
    };

    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pageshow", onPageShow);
    window.addEventListener("focus", onVisibility);
    window.addEventListener("mj:cross-tab-control", onControl);

    return () => {
      unsubscribe();
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pageshow", onPageShow);
      window.removeEventListener("focus", onVisibility);
      window.removeEventListener("mj:cross-tab-control", onControl);
    };
  }, []);

  useEffect(() => {
    if (auth.error?.source === "renewSilent") {
      void auth.removeUser();
    }
  }, [auth, auth.error]);

  return null;
}
