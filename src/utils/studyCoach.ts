import {
  SUBJECT_LABELS,
  type DailyStatsDoc,
  type StudentSessionLogDoc,
  type SubjectKey,
  type TestAttemptDoc,
} from '../types/exam';
import { getIstDateKey, isAttemptComplete, toLocalDateKey } from './examEngine';

export type MistakeTagId = 'concept' | 'calculation' | 'silly' | 'time' | 'vocab';

export const MISTAKE_TAGS: Array<{
  id: MistakeTagId;
  label: string;
  hint: string;
}> = [
  { id: 'concept', label: 'Concept Gap', hint: 'Revise underlying rule or theorem' },
  { id: 'calculation', label: 'Calc Error', hint: 'Slow down last step & verify units' },
  { id: 'silly', label: 'Silly Mistake', hint: 'Re-read question stem carefully (NOT / EXCEPT)' },
  { id: 'time', label: 'Time Pressure', hint: 'Practice 25-sec timed drills on this topic' },
  { id: 'vocab', label: 'Vocab / Fact', hint: 'Add to daily pocket flashcard review' },
];

export const TIER1_SAFE_BENCHMARK = 145;

export interface StudyStreakSummary {
  currentStreakDays: number;
  bestStreakDays: number;
  activeToday: boolean;
  totalActiveDays: number;
}

export interface DailyGoalSummary {
  solvedToday: number;
  goal: number;
  percent: number;
  goalMet: boolean;
}

export interface SubjectReadinessItem {
  subject: SubjectKey;
  label: string;
  attempted: number;
  correct: number;
  accuracy: number;
}

export interface AspirantCoachSummary {
  streak: StudyStreakSummary;
  dailyGoal: DailyGoalSummary;
  subjectBreakdown: SubjectReadinessItem[];
  strongestSubject: SubjectReadinessItem | null;
  focusSubject: SubjectReadinessItem | null;
  accuracyTrendDelta: number | null;
  recentFullMockAvg200: number | null;
  headline: string;
  encouragement: string;
  actionTip: string;
}

function getAttemptTimestampMs(attempt: TestAttemptDoc): number | null {
  const c = attempt.createdAt as { toMillis?: () => number; seconds?: number } | number | null | undefined;
  if (typeof c === 'number' && Number.isFinite(c)) return c;
  if (c && typeof c === 'object') {
    if (typeof c.toMillis === 'function') return c.toMillis();
    if (typeof c.seconds === 'number') return c.seconds * 1000;
  }
  return null;
}

function parseDateKeyToUtcDay(dateKey: string): number {
  const [y, m, d] = dateKey.split('-').map(Number);
  return Math.floor(Date.UTC(y, (m || 1) - 1, d || 1) / 86_400_000);
}

function addDaysToDateKey(dateKey: string, deltaDays: number): string {
  const [y, m, d] = dateKey.split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, (d || 1) + deltaDays);
  return toLocalDateKey(dt);
}

export function computeStudyStreak(
  attempts: TestAttemptDoc[],
  sessionLogs: StudentSessionLogDoc[],
  now: Date = new Date()
): StudyStreakSummary {
  const activeDayKeys = new Set<string>();

  for (const att of attempts) {
    const ms = getAttemptTimestampMs(att);
    if (ms && ms > 0) {
      activeDayKeys.add(toLocalDateKey(ms));
    }
  }

  for (const log of sessionLogs) {
    if ((log.activeDurationSec || 0) >= 120 || (log.testsCompleted || 0) > 0 || (log.questionsAttempted || 0) > 0) {
      const ms = log.lastActiveAtMs || log.loginAtMs;
      if (ms && ms > 0) {
        activeDayKeys.add(toLocalDateKey(ms));
      }
    }
  }

  if (activeDayKeys.size === 0) {
    return { currentStreakDays: 0, bestStreakDays: 0, activeToday: false, totalActiveDays: 0 };
  }

  const todayKey = toLocalDateKey(now);
  const yesterdayKey = addDaysToDateKey(todayKey, -1);
  const activeToday = activeDayKeys.has(todayKey);

  // Count current streak starting today if active today, else from yesterday if active yesterday
  let currentStreakDays = 0;
  let cursorKey = activeToday ? todayKey : activeDayKeys.has(yesterdayKey) ? yesterdayKey : '';
  while (cursorKey && activeDayKeys.has(cursorKey)) {
    currentStreakDays += 1;
    cursorKey = addDaysToDateKey(cursorKey, -1);
  }

  // Compute best streak across all active days
  const sortedUtcDays = Array.from(activeDayKeys)
    .map(parseDateKeyToUtcDay)
    .sort((a, b) => a - b);

  let bestStreakDays = 0;
  let run = 0;
  let prevDay: number | null = null;
  for (const dayNum of sortedUtcDays) {
    if (prevDay !== null && dayNum === prevDay + 1) {
      run += 1;
    } else {
      run = 1;
    }
    if (run > bestStreakDays) bestStreakDays = run;
    prevDay = dayNum;
  }

  return {
    currentStreakDays,
    bestStreakDays,
    activeToday,
    totalActiveDays: activeDayKeys.size,
  };
}

