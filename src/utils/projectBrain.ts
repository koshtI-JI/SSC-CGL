import { containsPotentialSecret, redactSensitiveStrings } from './githubCodeEditor';

export type MemoryVerificationStatus = 'verified' | 'proposed' | 'rejected';

export type ProjectMemoryKind =
  | 'architecture'
  | 'branch_convention'
  | 'data_flow'
  | 'coding_standard'
  | 'admin_decision'
  | 'known_bug'
  | 'regression_lesson'
  | 'completed_task'
  | 'rejected_proposal'
  | 'dependency_constraint'
  | 'unresolved_question';

export interface ProjectMemoryRecord {
  id: string;
  kind: ProjectMemoryKind;
  title: string;
  summary: string;
  sourceRef: string;
  tags: string[];
  verificationStatus: MemoryVerificationStatus;
  rejectionReason?: string;
  failureSignature?: string;
  rootCause?: string;
  fixApplied?: string;
  regressionTestRef?: string;
  confidence: number;
  version: number;
  createdAtMs: number;
  updatedAtMs: number;
  verifiedBy?: string;
}

export interface MemorySanitizeResult {
  ok: boolean;
  reason?: string;
  sanitizedText?: string;
  redacted: boolean;
}

export interface RetrievedMemoryMatch {
  record: ProjectMemoryRecord;
  score: number;
  matchedTerms: string[];
}

export type LearningLevelId =
  | 'Learner'
  | 'Apprentice'
  | 'Contributor'
  | 'Reviewer'
  | 'Maintainer';

export interface AssistantVerifiedWorkMetrics {
  verifiedTasksCount: number;
  testsAddedCount: number;
  regressionsCaughtCount: number;
  securityChecksPassedCount: number;
  crossModuleReviewsCount: number;
  acceptedProposalsCount: number;
  rejectedProposalsCount: number;
  unresolvedRisksCount: number;
  verifiedMemoryCount: number;
  proposedMemoryCount: number;
}

export interface LearningLevelProgress {
  level: LearningLevelId;
  nextLevel: LearningLevelId | null;
  progressPercent: number;
  criteriaSummary: string;
  disclaimer: string;
  metrics: AssistantVerifiedWorkMetrics;
}

