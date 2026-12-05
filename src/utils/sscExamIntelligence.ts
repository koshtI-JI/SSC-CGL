import type { DifficultyLevel, QuestionDoc, QuestionInput, SubjectKey } from '../types/exam';

export type QuestionCategory =
  | 'PYQ'
  | 'Conceptual'
  | 'Formula-Based'
  | 'Shortcut-Eligible'
  | 'Calculation-Heavy'
  | 'Trick / Exception'
  | 'Vocabulary'
  | 'Grammar Rule'
  | 'Static Fact'
  | 'Data Interpretation'
  | 'Non-Verbal / Visual'
  | 'Tier-II Statement / Analytical';

export type ExamPoolTarget =
  | 'tier1'
  | 'tier2_paper1'
  | 'tier2_computer'
  | 'tier2_paper2_statistics'
  | 'tier2_paper3_finance'
  | 'general_practice';

export interface ExamSectionSpec {
  id: string;
  label: string;
  subject: SubjectKey | 'computer' | 'statistics' | 'finance_economics' | 'dest';
  questions: number;
  maxMarks: number;
  positiveMarks: number;
  negativeMarks: number;
  durationMinutes: number;
  qualifyingOnly: boolean;
}

export interface ExamPatternConfig {
  examYear: string;
  version: string;
  sourceNote: string;
  tier1: {
    durationMinutes: number;
    totalQuestions: number;
    maxMarks: number;
    positiveMarks: number;
    negativeMarks: number;
    qualifyingNote: string;
    sections: ExamSectionSpec[];
  };
  tier2: {
    paper1MeritQuestions: number;
    paper1MeritMaxMarks: number;
    paper1ComputerQuestions: number;
    paper1ComputerMaxMarks: number;
    positiveMarksPaper1: number;
    negativeMarksPaper1: number;
    destKeyDepressions: number;
    destDurationMinutes: number;
    paper2Questions: number;
    paper2MaxMarks: number;
    paper3Questions: number;
    paper3MaxMarks: number;
    optionalPositiveMarks: number;
    optionalNegativeMarks: number;
    sections: ExamSectionSpec[];
  };
}

