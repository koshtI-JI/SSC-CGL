import {
  SUBJECT_LABELS,
  type QuestionDoc,
  type RevisionItemDoc,
  type SubjectKey,
  type TestAttemptDoc,
} from '../types/exam';
import { resolveDreamPost } from './dreamPostCatalog';
import type { AspirantCoachSummary } from './studyCoach';

export const TIER1_SECTION_TARGET_MINUTES: Record<SubjectKey, number> = {
  reasoning: 16,
  ga: 8,
  quant: 18,
  english: 14,
};

export interface SubjectGainAllocation {
  subject: SubjectKey;
  label: string;
  currentEstOutOf50: number;
  recommendedGainMarks: number;
  accuracyPct: number;
  attemptedCount: number;
}

export interface SectionalTimePaceItem {
  subject: SubjectKey;
  label: string;
  targetMinutes25Q: number;
  actualMinutes25Q: number | null;
  status: 'on_pace' | 'over_budget' | 'no_data';
}

export interface DreamPostGapReport {
  postLabel: string;
  ministry: string;
  cutoff200: number;
  currentScore200: number | null;
  gapMarks: number | null;
  isClearing: boolean;
  subjectGains: SubjectGainAllocation[];
  sectionalPace: SectionalTimePaceItem[];
}

export interface WeaknessCureTarget {
  id: string;
  subject: SubjectKey;
  topic: string;
  isExactTopic: boolean;
  missCount: number;
  estMarksLost: number;
  diagnosis: 'Concept / Fact Gap' | 'Negative-Mark Leakage' | 'Accuracy & Speed';
  cureTip: string;
}

const CURE_TIPS_BY_SUBJECT: Record<SubjectKey, string> = {
  quant: 'Solve via ratio/fraction/unit-digit checks first; avoid full algebraic expansion under 45s.',
  reasoning: 'Verify opposite-letter sum (27 rule) and difference-of-differences before skipping >50s traps.',
  english: 'Eliminate wrong tone/tense options first; revise 10 confused rules & fixed prepositions.',
  ga: 'Lock high-yield NCERT/Polity/Static facts via active recall instead of risky 50-50 guesses.',
};

export function computeDreamPostGapReport(params: {
  targetPost?: string | null;
  attempts: TestAttemptDoc[];
  coach: AspirantCoachSummary;
}): DreamPostGapReport {
  const spec = resolveDreamPost(params.targetPost);
  const cutoff200 = spec.tier1Cutoff;

  let currentScore200: number | null = params.coach.recentFullMockAvg200;
  if (currentScore200 === null && params.attempts.length > 0) {
    const valid = params.attempts.filter(
      (a) => (a.maxScore || 0) > 0 && (a.correctCount + a.wrongCount) > 0
    );
    if (valid.length > 0) {
      const recentSlice = valid.slice(0, 5);
      const avgPct =
        recentSlice.reduce((sum, a) => sum + (a.score / Math.max(1, a.maxScore)), 0) /
        recentSlice.length;
      currentScore200 = Math.round(avgPct * 200 * 10) / 10;
    }
  }

  const gapMarks =
    currentScore200 !== null ? Math.round((cutoff200 - currentScore200) * 10) / 10 : null;
  const isClearing = gapMarks !== null && gapMarks <= 0;

  // Estimate per-subject score out of 50 from accuracy & apportion gap proportionally to headroom
  const subjectGainsRaw = params.coach.subjectBreakdown.map((item) => {
    const estOutOf50 =
      item.attempted > 0 ? Math.round((item.accuracy / 100) * 50 * 10) / 10 : 25;
    const headroom = Math.max(1, 50 - estOutOf50);
    return {
      subject: item.subject,
      label: item.label,
      currentEstOutOf50: estOutOf50,
      headroom,
      accuracyPct: item.accuracy,
      attemptedCount: item.attempted,
    };
  });

  const totalHeadroom = subjectGainsRaw.reduce((s, x) => s + x.headroom, 0) || 1;
  const neededGain = gapMarks !== null && gapMarks > 0 ? gapMarks : 0;

  const subjectGains: SubjectGainAllocation[] = subjectGainsRaw
    .map((x) => ({
      subject: x.subject,
      label: x.label,
      currentEstOutOf50: x.currentEstOutOf50,
      recommendedGainMarks:
        neededGain > 0
          ? Math.min(
              Math.round((50 - x.currentEstOutOf50) * 10) / 10,
              Math.round((neededGain * (x.headroom / totalHeadroom)) * 10) / 10
            )
          : 0,
      accuracyPct: x.accuracyPct,
      attemptedCount: x.attemptedCount,
    }))
    .sort((a, b) => b.recommendedGainMarks - a.recommendedGainMarks);

  // Sectional pace normalized to 25Q section
  const timeAgg: Record<SubjectKey, { totalTimeSec: number; totalQs: number }> = {
    reasoning: { totalTimeSec: 0, totalQs: 0 },
    ga: { totalTimeSec: 0, totalQs: 0 },
    quant: { totalTimeSec: 0, totalQs: 0 },
    english: { totalTimeSec: 0, totalQs: 0 },
  };

  for (const att of params.attempts.slice(0, 15)) {
    const stats = att.sectionStats;
    if (!stats) continue;
    for (const sub of ['reasoning', 'ga', 'quant', 'english'] as const) {
      const s = stats[sub];
      if (!s) continue;
      const qs = (s.correct || 0) + (s.wrong || 0) + (s.skipped || 0);
      if (qs > 0 && (s.timeSec || 0) > 0) {
        timeAgg[sub].totalTimeSec += s.timeSec;
        timeAgg[sub].totalQs += qs;
      }
    }
  }

  const sectionalPace: SectionalTimePaceItem[] = (['reasoning', 'ga', 'quant', 'english'] as const).map(
    (sub) => {
      const agg = timeAgg[sub];
      const targetMin = TIER1_SECTION_TARGET_MINUTES[sub];
      if (agg.totalQs < 5 || agg.totalTimeSec <= 0) {
        return {
          subject: sub,
          label: SUBJECT_LABELS[sub].short,
          targetMinutes25Q: targetMin,
          actualMinutes25Q: null,
          status: 'no_data',
        };
      }
      const avgSecPerQ = agg.totalTimeSec / agg.totalQs;
      const projected25Min = Math.round(((avgSecPerQ * 25) / 60) * 10) / 10;
      return {
        subject: sub,
        label: SUBJECT_LABELS[sub].short,
        targetMinutes25Q: targetMin,
        actualMinutes25Q: projected25Min,
        status: projected25Min > targetMin + 1.5 ? 'over_budget' : 'on_pace',
      };
    }
  );

  return {
    postLabel: spec.label,
    ministry: spec.ministry,
    cutoff200,
    currentScore200,
    gapMarks,
    isClearing,
    subjectGains,
    sectionalPace,
  };
}

