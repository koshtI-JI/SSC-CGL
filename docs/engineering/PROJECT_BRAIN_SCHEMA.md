# Path to CGL — Project Brain Schema & Verification Policy

**Module**: `src/utils/projectBrain.ts`
**Unit Tests**: `src/utils/projectBrain.test.ts`
**Local Workspace Persistence Key**: `getcgl_devstudio_workspace_v1` (secret-filtered via `containsPotentialSecret`)

---

## 1. Core Design Principle: Retrieval Memory, Not Model Self-Training

Project Brain is a **deterministic, source-linked structured knowledge base** used to ground Dev Studio plans and prevent repeat regressions. It is **not** LLM weight fine-tuning, gradient updates, or autonomous self-training. Reusing concise verified memory records can lower repeated prompt context size, while any opt-in AI inference still consumes configured provider quota.

---

## 2. `ProjectMemoryRecord` Schema

| Field | Type | Required | Description |
| --- | --- | --- | --- |
| `id` | `string` | Yes | Deterministic unique identifier (e.g. `mem_reg_m1_scoring`, `mem_prop_*`, `mem_rej_*`). |
| `kind` | `ProjectMemoryKind` | Yes | One of: `architecture`, `branch_convention`, `data_flow`, `coding_standard`, `admin_decision`, `known_bug`, `regression_lesson`, `completed_task`, `rejected_proposal`, `dependency_constraint`, `unresolved_question`. |
| `title` | `string` | Yes | Concise factual title (`<= 140` chars, sanitized). |
| `summary` | `string` | Yes | Factual architecture rule, constraint, or lesson (`<= 1000` chars, sanitized). |
| `sourceRef` | `string` | Yes | Grounding citation: repo file path, symbol, commit hash, test file, or engineering report. |
| `tags` | `string[]` | Yes | Normalized lowercase keywords (max 12) used for deterministic retrieval ranking. |
| `verificationStatus` | `'verified' \| 'proposed' \| 'rejected'` | Yes | Separates Admin-verified truth from AI/user proposals and rejected approaches. |
| `rejectionReason` | `string` | Optional | Required (`>= 3` chars) when `verificationStatus === 'rejected'`. |
| `failureSignature` | `string` | Optional | Observable symptom for `known_bug` / `regression_lesson` entries. |
| `rootCause` | `string` | Optional | Verified root cause of the defect. |
| `fixApplied` | `string` | Optional | Summary of the verified fix. |
| `regressionTestRef` | `string` | Optional | Unit/integration test file preventing recurrence. |
| `confidence` | `number` | Yes | `1.0` for Admin-verified, `0.55` for proposed, `0` for rejected. |
| `version` | `number` | Yes | Monotonically incremented on Admin verification/rejection transitions. |
| `createdAtMs` | `number` | Yes | Creation timestamp (epoch ms). |
| `updatedAtMs` | `number` | Yes | Last status/version update timestamp (epoch ms). |
| `verifiedBy` | `string` | Optional | Explicit Admin actor or verified commit/programme tag. |

---

## 3. Knowledge Verification & Security Guardrails

1. **No Automatic AI Self-Verification**:
   - `canAiSelfVerifyMemory()` always returns `false`.
   - `createProposedMemoryRecord(...)` always initializes `verificationStatus: 'proposed'`.
   - Promotion to `'verified'` requires an explicit Admin actor via `promoteMemoryRecord(record, adminActor)`.
   - Rejecting via `rejectMemoryRecord(record, reason, adminActor)` requires a non-empty reason and records the decision so future tasks avoid repeating rejected ideas.
2. **Strict Secret & PII Sanitization (`sanitizeMemoryRecordInput`)**:
   - Rejects any input matching `containsPotentialSecret` (`ghp_`, `github_pat_`, `sk-`, `gsk_`, `AIza`, PEM private keys, and standalone or header `Bearer` tokens).
   - Rejects credential/PII field patterns (`currentPassword`, `passwordHash`, `githubPat`, `personalAccessToken`, `apiKey`, `secretKey`, `privateKey`, `studentPassword`).
   - Workspace persistence (`saveDevStudioWorkspaceState`) refuses to write serialized state to `localStorage` if any secret pattern is present.

---

## 4. Seeded Verified Knowledge (`VERIFIED_PROJECT_MEMORY`)

Project Brain ships with 12 source-linked verified records covering:
- Modular domain engines & lazy-loaded Admin chunks (`src/App.tsx`, `src/components/AdminControlCenter.tsx`).
- Non-production `repair/path-to-cgl` branch convention & `main`/`master` protection.
- Deployed `firestore.rules` 10-key `hasOnly` whitelist on `leaderboard` & local extension merge logic.
- Stable cohort UIDs (`damini_01` -> `damini_888`, `demo_123` -> `demo@123`) and non-additive historical snapshots.
- Verified M1–M8 regression lessons (scoring/skip-vs-swing math, cutoff separation, strict Smart Topic filter, required camera pause/freeze, typed history & weighted leaderboard & 90% full-mock badge, and standalone Bearer token redaction).
- Dependency constraints (`package.json` explicit `tsx --test` file list) and pending owner-only production Firebase Auth/rules migration.

---

## 5. Deterministic Retrieval (`retrieveRelevantMemory`)

- Excludes `rejected` records by default (`includeRejected: false`).
- Weights `verified` records (`+1.5` base) above `proposed` records (`+0.4` base).
- Scores exact tag matches (`+3.0`) higher than body text matches (`+1.5`), sorting deterministically by score then `updatedAtMs`.

---

## 6. Measurable Learning Levels (`computeAssistantLearningLevel`)

Levels advance **solely** from verified work counters — never self-evaluation or unverified proposals:

| Level | Measurable Criteria |
| --- | --- |
| `Learner` | Baseline docs/tests indexed (`< 1` verified task). |
| `Apprentice` | `>= 1` Admin-verified task completed. |
| `Contributor` | `>= 4` verified tasks, `>= 3` regressions caught, `>= 10` test files/checks. |
| `Reviewer` | `>= 7` verified tasks, `>= 5` regressions caught, `>= 3` security checks passed. |
| `Maintainer` | `>= 10` verified tasks, `>= 8` regressions caught, `>= 5` security checks, `>= 4` cross-module reviews. |

The UI always displays the explicit disclaimer:
> *"Measurable levels reflect Admin-verified tasks, tests, and retrieval memory records only — NOT LLM weight fine-tuning or autonomous self-training."*