const OFFICIAL_PATTERN_2022_ONWARDS = (examYear: string): ExamPatternConfig => ({
  examYear,
  version: `ssc_cgl_${examYear}_revised_pattern`,
  sourceNote:
    examYear === '2026'
      ? 'Verified against official SSC CGL 2026 Notification (ssc.gov.in · 21-05-2026): Tier-I (100 Qs / 200 Marks / 4x15m sectional timers) and Tier-II Paper-I (Section-I 30m+30m, Section-II 40m+20m, Computer 15m, DEST 15m).'
      : 'Aligned with SSC CGL revised Tier-I (Qualifying, 100 Qs / 200 Marks / 60 min) and Tier-II Paper-I + Computer + DEST scheme (effective from SSC CGL 2022 onwards, verified against official ssc.gov.in notices).',
  tier1: {
    durationMinutes: 60,
    totalQuestions: 100,
    maxMarks: 200,
    positiveMarks: 2,
    negativeMarks: 0.5,
    qualifyingNote: 'Tier-I is qualifying in nature for shortlisting to Tier-II.',
    sections: [
      {
        id: 't1_reasoning',
        label: 'General Intelligence & Reasoning',
        subject: 'reasoning',
        questions: 25,
        maxMarks: 50,
        positiveMarks: 2,
        negativeMarks: 0.5,
        durationMinutes: 15,
        qualifyingOnly: false,
      },
      {
        id: 't1_ga',
        label: 'General Awareness',
        subject: 'ga',
        questions: 25,
        maxMarks: 50,
        positiveMarks: 2,
        negativeMarks: 0.5,
        durationMinutes: 15,
        qualifyingOnly: false,
      },
      {
        id: 't1_quant',
        label: 'Quantitative Aptitude',
        subject: 'quant',
        questions: 25,
        maxMarks: 50,
        positiveMarks: 2,
        negativeMarks: 0.5,
        durationMinutes: 15,
        qualifyingOnly: false,
      },
      {
        id: 't1_english',
        label: 'English Comprehension',
        subject: 'english',
        questions: 25,
        maxMarks: 50,
        positiveMarks: 2,
        negativeMarks: 0.5,
        durationMinutes: 15,
        qualifyingOnly: false,
      },
    ],
  },
  tier2: {
    paper1MeritQuestions: 130,
    paper1MeritMaxMarks: 390,
    paper1ComputerQuestions: 20,
    paper1ComputerMaxMarks: 60,
    positiveMarksPaper1: 3,
    negativeMarksPaper1: 1,
    destKeyDepressions: 2000,
    destDurationMinutes: 15,
    paper2Questions: 100,
    paper2MaxMarks: 200,
    paper3Questions: 100,
    paper3MaxMarks: 200,
    optionalPositiveMarks: 2,
    optionalNegativeMarks: 0.5,
    sections: [
      {
        id: 't2_s1_m1_quant',
        label: 'Paper-I Section-I Module-I: Mathematical Abilities',
        subject: 'quant',
        questions: 30,
        maxMarks: 90,
        positiveMarks: 3,
        negativeMarks: 1,
        durationMinutes: 30,
        qualifyingOnly: false,
      },
      {
        id: 't2_s1_m2_reasoning',
        label: 'Paper-I Section-I Module-II: Reasoning & General Intelligence',
        subject: 'reasoning',
        questions: 30,
        maxMarks: 90,
        positiveMarks: 3,
        negativeMarks: 1,
        durationMinutes: 30,
        qualifyingOnly: false,
      },
      {
        id: 't2_s2_m1_english',
        label: 'Paper-I Section-II Module-I: English Language & Comprehension',
        subject: 'english',
        questions: 45,
        maxMarks: 135,
        positiveMarks: 3,
        negativeMarks: 1,
        durationMinutes: 40,
        qualifyingOnly: false,
      },
      {
        id: 't2_s2_m2_ga',
        label: 'Paper-I Section-II Module-II: General Awareness',
        subject: 'ga',
        questions: 25,
        maxMarks: 75,
        positiveMarks: 3,
        negativeMarks: 1,
        durationMinutes: 20,
        qualifyingOnly: false,
      },
      {
        id: 't2_s3_computer',
        label: 'Paper-I Section-III: Computer Knowledge Module',
        subject: 'computer',
        questions: 20,
        maxMarks: 60,
        positiveMarks: 3,
        negativeMarks: 1,
        durationMinutes: 15,
        qualifyingOnly: true,
      },
      {
        id: 't2_s4_dest',
        label: 'Paper-I Session-II: Data Entry Speed Test (DEST)',
        subject: 'dest',
        questions: 1,
        maxMarks: 0,
        positiveMarks: 0,
        negativeMarks: 0,
        durationMinutes: 15,
        qualifyingOnly: true,
      },
      {
        id: 't2_paper2_stats',
        label: 'Paper-II (Optional — JSO): Statistics',
        subject: 'statistics',
        questions: 100,
        maxMarks: 200,
        positiveMarks: 2,
        negativeMarks: 0.5,
        durationMinutes: 120,
        qualifyingOnly: false,
      },
      {
        id: 't2_paper3_finance',
        label: 'Paper-III (Optional — AAO): Finance & Economics',
        subject: 'finance_economics',
        questions: 100,
        maxMarks: 200,
        positiveMarks: 2,
        negativeMarks: 0.5,
        durationMinutes: 120,
        qualifyingOnly: false,
      },
    ],
  },
});

