# Cognito Frontend Auth Notes – JOBMATCHER-COGNITO-FRONTEND-AUTH-03

## Overview
Frontend authentication uses AWS Cognito with Authorization Code Flow + PKCE via `react-oidc-context`.
No new auth libraries were introduced. Existing `src/lib/oidcConfig.ts` is the source of truth.

## Configuration
File: `src/lib/oidcConfig.ts`

```ts
const REGION = import.meta.env.VITE_AWS_REGION || 'eu-central-1';
const USER_POOL_ID = import.meta.env.VITE_COGNITO_USER_POOL_ID || 'eu-central-1_ZURSMpD2O';
const CLIENT_ID = import.meta.env.VITE_COGNITO_CLIENT_ID || '5hb3f6dj5ialg77jf4blur9g6g';
const REDIRECT_URI = import.meta.env.VITE_REDIRECT_URI || 'https://www.mays-job-matcher.app/auth/callback';
const POST_LOGOUT_REDIRECT_URI =
  import.meta.env.VITE_POST_LOGOUT_REDIRECT_URI || 'https://www.mays-job-matcher.app/';

export { REGION, CLIENT_ID, POST_LOGOUT_REDIRECT_URI };
export const oidcConfig = {
  authority: `https://cognito-idp.${REGION}.amazonaws.com/${USER_POOL_ID}`,
  client_id: CLIENT_ID,
  redirect_uri: REDIRECT_URI,
  response_type: 'code',
  scope: 'openid email profile',
};
```

* Authority: `https://cognito-idp.${VITE_AWS_REGION}.amazonaws.com/${VITE_COGNITO_USER_POOL_ID}` (Fallbacks laut `src/lib/oidcConfig.ts`: Region `eu-central-1`, Pool `eu-central-1_ZURSMpD2O`)
* Client ID: `VITE_COGNITO_CLIENT_ID` (Code-Fallback `5hb3f6dj5ialg77jf4blur9g6g`)
* Scopes: `openid email profile`
* Redirect URI: `VITE_REDIRECT_URI`, Fallback `https://www.mays-job-matcher.app/auth/callback`
* Post logout redirect: `VITE_POST_LOGOUT_REDIRECT_URI`, Fallback `https://www.mays-job-matcher.app/`

> **Deployment boundary:** Die `VITE_*`-Werte werden zur Build-Zeit aus der jeweiligen Vercel-Umgebung injiziert und in diesem Dokumentationslauf nicht aus Produktion/Preview gelesen. Frühere Client-ID/Fallback-Angaben in diesem Dokument waren veraltet (bereits in `src/lib/oidcConfig.ts` geändert); die tatsächlichen Env-Werte je Umgebung bleiben `NOT_VERIFIED` in dieser Doku-Prüfung.

## Client IDs
* **Jobsearch frontend**: `VITE_COGNITO_CLIENT_ID` – Build-Zeit-Env in Vercel; Code-Fallback `5hb3f6dj5ialg77jf4blur9g6g`.
* **Fallback / Historisch in `src/lib/oidcConfig.ts`**: Pool `eu-central-1_ZURSMpD2O`, Client `5hb3f6dj5ialg77jf4blur9g6g`; ältere Angaben `eu-central-1_ojbmoiYGM` / `24qns4st861fc72bk7cucjc375` waren historisch und entsprechen nicht dem aktuellen Code.
* **Mays-RIS Client-ID**: nicht Teil dieses Jobsearch-Checks; RIS-Konfiguration ist extern und wird hier nicht verifiziert.

## Flow & Safety
* Authorization Code Flow with PKCE is enforced by `react-oidc-context` + `oidc-client-ts` for response_type `code`.
* No tokens are placed in URLs. After callback handling, `AuthCallback` redirects via `window.location.replace` to `/profil` or `/`, discarding the callback URL.
* `src/App.tsx` removes leading hash fragments on mount to avoid leftover fragments.
* No secrets are shipped to browser build. `RIS_API_KEY` must remain server-side only.

