import type { QuestionDoc, SubjectKey } from '../types/exam';
import { isVerifiedForScoredExam } from './questionSchema';
import { isCoreExamPoolQuestion } from './sscExamIntelligence';

/**
 * Official SSC CGL 2026 Tier-II Exam Scheme
 * - Paper-I (Compulsory for all posts):
 *   - Session-I (2 hours 15 minutes = 135 min):
 *     - Section-I (60 min, 60 Qs, 180 marks, +3/-1):
 *       - Module-I: Mathematical Abilities (30 Qs, 30 min)
 *       - Module-II: Reasoning & General Intelligence (30 Qs, 30 min)
 *     - Section-II (60 min, 70 Qs, 210 marks, +3/-1):
 *       - Module-I: English Language & Comprehension (45 Qs, 40 min)
 *       - Module-II: General Awareness (25 Qs, 20 min)
 *     - Section-III (15 min, 20 Qs, 60 marks, +3/-1, Qualifying):
 *       - Module-I: Computer Knowledge Module
 *   - Session-II (15 min, Qualifying):
 *     - Section-IV: Data Entry Speed Test (DEST — ~2000 key depressions)
 * - Paper-II (Optional — JSO / Statistical Investigator):
 *   - Statistics: 100 Qs, 200 marks, 2 hours (+2/-0.50), strictly separated from Paper-I
 * - Paper-III (Optional — Assistant Audit Officer / Assistant Accounts Officer):
 *   - General Studies (Finance & Economics): 100 Qs, 200 marks, 2 hours (+2/-0.50), strictly separated from Paper-I
 */
export const SSC_CGL_2026_TIER2_SPEC = {
  examName: 'SSC CGL 2026 Tier-II',
  paper1: {
    title: 'Paper-I (Compulsory — All Posts)',
    session1DurationMinutes: 135,
    session2DurationMinutes: 15,
    positiveMarks: 3,
    negativeMarks: 1,
    meritQuestions: 130,
    meritMaxMarks: 390,
    computerQualifyingQuestions: 20,
    computerQualifyingMaxMarks: 60,
    totalMcqQuestions: 150,
    sections: [
      {
        id: 'section_1',
        title: 'Section-I: Mathematical Abilities & Reasoning',
        durationMinutes: 60,
        questions: 60,
        maxMarks: 180,
        qualifyingOnly: false,
        modules: [
          { subject: 'quant' as SubjectKey, label: 'Mathematical Abilities', questions: 30, durationMinutes: 30 },
          { subject: 'reasoning' as SubjectKey, label: 'Reasoning & General Intelligence', questions: 30, durationMinutes: 30 },
        ],
      },
      {
        id: 'section_2',
        title: 'Section-II: English Language & General Awareness',
        durationMinutes: 60,
        questions: 70,
        maxMarks: 210,
        qualifyingOnly: false,
        modules: [
          { subject: 'english' as SubjectKey, label: 'English Language & Comprehension', questions: 45, durationMinutes: 40 },
          { subject: 'ga' as SubjectKey, label: 'General Awareness', questions: 25, durationMinutes: 20 },
        ],
      },
      {
        id: 'section_3',
        title: 'Section-III: Computer Knowledge Module',
        durationMinutes: 15,
        questions: 20,
        maxMarks: 60,
        qualifyingOnly: true,
        subjectId: 'tier2_computer',
      },
      {
        id: 'section_4',
        title: 'Section-IV: Data Entry Speed Test (DEST)',
        durationMinutes: 15,
        targetKeyDepressions: 2000,
        qualifyingOnly: true,
        session: 'Session-II',
      },
    ],
  },
  paper2Optional: {
    id: 'paper_2_statistics',
    title: 'Paper-II: Statistics (Optional — JSO / Statistical Investigator)',
    optional: true,
    questions: 100,
    maxMarks: 200,
    durationMinutes: 120,
    positiveMarks: 2,
    negativeMarks: 0.5,
    subjectId: 'tier2_statistics',
  },
  paper3Optional: {
    id: 'paper_3_finance_economics',
    title: 'Paper-III: General Studies — Finance & Economics (Optional — AAO)',
    optional: true,
    questions: 100,
    maxMarks: 200,
    durationMinutes: 120,
    positiveMarks: 2,
    negativeMarks: 0.5,
    subjectId: 'tier2_finance_economics',
  },
} as const;