export const SSC_CGL_PATTERN_REGISTRY: Record<string, ExamPatternConfig> = {
  '2022': OFFICIAL_PATTERN_2022_ONWARDS('2022'),
  '2023': OFFICIAL_PATTERN_2022_ONWARDS('2023'),
  '2024': OFFICIAL_PATTERN_2022_ONWARDS('2024'),
  '2025': OFFICIAL_PATTERN_2022_ONWARDS('2025'),
  '2026': OFFICIAL_PATTERN_2022_ONWARDS('2026'),
};

export function getExamPatternConfig(examYear: string = '2026'): ExamPatternConfig {
  return SSC_CGL_PATTERN_REGISTRY[examYear] ?? SSC_CGL_PATTERN_REGISTRY['2026'];
}

export function getTier2ExclusiveBucket(
  q: Pick<QuestionInput, 'subjectId' | 'subSectionId' | 'microTopicId' | 'topic'>
): 'computer' | 'statistics' | 'finance' | null {
  const sid = String(q.subjectId || '').toLowerCase();
  const mt = String(q.microTopicId || '').toLowerCase();
  const ss = String(q.subSectionId || '').toLowerCase();

  if (sid === 'tier2_computer' || mt.startsWith('tier2_computer__') || ss.startsWith('tier2_computer__')) {
    return 'computer';
  }
  if (sid === 'tier2_statistics' || mt.startsWith('tier2_statistics__') || ss.startsWith('tier2_statistics__')) {
    return 'statistics';
  }
  if (
    sid === 'tier2_finance_economics' ||
    mt.startsWith('tier2_finance_economics__') ||
    ss.startsWith('tier2_finance_economics__')
  ) {
    return 'finance';
  }
  return null;
}

/**
 * Guarantees strict separation between general Tier-I / Paper-I Merit pools (`quant`, `reasoning`, `english`, `ga`)
 * and Tier-II specialized pools (`tier2_computer`, `tier2_statistics`, `tier2_finance_economics`).
 */
export function isCoreExamPoolQuestion(
  q: Pick<QuestionInput, 'subjectId' | 'subSectionId' | 'microTopicId' | 'topic' | 'verificationStatus'>,
  target: ExamPoolTarget = 'tier1'
): boolean {
  if (q.verificationStatus === 'rejected') return false;
  const bucket = getTier2ExclusiveBucket(q);

  switch (target) {
    case 'tier2_computer':
      return bucket === 'computer';
    case 'tier2_paper2_statistics':
      return bucket === 'statistics';
    case 'tier2_paper3_finance':
      return bucket === 'finance';
    case 'tier1':
    case 'tier2_paper1':
    case 'general_practice':
    default:
      return bucket === null;
  }
}

export function isolateCoreExamQuestions<
  T extends Pick<QuestionInput, 'subjectId' | 'subSectionId' | 'microTopicId' | 'topic' | 'verificationStatus'>,
>(questions: T[], target: ExamPoolTarget = 'tier1'): T[] {
  return questions.filter((q) => isCoreExamPoolQuestion(q, target));
}

export interface PyqDatasetAnalysisReport {
  totalQuestionsAnalyzed: number;
  verifiedPyqCount: number;
  adminVerifiedCount: number;
  aiOrUnverifiedCount: number;
  yearBreakdown: Array<{ year: string; count: number }>;
  tierBreakdown: Array<{ tier: string; count: number }>;
  subjectBreakdown: Record<SubjectKey, number>;
  difficultyBreakdown: Record<DifficultyLevel, number>;
  topTopics: Array<{ topic: string; subject: SubjectKey; count: number }>;
  scopeNote: string;
}

/**
 * Computes strictly empirical PYQ/bank distribution metrics from the actual active question dataset.
 * Never fabricates historical shift weights or unverified exam statistics.
 */
