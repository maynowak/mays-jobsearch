# Mobile Session Recovery Contract 01

**Status:** OWNER-APPROVED implementation of JM-MOBILE-SESSION-CONTINUITY-01
**Scope:** Decision 1 (restricted tab-local recovery), Decision 3 (purpose-scoped consent withdrawal).
**Explicitly NOT approved / not implemented:** Decision 2 (durable RIS recovery storage) and Decision 4 (RIS/AWS server-side deletion/retention). No server-side CV cache, token persistence, localStorage or IndexedDB is added.

## 1. Storage boundary

- Recovery data lives **only** in tab-local `sessionStorage` under one versioned key per identity.
- Never `localStorage`, never IndexedDB, never a URL, never a log, never `BroadcastChannel` payload, never the server.
- Recovery is a convenience copy of already-derived session state. The server remains authoritative for durable data; recovery never adds a write path or a new API call.
- Raw PDF `File`/`Blob`, extracted CV full text, `letterText`/cover-letter full text, tokens, application drafts and new persistent application data are **excluded**.
- The original `File` object cannot be reconstructed from recovery. A recovered document is a metadata-only placeholder; reprocessing it requires selecting the PDF again.

## 2. Key schema and schema version

```text
key:  mays.session-recovery.v1:<identityKey>
```

| Identity state | `<identityKey>` | Persisted? |
|---|---|---|
| Guest (not authenticated) | `guest` | yes, only for guest |
| Verified OIDC identity (`iss` + `sub`) | exact `authProfileKey` = `["<iss>","<sub>"]` | yes, only for that identity |
| Authenticated but unverified (`auth:unverified`) | — | **no** (never persisted, never restored; existing keys removed fail-safe) |

- Record envelope schema version: `1` (`SESSION_RECOVERY_SCHEMA_VERSION = 1`).
- Envelope: `{ schemaVersion, createdAt, expiresAt, identityKey, data }`.
- Unknown envelope keys, unknown field keys, wrong schema version, mismatched identity or any validation failure discards the **whole** payload (no partial restore) and removes the key. A failed/invalid write (including over-cap or >512 KB serialized payloads) also removes any existing key (fail closed) instead of leaving a stale record restorable.

## 3. Field allowlist (v1)

Only these fields may enter `data`:

| Field | Contents |
|---|---|
| `documents[]` | minimal document metadata: `id`, `name`, `size`, `selected`, `hash` (CV matching hash), optional `processedAt`, `risCvId`, `skills` |
| `selectedDocumentIds[]` | selected session document IDs |
| `consentGiven`, `anonymizationMode`, `processingGoal` | session workflow options needed to resume the existing UI |
| `selectedSkills[]` | confirmed skill selection for the derived profile step |
| `suggestedProfile` | derived CV profile result (`skills`, `experienceLevel`, `targetRoles`, `location`) |
| `cvProfile` | derived/confirmed search profile (`Profile`) |
| `selectedProfile` | currently selected search-form profile (`Profile`) or `null` |
| `selectedSavedSearchId`, `activeAtsEntryId` | selected profile IDs (validated against restored lists) |
| `cvBuckets{}` | derived named search/ATS profile lists keyed by CV hash (`searchProfiles`, `atsProfiles`, each bucket `expiresAt`); `origin: "persistent"` entries are rejected |
| `manualProfiles[]` | session manual search profiles (schema v1) |
| `watchlist[]` | optional session watchlist entries (WG-D1): `string[]`, each entry a minimal job snapshot limited to 4000 characters; the existing 512 KB envelope limit is unchanged |

Explicitly excluded and rejected by the allowlist/validation (also rejected if found as nested keys in a stored payload):

- `file`, `files`, `blob`, `pdf`, raw PDF bytes/base64, `blobUrl`
- extracted CV full text (`text`, `cvText`, `rawText`, `fullText`)
- `letterText` / cover-letter full text
- tokens (`token`, `access_token`, `id_token`, `refresh_token`)
- new persistent application data / application drafts