export function computeDailyQuestionGoal(
  attempts: TestAttemptDoc[],
  dailyGoal: number = 100,
  now: Date = new Date(),
  todayDailyStats?: DailyStatsDoc | null
): DailyGoalSummary {
  const safeGoal = Math.max(100, Math.min(1000, Math.round(dailyGoal || 100)));
  const todayKey = getIstDateKey(now);
  let solvedFromAttempts = 0;

  for (const att of attempts) {
    const ms = getAttemptTimestampMs(att);
    if (ms && getIstDateKey(ms) === todayKey) {
      solvedFromAttempts += Math.max(0, (att.correctCount || 0) + (att.wrongCount || 0));
    }
  }

  const fromDailyDoc =
    todayDailyStats && todayDailyStats.dateKey === todayKey
      ? Math.max(0, todayDailyStats.questionsAttempted || 0)
      : 0;
  const solvedToday = Math.max(solvedFromAttempts, fromDailyDoc);

  const percent = Math.min(100, Math.round((solvedToday / safeGoal) * 100));
  return {
    solvedToday,
    goal: safeGoal,
    percent,
    goalMet: solvedToday >= safeGoal,
  };
}

export function computeAspirantCoachSummary(params: {
  targetPost?: string;
  displayName?: string;
  attempts: TestAttemptDoc[];
  sessionLogs: StudentSessionLogDoc[];
  pendingVaultCount: number;
  dailyGoal?: number;
  todayDailyStats?: DailyStatsDoc | null;
  now?: Date;
}): AspirantCoachSummary {
  const {
    targetPost = 'SSC CGL Officer',
    displayName = 'Aspirant',
    attempts,
    sessionLogs,
    pendingVaultCount,
    dailyGoal = 100,
    todayDailyStats,
    now = new Date(),
  } = params;

  const todayKey = getIstDateKey(now);
  const streak = computeStudyStreak(attempts, sessionLogs, now);
  const dailyGoalSummary = computeDailyQuestionGoal(attempts, dailyGoal, now, todayDailyStats);

  // Subject Accuracy Snapshot resets daily (today's IST attempts + today's non-attempt dailyStats)
  const subjTotals: Record<SubjectKey, { attempted: number; correct: number }> = {
    quant: { attempted: 0, correct: 0 },
    reasoning: { attempted: 0, correct: 0 },
    english: { attempted: 0, correct: 0 },
    ga: { attempted: 0, correct: 0 },
  };

  const todayAttempts = attempts.filter((att) => {
    const ms = getAttemptTimestampMs(att);
    return ms ? getIstDateKey(ms) === todayKey : false;
  });

  for (const att of todayAttempts) {
    if (!att.sectionStats) continue;
    (['quant', 'reasoning', 'english', 'ga'] as SubjectKey[]).forEach((sub) => {
      const st = att.sectionStats?.[sub];
      if (!st) return;
      const attCount = Math.max(0, (st.correct || 0) + (st.wrong || 0));
      subjTotals[sub].attempted += attCount;
      subjTotals[sub].correct += Math.max(0, st.correct || 0);
    });
  }

  if (todayDailyStats && todayDailyStats.dateKey === todayKey && todayDailyStats.subjectStats) {
    (['quant', 'reasoning', 'english', 'ga'] as SubjectKey[]).forEach((sub) => {
      const ds = todayDailyStats.subjectStats?.[sub];
      if (!ds) return;
      subjTotals[sub].attempted = Math.max(subjTotals[sub].attempted, Math.max(0, ds.attempted || 0));
      subjTotals[sub].correct = Math.max(subjTotals[sub].correct, Math.max(0, ds.correct || 0));
    });
  }

  const subjectBreakdown: SubjectReadinessItem[] = (['quant', 'reasoning', 'english', 'ga'] as SubjectKey[])
    .map((sub) => {
      const t = subjTotals[sub];
      const acc = t.attempted > 0 ? Math.round((t.correct / t.attempted) * 1000) / 10 : 0;
      return {
        subject: sub,
        label: SUBJECT_LABELS[sub].short,
        attempted: t.attempted,
        correct: t.correct,
        accuracy: acc,
      };
    });

  const activeSubjectItems = subjectBreakdown.filter((item) => item.attempted > 0);
  const sortedByAcc = [...activeSubjectItems].sort((a, b) => a.accuracy - b.accuracy);
  const focusSubject = sortedByAcc.length > 0 ? sortedByAcc[0] : null;
  const strongestSubject =
    sortedByAcc.length > 1 ? sortedByAcc[sortedByAcc.length - 1] : sortedByAcc[0] ?? null;

  // Today's qualifying attempts for daily-resetting coach trend
  const sortedTodayAttempts = [...todayAttempts]
    .filter((a) => isAttemptComplete(a))
    .sort((a, b) => (getAttemptTimestampMs(b) ?? 0) - (getAttemptTimestampMs(a) ?? 0));

  let accuracyTrendDelta: number | null = null;
  if (sortedTodayAttempts.length >= 2) {
    const half = Math.max(1, Math.floor(sortedTodayAttempts.length / 2));
    const recentSlice = sortedTodayAttempts.slice(0, half);
    const prevSlice = sortedTodayAttempts.slice(half);
    const recentAvg = recentSlice.reduce((s, a) => s + a.accuracy, 0) / recentSlice.length;
    const prevAvg = prevSlice.reduce((s, a) => s + a.accuracy, 0) / prevSlice.length;
    accuracyTrendDelta = Math.round((recentAvg - prevAvg) * 10) / 10;
  }

  const todayFullMocks = sortedTodayAttempts
    .filter((a) => a.subjectScope === 'full' && a.maxScore > 0)
    .slice(0, 5);
  const recentFullMockAvg200 =
    todayFullMocks.length > 0
      ? Math.round(
          (todayFullMocks.reduce((s, a) => s + (a.score / a.maxScore) * 200, 0) / todayFullMocks.length) * 10
        ) / 10
      : null;

  const cleanPost = targetPost.trim() || 'SSC CGL Officer';
  const cleanName = displayName.trim() || 'Aspirant';

  let headline = `Fresh Day Ahead, ${cleanName} — target ${dailyGoalSummary.goal} Qs for ${cleanPost}`;
  let encouragement =
    'Daily metrics reset at midnight IST. Start with Today’s Daily Mock or a quick topic sprint to build momentum.';

  if (dailyGoalSummary.goalMet && streak.currentStreakDays >= 3) {
    headline = `${streak.currentStreakDays}-Day Streak & Daily ${dailyGoalSummary.goal}Q Target Smashed!`;
    encouragement = `Outstanding discipline, ${cleanName}. You hit ${dailyGoalSummary.solvedToday} questions today—exact ${cleanPost} selection-grade momentum.`;
  } else if (dailyGoalSummary.goalMet) {
    headline = `Today's ${dailyGoalSummary.goal}Q Target Complete!`;
    encouragement = `Great work solving ${dailyGoalSummary.solvedToday} questions today. Review your Revision Vault mistakes to lock in marks.`;
  } else if (dailyGoalSummary.solvedToday > 0) {
    headline = `${dailyGoalSummary.solvedToday} / ${dailyGoalSummary.goal} Questions Solved Today`;
    encouragement = `${
      dailyGoalSummary.goal - dailyGoalSummary.solvedToday
    } more questions today completes your ${dailyGoalSummary.goal}Q daily goal for ${cleanPost}.`;
  } else if (streak.currentStreakDays >= 2) {
    headline = `${streak.currentStreakDays}-Day Streak Ready for Today's Kickoff`;
    encouragement = `Solve your first set today toward the ${dailyGoalSummary.goal}Q daily target to extend your streak.`;
  }

  let actionTip = 'Start Today’s Daily Mock or a 25Q Practice Sprint to log today’s accuracy.';
  if (focusSubject && focusSubject.accuracy < 70) {
    actionTip = `Today's focus: ${focusSubject.label} is at ${focusSubject.accuracy}% (${focusSubject.correct}/${focusSubject.attempted})—run a quick drill to lift it past 75%.`;
  } else if (pendingVaultCount >= 8 && dailyGoalSummary.solvedToday > 0) {
    actionTip = `You have ${pendingVaultCount} pending questions in Revision Vault—clearing 10 today prevents repeat negative marks.`;
  } else if (recentFullMockAvg200 !== null && recentFullMockAvg200 < TIER1_SAFE_BENCHMARK) {
    const gap = Math.round((TIER1_SAFE_BENCHMARK - recentFullMockAvg200) * 10) / 10;
    actionTip = `Today's Full Mock pace is ${recentFullMockAvg200}/200 (${gap} marks from 145+ Safe Zone). Focus on accuracy >=60%.`;
  } else if (recentFullMockAvg200 !== null && recentFullMockAvg200 >= TIER1_SAFE_BENCHMARK) {
    actionTip = `Strong pace today (${recentFullMockAvg200}/200 — above 145 Safe Zone)! Push speed on Quant & Reasoning.`;
  }

  return {
    streak,
    dailyGoal: dailyGoalSummary,
    subjectBreakdown,
    strongestSubject,
    focusSubject,
    accuracyTrendDelta,
    recentFullMockAvg200,
    headline,
    encouragement,
    actionTip,
  };
}

