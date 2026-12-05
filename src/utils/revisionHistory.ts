import {
  SUBJECT_LABELS,
  type AssessmentKind,
  type MockTestDoc,
  type QuestionDoc,
  type SubjectKey,
  type TestAttemptDoc,
} from '../types/exam';
import {
  getAssessmentKindLabel,
  resolveAssessmentKind,
} from './cutoffEvaluator';
import {
  extractAttemptDateMs,
  formatDateTimeShort,
  getAttemptCompletionPercent,
  isAttemptComplete,
} from './examEngine';

export type TestHistoryCategory = 'full' | 'custom_topic' | 'sectional';
export type TestHistoryCategoryFilter = 'all' | TestHistoryCategory;
export type TestHistoryAssessmentFilter = 'all' | AssessmentKind;

export interface TestHistoryEntry {
  attempt: TestAttemptDoc;
  testId: string;
  testTitle: string;
  topicLabel: string;
  category: TestHistoryCategory;
  assessmentKind: AssessmentKind;
  assessmentLabel: string;
  dateMs: number;
  dateLabel: string;
  score: number;
  maxScore: number;
  scorePercent: number;
  isBestForTest: boolean;
  accuracy: number;
  correctCount: number;
  wrongCount: number;
  skippedCount: number;
  totalQuestions: number;
  completionPercent: number;
  isComplete: boolean;
  totalTimeSec: number;
  questionIds: string[];
}

export function mapAssessmentKindToHistoryCategory(
  kind: AssessmentKind
): TestHistoryCategory {
  if (kind === 'tier1_full_mock' || kind === 'tier2_full_mock') {
    return 'full';
  }
  if (
    kind === 'smart_topic' ||
    kind === 'adaptive_drill' ||
    kind === 'focus_booster' ||
    kind === 'revision_test' ||
    kind === 'custom_practice'
  ) {
    return 'custom_topic';
  }
  return 'sectional';
}

export function computeNormalizedScorePercent(score: number, maxScore: number): number {
  if (!Number.isFinite(score) || !Number.isFinite(maxScore) || maxScore <= 0) {
    return 0;
  }
  return Math.round((score / maxScore) * 1000) / 10;
}

export function classifyAttemptAssessmentKind(
  attempt: Pick<
    TestAttemptDoc,
    | 'testId'
    | 'testTitle'
    | 'subjectScope'
    | 'topicTag'
    | 'assessmentType'
    | 'examTier'
    | 'maxScore'
    | 'correctCount'
    | 'wrongCount'
    | 'skippedCount'
  >,
  matchedTest?: Pick<
    MockTestDoc,
    'topicTag' | 'subjectScope' | 'assessmentType' | 'examTier' | 'examMode' | 'questionCount' | 'title'
  >,
  minFullMockQuestions: number = 90
): AssessmentKind {
  const attemptQuestionCount =
    Math.max(0, attempt.correctCount || 0) +
    Math.max(0, attempt.wrongCount || 0) +
    Math.max(0, attempt.skippedCount || 0);

  return resolveAssessmentKind(
    {
      assessmentType: attempt.assessmentType ?? matchedTest?.assessmentType,
      examTier: attempt.examTier ?? matchedTest?.examTier,
      subjectScope: attempt.subjectScope || matchedTest?.subjectScope,
      topicTag: attempt.topicTag ?? matchedTest?.topicTag,
      questionCount: attemptQuestionCount > 0 ? attemptQuestionCount : matchedTest?.questionCount,
      maxScore: attempt.maxScore,
      testId: attempt.testId,
      testTitle: matchedTest?.title || attempt.testTitle,
      examMode: matchedTest?.examMode,
    },
    minFullMockQuestions
  );
}

export function classifyAttemptCategory(
  attempt: Pick<
    TestAttemptDoc,
    | 'testId'
    | 'testTitle'
    | 'subjectScope'
    | 'topicTag'
    | 'assessmentType'
    | 'examTier'
    | 'maxScore'
    | 'correctCount'
    | 'wrongCount'
    | 'skippedCount'
  >,
  matchedTest?: Pick<
    MockTestDoc,
    'topicTag' | 'subjectScope' | 'assessmentType' | 'examTier' | 'examMode' | 'questionCount' | 'title'
  >
): TestHistoryCategory {
  const kind = classifyAttemptAssessmentKind(attempt, matchedTest);
  return mapAssessmentKindToHistoryCategory(kind);
}