## 4. Retention contract

- Absolute lifetime: **12 hours maximum** (`SESSION_RECOVERY_TTL_MS = 12 * 60 * 60 * 1000`).
- `expiresAt = createdAt + 12h` is stored in the record; no sliding TTL.
- A reload/remount reads the existing record and **preserves** its `createdAt`/`expiresAt`.
- Updates to the same identity write back the original `createdAt`/`expiresAt` while unexpired; they never extend the window.
- An expired or invalid record (`now >= expiresAt`, invalid timestamps, `expiresAt !== createdAt + 12h`, future `createdAt`) is discarded and its key removed on read/write access. Expired data is never restored.
- Restored CV profile buckets expire no later than `min(bucket.expiresAt, record.expiresAt)`.
- After an expiry or explicit deletion, new user activity may start a new absolute 12h record; an old/expired record is never resurrected.
- Earlier binding deletion events (logout, identity switch, CV delete, consent withdrawal) take precedence: they remove the affected recovery data immediately and block stale in-flight work from writing it back.

## 5. Identity binding and isolation

- Guest and authenticated identities use different keys. No implicit guest → account carry-over: a guest record is never restored for an authenticated identity and is removed on identity transition.
- No cross-tab synchronization of the recovery payload. No `BroadcastChannel` message carries recovery data. Each tab only writes/reads its own `sessionStorage`.
- Tab duplication / opener copies / fresh navigations: a copy context (`window.opener` present, or Navigation Timing type `navigate`) is treated as foreign and its copied recovery payload is discarded without restoring. Any `window.opener` is conservatively treated as a copy context. The `navigate` navigation type intentionally also covers a full-document navigation and an OIDC redirect return to the app: such a return discards a pre-redirect recovery record fail-safe instead of restoring it. Reload / back-forward (including mobile tab discard restore) is the only restore path. Browser-restored tabs still must pass identity binding and the absolute TTL check.
- Fail safe: unverifiable identity (`auth:unverified`), key/identity mismatch, corrupt JSON or any schema violation discards the whole payload and removes the key; never partially restores.
- On identity change, logout or erasure, all recovery keys in the tab are removed (also on the existing cross-tab logout/erasure control event).

## 6. Deletion matrix

| Event | Recovery data removed | In-memory caches removed | Notes |
|---|---|---|---|
| Logout / erasure (local or remote broadcast, or sign-out redirect) | all `mays.session-recovery.v1:*` keys in this tab | existing auth/workspace reset; identity-bound CV/profile caches cleared on transition | tombstone/blocked restore remains in force |
| User/identity switch (`iss + sub` change, guest ↔ account) | guest/previous key and all other tab recovery keys | existing full workspace reset includes CV workflow, `cvProfileStore`, manual profiles | no cross-identity or guest→account restore |
| Expiry (12h absolute) | expired record key removed on access; expired buckets ignored | expired CV profile buckets purged lazily at their absolute expiry | reload does not extend TTL |
| Tab end | sessionStorage is discarded by the browser with the tab | JS heap discarded | nothing durable exists to clean up |
| Single CV deletion | removed document metadata + its CV hash bucket + related selection IDs | that CV hash bucket and derived CV workflow state | other CVs in the tab stay |
| Explicit "Remove CV data" (local AI/CV processing withdrawal) | CV workflow slice: documents/hash, derived profiles, CV buckets, selected profile references | CV workflow state, `cvProfileStore` buckets, CV builder profiles | manual search profiles and watchlist stay |
| CV storage consent withdrawal (`cv-storage`) | CV workflow slice: documents/hash, derived profiles, CV buckets, selected profile references | CV workflow state + `cvProfileStore` buckets; stale CV in-flight operations invalidated | manual profiles/watchlist stay; does not replace server-side RIS deletion contract |
| Search-profile storage consent withdrawal (`search-profile-storage`) | profile slice: `cvBuckets`, `manualProfiles`, `cvProfile`, `selectedSkills`, selected saved/ATS/profile references | `cvProfileStore` buckets + session manual profile store; stale profile in-flight operations invalidated | CV document metadata/hash + `suggestedProfile` stay; no blanket deletion of CV workspace |
| Application storage consent withdrawal (`application-storage`) | none (application drafts/data are not in the recovery allowlist) | none by this contract | unrelated CV/search workspaces are not deleted |
| Server-side deletion / RIS erasure | not handled here | not handled here | out of scope (Decision 4 not approved) |