export interface PostTestEncouragement {
  badge: string;
  tone: 'emerald' | 'blue' | 'amber';
  title: string;
  message: string;
}

export function buildPostTestEncouragement(params: {
  score: number;
  maxScore: number;
  accuracy: number;
  isComplete: boolean;
  completionPercent: number;
  priorBestScore: number | null;
  targetPost?: string;
  assessmentType?: import('../types/exam').AssessmentKind;
  negativeMarks?: number;
}): PostTestEncouragement {
  const {
    score,
    maxScore,
    accuracy,
    isComplete,
    completionPercent,
    priorBestScore,
    targetPost,
    assessmentType,
    negativeMarks,
  } = params;
  const cleanPost = (targetPost || 'SSC CGL Officer').trim();
  const scorePct = maxScore > 0 ? Math.round((score / maxScore) * 100) : 0;
  const negRate = typeof negativeMarks === 'number' && Number.isFinite(negativeMarks) && negativeMarks >= 0
    ? negativeMarks
    : 0.5;
  const isFullMock =
    !assessmentType ||
    assessmentType === 'tier1_full_mock' ||
    assessmentType === 'tier2_full_mock';
  const contextLabel =
    assessmentType === 'tier2_full_mock'
      ? `${cleanPost} Tier-II Pace`
      : isFullMock
        ? `${cleanPost} Tier-I Form`
        : 'Topic & Sectional Precision';

  if (!isComplete) {
    return {
      badge: 'Review Answers',
      tone: 'amber',
      title: `${completionPercent}% correct — score ≥60% correct answers to mark Completed`,
      message: `Review all correct answers & explanations below. Once you achieve at least 60% correct answers on a submission, this test is marked Completed with full ${cleanPost} XP credit.`,
    };
  }

  if (priorBestScore !== null && score > priorBestScore && isFullMock) {
    return {
      badge: 'New Personal Best',
      tone: 'emerald',
      title: `New High Score! You beat your previous best (${priorBestScore})`,
      message: `Strong execution with ${accuracy}% attempted accuracy. Review the wrong/skipped items once so this jump becomes your new normal.`,
    };
  }

  if (accuracy >= 85 && scorePct >= 70) {
    return {
      badge: isFullMock ? 'Selection Pace' : 'Sharp Practice',
      tone: 'emerald',
      title: `Sharp ${accuracy}% Accuracy — ${contextLabel}!`,
      message: isFullMock
        ? `Excellent balance of speed and negative-mark control. Keep pushing your Revision Vault to lock in 100% mastery.`
        : `Great accuracy (${score}/${maxScore}, ${scorePct}%) on this focused practice module. Convert any skipped or weak items in your Revision Vault.`,
    };
  }

  if (accuracy >= 70) {
    return {
      badge: 'Solid Progress',
      tone: 'blue',
      title: `Solid attempt with ${accuracy}% attempted accuracy`,
      message: `You cleared the ≥60% correct completion threshold and earned XP. Check the Weakness Analyzer below to turn 2–3 weak topics into easy marks next time.`,
    };
  }

  return {
    badge: 'Growth Mindset',
    tone: 'amber',
    title:
      negRate > 0
        ? `Attempt completed — every mistake reviewed today saves -${negRate} in the real exam`
        : `Attempt completed — review mistakes below to raise your clean score`,
    message: `Don't stress about a tough paper. Use the "Take Revision Test of Wrong Topics" button below—fixing weak areas right after a session builds real ${cleanPost} confidence.`,
  };
}

