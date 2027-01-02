# MOCEF Career Dashboard & Metric Definitions v1

> **Implementation status note (Wave B, 2026-12-27):** This document is a retained MOCEF v1 design baseline from the original 2.8.0/2.9.0 architecture work; it does not mean the feature is unimplemented. MOCEF/1 parser, export, preview, session-only atomic import/apply, read-only portfolio comparison, Career Dashboard and Career Context are implemented and verified in production baseline `v2.17.5` / `5ad627e`. **Remote-MOCEF-Apply and all remote writes remain BLOCKED.** Normative rules and limitations below remain the design baseline and require separate review where current behavior differs. See [MOCEF implementation status](README.md).

All metrics are computed only from an explicitly authorized snapshot. A metric must expose its population, time window, timezone, exclusions and source. No metric implies hiring probability or employer intent.

## 1. Separate time concepts

| Concept | Field | Meaning | Not to be confused with |
|---|---|---|---|
| Bewerbungsfrist | `extensions.mays.planning.applicationDeadline` | external employer deadline, proposed/user-reviewed | internal follow-up or interview |
| Wiedervorlage | `ApplicationV1.followUp.dueOn` | user's internal reminder date | employer deadline or interview |
| Interviewtermin | `history[].scheduledAt` where `kind=interview` | appointment timestamp | follow-up reminder |
| Bewerbungsdatum | `applicationDate` | when the user applied | deadline |
| Antwortzeit | first response event minus submitted/application time | derived only when both are known | status date alone |

## 2. Core metrics

Let `P` be the authorized snapshot population, `Z` the reporting timezone and `T` the current time.

| Metric | Numerator / denominator | Rules |
|---|---|---|
| `totalApplications` | count of unique applicationIds in P | Deduplicate by ID; version conflict entries excluded |
| `activeApplications` | status in submitted/feedback/interview/offer | Exclude draft/rejected/withdrawn; declare all statuses in scope |
| `drafts` | status=draft | Separate from active |
| `submittedOrLater` | status submitted/feedback/interview/offer/rejected | Exclude draft/withdrawn for response-rate denominator |
| `responseCount` | applications with feedback/interview/offer/rejected or explicit feedback history | A user note is not an employer response |
| `responseRate` | responseCount / submittedOrLater | No response rate for zero denominator |
| `interviewCount` | applications with status/history interview | Count each application once |
| `interviewRate` | interviewCount / submittedOrLater | State snapshot scope |
| `offerCount` | status offer | No implied acceptance |
| `offerRate` | offerCount / submittedOrLater | State denominator |
| `rejectionCount` | status rejected | Not an "unsuccessful person" metric |
| `withdrawnCount` | status withdrawn | Separate from rejection |
| `overdueFollowUps` | open followUp.dueOn < today in Z | Due date is a calendar date; today is user-context |
| `followUpsNext7Days` | open dueOn in [today, today+7) | Date-only comparison |
| `upcomingInterviews7/30` | interview scheduledAt in [T, T+N) | Timestamp comparison in Z |
| `deadlineNext7/30` | proposed deadline in [today, today+N) | Only if extension present and user-reviewed |
| `staleDrafts` | draft with no update in 14 days | Declare threshold |
| `sourceDistribution` | applications grouped by source | Source is not a quality signal |
| `channelDistribution` | applications grouped by applicationChannel | Unknown allowed |
| `medianTimeToFirstResponse` | median(first response − submitted/application) in days | Only pairs with known timestamps; no median for <2 samples |

## 3. Presentation rules

- Every card shows metric name, value, denominator/scope, as-of date and timezone.
- Zero-denominator metrics show `N/A`, never 0%.
- Deadlines, follow-ups and interviews are separate cards/labels.
- A synthetic/demo snapshot is labelled synthetic; it is never mixed with real counts.
- Charts use the selected snapshot population; no “global career” claim.
- AI may explain the supplied metrics but must repeat scope and as-of date.

## 4. Planned dashboard capabilities

Application pipeline, upcoming follow-ups, upcoming interviews, proposed deadlines, source/channel breakdown, response/interview/offer rates, stale drafts, timeline. These are design items only; no dashboard code is added in this mission.
