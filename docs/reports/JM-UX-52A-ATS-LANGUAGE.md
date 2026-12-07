# JM-UX-52A — ATS Application Language

- **Status:** Implemented on the 2.8.0 candidate; local tests PASS; live AI acceptance pending provider availability.
- **Scope:** new explicit ATS AI analyses in DE/EN; existing stored analyses are not regenerated.

## Implementation

- `ai.language` is a new optional request field; absent keeps the historical English behavior.
- `api/ats-analysis.mjs` reads `de|en`, passes it only to `formulateCVText`, and echoes `ai.language`.
- The ATS formulation prompt writes proposed text/rationale in the selected language and preserves technical terms, requirements, IDs and scores.
- `AtsOverlay` sends `language: lang` only on the explicit AI action. The analysis fetch effect no longer depends on `t`, so a UI language switch does not regenerate or reset reconciliation state.
- Added an explicit “Mit KI bewerten” action and consent gate; no automatic AI request on render/navigation.
- Deterministic ATS scoring/requirements are unchanged; no stored analysis is regenerated.
- ATS AI formulation fan-out is capped at 5.

## Evidence

- `tests/api/ats-language.test.mjs`: German/English prompt, `ai.language` echo, no-language default, 64 KB body cap, fan-out cap.
- `tests/api/ats-model-selection.test.mjs`: existing model pass-through still passes after ESM fix.
- `src/components/AtsOverlay.test.tsx`: explicit AI action sends the current `de` language.
- Live model formulation remains PENDING_PROVIDER_AVAILABILITY; no live result claimed.
