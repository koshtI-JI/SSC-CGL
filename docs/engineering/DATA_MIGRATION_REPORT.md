# Data Migration Report — Path to CGL v2.5.0

This document details how existing learner identities, legacy question banks, and historical progress transition safely to v2.5.0 without data loss.

---

## 1. Stable Learner Identity Preservation

- Existing canonical student UIDs are preserved intact:
  - `damini_01`
  - `demo_123`
- Under `private-data/v1/users/<uid>/`, every learner's profile, syllabus progress, test attempts, and mistake notebook remain strictly partitioned by immutable UID rather than mutable display names or login strings.

---

## 2. Legacy Question Bank -> Canonical 3-ID Schema

Pre-v2.5.0 questions often carried loose single-string topic tags (e.g., `"History"`, `"Polity"`, `"Percentage"`).

`analyzeLegacyQuestionMapping()` in `src/utils/microTopicFilter.ts` audits every legacy question deterministically into three buckets:
1. **`exact_match`**: Uniquely resolves to one canonical `(subjectId, subSectionId, microTopicId)` -> ready for automatic migration in Admin `/om`.
2. **`ambiguous`**: Matches a broad parent subject or sub-section (such as `"History"`) -> **never silently auto-assigned** to an arbitrary micro-topic; surfaced in Admin **Syllabus & Notes** validation dashboard for manual classification.
3. **`unmapped`**: No taxonomy match -> queued for Admin review or retirement (`verificationStatus: 'rejected'`).

---

## 3. Legacy Progress & Post-Mortem Cache Migration

- **Post-Mortem Invalidation**: Older cached AI Post-Mortem narratives that lacked deterministic version metadata are invalidated automatically so learners always see accurate M1 numeric breakdowns.
- **Monotonic Syllabus Progress Merge**: When migrating or syncing progress between local storage and `private-data/v1/users/<uid>/syllabus-progress.json`, the merge reducer preserves the highest `practiceAttemptsCount`, highest `bestScorePct`, and sticky `isRead` / `bookmarked` states.
- **Legacy Firestore Credential Hygiene**: No live Firestore records were altered automatically; any purge of legacy `currentPassword` fields follows the backup-first runbook in `OWNER_ACTIONS.md`.