export function computeWeaknessCurePlan(params: {
  attempts: TestAttemptDoc[];
  revisionItems: RevisionItemDoc[];
  questions: QuestionDoc[];
}): WeaknessCureTarget[] {
  const qMap = new Map(params.questions.map((q) => [q.id, q]));
  const topicBuckets = new Map<
    string,
    { subject: SubjectKey; topic: string; missCount: number; wrongCount: number }
  >();

  for (const item of params.revisionItems) {
    if (item.mastered) continue;
    const q = qMap.get(item.questionId);
    const topicName = q?.topic?.trim() || `${SUBJECT_LABELS[item.subject].short} Core`;
    const key = `${item.subject}::${topicName.toLowerCase()}`;
    const existing = topicBuckets.get(key) ?? {
      subject: item.subject,
      topic: topicName,
      missCount: 0,
      wrongCount: 0,
    };
    existing.missCount += 1;
    if (item.lastSelectedIndex >= 0) {
      existing.wrongCount += 1;
    }
    topicBuckets.set(key, existing);
  }

  if (topicBuckets.size > 0) {
    return Array.from(topicBuckets.entries())
      .map(([key, b]) => {
        const negativeRatio = b.wrongCount / Math.max(1, b.missCount);
        const diagnosis: WeaknessCureTarget['diagnosis'] =
          negativeRatio >= 0.6
            ? 'Negative-Mark Leakage'
            : b.missCount >= 3
              ? 'Concept / Fact Gap'
              : 'Accuracy & Speed';
        return {
          id: key,
          subject: b.subject,
          topic: b.topic,
          isExactTopic: !b.topic.endsWith(' Core'),
          missCount: b.missCount,
          estMarksLost: Math.round(b.missCount * 2.5 * 10) / 10,
          diagnosis,
          cureTip: CURE_TIPS_BY_SUBJECT[b.subject],
        };
      })
      .sort((a, b) => b.estMarksLost - a.estMarksLost)
      .slice(0, 3);
  }

  // Fallback to attempt sectionStats when Revision Vault has 0 pending items
  const subStats: Record<SubjectKey, { wrong: number; skipped: number; correct: number }> = {
    quant: { wrong: 0, skipped: 0, correct: 0 },
    reasoning: { wrong: 0, skipped: 0, correct: 0 },
    english: { wrong: 0, skipped: 0, correct: 0 },
    ga: { wrong: 0, skipped: 0, correct: 0 },
  };
  for (const att of params.attempts) {
    if (!att.sectionStats) continue;
    for (const sub of ['quant', 'reasoning', 'english', 'ga'] as const) {
      const s = att.sectionStats[sub];
      if (!s) continue;
      subStats[sub].wrong += s.wrong || 0;
      subStats[sub].skipped += s.skipped || 0;
      subStats[sub].correct += s.correct || 0;
    }
  }

  return (['quant', 'reasoning', 'english', 'ga'] as const)
    .map((sub) => {
      const s = subStats[sub];
      const misses = s.wrong + Math.round(s.skipped * 0.5);
      return {
        id: `sub::${sub}`,
        subject: sub,
        topic: SUBJECT_LABELS[sub].en,
        isExactTopic: false,
        missCount: misses,
        estMarksLost: Math.round((s.wrong * 2.5 + s.skipped * 1.5) * 10) / 10,
        diagnosis: (s.wrong > s.skipped ? 'Negative-Mark Leakage' : 'Accuracy & Speed') as WeaknessCureTarget['diagnosis'],
        cureTip: CURE_TIPS_BY_SUBJECT[sub],
      };
    })
    .filter((item) => item.missCount > 0)
    .sort((a, b) => b.estMarksLost - a.estMarksLost)
    .slice(0, 3);
}