export interface FormulaCardItem {
  id: string;
  subject: SubjectKey;
  topic: string;
  title: string;
  content: string;
  examTip: string;
  example?: string;
  isAi?: boolean;
}

export function normalizeAiFormulaCards(
  rawCards: unknown,
  fallbackSubject: 'all' | SubjectKey = 'all'
): FormulaCardItem[] {
  if (!Array.isArray(rawCards)) return [];
  const validSubjects = new Set<SubjectKey>(['quant', 'reasoning', 'english', 'ga']);
  const out: FormulaCardItem[] = [];

  for (let i = 0; i < rawCards.length && out.length < 6; i += 1) {
    const row = rawCards[i] as Record<string, unknown> | null;
    if (!row || typeof row !== 'object') continue;
    const title = typeof row.title === 'string' ? row.title.trim() : '';
    const content = typeof row.content === 'string' ? row.content.trim() : '';
    if (!title || !content) continue;
    const rawSubj = String(row.subject ?? '').toLowerCase() as SubjectKey;
    const subject: SubjectKey = validSubjects.has(rawSubj)
      ? rawSubj
      : fallbackSubject !== 'all'
        ? fallbackSubject
        : 'quant';
    const topic = typeof row.topic === 'string' && row.topic.trim() ? row.topic.trim().slice(0, 60) : 'AI Lookup';
    const examTip = typeof row.examTip === 'string' ? row.examTip.trim().slice(0, 400) : '';
    const example = typeof row.example === 'string' ? row.example.trim().slice(0, 320) : '';
    out.push({
      id: `ai_${subject}_${title.toLowerCase().replace(/[^a-z0-9]+/g, '_').slice(0, 40)}_${i}`,
      subject,
      topic,
      title: title.slice(0, 120),
      content: content.slice(0, 800),
      examTip,
      ...(example ? { example } : {}),
      isAi: true,
    });
  }
  return out;
}

