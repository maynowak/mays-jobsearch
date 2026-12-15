import { useEffect, useRef } from "react";
import { useAuth } from "react-oidc-context";
import {
  CROSS_TAB_SESSION_EVENT,
  isTabSessionEnded,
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
  const renewAttemptRef = useRef(false);
  const remoteLogoutUntilRef = useRef(0);
  authRef.current = auth;

  useEffect(() => {
    void authRef.current.clearStaleState?.().catch(() => undefined);

    const unloadEndedSession = () => {
      const current = authRef.current;
      if (!current.user) return;
      tabSessionStore.beginRemoteApply();
      void current.events?.unload?.().finally(() => tabSessionStore.endRemoteApply());
    };

    const revalidate = () => {
      const current = authRef.current;
      if (isTabSessionEnded()) {
        // A logout/erasure tombstone can survive a reload or bfcache restore.
        // Never keep an in-memory identity alive on top of it.
        unloadEndedSession();
        return;
      }
      if (current.user?.expired && !renewAttemptRef.current) {
        renewAttemptRef.current = true;
        void current.signinSilent()
          .then(() => { renewAttemptRef.current = false; })
          .catch(() => { renewAttemptRef.current = false; });
      }
    };

    const unsubscribe = tabSessionStore.subscribe((event) => {
      if (event.type === "session") {
        if (event.loginIntent) remoteLogoutUntilRef.current = 0;
        if (Date.now() < remoteLogoutUntilRef.current) return;
        const current = authRef.current;
        if (current.user && !current.user.expired) return;
        // No tokens cross the channel. Restore only through the existing
        // Cognito silent flow in this tab; otherwise require reauthentication.
        if (renewAttemptRef.current) return;
        renewAttemptRef.current = true;
        void current.signinSilent()
          .catch(() => undefined)
          .finally(() => { renewAttemptRef.current = false; });
        return;
      }
      if (event.type === "logout") {
        remoteLogoutUntilRef.current = Date.now() + 2000;
        tabSessionStore.beginRemoteApply();
        void authRef.current.events.unload().finally(() => {
          tabSessionStore.endRemoteApply();
        });
      }
    });

    const endRemoteSession = () => {
      remoteLogoutUntilRef.current = Date.now() + 2000;
      tabSessionStore.applyRemoteLogout();
      tabSessionStore.beginRemoteApply();
      void authRef.current.events.unload().finally(() => {
        tabSessionStore.endRemoteApply();
      });
    };

    const onVisibility = () => {
      if (document.visibilityState !== "visible") return;
      revalidate();
    };
    const onPageShow = () => {
      // pageshow also fires after a reload or bfcache restore, when the
      // visibilitychange event may already have been missed.
      revalidate();
    };
    const onControl = (event: Event) => {
      const detail = (event as CustomEvent<{ control?: string }>).detail;
      if (detail?.control === "session-ended") endRemoteSession();
    };
    const onLocalSessionEnded = () => endRemoteSession();

    document.addEventListener("visibilitychange", onVisibility);
    window.addEventListener("pageshow", onPageShow);
    window.addEventListener("focus", onVisibility);
    window.addEventListener("mj:cross-tab-control", onControl);
    window.addEventListener(CROSS_TAB_SESSION_EVENT, onLocalSessionEnded);

    // Mobile reloads can restore an expired user without emitting a later
    // visibilitychange; revalidate once on mount as well.
    if (isTabSessionEnded()) unloadEndedSession();
    else if (authRef.current.user?.expired) revalidate();

    return () => {
      unsubscribe();
      document.removeEventListener("visibilitychange", onVisibility);
      window.removeEventListener("pageshow", onPageShow);
      window.removeEventListener("focus", onVisibility);
      window.removeEventListener("mj:cross-tab-control", onControl);
      window.removeEventListener(CROSS_TAB_SESSION_EVENT, onLocalSessionEnded);
    };
  }, []);

  useEffect(() => {
    if (Date.now() < remoteLogoutUntilRef.current && auth.isAuthenticated) {
      tabSessionStore.beginRemoteApply();
      void auth.removeUser().finally(() => tabSessionStore.endRemoteApply());
    }
    // A transient renew/metadata failure must not revoke the identity in every
    // tab or wipe unsaved drafts. The server remains authoritative for 401s.
  }, [auth]);

  return null;
}
