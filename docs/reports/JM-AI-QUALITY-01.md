# JM-AI-QUALITY-01 — Matching Quality Intelligence

- **Status:** Dataset, prompt-contract and safe compatibility fixes implemented; no paid/live model-quality claim.
- **Dataset:** `tests/fixtures/matching/synthetic-pairs.json` (10 synthetic profiles, 12 synthetic/public-style jobs).
- **Harness:** `tests/api/matching-dataset.test.mjs`, `tests/api/qsi-matching-quality.test.mjs`.

## Changes

- Matching prompt now receives the first `targetRoles` value from the normal profile payload and normalizes JSON-array skills.
- Compact job input now includes a bounded description excerpt (max 600 chars), so title/tags alone do not determine the score.
- Explicit untrusted-data instruction added to the prompt.
- Scores are clamped to 0–100 and duplicate slugs are removed before ranking.
- ATS/matching output language remains separate from scores; stored results are not regenerated.

## Before/after input coverage (deterministic, not model quality)

| Metric | Before | After |
|---|---:|---:|
| Synthetic profiles with target role represented in prompt | 0/10 | 10/10 |
| Synthetic jobs with description evidence represented in prompt | 0/12 | 12/12 |
| Explicit injection guard | absent | present |
| Out-of-range score handling | raw | clamped 0–100 |
| Duplicate slug handling | possible | deduplicated |

No statistical superiority, ranking accuracy or real-model consistency is claimed. Live model evaluation remains PENDING_PROVIDER_AVAILABILITY and would require a separate explicit approval.