export interface TranslatedQuestionPayload {
  questionHi: string;
  optionsHi: [string, string, string, string];
  explanationHi?: string;
}

export function normalizeTranslationBatchResponse(
  rawTranslations: unknown,
  fallbackOptionsList: Array<[string, string, string, string]>
): Map<number, TranslatedQuestionPayload> {
  const out = new Map<number, TranslatedQuestionPayload>();
  if (!Array.isArray(rawTranslations)) return out;

  for (const row of rawTranslations) {
    if (!row || typeof row !== 'object') continue;
    const r = row as Record<string, unknown>;
    const idx = typeof r.index === 'number' && Number.isInteger(r.index) ? r.index : -1;
    if (idx < 0 || idx >= fallbackOptionsList.length) continue;
    const questionHi = typeof r.questionHi === 'string' ? r.questionHi.trim() : '';
    if (!questionHi) continue;

    const fallbackOpts = fallbackOptionsList[idx];
    const rawOpts = Array.isArray(r.optionsHi) ? r.optionsHi : [];
    const optionsHi = [0, 1, 2, 3].map((optIdx) => {
      const candidate = typeof rawOpts[optIdx] === 'string' ? rawOpts[optIdx].trim() : '';
      return candidate || fallbackOpts[optIdx];
    }) as [string, string, string, string];

    const explanationHi =
      typeof r.explanationHi === 'string' && r.explanationHi.trim()
        ? r.explanationHi.trim()
        : undefined;

    out.set(idx, {
      questionHi,
      optionsHi,
      ...(explanationHi ? { explanationHi } : {}),
    });
  }

  return out;
}