export function analyzePyqDataset(
  questions: Array<Pick<QuestionInput, 'subject' | 'topic' | 'difficulty' | 'yearTag' | 'metadata' | 'verificationStatus'>>
): PyqDatasetAnalysisReport {
  const yearMap = new Map<string, number>();
  const tierMap = new Map<string, number>();
  const topicMap = new Map<string, { topic: string; subject: SubjectKey; count: number }>();
  const subjectBreakdown: Record<SubjectKey, number> = {
    quant: 0,
    reasoning: 0,
    english: 0,
    ga: 0,
  };
  const difficultyBreakdown: Record<DifficultyLevel, number> = {
    easy: 0,
    medium: 0,
    hard: 0,
  };

  let verifiedPyqCount = 0;
  let adminVerifiedCount = 0;
  let aiOrUnverifiedCount = 0;

  for (const q of questions) {
    if (q.verificationStatus === 'rejected') continue;
    subjectBreakdown[q.subject] = (subjectBreakdown[q.subject] ?? 0) + 1;
    difficultyBreakdown[q.difficulty] = (difficultyBreakdown[q.difficulty] ?? 0) + 1;

    const yearMatch = q.metadata?.year || q.yearTag?.match(/\b(20\d{2})\b/)?.[1] || '';
    const isPyq =
      q.verificationStatus === 'verified_pyq' ||
      Boolean(yearMatch) ||
      Boolean(q.yearTag && /PYQ/i.test(q.yearTag));

    if (q.verificationStatus === 'ai_generated_unverified' || q.verificationStatus === 'pending_review') {
      aiOrUnverifiedCount++;
    } else if (isPyq) {
      verifiedPyqCount++;
    } else {
      adminVerifiedCount++;
    }

    const yearBucket = yearMatch || (isPyq ? 'Year Unspecified (PYQ Tag)' : 'Curated / Unspecified');
    yearMap.set(yearBucket, (yearMap.get(yearBucket) ?? 0) + 1);

    const tierBucket = q.metadata?.tier || 'Unspecified Tier';
    tierMap.set(tierBucket, (tierMap.get(tierBucket) ?? 0) + 1);

    const tKey = `${q.subject}::${q.topic}`;
    const existing = topicMap.get(tKey);
    if (existing) existing.count += 1;
    else topicMap.set(tKey, { topic: q.topic || 'General', subject: q.subject, count: 1 });
  }

  const totalQuestionsAnalyzed =
    subjectBreakdown.quant + subjectBreakdown.reasoning + subjectBreakdown.english + subjectBreakdown.ga;

  const yearBreakdown = Array.from(yearMap.entries())
    .map(([year, count]) => ({ year, count }))
    .sort((a, b) => b.count - a.count);

  const tierBreakdown = Array.from(tierMap.entries())
    .map(([tier, count]) => ({ tier, count }))
    .sort((a, b) => b.count - a.count);

  const topTopics = Array.from(topicMap.values())
    .sort((a, b) => b.count - a.count || a.topic.localeCompare(b.topic))
    .slice(0, 12);

  return {
    totalQuestionsAnalyzed,
    verifiedPyqCount,
    adminVerifiedCount,
    aiOrUnverifiedCount,
    yearBreakdown,
    tierBreakdown,
    subjectBreakdown,
    difficultyBreakdown,
    topTopics,
    scopeNote:
      verifiedPyqCount === 0
        ? 'Summary reflects your current workspace pool only (no year-tagged PYQs imported yet).'
        : `Computed strictly from ${totalQuestionsAnalyzed} questions in the active bank (${verifiedPyqCount} PYQ-tagged, ${adminVerifiedCount} admin/bank curated, ${aiOrUnverifiedCount} AI practice/pending).`,
  };
}