export function deriveTopicLabelFromAttempt(
  attempt: Pick<TestAttemptDoc, 'testId' | 'testTitle' | 'subjectScope' | 'topicTag'>,
  matchedTest?: Pick<MockTestDoc, 'topicTag' | 'subjectScope'>
): string {
  const explicitTag = (attempt.topicTag || matchedTest?.topicTag || '').trim();
  if (explicitTag) return explicitTag;

  const smartMatch = attempt.testTitle.match(/^(.+?)\s+Smart Test\b/i);
  if (smartMatch && smartMatch[1].trim()) {
    return smartMatch[1].trim();
  }

  if (attempt.subjectScope === 'full') {
    if (/tier-ii\s+paper-i|tier\s*2/i.test(attempt.testTitle)) return 'Tier-II Full Mock';
    if (/tier-i\s+full\s+mock/i.test(attempt.testTitle)) return 'Tier-I Full Mock';
    if (/daily\s+live\s+mock/i.test(attempt.testTitle)) return 'Daily Live Mock';
    return 'Full Syllabus (4 Sections)';
  }

  const subMeta = SUBJECT_LABELS[attempt.subjectScope as SubjectKey];
  if (subMeta) return subMeta.short;
  return attempt.subjectScope || 'Mixed';
}

export function buildTestHistoryEntries(
  attempts: TestAttemptDoc[],
  tests: MockTestDoc[],
  minFullMockQuestions: number = 90
): TestHistoryEntry[] {
  const testById = new Map(tests.map((t) => [t.id, t]));

  const rawEntries: TestHistoryEntry[] = attempts
    .map((attempt) => {
      const matchedTest = testById.get(attempt.testId);
      const dateMs = extractAttemptDateMs(attempt) ?? 0;
      const totalQuestions = Math.max(
        0,
        attempt.correctCount + attempt.wrongCount + attempt.skippedCount
      );
      const assessmentKind = classifyAttemptAssessmentKind(
        attempt,
        matchedTest,
        minFullMockQuestions
      );
      const assessmentLabel = getAssessmentKindLabel(assessmentKind);
      const scorePercent = computeNormalizedScorePercent(attempt.score, attempt.maxScore);
      return {
        attempt,
        testId: attempt.testId,
        testTitle: matchedTest?.title || attempt.testTitle,
        topicLabel: deriveTopicLabelFromAttempt(attempt, matchedTest),
        category: mapAssessmentKindToHistoryCategory(assessmentKind),
        assessmentKind,
        assessmentLabel,
        dateMs,
        dateLabel: dateMs > 0 ? formatDateTimeShort(dateMs) : 'Just now',
        score: attempt.score,
        maxScore: attempt.maxScore,
        scorePercent,
        isBestForTest: false,
        accuracy: attempt.accuracy,
        correctCount: attempt.correctCount,
        wrongCount: attempt.wrongCount,
        skippedCount: attempt.skippedCount,
        totalQuestions,
        completionPercent: getAttemptCompletionPercent(attempt),
        isComplete: isAttemptComplete(attempt),
        totalTimeSec: attempt.totalTimeSec,
        questionIds: matchedTest?.questionIds ?? [],
      };
    })
    .sort((a, b) => b.dateMs - a.dateMs);

  // Identify normalized best completed attempt per testId
  const bestByTestId = new Map<string, TestHistoryEntry>();
  for (const entry of rawEntries) {
    if (!entry.isComplete) continue;
    const prev = bestByTestId.get(entry.testId);
    if (
      !prev ||
      entry.scorePercent > prev.scorePercent ||
      (entry.scorePercent === prev.scorePercent && entry.accuracy > prev.accuracy) ||
      (entry.scorePercent === prev.scorePercent &&
        entry.accuracy === prev.accuracy &&
        entry.dateMs > prev.dateMs)
    ) {
      bestByTestId.set(entry.testId, entry);
    }
  }
  const bestAttemptIds = new Set(Array.from(bestByTestId.values()).map((e) => e.attempt.id));
  for (const entry of rawEntries) {
    entry.isBestForTest = bestAttemptIds.has(entry.attempt.id);
  }

  return rawEntries;
}

