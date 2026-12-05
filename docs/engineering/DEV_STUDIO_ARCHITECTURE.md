# Path to CGL — Admin Dev Studio Architecture

**Target Branch**: `repair/path-to-cgl` (protected `main`/`master` strictly blocked)
**Lazy-Loaded UI Modules**: `src/components/LiveCodeEditorPanel.tsx`, `src/components/AdminDevStudioAssistant.tsx`
**Pure Logic Engines**: `src/utils/githubCodeEditor.ts`, `src/utils/projectBrain.ts`, `src/utils/aiDevOrchestrator.ts`
**Shared AI Provider Layer**: `src/lib/aiClient.ts#aiRunDevAssistantPrompt`

---

## 1. Architectural Boundaries & Honesty Guarantees

1. **Zero Student Initial Bundle Impact**:
   - Both `LiveCodeEditorPanel` and `AdminDevStudioAssistant` are dynamically imported via `React.lazy(...)` + `<Suspense>` inside `AdminControlCenter.tsx` (`Dev Studio` tab).
   - Student sessions never download the Dev Studio editor (`41.97 kB` raw / `8.84 kB` gzip) or AI Dev Assistant (`76.12 kB` raw / `17.66 kB` gzip) chunks.
2. **No Browser Shell / No Arbitrary Command Execution**:
   - The browser Dev Studio does not expose a terminal or shell runner. Automated test/lint/build verification runs strictly in isolated CI runners (`.github/workflows/health-check.yml` and `.github/workflows/dev-task-verify.yml`) or local developer CLI.
3. **Owner-Token Authorization vs. Server-Side RBAC**:
   - Repository writes use an **owner-supplied GitHub Personal Access Token held strictly in React/process memory** (`memoryGithubPat`), cleared automatically on logout or panel close, and never persisted to `localStorage`, `sessionStorage`, IndexedDB, or Firestore.
   - Memory-only storage prevents persistence leakage but is **not** a defense against XSS or browser DevTools inspection; owners should use fine-grained, short-lived, repo-scoped PATs.
   - Browser-side Admin UI gating is **not** a substitute for server-enforced Firebase Auth + `DRAFT_firestore.rules` authorization.
4. **No Fake Autonomous Self-Training or 24/7 Background Thinking**:
   - The 7 specialist roles share the configured OpenAI-compatible provider (or deterministic local Project Brain fallback) with bounded token budgets. They are not separate self-trained models.
   - GitHub Actions health workflows run on a conservative daily schedule (`0 3 * * *`) or manual `workflow_dispatch` within platform quotas — never a 24/7 autonomous coding loop.

---

## 2. Code Editor Layer (`LiveCodeEditorPanel.tsx` + `githubCodeEditor.ts`)

| Capability | Implementation Details |
| --- | --- |
| Branch Protection | `isProtectedBranch` / `assertEditableGitBranch` + `listRepoBranches` lock `main`, `master`, and GitHub-protected branches against commits. |
| File Tree & Multi-Tab | Hierarchical collapsible `buildRepoTreeNodes` tree with file-type icons, multi-tab state (`EditorTabState`), dirty-tab dots, inline close confirmation (no `window.confirm`), and `beforeunload` warning. |
| Language & Syntax View | `detectEditorLanguage` (TS/TSX, JS, JSON, MD, CSS, HTML, Firestore `.rules`, YAML, Text) + XSS-safe `tokenizeCodeLine` React-span renderer (zero `dangerouslySetInnerHTML`). |
| Search & Replace | `findTextOccurrences` + `replaceTextOccurrences` (`Ctrl/Cmd+F`, case toggle, single & Replace All). |
| Diff & Conflict Guard | `buildUnifiedDiffRows` (LCS diff with prefix/suffix trimming) powering `Unified Diff` and `Side-by-Side` modes; `commitRepoFile` fetches latest remote SHA immediately prior to `PUT` to prevent silent 409 overwrites. |
| Scoped Non-Secret Drafts | `saveScopedEditorDraft` (`Ctrl/Cmd+S`) blocks `.env`/`.key`/`.pem` paths (`isRestrictedDraftPath`) and rejects any buffer matching `containsPotentialSecret`. |
| UTF-8 / Hindi Preservation | `encodeUtf8ToBase64` / `decodeBase64ToUtf8` via `TextEncoder`/`TextDecoder` preserve Devanagari/Hindi strings losslessly. |

---

## 3. AI Developer Assistant & Bounded Orchestrator (`aiDevOrchestrator.ts`)

### Workflow Sequence
1. **Task Classification**: `classifyDevTask` assigns category (`bugfix`, `feature`, `security`, `performance`, `testing`, `docs`), risk level (`low`/`medium`/`high`), and an optional concise clarification note if the request is underspecified.
2. **Deterministic Retrieval First**: `retrieveRelevantMemory` queries verified `ProjectMemoryRecord` entries and matches candidate repository paths before any external LLM call.
3. **Bounded Specialist Coordination (`DEV_AGENT_ROLES`)**:
   - `architect` (Planner) · `investigator` (Repo Investigator) · `implementer` (Scoped Patch) · `qa` (QA Agent) · `security` (Security Reviewer) · `performance` (Performance Reviewer) · `docs` (Documentation Agent).
4. **Optional Redacted AI Inference**:
   - Opt-in toggle calls `aiRunDevAssistantPrompt` using the active provider in `src/lib/aiClient.ts` (`Groq`, `OpenAI`, `OpenRouter`, `Together`, or custom OpenAI-compatible endpoint).
   - Context is scrubbed through `redactSensitiveStrings` before transmission. Telemetry records provider, model, latency, and estimated tokens without recording keys.
5. **Visible Operational Activity Trace**:
   - Shows concrete stage events (`classify`, `retrieve`, `plan`, `agents`, `branch_auth`, `review`) — never hidden chain-of-thought.

---

## 4. Separation of Permissions & Approval Inbox

Dev Studio enforces three distinct permission gates:
1. **Development Branch Authorization** (`authorizeBranchExecution`): Admin explicitly authorizes execution on a non-protected branch (`repair/path-to-cgl` or feature branch). Attempts against `main`/`master` throw.
2. **Patch Approval for PR** (`approvePatchForPr`) / **Rejection with Reason** (`rejectPatchProposal`):
   - Approval requires prior branch authorization and marks status `approved_for_pr`.
   - Rejection requires a non-empty reason (`>= 3` chars) and automatically appends a `rejected` lesson to Project Brain.
3. **Production Deployment Gate (`PRODUCTION_DEPLOY_GATE`)**:
   - Permanently disabled (`enabled: false`) in Dev Studio UI and orchestrator logic. Production releases require owner-configured GitHub protected environments and explicit manual release execution.

---

## 5. GitHub Actions Health & Verification Runners

- **`.github/workflows/health-check.yml`**: Runs on `cron: '0 3 * * *'` and `workflow_dispatch` (skipping `main`/`master`). Executes `npm ci`, `npm test`, `npm run lint`, `npx eslint firestore.rules DRAFT_firestore.rules`, `npm run build`, and `BASE_PATH=/SSC-CGL/ npm run build`, uploading `.health-artifacts/` for 14 days. Zero auto-merge or `gh-pages` deployment.
- **`.github/workflows/dev-task-verify.yml`**: Manual `workflow_dispatch` taking `target_branch` (explicitly exits non-zero if `main` or `master`). Runs the full verification matrix and notes whether optional owner secret `DEV_STUDIO_AI_API_KEY` is configured (no fabricated AI work when absent).