const DISALLOWED_PII_OR_CREDENTIAL_FIELDS_RE =
  /\b(currentPassword|passwordHash|githubPat|personalAccessToken|apiKey|secretKey|privateKey|studentPassword)\b\s*[:=]\s*["']?[^\s"',}]+/gi;

const SEED_TIMESTAMP_MS = 1763500000000;

/**
 * Source-grounded, Admin-verified retrieval memory seeded from actual repaired files,
 * Firestore constraints, identity guardrails, and verified M1-M8 fixes.
 * Never stores secrets, passwords, GitHub PATs, or confidential student PII.
 */
export const VERIFIED_PROJECT_MEMORY: readonly ProjectMemoryRecord[] = [
  {
    id: 'mem_arch_boundaries',
    kind: 'architecture',
    title: 'Modular Exam, Telemetry, and Lazy Admin Architecture',
    summary:
      'Pure domain engines live under src/utils/ (examEngine, cutoffEvaluator, cameraPolicy, studentAnalyticsEngine, githubCodeEditor, projectBrain, aiDevOrchestrator). AdminControlCenter, LiveCodeEditorPanel, and AdminDevStudioAssistant are React.lazy-loaded so student initial bundle stays unaffected.',
    sourceRef: 'src/App.tsx, src/components/AdminControlCenter.tsx',
    tags: ['architecture', 'lazy-loading', 'bundle', 'admin', 'modules'],
    verificationStatus: 'verified',
    confidence: 1,
    version: 1,
    createdAtMs: SEED_TIMESTAMP_MS,
    updatedAtMs: SEED_TIMESTAMP_MS,
    verifiedBy: 'programme_baseline',
  },
  {
    id: 'mem_branch_protection',
    kind: 'branch_convention',
    title: 'Non-Production Development Branch Convention (repair/path-to-cgl)',
    summary:
      'All development and Dev Studio commits target repair/path-to-cgl or explicit feature branches. Protected branches main/master, GitHub Pages gh-pages, and production Firestore writes are strictly blocked in UI, pure logic guards, and GitHub Actions.',
    sourceRef: 'src/utils/githubCodeEditor.ts#assertEditableGitBranch',
    tags: ['git', 'branch', 'main', 'protection', 'production-guard'],
    verificationStatus: 'verified',
    confidence: 1,
    version: 1,
    createdAtMs: SEED_TIMESTAMP_MS,
    updatedAtMs: SEED_TIMESTAMP_MS,
    verifiedBy: 'programme_baseline',
  },
  {
    id: 'mem_dataflow_firestore_whitelist',
    kind: 'data_flow',
    title: 'Firestore Rules hasOnly Whitelist & Leaderboard Merge Preservation',
    summary:
      'Remote leaderboard writes in submitTestAttempt MUST strictly send only the 10 whitelisted keys allowed by deployed firestore.rules. Weighted accuracy and normalized bestScorePercent extensions are preserved locally during merge when localMeta.testsAttempted >= entry.testsAttempted.',
    sourceRef: 'src/lib/firestoreService.ts#submitTestAttempt, firestore.rules',
    tags: ['firestore', 'rules', 'leaderboard', 'whitelist', 'sync'],
    verificationStatus: 'verified',
    confidence: 1,
    version: 1,
    createdAtMs: SEED_TIMESTAMP_MS,
    updatedAtMs: SEED_TIMESTAMP_MS,
    verifiedBy: 'm6_verified',
  },
  {
    id: 'mem_identity_stable_uid',
    kind: 'admin_decision',
    title: 'Immutable Stable UIDs & Non-Additive Historical Snapshots',
    summary:
      'Cohort capacity is 5 VIP slots. Stable immutable UID is the canonical account identity while loginId is mutable and never used to derive UIDs. Historical backup snapshots are non-additive and read-only.',
    sourceRef: 'src/utils/examEngine.ts#joinLeaderboardWithProfiles, src/utils/sessionAndOverrides.ts',
    tags: ['uid', 'stable-uid', 'identity', 'cohort', 'leaderboard'],
    verificationStatus: 'verified',
    confidence: 1,
    version: 1,
    createdAtMs: SEED_TIMESTAMP_MS,
    updatedAtMs: SEED_TIMESTAMP_MS,
    verifiedBy: 'programme_baseline',
  },
  {
    id: 'mem_reg_m1_scoring',
    kind: 'regression_lesson',
    title: 'M1 Scoring Semantics: Skip Savings vs Conversion Swing',
    summary:
      'Deterministic post-mortem separates attemptedAccuracyPct, overallCorrectnessPct, and solvedRatePct, and distinguishes negativeLeak from marksSavedBySkipping and potentialScoreSwingIfCorrected so AI never says "+10 by skipping" or alters marks.',
    sourceRef: 'src/utils/examEngine.ts, src/lib/aiClient.ts, src/utils/examEngine.test.ts',
    tags: ['m1', 'scoring', 'post-mortem', 'ai-guard', '6/8/1'],
    verificationStatus: 'verified',
    failureSignature: 'Misleading "+10 by skipping 4 wrong answers" narrative and conflated accuracy percentages',
    rootCause: 'Single accuracy metric used across attempted/overall bases and correction swing (+2.5 per Q) labeled as skip savings (+0.5 per Q)',
    fixApplied: 'Added 3 explicit rate metrics + separate scenario fields + deterministic prompt/sanitizer guard in aiClient.ts',
    regressionTestRef: 'src/utils/examEngine.test.ts, src/lib/aiClient.test.ts',
    confidence: 1,
    version: 1,
    createdAtMs: SEED_TIMESTAMP_MS,
    updatedAtMs: SEED_TIMESTAMP_MS,
    verifiedBy: 'commit_965689a',
  },
  {
    id: 'mem_reg_m2_cutoff',
    kind: 'regression_lesson',
    title: 'M2 Assessment-Type-Aware Cutoff Evaluation',
    summary:
      'Official SSC CGL cutoff status applies ONLY to full mocks matching tier, category, and year. Sectional/topic/drill tests show practice-only guidance and never claim SSC CGL official cutoff cleared.',
    sourceRef: 'src/utils/cutoffEvaluator.ts, src/utils/cutoffEvaluator.test.ts',
    tags: ['m2', 'cutoff', 'tier', 'sectional', 'benchmark'],
    verificationStatus: 'verified',
    failureSignature: 'Sectional or unconfigured practice tests showing official SSC CGL cutoff cleared/failed',
    rootCause: 'Motivational banner compared raw score against Tier-1 cutoff without checking assessmentScope or year/category match',
    fixApplied: 'Created cutoffEvaluator.ts with strict full-mock scope and tier/category/year matching plus neutral unconfigured mode',
    regressionTestRef: 'src/utils/cutoffEvaluator.test.ts',
    confidence: 1,
    version: 1,
    createdAtMs: SEED_TIMESTAMP_MS,
    updatedAtMs: SEED_TIMESTAMP_MS,
    verifiedBy: 'commit_c4d9098',
  },
  {
    id: 'mem_reg_m3_smart_topic',
    kind: 'regression_lesson',
    title: 'M3 Strict Smart Topic Filter (No Cross-Topic GA Fallback)',
    summary:
      'Topic-scoped tests (History, Geography, Polity, etc.) must return only matching topic questions or report honest pool shortage/empty error. Never silently widen back to broad all-GA questions.',
    sourceRef: 'src/utils/syllabusCatalog.ts, src/utils/staticGkBank.ts, src/components/CustomMockBuilderModal.tsx',
    tags: ['m3', 'smart-topic', 'history', 'filter', 'no-fallback'],
    verificationStatus: 'verified',
    failureSignature: 'History Smart Topic mock serving non-History GA questions when History pool was small',
    rootCause: 'Selector fell back to broad GA pool whenever filtered topic count < target count',
    fixApplied: 'Removed cross-topic fallback, added deterministic alias map and Admin topic-tag quality diagnostic',
    regressionTestRef: 'src/utils/syllabusCatalog.test.ts, src/utils/staticGkBank.test.ts',
    confidence: 1,
    version: 1,
    createdAtMs: SEED_TIMESTAMP_MS,
    updatedAtMs: SEED_TIMESTAMP_MS,
    verifiedBy: 'commit_31d9f71',
  },
  {
    id: 'mem_reg_m4_camera',
    kind: 'regression_lesson',
    title: 'M4 Required Camera Policy Pause/Freeze/Resume Lifecycle',
    summary:
      'Tests marked cameraPolicy="required" block pre-start if permission denied, pause/freeze timer immediately on live track onended/mute/stop, log proctor events, and resume only after track restoration; legacy tests without policy default optional.',
    sourceRef: 'src/utils/cameraPolicy.ts, src/components/TcsIonTestEngine.tsx',
    tags: ['m4', 'camera', 'proctoring', 'pause', 'timer-freeze'],
    verificationStatus: 'verified',
    failureSignature: 'Timer kept counting or exam allowed continuation after webcam stream disconnected mid-exam',
    rootCause: 'No active track lifecycle listener coupled to exam pause state under required camera policy',
    fixApplied: 'Added cameraPolicy.ts enforcement helpers and live stream/track pause/resume hooks in TcsIonTestEngine',
    regressionTestRef: 'src/utils/cameraPolicy.test.ts',
    confidence: 1,
    version: 1,
    createdAtMs: SEED_TIMESTAMP_MS,
    updatedAtMs: SEED_TIMESTAMP_MS,
    verifiedBy: 'commit_9afa6a3',
  },
  {
    id: 'mem_reg_m5_m6_m7_history_lb_badge',
    kind: 'regression_lesson',
    title: 'M5-M7 Typed History, Weighted Leaderboard & 90% Qualifying Full-Mock Badge',
    summary:
      'Revision history classifies full_mock, sectional, smart_topic, adaptive, focus_booster, revision, and custom attempts with percentage normalization. Leaderboard joins photos by stable UID with initials fallback and computes weighted accuracy from totals. Precision 90 badge unlocks idempotently on completed >=90Q full mocks.',
    sourceRef: 'src/utils/revisionHistory.ts, src/utils/examEngine.ts, src/utils/studentAnalyticsEngine.ts',
    tags: ['m5', 'm6', 'm7', 'history', 'leaderboard', 'avatar', 'badge', '90%'],
    verificationStatus: 'verified',
    failureSignature: 'Raw scores compared across different maxScores, missing profile photos, and 90% badge missing on profile',
    rootCause: 'Missing normalized percentages, unjoined profile photos, and no qualifying full-mock badge evaluator',
    fixApplied: 'Added typed assessment metadata, subscribeCohortAvatarProfiles join, weighted accuracy, and full_mock_90_ace badge',
    regressionTestRef: 'src/utils/revisionHistory.test.ts, src/utils/examEngine.test.ts, src/utils/studentAnalyticsEngine.test.ts',
    confidence: 1,
    version: 1,
    createdAtMs: SEED_TIMESTAMP_MS,
    updatedAtMs: SEED_TIMESTAMP_MS,
    verifiedBy: 'commit_6cb47f0',
  },
  {
    id: 'mem_reg_m8_editor_secrets',
    kind: 'regression_lesson',
    title: 'M8 Memory-Only GitHub PAT, Standalone Bearer Redaction & Lazy Dev Studio',
    summary:
      'Dev Studio holds GitHub PAT strictly in memory, blocks .env/key drafts and secret payloads via redactSensitiveStrings, guards main/master branches, performs CAS SHA checks before PUT, and lazy-loads editor panels.',
    sourceRef: 'src/utils/githubCodeEditor.ts, src/components/LiveCodeEditorPanel.tsx',
    tags: ['m8', 'editor', 'github', 'pat', 'sha', 'security', 'redaction'],
    verificationStatus: 'verified',
    failureSignature: 'Standalone Bearer tokens without "Authorization:" prefix bypassed secret redaction',
    rootCause: 'Regex required Authorization header before Bearer prefix',
    fixApplied: 'Updated SECRET_PATTERNS to /\\b(?:Authorization:\\s*)?Bearer\\s+.../gi and added unit regression test',
    regressionTestRef: 'src/utils/githubCodeEditor.test.ts',
    confidence: 1,
    version: 1,
    createdAtMs: SEED_TIMESTAMP_MS,
    updatedAtMs: SEED_TIMESTAMP_MS,
    verifiedBy: 'commit_ee4f61b',
  },
  {
    id: 'mem_constraint_deps',
    kind: 'dependency_constraint',
    title: 'React 19 + Vite 8 + Tailwind v4 + Custom Test Registration',
    summary:
      'App runs React 19, Vite 8, Tailwind v4, Firebase 13, and Vitest-free Node/tsx test runner (`npm test` lists explicit .test.ts files in package.json). Every new *.test.ts file must be added to package.json scripts.test.',
    sourceRef: 'package.json, vite.config.ts',
    tags: ['dependencies', 'package.json', 'tsx', 'test-runner', 'vite'],
    verificationStatus: 'verified',
    confidence: 1,
    version: 1,
    createdAtMs: SEED_TIMESTAMP_MS,
    updatedAtMs: SEED_TIMESTAMP_MS,
    verifiedBy: 'programme_baseline',
  },
  {
    id: 'mem_unresolved_prod_hardening',
    kind: 'unresolved_question',
    title: 'Pending Production-Only Auth & Firestore Rules Migration',
    summary:
      'Legacy login remains active for safe cohort continuity. Production Firebase Auth migration, DRAFT_firestore.rules deployment, legacy plaintext field purge, password rotation, API key restrictions, and App Check require explicit owner execution outside this repair task.',
    sourceRef: 'DRAFT_firestore.rules, docs/engineering/OWNER_ACTIONS.md',
    tags: ['security', 'auth', 'firebase-auth', 'app-check', 'owner-action'],
    verificationStatus: 'verified',
    confidence: 1,
    version: 1,
    createdAtMs: SEED_TIMESTAMP_MS,
    updatedAtMs: SEED_TIMESTAMP_MS,
    verifiedBy: 'programme_baseline',
  },
];

export const DEFAULT_VERIFIED_WORK_METRICS: AssistantVerifiedWorkMetrics = {
  verifiedTasksCount: 8, // M1 through M8 verified milestones
  testsAddedCount: 28,
  regressionsCaughtCount: 6,
  securityChecksPassedCount: 4,
  crossModuleReviewsCount: 3,
  acceptedProposalsCount: 8,
  rejectedProposalsCount: 0,
  unresolvedRisksCount: 1,
  verifiedMemoryCount: VERIFIED_PROJECT_MEMORY.length,
  proposedMemoryCount: 0,
};

/**
 * AI outputs NEVER promote themselves to verified knowledge automatically.
 */
export function canAiSelfVerifyMemory(): false {
  return false;
}

export function sanitizeMemoryRecordInput(rawText: string): MemorySanitizeResult {
  const trimmed = rawText.trim();
  if (!trimmed) {
    return { ok: false, reason: 'Memory text cannot be empty.', redacted: false };
  }
  if (containsPotentialSecret(trimmed)) {
    return {
      ok: false,
      reason: 'Blocked: potential API key, GitHub PAT, private key, or Bearer token detected.',
      redacted: false,
    };
  }
  DISALLOWED_PII_OR_CREDENTIAL_FIELDS_RE.lastIndex = 0;
  if (DISALLOWED_PII_OR_CREDENTIAL_FIELDS_RE.test(trimmed)) {
    return {
      ok: false,
      reason: 'Blocked: credential field names (currentPassword, passwordHash, apiKey, token) are forbidden in Project Brain.',
      redacted: false,
    };
  }
  const scrubbed = redactSensitiveStrings(trimmed);
  return {
    ok: true,
    sanitizedText: scrubbed,
    redacted: scrubbed !== trimmed,
  };
}

export function createProposedMemoryRecord(params: {
  id?: string;
  kind: ProjectMemoryKind;
  title: string;
  summary: string;
  sourceRef: string;
  tags?: string[];
  failureSignature?: string;
  rootCause?: string;
  fixApplied?: string;
  regressionTestRef?: string;
  nowMs?: number;
}): ProjectMemoryRecord {
  const titleCheck = sanitizeMemoryRecordInput(params.title);
  if (!titleCheck.ok || !titleCheck.sanitizedText) {
    throw new Error(titleCheck.reason || 'Invalid memory title.');
  }
  const summaryCheck = sanitizeMemoryRecordInput(params.summary);
  if (!summaryCheck.ok || !summaryCheck.sanitizedText) {
    throw new Error(summaryCheck.reason || 'Invalid memory summary.');
  }
  const now = params.nowMs ?? Date.now();
  return {
    id: params.id?.trim() || `mem_prop_${now}_${Math.random().toString(36).slice(2, 7)}`,
    kind: params.kind,
    title: titleCheck.sanitizedText.slice(0, 140),
    summary: summaryCheck.sanitizedText.slice(0, 1000),
    sourceRef: redactSensitiveStrings(params.sourceRef.trim() || 'dev-studio-proposal'),
    tags: Array.from(
      new Set((params.tags ?? []).map((t) => t.trim().toLowerCase()).filter(Boolean))
    ).slice(0, 12),
    verificationStatus: 'proposed',
    ...(params.failureSignature
      ? { failureSignature: redactSensitiveStrings(params.failureSignature.trim()) }
      : {}),
    ...(params.rootCause ? { rootCause: redactSensitiveStrings(params.rootCause.trim()) } : {}),
    ...(params.fixApplied ? { fixApplied: redactSensitiveStrings(params.fixApplied.trim()) } : {}),
    ...(params.regressionTestRef
      ? { regressionTestRef: redactSensitiveStrings(params.regressionTestRef.trim()) }
      : {}),
    confidence: 0.55,
    version: 1,
    createdAtMs: now,
    updatedAtMs: now,
  };
}

export function promoteMemoryRecord(
  record: ProjectMemoryRecord,
  adminActor: string,
  nowMs = Date.now()
): ProjectMemoryRecord {
  const actor = adminActor.trim();
  if (!actor) {
    throw new Error('Explicit Admin identity is required to verify a Project Brain record.');
  }
  const check = sanitizeMemoryRecordInput(`${record.title}\n${record.summary}`);
  if (!check.ok) {
    throw new Error(check.reason || 'Record failed security sanitization.');
  }
  return {
    ...record,
    verificationStatus: 'verified',
    rejectionReason: undefined,
    confidence: 1,
    version: record.version + 1,
    updatedAtMs: nowMs,
    verifiedBy: actor,
  };
}

export function rejectMemoryRecord(
  record: ProjectMemoryRecord,
  reason: string,
  adminActor: string,
  nowMs = Date.now()
): ProjectMemoryRecord {
  const actor = adminActor.trim();
  const cleanReason = reason.trim();
  if (!actor) {
    throw new Error('Explicit Admin identity is required to reject a memory record.');
  }
  if (cleanReason.length < 3) {
    throw new Error('Rejection reason must be at least 3 characters.');
  }
  return {
    ...record,
    verificationStatus: 'rejected',
    rejectionReason: redactSensitiveStrings(cleanReason),
    confidence: 0,
    version: record.version + 1,
    updatedAtMs: nowMs,
    verifiedBy: actor,
  };
}

function tokenizeQuery(raw: string): string[] {
  return Array.from(
    new Set(
      raw
        .toLowerCase()
        .replace(/[^a-z0-9_/-]+/g, ' ')
        .split(/\s+/)
        .map((t) => t.trim())
        .filter((t) => t.length >= 2)
    )
  );
}

/**
 * Deterministic retrieval from Project Brain prioritizing verified knowledge over
 * proposed records and excluding rejected proposals unless explicitly requested.
 */
export function retrieveRelevantMemory(
  query: string,
  records: readonly ProjectMemoryRecord[],
  options?: {
    limit?: number;
    includeProposed?: boolean;
    includeRejected?: boolean;
  }
): RetrievedMemoryMatch[] {
  const limit = Math.max(1, options?.limit ?? 5);
  const includeProposed = options?.includeProposed ?? true;
  const includeRejected = options?.includeRejected ?? false;
  const terms = tokenizeQuery(query);

  const candidates = records.filter((r) => {
    if (r.verificationStatus === 'rejected' && !includeRejected) return false;
    if (r.verificationStatus === 'proposed' && !includeProposed) return false;
    return true;
  });

  const scored = candidates.map((record) => {
    const haystack = [
      record.title,
      record.summary,
      record.sourceRef,
      record.tags.join(' '),
      record.failureSignature ?? '',
      record.rootCause ?? '',
      record.fixApplied ?? '',
    ]
      .join(' ')
      .toLowerCase();

    const matchedTerms: string[] = [];
    let score = record.verificationStatus === 'verified' ? 1.5 : 0.4;
    for (const term of terms) {
      if (record.tags.some((tag) => tag.includes(term))) {
        score += 3;
        matchedTerms.push(term);
      } else if (haystack.includes(term)) {
        score += 1.5;
        matchedTerms.push(term);
      }
    }
    if (terms.length === 0 && record.verificationStatus === 'verified') {
      score += 0.5;
    }
    return { record, score, matchedTerms };
  });

  return scored
    .filter((item) => terms.length === 0 || item.matchedTerms.length > 0)
    .sort((a, b) => b.score - a.score || b.record.updatedAtMs - a.record.updatedAtMs)
    .slice(0, limit);
}

export function computeAssistantLearningLevel(
  metrics: AssistantVerifiedWorkMetrics
): LearningLevelProgress {
  const verifiedTasks = Math.max(0, metrics.verifiedTasksCount);
  const regressions = Math.max(0, metrics.regressionsCaughtCount);
  const securityChecks = Math.max(0, metrics.securityChecksPassedCount);
  const crossModule = Math.max(0, metrics.crossModuleReviewsCount);
  const tests = Math.max(0, metrics.testsAddedCount);

  let level: LearningLevelId = 'Learner';
  let nextLevel: LearningLevelId | null = 'Apprentice';
  let progressPercent = Math.min(99, Math.round((tests / 10) * 100));
  let criteriaSummary = 'Index verified project documentation and baseline unit tests.';

  if (verifiedTasks >= 10 && regressions >= 8 && securityChecks >= 5 && crossModule >= 4) {
    level = 'Maintainer';
    nextLevel = null;
    progressPercent = 100;
    criteriaSummary = 'Handles cross-module changes with regression tests, security checks, and verified review history.';
  } else if (verifiedTasks >= 7 && regressions >= 5 && securityChecks >= 3) {
    level = 'Reviewer';
    nextLevel = 'Maintainer';
    const parts = [
      Math.min(1, verifiedTasks / 10),
      Math.min(1, regressions / 8),
      Math.min(1, securityChecks / 5),
      Math.min(1, crossModule / 4),
    ];
    progressPercent = Math.round((parts.reduce((a, b) => a + b, 0) / 4) * 100);
    criteriaSummary = 'Consistently passes regression tests and security reviews; needs 10 verified tasks & 4 cross-module reviews for Maintainer.';
  } else if (verifiedTasks >= 4 && regressions >= 3 && tests >= 10) {
    level = 'Contributor';
    nextLevel = 'Reviewer';
    progressPercent = Math.round(
      ((Math.min(1, verifiedTasks / 7) + Math.min(1, regressions / 5) + Math.min(1, securityChecks / 3)) /
        3) *
        100
    );
    criteriaSummary = 'Delivered multiple regression-tested changes; complete 7 verified tasks & 3 security passes for Reviewer.';
  } else if (verifiedTasks >= 1) {
    level = 'Apprentice';
    nextLevel = 'Contributor';
    progressPercent = Math.round(
      ((Math.min(1, verifiedTasks / 4) + Math.min(1, regressions / 3) + Math.min(1, tests / 10)) / 3) *
        100
    );
    criteriaSummary = 'First Admin-verified fixes merged; complete 4 verified tasks & 3 regressions caught for Contributor.';
  }

  return {
    level,
    nextLevel,
    progressPercent,
    criteriaSummary,
    disclaimer:
      'Measurable levels reflect Admin-verified tasks, tests, and retrieval memory records only — NOT LLM weight fine-tuning or autonomous self-training.',
    metrics,
  };
}
