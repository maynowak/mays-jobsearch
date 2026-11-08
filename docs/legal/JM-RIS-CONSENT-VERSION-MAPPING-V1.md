# JM-RIS-CONSENT-VERSION-MAPPING-V1

**Status:** DRAFT — NOT APPROVED
**Date:** 2026-11-07
**Scope:** Mapping between the Jobsearch consent text candidate and the RIS notice candidate.
**Rule:** A version number alone is not proof of legal approval. No automatic equality.

## 1. Current mapping

| Field | Value |
|---|---|
| `purpose` | `application-storage` |
| `noticeVersion` | `1.0` (RIS candidate) |
| `noticeState` | `DRAFT` |
| `legalApprovalRef` | `NONE` |
| `effectiveFrom` | not set |
| `sourceDocument` | `docs/legal/MAYS-JOBSEARCH-APPLICATION-STORAGE-CONSENT-V1-REVIEW.md` |
| `sourceDocumentVersion` | `2026-11-07-review-1` |
| `contentSha256` | `310a1659aaf294a1f5a3da0bfb39c198f620d5944baa1fd9c4b8dbb3f3e24423` |
| `privacyNoticeVersion` | `2026-11-07-review-1` (review candidate, not published) |
| `supersedes` | none |

## 2. Why the two existing identifiers are not equivalent

| Source | Identifier | Meaning |
|---|---|---|
| Jobsearch code (`src/lib/storageConsent.ts`) | `2026-11-04-draft-1` | Internal draft version of the storage-consent contract; not a RIS notice version and not legally approved. |
| RIS notice candidate | `application-storage / 1.0 / DRAFT` | RIS notice record candidate; state is DRAFT and legal approval is absent. |

There is no evidence that `2026-11-04-draft-1` and RIS `1.0` contain the same
text or have the same approval state. They must not be silently equated.

## 3. Lifecycle

```text
DRAFT
  ↓
APPROVED
  ↓
ACTIVE
  ↓
SUPERSEDED
```

Transitions may only be performed by an authorized operator or legal/privacy
owner. Agents must not set `APPROVED` or `ACTIVE` on their own.

- `DRAFT`: no new grants.
- `SUPERSEDED`: no new grants.
- `APPROVED`: eligible for grants only with a documented `legalApprovalRef` and
  matching content hash.
- `ACTIVE`: eligible for grants only after the approved version became effective.

## 4. Technical support status

| Field | Current Jobsearch BFF | RIS API support | Status |
|---|---|---|---|
| `purpose` | used | documented by consent BFF contract | `VERIFIED LOCAL` |
| `noticeVersion` | `RIS_CONSENT_NOTICE_VERSION` | consent request field | `VERIFIED LOCAL` |
| `noticeState` | `RIS_CONSENT_NOTICE_STATE`, default `DRAFT` | not verified as an API field | `LOCAL GATE ONLY` |
| `legalApprovalRef` | not implemented | not verified | `PROPOSED` |
| `effectiveFrom` | not implemented | not verified | `PROPOSED` |
| `sourceDocument` | documentation only | not verified | `PROPOSED` |
| `sourceDocumentVersion` | documentation only | not verified | `PROPOSED` |
| `contentSha256` | documentation only | not verified | `PROPOSED` |
| `privacyNoticeVersion` | not yet published | not verified | `PROPOSED` |
| `supersedes` | not implemented | not verified | `PROPOSED` |

`noticeState` in the Jobsearch BFF is an explicit server-side release gate. It
does not prove that RIS has approved the notice. The RIS-side state and
enforcement remain authoritative and must be verified separately.

## 5. Grant rules

New grants are fail-closed unless all are true:

1. `RIS_CONSENT_SERVICE_ENABLED=true`,
2. `RIS_CONSENT_NOTICE_VERSION` matches the released version,
3. `RIS_CONSENT_NOTICE_STATE` is `APPROVED` or `ACTIVE`,
4. the content hash matches the released text,
5. the RIS-side consent service confirms persistence,
6. the user has made an explicit, non-preselected decision.

`DRAFT`, `SUPERSEDED`, unknown states, missing versions and mismatched hashes
must never produce a new grant.

## 6. Existing data

Existing consent records must not be re-labelled from `DRAFT` to `ACTIVE`, must
not be automatically re-mapped to a new version and must not be deleted by this
mapping. If historical DRAFT grants exist, a separate privacy decision and
cleanup plan are required.

## 7. Open decisions

- `LEGAL_DECISION_REQUIRED`: approve the final text and legal basis.
- `RIS_EVIDENCE_REQUIRED`: confirm whether RIS exposes notice state,
  `legalApprovalRef`, `effectiveFrom`, `contentSha256` and `supersedes`.
- `OPERATOR_DECISION_REQUIRED`: set the first approved version and effective
  date.
- `PRIVACY_DECISION_REQUIRED`: handle any historical DRAFT consent records.

No field in this document is a claim that the corresponding RIS API is already
implemented.
