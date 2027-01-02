# Deployment

## Production

- https://www.mays-job-matcher.app/
- https://mays-jobsearch.vercel.app/
- Aktueller verifizierter Build: `5ad627e` · Version 2.17.5 · `production · main` (Stand 2026-12-29; Bundle-/Deployment-Nachweis vom 2026-12-27, kein neues Deployment in dieser Dokumentationsrunde)

## Automatisierung

`vercel.json` aktiviert `git.deploymentEnabled.main`. Ein Merge nach `main`
startet automatisch die Production-Deployments der Projekte
`mays-jobsearch` und `mays-job-matcher`. Beide Deployments müssen READY sein
und denselben Build-SHA im Footer zeigen. `docs/**` und `release-notes/**`
haben deaktivierte automatische Git-Deployments; ein Dokumentations-PR erzeugt
daher kein Preview-/Production-Deployment und kann einen offenen externen
Vercel-Status tragen (nicht Teil der R11-Pflichtchecks).

Manuelles `vercel --prod` ist nur mit ausdrücklicher Freigabe zulässig.

## Gates

TypeScript/Build, fokussierte Tests, serielle Vollsuite, E2E, CodeQL,
Vercel-Preview/Deployment-Checks, Production-Smoke.

Kanonisch: [Deployment](https://github.com/maynowak/mays-jobsearch/blob/main/docs/DEPLOYMENT.md)
