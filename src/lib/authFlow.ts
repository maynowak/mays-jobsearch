import type { AuthContextProps } from "react-oidc-context";
import { CLIENT_ID, POST_LOGOUT_REDIRECT_URI } from "./oidcConfig";
import { markLoginIntent } from "./tabSession";
import { clearCareerContextSession } from "./career/contextSession";
import { clearSessionRecovery } from "./sessionRecovery";

// JOBMATCHER-OIDC-LOGIN-PARAMETER-FIX-01:
// Login und Logout strikt trennen. Cognito /logout erwartet client_id +
// logout_uri (kein post_logout_redirect_uri, kein doppelter client_id).
// Der Login-Request bekommt KEINE dieser Parameter — sonst HTTP 400.
export const LOGOUT_QUERY_PARAMS = {
  client_id: CLIENT_ID,
  logout_uri: POST_LOGOUT_REDIRECT_URI,
} as const;

type SigninRedirectOnly = Pick<AuthContextProps, "signinRedirect">;
type SignoutRedirectOnly = Pick<AuthContextProps, "signoutRedirect"> & {
  removeUser?: AuthContextProps["removeUser"];
};

let logoutInProgress = false;

export function isLogoutInProgress(): boolean {
  return logoutInProgress;
}

/** Login: keine extra Query-Parameter, PKCE kommt von oidc-client-ts. */
export const signIn = async (auth: SigninRedirectOnly): Promise<void> => {
  logoutInProgress = false;
  markLoginIntent();
  await auth.signinRedirect();
};

/** Logout: ausschließlich client_id + logout_uri für Cognito. */
export const signOut = async (auth: SignoutRedirectOnly): Promise<void> => {
  logoutInProgress = true;
  // FA04 privacy: never restore another user's career context after a logout.
  clearCareerContextSession();
  // Mobile session recovery is tab-local but must not survive logout either.
  clearSessionRecovery();
  try {
    await auth.signoutRedirect({ extraQueryParams: { ...LOGOUT_QUERY_PARAMS } });
  } catch {
    // A metadata/JWKS/network failure must not leave a tab appearing logged
    // in. Drop the local user; the cross-tab store broadcasts the removal.
    await auth.removeUser?.();
    logoutInProgress = false;
  }
};