export function filterTestHistoryEntries(
  entries: TestHistoryEntry[],
  options?: {
    category?: TestHistoryCategoryFilter;
    assessmentKind?: TestHistoryAssessmentFilter;
    searchQuery?: string;
  }
): TestHistoryEntry[] {
  const category = options?.category ?? 'all';
  const assessmentKind = options?.assessmentKind ?? 'all';
  const needle = (options?.searchQuery ?? '').trim().toLowerCase();

  return entries.filter((entry) => {
    if (category !== 'all' && entry.category !== category) return false;
    if (assessmentKind !== 'all' && entry.assessmentKind !== assessmentKind) return false;
    if (!needle) return true;
    return (
      entry.testTitle.toLowerCase().includes(needle) ||
      entry.topicLabel.toLowerCase().includes(needle) ||
      entry.assessmentLabel.toLowerCase().includes(needle) ||
      entry.dateLabel.toLowerCase().includes(needle)
    );
  });
}

export interface AssessmentKindHistorySummary {
  kind: AssessmentKind;
  label: string;
  attemptCount: number;
  completedCount: number;
  avgScorePercent: number;
  weightedAccuracy: number;
}

export function summarizeHistoryByAssessmentKind(
  entries: TestHistoryEntry[]
): AssessmentKindHistorySummary[] {
  const buckets = new Map<AssessmentKind, TestHistoryEntry[]>();
  for (const e of entries) {
    const list = buckets.get(e.assessmentKind) ?? [];
    list.push(e);
    buckets.set(e.assessmentKind, list);
  }

  const summaries: AssessmentKindHistorySummary[] = [];
  for (const [kind, list] of buckets.entries()) {
    const completed = list.filter((e) => e.isComplete);
    const avgScorePercent =
      list.length > 0
        ? Math.round((list.reduce((s, e) => s + e.scorePercent, 0) / list.length) * 10) / 10
        : 0;
    const totalCorrect = list.reduce((s, e) => s + Math.max(0, e.correctCount), 0);
    const totalAttempted = list.reduce(
      (s, e) => s + Math.max(0, e.correctCount + e.wrongCount),
      0
    );
    const weightedAccuracy =
      totalAttempted > 0 ? Math.round((totalCorrect / totalAttempted) * 1000) / 10 : 0;

    summaries.push({
      kind,
      label: getAssessmentKindLabel(kind),
      attemptCount: list.length,
      completedCount: completed.length,
      avgScorePercent,
      weightedAccuracy,
    });
  }

  return summaries.sort((a, b) => b.attemptCount - a.attemptCount);
}

export type ReviewQuestionStatus = 'correct' | 'wrong' | 'unanswered';
export type ReviewFilterMode = 'all' | ReviewQuestionStatus;

export interface ReviewModeQuestionRow {
  question: QuestionDoc;
  questionNumber: number;
  selectedIndex: number;
  correctIndex: 0 | 1 | 2 | 3;
  status: ReviewQuestionStatus;
  timeSpentSec: number;
  markedForReview: boolean;
}

export function buildReviewModeRows(
  questions: QuestionDoc[],
  responsesByQuestionId: Record<
    string,
    { selectedIndex: number; timeSpentSec?: number; markedForReview?: boolean } | undefined
  >
): ReviewModeQuestionRow[] {
  return questions.map((question, idx) => {
    const resp = responsesByQuestionId[question.id];
    const rawSel = resp ? resp.selectedIndex : -1;
    const selectedIndex = Number.isInteger(rawSel) && rawSel >= 0 && rawSel <= 3 ? rawSel : -1;
    const status: ReviewQuestionStatus =
      selectedIndex === -1
        ? 'unanswered'
        : selectedIndex === question.correctIndex
          ? 'correct'
          : 'wrong';

    return {
      question,
      questionNumber: idx + 1,
      selectedIndex,
      correctIndex: question.correctIndex,
      status,
      timeSpentSec: Math.max(0, Math.round(resp?.timeSpentSec ?? 0)),
      markedForReview: Boolean(resp?.markedForReview),
    };
  });
}

export function filterReviewModeRows(
  rows: ReviewModeQuestionRow[],
  filter: ReviewFilterMode
): ReviewModeQuestionRow[] {
  if (filter === 'all') return rows;
  return rows.filter((r) => r.status === filter);
}

export function summarizeReviewCounts(rows: ReviewModeQuestionRow[]): {
  all: number;
  correct: number;
  wrong: number;
  unanswered: number;
} {
  let correct = 0;
  let wrong = 0;
  let unanswered = 0;
  for (const r of rows) {
    if (r.status === 'correct') correct += 1;
    else if (r.status === 'wrong') wrong += 1;
    else unanswered += 1;
  }
  return {
    all: rows.length,
    correct,
    wrong,
    unanswered,
  };
}