export function hasNativeHindiTranslation(q: {
  questionEn?: string;
  questionHi?: string;
  optionsHi?: [string, string, string, string];
}): boolean {
  return Boolean(
    q.questionHi &&
      q.questionHi.trim() &&
      Array.isArray(q.optionsHi) &&
      q.optionsHi.length === 4 &&
      q.optionsHi.every((opt) => typeof opt === 'string' && opt.trim().length > 0)
  );
}

export function resolveBilingualQuestionView(
  q: {
    questionEn: string;
    questionHi?: string;
    optionsEn: [string, string, string, string];
    optionsHi?: [string, string, string, string];
    explanationEn?: string;
    explanationHi?: string;
  },
  targetLang: 'en' | 'hi',
  liveTranslation?: TranslatedQuestionPayload | null
): {
  stem: string;
  options: [string, string, string, string];
  explanation?: string;
  isTranslated: boolean;
} {
  if (targetLang === 'en') {
    return {
      stem: q.questionEn,
      options: q.optionsEn,
      explanation: q.explanationEn,
      isTranslated: false,
    };
  }

  if (hasNativeHindiTranslation(q)) {
    return {
      stem: q.questionHi as string,
      options: q.optionsHi as [string, string, string, string],
      explanation: q.explanationHi || q.explanationEn,
      isTranslated: true,
    };
  }

  if (liveTranslation && liveTranslation.questionHi.trim()) {
    return {
      stem: liveTranslation.questionHi,
      options: liveTranslation.optionsHi,
      explanation: liveTranslation.explanationHi || q.explanationHi || q.explanationEn,
      isTranslated: true,
    };
  }

  return {
    stem: q.questionHi?.trim() || q.questionEn,
    options:
      Array.isArray(q.optionsHi) && q.optionsHi.length === 4 ? q.optionsHi : q.optionsEn,
    explanation: q.explanationHi || q.explanationEn,
    isTranslated: false,
  };
}

export type SrsReviewQuality = 'again' | 'hard' | 'good' | 'easy';

export interface SrsScheduleUpdate {
  intervalDays: number;
  easeFactor: number;
  repetitionCount: number;
  nextReviewAtMs: number;
  mastered: boolean;
}

const DAY_MS = 24 * 60 * 60 * 1000;

export function computeNextSrsSchedule(
  item: {
    intervalDays?: number;
    easeFactor?: number;
    repetitionCount?: number;
  },
  quality: SrsReviewQuality,
  nowMs: number = Date.now()
): SrsScheduleUpdate {
  const prevInterval = Math.max(1, item.intervalDays ?? 1);
  const prevEf = Math.min(3.0, Math.max(1.3, item.easeFactor ?? 2.5));
  const prevRep = Math.max(0, item.repetitionCount ?? 0);

  let intervalDays = 1;
  let repetitionCount = prevRep;
  let easeFactor = prevEf;
  let mastered = false;

  if (quality === 'again') {
    intervalDays = 1;
    repetitionCount = 0;
    easeFactor = Math.max(1.3, Math.round((prevEf - 0.2) * 100) / 100);
  } else if (quality === 'hard') {
    intervalDays = prevRep === 0 ? 1 : Math.max(2, Math.round(prevInterval * 1.2));
    repetitionCount = prevRep + 1;
    easeFactor = Math.max(1.3, Math.round((prevEf - 0.14) * 100) / 100);
  } else if (quality === 'good') {
    if (prevRep === 0) intervalDays = 1;
    else if (prevRep === 1) intervalDays = 6;
    else intervalDays = Math.max(6, Math.round(prevInterval * prevEf));
    repetitionCount = prevRep + 1;
  } else {
    // 'easy'
    intervalDays = prevRep === 0 ? 4 : Math.max(7, Math.round(prevInterval * prevEf * 1.3));
    repetitionCount = prevRep + 1;
    easeFactor = Math.min(3.0, Math.round((prevEf + 0.15) * 100) / 100);
    mastered = repetitionCount >= 2;
  }

  return {
    intervalDays,
    easeFactor,
    repetitionCount,
    nextReviewAtMs: nowMs + intervalDays * DAY_MS,
    mastered,
  };
}

