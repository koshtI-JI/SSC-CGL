import type {
  AssessmentKind,
  CutoffBenchmarkConfig,
  SscCategoryKey,
} from '../types/exam';
import { computeTargetCutoffBenchmark, resolveDreamPost } from './dreamPostCatalog';

export interface AssessmentClassificationInput {
  assessmentType?: AssessmentKind;
  examTier?: 'tier1' | 'tier2';
  subjectScope?: string;
  topicTag?: string;
  questionCount?: number;
  maxScore?: number;
  testId?: string;
  testTitle?: string;
  examMode?: 'standard' | 'tier1_sectional';
}

const VALID_ASSESSMENT_KINDS: AssessmentKind[] = [
  'tier1_full_mock',
  'tier2_full_mock',
  'sectional',
  'smart_topic',
  'topic_drill',
  'adaptive_drill',
  'focus_booster',
  'revision_test',
  'custom_practice',
  'dest',
  'computer_knowledge',
  'other',
];

export const ASSESSMENT_KIND_LABELS: Record<AssessmentKind, string> = {
  tier1_full_mock: 'Full Tier-I Mock',
  tier2_full_mock: 'Full Tier-II Mock',
  sectional: 'Sectional Test',
  smart_topic: 'Smart Topic Test',
  topic_drill: 'Topic Drill',
  adaptive_drill: 'Adaptive Drill',
  focus_booster: 'Focus Booster',
  revision_test: 'Revision Test',
  custom_practice: 'Custom Practice',
  dest: 'DEST Typing',
  computer_knowledge: 'Computer Knowledge',
  other: 'Practice Test',
};

export function isValidAssessmentKind(raw: unknown): raw is AssessmentKind {
  return typeof raw === 'string' && VALID_ASSESSMENT_KINDS.includes(raw as AssessmentKind);
}

export function getAssessmentKindLabel(kind: AssessmentKind): string {
  return ASSESSMENT_KIND_LABELS[kind] ?? 'Practice Test';
}

export function isFullExamAssessmentKind(kind: AssessmentKind): boolean {
  return kind === 'tier1_full_mock' || kind === 'tier2_full_mock';
}

/**
 * Resolves the canonical AssessmentKind from explicit persisted metadata first,
 * falling back conservatively ONLY for legacy docs that lack `assessmentType`.
 */
export function resolveAssessmentKind(
  input: AssessmentClassificationInput,
  minFullMockQuestions: number = 90
): AssessmentKind {
  if (isValidAssessmentKind(input.assessmentType)) {
    return input.assessmentType;
  }

  const id = (input.testId || '').trim().toLowerCase();
  const title = (input.testTitle || '').trim().toLowerCase();
  const scope = (input.subjectScope || '').trim().toLowerCase();
  const hasTopicTag = Boolean((input.topicTag || '').trim());
  const qCount = typeof input.questionCount === 'number' && Number.isFinite(input.questionCount)
    ? input.questionCount
    : 0;
  const maxScore = typeof input.maxScore === 'number' && Number.isFinite(input.maxScore)
    ? input.maxScore
    : 0;

  // Specialized skill / module prefixes first
  if (id.startsWith('dest_') || title.includes('dest ') || title.includes('typing test')) {
    return 'dest';
  }
  if (
    id.startsWith('ck_') ||
    id.startsWith('computer_') ||
    title.includes('computer knowledge') ||
    title.includes('computer proficiency')
  ) {
    return 'computer_knowledge';
  }
  if (id.startsWith('rev_') || id.startsWith('vault_') || title.includes('revision test') || title.includes('wrong-topics')) {
    return 'revision_test';
  }
  if (id.startsWith('adaptive_') || title.includes('adaptive drill') || title.includes('adaptive mini')) {
    return 'adaptive_drill';
  }
  if (id.startsWith('booster_') || id.startsWith('focus_') || title.includes('focus booster')) {
    return 'focus_booster';
  }
  if (hasTopicTag || id.startsWith('topic_') || id.startsWith('prac_topic_') || title.includes('smart topic') || /\bsmart test\b/.test(title)) {
    return 'smart_topic';
  }
  if (id.startsWith('custom_') || title.includes('custom mock') || title.includes('custom practice')) {
    return 'custom_practice';
  }
  if (scope === 'quant' || scope === 'reasoning' || scope === 'english' || scope === 'ga' || id.startsWith('sec_') || id.startsWith('sectional_')) {
    return 'sectional';
  }

  if (scope === 'full') {
    const looksTier2 =
      input.examTier === 'tier2' ||
      title.includes('tier-ii') ||
      title.includes('tier ii') ||
      title.includes('tier 2') ||
      id.includes('tier2') ||
      maxScore >= 250;

    if (looksTier2 && (qCount === 0 || qCount >= Math.min(minFullMockQuestions, 60))) {
      return 'tier2_full_mock';
    }
    if (
      input.examMode === 'tier1_sectional' ||
      qCount >= minFullMockQuestions ||
      (qCount === 0 && maxScore >= 180)
    ) {
      return 'tier1_full_mock';
    }
    return 'custom_practice';
  }

  return 'other';
}