export function classifyQuestionCategory(
  q: Pick<QuestionInput, 'subject' | 'topic' | 'questionEn' | 'shortTrick' | 'verificationStatus' | 'metadata'>
): QuestionCategory {
  const stem = `${q.questionEn} ${q.topic}`.toLowerCase();
  if (q.metadata?.tier?.toLowerCase().includes('tier-ii') || /statement\s+(i|1)|assertion|reason|match list/i.test(stem)) {
    return 'Tier-II Statement / Analytical';
  }
  if (q.verificationStatus === 'verified_pyq') return 'PYQ';
  if (q.subject === 'english') {
    if (/synonym|antonym|idiom|one-word|spelling/i.test(stem)) return 'Vocabulary';
    return 'Grammar Rule';
  }
  if (q.subject === 'ga') return 'Static Fact';
  if (q.subject === 'reasoning') {
    if (/dice|mirror|water|paper|triangle|figure|cube/i.test(stem)) return 'Non-Verbal / Visual';
    if (q.shortTrick) return 'Shortcut-Eligible';
    return 'Conceptual';
  }
  if (/data interpretation|pie chart|bar graph|table shows/i.test(stem)) return 'Data Interpretation';
  if (/exception|at most|at least|either|neither|trap/i.test(stem)) return 'Trick / Exception';
  if (q.shortTrick && q.shortTrick.trim().length > 10) return 'Shortcut-Eligible';
  if (/formula|identity|area|volume|sin|cos|tan|angle/i.test(stem)) return 'Formula-Based';
  if (/compound interest|approximate|installment|decimal/i.test(stem)) return 'Calculation-Heavy';
  return 'Conceptual';
}

function normalizeStemWords(text: string): Set<string> {
  return new Set(
    text
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, ' ')
      .split(/\s+/)
      .filter((w) => w.length >= 3)
  );
}

export function computeStemSimilarity(a: string, b: string): number {
  const cleanA = a.trim().toLowerCase().replace(/\s+/g, ' ');
  const cleanB = b.trim().toLowerCase().replace(/\s+/g, ' ');
  if (!cleanA || !cleanB) return 0;
  if (cleanA === cleanB) return 1;
  const setA = normalizeStemWords(cleanA);
  const setB = normalizeStemWords(cleanB);
  if (setA.size === 0 || setB.size === 0) return 0;
  let inter = 0;
  for (const w of setA) {
    if (setB.has(w)) inter++;
  }
  const union = setA.size + setB.size - inter;
  return union > 0 ? inter / union : 0;
}

function parseCleanNumber(opt: string): number | null {
  const cleaned = opt.replace(/[₹,%]/g, '').replace(/,/g, '').trim();
  if (!/^-?\d+(\.\d+)?$/.test(cleaned)) return null;
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : null;
}

function verifyDeterministicNumericConsistency(
  q: Pick<QuestionInput, 'subject' | 'questionEn' | 'optionsEn' | 'correctIndex'>
): string | null {
  if (q.subject !== 'quant') return null;
  const stem = q.questionEn.replace(/,/g, '');

  // Pattern 1: "x + 1/x = k, ... x^2 + 1/x^2" or "x² + 1/x²"
  const recPlus = stem.match(/x\s*\+\s*1\/x\s*=\s*(-?\d+(?:\.\d+)?)/i);
  if (recPlus && /x(?:\^2|²)\s*\+\s*1\/x(?:\^2|²)/i.test(stem)) {
    const k = Number(recPlus[1]);
    const expected = k * k - 2;
    const nums = q.optionsEn.map(parseCleanNumber);
    if (nums.every((v): v is number => v !== null)) {
      const chosen = nums[q.correctIndex];
      if (Math.abs(chosen - expected) > 1e-6) {
        return `Algebra check failed: for x + 1/x = ${k}, x² + 1/x² = ${expected}, but marked option is ${chosen}.`;
      }
    }
  }

  // Pattern 2: "x - 1/x = k, ... x^2 + 1/x^2"
  const recMinus = stem.match(/x\s*-\s*1\/x\s*=\s*(-?\d+(?:\.\d+)?)/i);
  if (recMinus && /x(?:\^2|²)\s*\+\s*1\/x(?:\^2|²)/i.test(stem)) {
    const k = Number(recMinus[1]);
    const expected = k * k + 2;
    const nums = q.optionsEn.map(parseCleanNumber);
    if (nums.every((v): v is number => v !== null)) {
      const chosen = nums[q.correctIndex];
      if (Math.abs(chosen - expected) > 1e-6) {
        return `Algebra check failed: for x - 1/x = ${k}, x² + 1/x² = ${expected}, but marked option is ${chosen}.`;
      }
    }
  }

  // Pattern 3: Simple "What is P% of N?" standalone calculation
  const pctMatch = stem.match(/^\s*(?:what is|find)\s+(\d+(?:\.\d+)?)%\s+of\s+(\d+(?:\.\d+)?)\s*\??\s*$/i);
  if (pctMatch) {
    const expected = (Number(pctMatch[1]) * Number(pctMatch[2])) / 100;
    const nums = q.optionsEn.map(parseCleanNumber);
    if (nums.every((v): v is number => v !== null)) {
      const chosen = nums[q.correctIndex];
      if (Math.abs(chosen - expected) > 1e-4) {
        return `Arithmetic check failed: ${pctMatch[1]}% of ${pctMatch[2]} = ${expected}, but marked option is ${chosen}.`;
      }
    }
  }

  return null;
}