export const TIER2_SECTION_ORDER: SubjectKey[] = ['quant', 'reasoning', 'english', 'ga'];

/** Official SSC CGL 2026 Paper-I Merit quotas (Section-I 60 + Section-II 70 = 130 Qs) */
export const TIER2_OFFICIAL_2026_QUOTAS: Record<SubjectKey, number> = {
  quant: 30,
  reasoning: 30,
  english: 45,
  ga: 25,
};

/** Official per-module timing in seconds (30m, 30m, 40m, 20m = 120 min merit sections) */
export const TIER2_OFFICIAL_2026_MODULE_DURATIONS_SEC: Record<SubjectKey, number> = {
  quant: 30 * 60,
  reasoning: 30 * 60,
  english: 40 * 60,
  ga: 20 * 60,
};

/**
 * Compact 100-question Paper-I simulation quotas (scaled for current Firestore 100-question mockTest doc cap
 * until owner deploys updated firestore.rules raising mockTest questionIds limit to 150).
 */
export const TIER2_SECTION_QUOTAS: Record<SubjectKey, number> = {
  quant: 25,
  reasoning: 25,
  english: 30,
  ga: 20,
};

export const TIER2_TOTAL_QUESTIONS = 100;
export const TIER2_OFFICIAL_MERIT_QUESTIONS = 130;
export const TIER2_TOTAL_DURATION_MINUTES = 120;
export const TIER2_SECTION_DURATION_SEC = 30 * 60;
export const TIER2_POSITIVE_MARKS = 3;
export const TIER2_NEGATIVE_MARKS = 1;

export type Tier2PaperPreset =
  | 'official_2026_paper1_merit'
  | 'paper1_section1'
  | 'paper1_section2'
  | 'compact_100';