export type BenchmarkEvaluationMode =
  | 'official_benchmark'
  | 'practice_benchmark'
  | 'assessment_progress'
  | 'no_benchmark';

export interface BenchmarkEvaluationResult {
  assessmentKind: AssessmentKind;
  assessmentLabel: string;
  mode: BenchmarkEvaluationMode;
  isOfficialCutoffMatch: boolean;
  isAboveBenchmark: boolean | null;
  score: number;
  maxScore: number;
  scorePercent: number;
  cutoffMarks: number | null;
  cutoffMaxScore: number | null;
  deltaMarks: number | null;
  matchedBenchmark: CutoffBenchmarkConfig | null;
  benchmarkTitle: string;
  statusBadge: string;
  tone: 'emerald' | 'blue' | 'amber';
  detailMessage: string;
  disclaimer: string;
}

export function evaluateAttemptBenchmark(params: {
  score: number;
  maxScore: number;
  accuracy: number;
  isComplete: boolean;
  assessmentType?: AssessmentKind;
  examTier?: 'tier1' | 'tier2';
  subjectScope?: string;
  topicTag?: string;
  questionCount?: number;
  testId?: string;
  testTitle?: string;
  examMode?: 'standard' | 'tier1_sectional';
  targetPost?: string;
  examCycle?: string;
  category?: SscCategoryKey;
  benchmarks?: CutoffBenchmarkConfig[];
  minFullMockQuestions?: number;
  allowDreamPostFallback?: boolean;
}): BenchmarkEvaluationResult {
  const safeScore = Number.isFinite(params.score) ? Math.round(params.score * 100) / 100 : 0;
  const safeMax = Number.isFinite(params.maxScore) && params.maxScore > 0
    ? Math.round(params.maxScore * 100) / 100
    : 0;
  const scorePercent = safeMax > 0 ? Math.max(0, Math.round((safeScore / safeMax) * 1000) / 10) : 0;
  const minFullQ = params.minFullMockQuestions ?? 90;

  const assessmentKind = resolveAssessmentKind(
    {
      assessmentType: params.assessmentType,
      examTier: params.examTier,
      subjectScope: params.subjectScope,
      topicTag: params.topicTag,
      questionCount: params.questionCount,
      maxScore: safeMax,
      testId: params.testId,
      testTitle: params.testTitle,
      examMode: params.examMode,
    },
    minFullQ
  );
  const assessmentLabel = getAssessmentKindLabel(assessmentKind);

  // Never compare sectional, topic, drill, booster, revision, custom, or skill modules against an official full-exam cutoff
  if (!isFullExamAssessmentKind(assessmentKind)) {
    const cleanTopic = (params.topicTag || '').trim();
    const isTopicFocused =
      assessmentKind === 'smart_topic' ||
      assessmentKind === 'adaptive_drill' ||
      assessmentKind === 'focus_booster' ||
      assessmentKind === 'revision_test';

    const benchmarkTitle = isTopicFocused
      ? cleanTopic
        ? `Topic Performance · ${cleanTopic}`
        : `${assessmentLabel} Performance`
      : assessmentKind === 'sectional'
        ? `Sectional Progress${cleanTopic ? ` · ${cleanTopic}` : ''}`
        : `${assessmentLabel} Progress`;

    const tone: 'emerald' | 'blue' | 'amber' =
      !params.isComplete
        ? 'amber'
        : params.accuracy >= 80 && scorePercent >= 70
          ? 'emerald'
          : params.accuracy >= 60
            ? 'blue'
            : 'amber';

    const statusBadge = !params.isComplete
      ? `${assessmentLabel} · Incomplete`
      : params.accuracy >= 80
        ? `Strong ${isTopicFocused ? 'Topic' : 'Sectional'} Precision (${params.accuracy}%)`
        : params.accuracy >= 60
          ? `Steady Progress (${params.accuracy}%)`
          : `Focus Area (${params.accuracy}%)`;

    const detailMessage = !params.isComplete
      ? `You scored ${safeScore} / ${safeMax} (${scorePercent}%) on this ${assessmentLabel.toLowerCase()}. Score at least 60% correct answers to mark Completed and record full XP.`
      : `You scored ${safeScore} / ${safeMax} (${scorePercent}%) with ${params.accuracy}% attempted accuracy in this ${assessmentLabel.toLowerCase()}.`;

    return {
      assessmentKind,
      assessmentLabel,
      mode: 'assessment_progress',
      isOfficialCutoffMatch: false,
      isAboveBenchmark: null,
      score: safeScore,
      maxScore: safeMax,
      scorePercent,
      cutoffMarks: null,
      cutoffMaxScore: null,
      deltaMarks: null,
      matchedBenchmark: null,
      benchmarkTitle,
      statusBadge,
      tone,
      detailMessage,
      disclaimer:
        'Official SSC CGL cutoffs apply only to full-length Tier-I / Tier-II exams — never to sectional, topic, drill, or custom practice tests.',
    };
  }

  // Full Tier-I or Tier-II mock evaluation
  const expectedTier: 'tier1' | 'tier2' =
    assessmentKind === 'tier2_full_mock' ? 'tier2' : 'tier1';
  const expectedTierLabel = expectedTier === 'tier2' ? 'Tier-II' : 'Tier-I';
  const targetCategory: SscCategoryKey = params.category ?? 'UR';
  const cycleNorm = (params.examCycle || '').trim().toLowerCase();
  const pool = Array.isArray(params.benchmarks) ? params.benchmarks : [];

  const matchesRecord = (b: CutoffBenchmarkConfig): boolean => {
    if (b.tier !== expectedTier) return false;
    if (b.category !== targetCategory) return false;
    if (cycleNorm && b.examCycle.trim().toLowerCase() !== cycleNorm) return false;
    if (safeMax <= 0 || Math.abs(b.maxScore - safeMax) > 1) return false;
    return true;
  };

  // 1. Official configured verified cutoff match (strict tier + category + year + maxScore + verifiedAt)
  const officialMatch = pool.find(
    (b) => b.isOfficial === true && Boolean(b.verifiedAt.trim()) && matchesRecord(b)
  );
  if (officialMatch) {
    const deltaMarks = Math.round((safeScore - officialMatch.cutoffMarks) * 100) / 100;
    const isAbove = safeScore >= officialMatch.cutoffMarks;
    return {
      assessmentKind,
      assessmentLabel,
      mode: 'official_benchmark',
      isOfficialCutoffMatch: true,
      isAboveBenchmark: isAbove,
      score: safeScore,
      maxScore: safeMax,
      scorePercent,
      cutoffMarks: officialMatch.cutoffMarks,
      cutoffMaxScore: officialMatch.maxScore,
      deltaMarks,
      matchedBenchmark: officialMatch,
      benchmarkTitle: `${officialMatch.examCycle} · ${expectedTierLabel} (${officialMatch.category}) Benchmark`,
      statusBadge: isAbove
        ? `Above Configured Official Benchmark (+${deltaMarks})`
        : `Below Configured Official Benchmark (${deltaMarks})`,
      tone: isAbove ? 'emerald' : 'amber',
      detailMessage: `Practice score (${safeScore}/${safeMax}) is ${isAbove ? 'above' : 'below'} the configured official cutoff benchmark (${officialMatch.cutoffMarks}/${officialMatch.maxScore} for ${officialMatch.examCycle} ${expectedTierLabel} ${officialMatch.category} · ${officialMatch.postGroup}).`,
      disclaimer: `Source: ${officialMatch.sourceLabel} (Verified ${officialMatch.verifiedAt}). Practice mock comparisons do not certify official SSC selection.`,
    };
  }

  // 2. Configured non-official practice benchmark match
  const practiceMatch = pool.find((b) => !b.isOfficial && matchesRecord(b));
  if (practiceMatch) {
    const deltaMarks = Math.round((safeScore - practiceMatch.cutoffMarks) * 100) / 100;
    const isAbove = safeScore >= practiceMatch.cutoffMarks;
    return {
      assessmentKind,
      assessmentLabel,
      mode: 'practice_benchmark',
      isOfficialCutoffMatch: false,
      isAboveBenchmark: isAbove,
      score: safeScore,
      maxScore: safeMax,
      scorePercent,
      cutoffMarks: practiceMatch.cutoffMarks,
      cutoffMaxScore: practiceMatch.maxScore,
      deltaMarks,
      matchedBenchmark: practiceMatch,
      benchmarkTitle: `Practice Benchmark · ${practiceMatch.examCycle} ${expectedTierLabel} (${practiceMatch.category})`,
      statusBadge: isAbove
        ? `Above Practice Benchmark (+${deltaMarks})`
        : `Below Practice Benchmark (${deltaMarks})`,
      tone: isAbove ? 'emerald' : 'blue',
      detailMessage: `Your ${assessmentLabel.toLowerCase()} score (${safeScore}/${safeMax}) is compared against the configured practice benchmark (${practiceMatch.cutoffMarks}/${practiceMatch.maxScore}).`,
      disclaimer:
        'Practice benchmark only — not an official SSC cutoff claim.',
    };
  }

  // 3. Optional Dream Post scaled practice fallback (strictly Tier-I practice target, never labeled official)
  if (params.allowDreamPostFallback !== false && safeMax > 0 && expectedTier === 'tier1' && (params.targetPost || '').trim()) {
    const dream = resolveDreamPost(params.targetPost);
    const scaled = computeTargetCutoffBenchmark(params.targetPost, safeScore, safeMax);
    const deltaMarks = Math.round((safeScore - scaled.scaledCutoff) * 100) / 100;
    return {
      assessmentKind,
      assessmentLabel,
      mode: 'practice_benchmark',
      isOfficialCutoffMatch: false,
      isAboveBenchmark: scaled.isAboveCutoff,
      score: safeScore,
      maxScore: safeMax,
      scorePercent,
      cutoffMarks: scaled.scaledCutoff,
      cutoffMaxScore: safeMax,
      deltaMarks,
      matchedBenchmark: null,
      benchmarkTitle: `Practice Target · ${dream.label}`,
      statusBadge: scaled.isAboveCutoff
        ? `Above Practice Target (+${deltaMarks})`
        : `Practice Target Gap (${deltaMarks})`,
      tone: scaled.isAboveCutoff ? 'emerald' : 'blue',
      detailMessage: `Score ${safeScore}/${safeMax} (${scorePercent}%) compared against your scaled practice target (${scaled.scaledCutoff}/${safeMax}) for ${dream.label}.`,
      disclaimer:
        'Practice target estimate only — configure a verified official cutoff record in Admin Settings for cycle/category comparisons.',
    };
  }

  // 4. Neutral fallback when no matching benchmark exists
  return {
    assessmentKind,
    assessmentLabel,
    mode: 'no_benchmark',
    isOfficialCutoffMatch: false,
    isAboveBenchmark: null,
    score: safeScore,
    maxScore: safeMax,
    scorePercent,
    cutoffMarks: null,
    cutoffMaxScore: null,
    deltaMarks: null,
    matchedBenchmark: null,
    benchmarkTitle: `${assessmentLabel} Summary`,
    statusBadge: `${scorePercent}% Score · ${params.accuracy}% Accuracy`,
    tone: scorePercent >= 70 ? 'emerald' : 'blue',
    detailMessage: `You scored ${safeScore} / ${safeMax} (${scorePercent}%) with ${params.accuracy}% attempted accuracy. No official cutoff benchmark is configured for ${expectedTierLabel} ${targetCategory} at ${safeMax} marks.`,
    disclaimer:
      'No matching verified cutoff configured — showing neutral score summary without pass/fail judgment.',
  };
}