export function isRevisionDueNow(
  item: { mastered: boolean; nextReviewAtMs?: number },
  nowMs: number = Date.now()
): boolean {
  if (item.mastered) return false;
  if (!item.nextReviewAtMs || !Number.isFinite(item.nextReviewAtMs)) return true;
  return item.nextReviewAtMs <= nowMs;
}

export interface AdaptivePlanStep {
  id: string;
  title: string;
  reason: string;
  targetMinutes: number;
  actionType: 'revision_vault' | 'focus_drill' | 'study_syllabus' | 'dest_practice';
  actionLabel: string;
  focusSubject?: SubjectKey;
}

export function buildAdaptiveDailyStudyPlan(params: {
  coach: AspirantCoachSummary;
  dueRevisionCount: number;
  weeklyStudyMinutes: number;
  pendingVaultTotal: number;
  mistakeTagCounts?: Partial<Record<MistakeTagId, number>>;
}): AdaptivePlanStep[] {
  const steps: AdaptivePlanStep[] = [];

  if (params.dueRevisionCount > 0) {
    steps.push({
      id: 'srs_due_queue',
      title: `Clear ${Math.min(15, params.dueRevisionCount)} Due Revision Vault Cards`,
      reason: `${params.dueRevisionCount} item(s) are due under spaced repetition today (${params.pendingVaultTotal} total pending).`,
      targetMinutes: Math.min(25, Math.max(10, params.dueRevisionCount * 2)),
      actionType: 'revision_vault',
      actionLabel: 'Open Due Queue',
    });
  }

  if (params.coach.focusSubject) {
    const sub = params.coach.focusSubject;
    const dropAlert =
      params.coach.accuracyTrendDelta !== null && params.coach.accuracyTrendDelta <= -4
        ? ` Recent accuracy dipped by ${Math.abs(params.coach.accuracyTrendDelta)}%.`
        : '';
    steps.push({
      id: `weak_sub_${sub.subject}`,
      title: `Timed Focus Sprint: ${sub.label}`,
      reason:
        sub.attempted > 0
          ? `${sub.label} currently stands at ${sub.accuracy}% accuracy.${dropAlert}`
          : `No recent attempts in ${sub.label} — build baseline speed & accuracy.`,
      targetMinutes: 20,
      actionType: 'focus_drill',
      actionLabel: `Launch ${sub.label} Sprint`,
      focusSubject: sub.subject,
    });
  }

  if (params.mistakeTagCounts) {
    const topTag = (Object.entries(params.mistakeTagCounts) as Array<[MistakeTagId, number]>)
      .filter(([, cnt]) => cnt > 0)
      .sort((a, b) => b[1] - a[1])[0];
    if (topTag) {
      const tagMeta = MISTAKE_TAGS.find((t) => t.id === topTag[0]);
      if (tagMeta) {
        steps.push({
          id: `mistake_pattern_${topTag[0]}`,
          title: `Fix Top Error Pattern: ${tagMeta.label} (${topTag[1]})`,
          reason: `${tagMeta.hint}. Addressing your #1 mistake cause saves direct negative marks.`,
          targetMinutes: 15,
          actionType: topTag[0] === 'concept' || topTag[0] === 'vocab' ? 'study_syllabus' : 'revision_vault',
          actionLabel: topTag[0] === 'concept' || topTag[0] === 'vocab' ? 'Study Notes' : 'Review Mistakes',
        });
      }
    }
  }

  if (steps.length < 3 || params.weeklyStudyMinutes < 180) {
    steps.push({
      id: 'consistency_syllabus',
      title: 'Study 1 Unread Syllabus Micro-Topic + 15m DEST Typing',
      reason:
        params.weeklyStudyMinutes < 180
          ? `Weekly logged study is ${params.weeklyStudyMinutes}m — adding 1 focused chapter + qualifying typing stabilizes weekly cadence.`
          : 'Maintain strong Tier-II readiness across Computer Knowledge & 2,000-keystroke DEST.',
      targetMinutes: 25,
      actionType: 'study_syllabus',
      actionLabel: 'Open Study Workspace',
    });
  }

  return steps.slice(0, 4);
}