function seededShuffle<T>(arr: T[], seedStr: string): T[] {
  const copy = [...arr];
  let seed = 0;
  for (let i = 0; i < seedStr.length; i += 1) {
    seed = (seed * 31 + seedStr.charCodeAt(i)) >>> 0;
  }
  for (let i = copy.length - 1; i > 0; i -= 1) {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    const j = seed % (i + 1);
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy;
}

export interface Tier2AssemblyResult {
  preset: Tier2PaperPreset;
  questionIds: string[];
  countsBySubject: Record<SubjectKey, number>;
  targetBySubject: Record<SubjectKey, number>;
  shortfalls: SubjectKey[];
  shortfallCounts: Partial<Record<SubjectKey, number>>;
  excludedUnverifiedCount: number;
  targetTotal: number;
  isComplete: boolean;
  /** Legacy alias preserved for backward compatibility */
  isComplete100: boolean;
}

function assembleByQuotas(
  allQuestions: QuestionDoc[],
  quotas: Record<SubjectKey, number>,
  order: SubjectKey[],
  seedKey: string,
  preset: Tier2PaperPreset
): Tier2AssemblyResult {
  const countsBySubject: Record<SubjectKey, number> = {
    quant: 0,
    reasoning: 0,
    english: 0,
    ga: 0,
  };
  const shortfalls: SubjectKey[] = [];
  const shortfallCounts: Partial<Record<SubjectKey, number>> = {};
  const questionIds: string[] = [];
  const chosenSet = new Set<string>();

  // Strictly exclude unverified AI / pending_review / rejected questions from official scored mocks
  // AND strictly exclude optional Paper-II / Paper-III / Computer Knowledge questions from compulsory Paper-I Merit
  const verifiedPaper1Pool = allQuestions.filter(
    (q) => isVerifiedForScoredExam(q) && isCoreExamPoolQuestion(q, 'tier2_paper1')
  );
  const excludedUnverifiedCount = allQuestions.filter((q) => !isVerifiedForScoredExam(q)).length;

  const targetTotal = order.reduce((acc, s) => acc + (quotas[s] || 0), 0);

  for (const subject of order) {
    const quota = quotas[subject] || 0;
    if (quota <= 0) continue;
    const pool = seededShuffle(
      verifiedPaper1Pool.filter((q) => q.subject === subject),
      `${seedKey}_tier2_${subject}`
    );
    const difficultyRank = { hard: 0, medium: 1, easy: 2 };
    pool.sort((a, b) => difficultyRank[a.difficulty] - difficultyRank[b.difficulty]);

    const chosen = pool.slice(0, quota);
    countsBySubject[subject] = chosen.length;
    if (chosen.length < quota) {
      shortfalls.push(subject);
      shortfallCounts[subject] = quota - chosen.length;
    }
    for (const q of chosen) {
      if (!chosenSet.has(q.id)) {
        chosenSet.add(q.id);
        questionIds.push(q.id);
      }
    }
  }

  const isComplete = questionIds.length === targetTotal && shortfalls.length === 0;
  return {
    preset,
    questionIds,
    countsBySubject,
    targetBySubject: { ...quotas },
    shortfalls,
    shortfallCounts,
    excludedUnverifiedCount,
    targetTotal,
    isComplete,
    isComplete100: isComplete && targetTotal === 100,
  };
}

/**
 * Assembles official SSC CGL 2026 Tier-II Paper-I Section-I (60 Qs: Math 30 + Reasoning 30, 60 min, 180 marks, +3/-1).
 */
export function assembleTier2Paper1Section1(
  allQuestions: QuestionDoc[],
  seedKey: string = String(Date.now())
): Tier2AssemblyResult {
  return assembleByQuotas(
    allQuestions,
    { quant: 30, reasoning: 30, english: 0, ga: 0 },
    ['quant', 'reasoning'],
    seedKey,
    'paper1_section1'
  );
}

/**
 * Assembles official SSC CGL 2026 Tier-II Paper-I Section-II (70 Qs: English 45 + GA 25, 60 min, 210 marks, +3/-1).
 */
export function assembleTier2Paper1Section2(
  allQuestions: QuestionDoc[],
  seedKey: string = String(Date.now())
): Tier2AssemblyResult {
  return assembleByQuotas(
    allQuestions,
    { quant: 0, reasoning: 0, english: 45, ga: 25 },
    ['english', 'ga'],
    seedKey,
    'paper1_section2'
  );
}

/**
 * Assembles official SSC CGL 2026 Tier-II Paper-I Merit Full Paper (130 Qs: Math 30, Reasoning 30, English 45, GA 25, +3/-1).
 * Never pads missing questions from unrelated subjects; reports exact shortfalls transparently.
 */
export function assembleTier2OfficialPaper1(
  allQuestions: QuestionDoc[],
  seedKey: string = String(Date.now())
): Tier2AssemblyResult {
  return assembleByQuotas(
    allQuestions,
    TIER2_OFFICIAL_2026_QUOTAS,
    TIER2_SECTION_ORDER,
    seedKey,
    'official_2026_paper1_merit'
  );
}

/**
 * Assembles SSC CGL Tier-II Paper-I questions (supports official 130-Q preset, Section-I 60-Q, Section-II 70-Q,
 * or compact 100-Q Firestore-compatible simulation). Defaults to compact_100 when preset omitted for backward compatibility.
 */
export function assembleTier2Questions(
  allQuestions: QuestionDoc[],
  seedKey: string = String(Date.now()),
  preset: Tier2PaperPreset = 'compact_100'
): Tier2AssemblyResult {
  if (preset === 'official_2026_paper1_merit') {
    return assembleTier2OfficialPaper1(allQuestions, seedKey);
  }
  if (preset === 'paper1_section1') {
    return assembleTier2Paper1Section1(allQuestions, seedKey);
  }
  if (preset === 'paper1_section2') {
    return assembleTier2Paper1Section2(allQuestions, seedKey);
  }
  return assembleByQuotas(
    allQuestions,
    TIER2_SECTION_QUOTAS,
    TIER2_SECTION_ORDER,
    seedKey,
    'compact_100'
  );
}

export type Tier2SpecializedPaper = 'tier2_computer' | 'tier2_paper2_statistics' | 'tier2_paper3_finance';

export function assembleTier2SpecializedPool(
  allQuestions: QuestionDoc[],
  paper: Tier2SpecializedPaper,
  count: number = paper === 'tier2_computer' ? 20 : 100,
  seedKey: string = String(Date.now())
): QuestionDoc[] {
  const pool = allQuestions.filter(
    (q) => isVerifiedForScoredExam(q) && isCoreExamPoolQuestion(q, paper)
  );
  return seededShuffle(pool, `${seedKey}_${paper}`).slice(0, Math.max(1, count));
}