## 7. Privacy and consent mapping

- Purpose scopes are kept separate: `cv-storage`, `search-profile-storage`, `application-storage` and local CV AI-processing consent / explicit CV data removal only purge their matching recovery slice and matching in-memory caches.
- Consent withdrawal purges only the tab-local recovery copy and session caches. It **does not** substitute or replace the existing server-side RIS deletion/retention contracts (stored data remains subject to the server consent/erasure path). A cross-tab consent withdrawal event (`consent-changed`) also purges the matching recovery slice and in-memory caches in the receiving tab immediately once the refreshed consent is `WITHDRAWN`, without waiting for a reload.
- AI processing consent (`cvState.consentGiven`) still gates every `/api/profile` call; recovery restore never triggers an AI request or a CV reprocess.
- Restore never bypasses consent revalidation: when a server-side storage consent is required (`cv-storage` / `search-profile-storage` for a verified account with storage enabled), restore waits until that consent fetch has settled. While it is pending nothing consent-gated is applied or shown; on fetch failure/unknown consent, a `WITHDRAWN` status or a `NOT_GRANTED` status the matching recovery slice is pruned before restore (fail-safe). `NOT_GRANTED` means "consent required and absent" (the same `required` state as `consentStatus.ts`) and is treated exactly like missing consent, never as an implicit grant. This tab-local pruning remains separate from the server-side RIS deletion/retention contract.
- Session manual search profiles are capped consistently at `MAX_MANUAL_PROFILES = 50` in both the in-memory repository and the recovery parser/write validator, so an in-memory profile collection can never exceed the recovery envelope cap and trigger a fail-closed wedge of the whole recovery record. Saving a 51st profile is rejected without deleting the existing recovery record.
- Restored selection IDs (`selectedSavedSearchId`, `activeAtsEntryId`) are validated against the restored unexpired search/ATS lists; dangling IDs are restored as `null`.
- If a recovery record is missing/invalid/expired, the existing behavior applies (fresh tab state, explicit re-upload/reprocessing).

## 8. XSS and storage availability

- Stored payloads are read only with `JSON.parse` into freshly constructed allowlisted objects. No `eval`, no `Function`, no `innerHTML`/`dangerouslySetInnerHTML` from stored data; React escapes all rendered values.
- Strings are length-bounded and control characters are stripped/validated; arrays and numeric/timestamp values are strictly checked.
- All `sessionStorage` reads/writes/removals are wrapped; private mode, disabled storage or quota errors degrade gracefully to in-memory behavior without throwing.

## 9. User transparency note

In plain language (to be reflected by the product UI/privacy notice): a tab keeps a temporary recovery copy in this browser tab's session storage for up to 12 hours so that a reload or mobile tab discard does not force you to redo CV profile extraction. It contains only derived search/ATS profiles, your session manual profiles, the CV content hash, minimal file metadata and your current selections. It never contains the PDF file, extracted CV text, cover-letter text, tokens or application data, never survives logout/identity change/consent withdrawal/CV deletion, is never synchronized to other tabs, and is not stored in localStorage, IndexedDB or the server. You can delete it immediately with "Remove CV data", by deleting the CV, by withdrawing the relevant consent, or by closing the tab.