## Session Management
* `AuthProvider` wraps `<App />` in `src/main.tsx`.
* Components use `useAuth()` from `react-oidc-context`:
  * `Navbar.tsx` – shows Login / Logout, calls `signoutRedirect` with correct `post_logout_redirect_uri`.
  * `LoginForm.tsx` – `auth.signinRedirect()`.
  * `RegisterForm.tsx` – lokales Formular mit E-Mail + Passwort (kein separates Benutzername-Feld). Die E-Mail-Adresse wird als Cognito-Username (`Username`) und als `email`-Attribut an `SignUp` übergeben; danach Weiterleitung nach `/email-bestaetigen?email=…`.
  * `Profile.tsx` – displays claims, handles loading / error / unauthenticated states.
  * `AuthCallback.tsx` – loading → error → redirect to `/profil` on success.
* Anonymous search stays functional. Auth is optional for Jobsuche, ATS-Vergleich, CV-Upload.

## RIS Server-Side Integration Notes
For future server-side RIS integration:
* `RIS_API_KEY` must be used server-side only, e.g. in `api/_lib/ris` or similar helpers.
* Never expose `RIS_API_KEY` to the browser build. Do not import into `src/`.
* Serverless functions only, via `process.env.RIS_API_KEY`.
* Any RIS API calls must be performed in `api/**/*.mjs` and return only non-sensitive data to frontend.
* No AWS changes may be made without explicit approval. Do not modify Mays-RIS repo.

## Registration: Email as Username (EMAIL-ONLY-REGISTRATION-01)
* The registration form has exactly two fields: email address and password.
* There is no separate username field.
* `cognitoSignUp({ email, password })` sends the email as Cognito `Username` and as the `email` user attribute.
* After a successful `SignUp`, the app redirects to `/email-bestaetigen?email=<email>`.
* `EmailConfirmation` reads `email` and falls back to the legacy `username` query parameter for older links.
* Cognito still requires the RPC field `Username`; internally it contains the email address.

## Verification Checklist (historische Checkliste der ursprünglichen Auth-Aufgabe; nicht in jeder Doku-Runde neu ausgeführt)
* [x] `oidcConfig.ts` uses env/fallback client ID, issuer and redirect URIs, scopes, response_type code (Fallbacks in 2026-12-29 gegen `src/lib/oidcConfig.ts` abgeglichen).
* [x] `AuthCallback` redirects and does not leave tokens/codes in URL (source-reviewed).
* [x] Navbar login/logout links work, post_logout_redirect_uri correct (source-reviewed; kein Live-Login).
* [x] No tokens in URLs, no secrets in browser bundle, `RIS_API_KEY` not referenced client-side (source/evidence boundary; keine Live-Produktionsprüfung in diesem Doku-Lauf).
* [x] Historical task evidence: `npm run build` and `npm test` passed at original implementation date; not freshly re-run for this documentation candidate except the documented isolated build in the current docs validation.

## Files Touched
* `src/lib/oidcConfig.ts` – verified, unchanged.
* `src/components/AuthCallback.tsx` – verified.
* `src/components/Navbar.tsx` – verified.
* `src/components/LoginForm.tsx` – verified.
* `src/components/RegisterForm.tsx` – verified.
* `src/components/Profile.tsx` – verified.
* `src/main.tsx` – verified.
* New doc: `docs/AUTH_COGNITO.md`


**Production/Preview/Deployment behavior:** Frontend Cognito authentication is part of the Vercel deployment. Production deployments are triggered automatically from `main` by the Vercel Git integration (`vercel.json` → `git.deploymentEnabled.main: true`) and use `VERCEL_ENV=production`; Preview deployments from PR/feature branches use `VERCEL_ENV=preview`. Docs/release-notes branches (`docs/**`, `release-notes/**`) have Git-triggered deployments disabled. Manual `vercel --prod` is only an explicitly approved exception (for example a hotfix, rollback or environment-variable redeploy), not the normal production path. Merging to `main` is not itself production acceptance or release/tag publication; post-deploy READY, footer-SHA and smoke checks must be verified separately. The OIDC configuration is read from environment variables at build time; runtime reconfiguration is not supported. Session persistence is tab-local (`sessionStorage`); cross-tab synchronization uses `BroadcastChannel` for identity events only. Full authenticated production E2E is `NOT_VERIFIED` in Wave B; no fresh consent mutation E2E was executed.