export interface QuestionValidationResult {
  valid: boolean;
  reasons: string[];
  category: QuestionCategory;
}

export function validateGeneratedQuestion(
  q: QuestionInput,
  existingStems: string[] = []
): QuestionValidationResult {
  const reasons: string[] = [];
  const stem = String(q.questionEn || '').trim();
  if (stem.length < 10) {
    reasons.push('Question stem is too short (< 10 characters).');
  }
  if (!Array.isArray(q.optionsEn) || q.optionsEn.length !== 4) {
    reasons.push('Exactly 4 English options are required.');
  } else {
    const cleaned = q.optionsEn.map((o) => String(o ?? '').trim());
    if (cleaned.some((o) => o.length === 0)) {
      reasons.push('Empty option text is not allowed.');
    }
    const lowerSet = new Set(cleaned.map((o) => o.toLowerCase()));
    if (lowerSet.size !== 4) {
      reasons.push('All 4 options must be distinct.');
    }
    if (cleaned.some((o) => /^option\s*[abcd1-4]$/i.test(o) || /^placeholder$/i.test(o))) {
      reasons.push('Placeholder option text detected.');
    }
  }

  if (!Number.isInteger(q.correctIndex) || q.correctIndex < 0 || q.correctIndex > 3) {
    reasons.push('correctIndex must be strictly integer 0, 1, 2, or 3.');
  }

  if (reasons.length === 0) {
    const mathError = verifyDeterministicNumericConsistency(q);
    if (mathError) reasons.push(mathError);
  }

  if (reasons.length === 0 && existingStems.length > 0) {
    for (const prev of existingStems) {
      if (computeStemSimilarity(stem, prev) >= 0.88) {
        reasons.push('Near-duplicate question stem detected against existing pool.');
        break;
      }
    }
  }

  return {
    valid: reasons.length === 0,
    reasons,
    category: classifyQuestionCategory(q),
  };
}

export function validateQuestionBatch(
  questions: QuestionInput[],
  existingStems: string[] = []
): {
  accepted: QuestionInput[];
  rejected: Array<{ question: QuestionInput; reasons: string[] }>;
} {
  const seenStems = [...existingStems];
  const accepted: QuestionInput[] = [];
  const rejected: Array<{ question: QuestionInput; reasons: string[] }> = [];

  for (const q of questions) {
    const check = validateGeneratedQuestion(q, seenStems);
    if (check.valid) {
      accepted.push(q);
      seenStems.push(q.questionEn);
    } else {
      rejected.push({ question: q, reasons: check.reasons });
    }
  }

  return { accepted, rejected };
}
