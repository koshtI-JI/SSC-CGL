import type { QuestionDoc, QuestionVerificationStatus, SubjectKey } from '../types/exam';
import {
  flattenSyllabusCatalog,
  type FlattenedMicroTopic,
  type SyllabusCatalog,
  type SyllabusNoteDoc,
} from './syllabusTaxonomy';

export interface CanonicalTopicKey {
  subjectId: string;
  subSectionId: string;
  microTopicId: string;
}

export type TopicProgressBadge =
  | 'not_started'
  | 'in_progress'
  | 'read'
  | 'practiced'
  | 'mastered';

export interface MicroTopicProgressRecord {
  microTopicId: string;
  subjectId: string;
  subSectionId: string;
  markedAsRead: boolean;
  lastReadAtMs?: number;
  testsAttempted: number;
  bestAccuracy: number;
  lastPracticedAtMs?: number;
  updatedAtMs: number;
}

export interface MasteryRuleConfig {
  minAttempts: number;
  minBestAccuracy: number;
}

/**
 * Preserves the >80% mastery intention while preventing a single lucky/successful attempt
 * from being misrepresented as long-term sustained mastery (requires >=2 attempts & >=80% accuracy).
 */
export const DEFAULT_MASTERY_RULE: MasteryRuleConfig = {
  minAttempts: 2,
  minBestAccuracy: 80,
};

/**
 * STRICT EXACT-ID SELECTION ALGORITHM (Part H1)
 *
 * Accepts a question ONLY when ALL THREE canonical IDs match strictly:
 *   question.subjectId === selected.subjectId
 *   question.subSectionId === selected.subSectionId
 *   question.microTopicId === selected.microTopicId
 *
 * NEVER falls back to parent subject, sibling topics, fuzzy text matching,
 * or unmapped legacy questions.
 */
export function matchesExactMicroTopic(
  question: Pick<QuestionDoc, 'subjectId' | 'subSectionId' | 'microTopicId' | 'verificationStatus'>,
  selected: CanonicalTopicKey,
  options?: { allowAiUnverified?: boolean; excludeRejected?: boolean }
): boolean {
  if (!selected.subjectId || !selected.subSectionId || !selected.microTopicId) {
    return false;
  }
  if (!question.subjectId || !question.subSectionId || !question.microTopicId) {
    return false;
  }
  if (options?.excludeRejected !== false && question.verificationStatus === 'rejected') {
    return false;
  }
  if (
    options?.allowAiUnverified === false &&
    question.verificationStatus === 'ai_generated_unverified'
  ) {
    return false;
  }
  return (
    question.subjectId === selected.subjectId &&
    question.subSectionId === selected.subSectionId &&
    question.microTopicId === selected.microTopicId
  );
}

export interface ExactMicroTopicPoolResult {
  exactQuestions: QuestionDoc[];
  verifiedQuestions: QuestionDoc[];
  aiUnverifiedQuestions: QuestionDoc[];
  requestedCount: number;
  availableCount: number;
  shortfallCount: number;
  hasBroadFallback: false;
}

/**
 * Selects strictly exact micro-topic questions without ANY parent-subject or sibling fallback.
 */
export function selectExactMicroTopicQuestions(
  allQuestions: QuestionDoc[],
  selected: CanonicalTopicKey,
  requestedCount: number,
  options?: { includeAiUnverified?: boolean }
): ExactMicroTopicPoolResult {
  const includeAi = options?.includeAiUnverified ?? true;
  const exact = allQuestions.filter((q) =>
    matchesExactMicroTopic(q, selected, {
      allowAiUnverified: includeAi,
      excludeRejected: true,
    })
  );

  const aiUnverifiedQuestions = exact.filter(
    (q) =>
      q.verificationStatus === 'ai_generated_unverified' ||
      q.verificationStatus === 'pending_review'
  );
  const aiUnverifiedSet = new Set(aiUnverifiedQuestions.map((q) => q.id));
  const verifiedQuestions = exact.filter((q) => !aiUnverifiedSet.has(q.id));

  // Prioritize verified questions ahead of AI-generated unverified practice questions
  const ordered = [...verifiedQuestions, ...aiUnverifiedQuestions];
  const safeRequested = Math.max(1, Math.floor(requestedCount));
  const selectedSlice = ordered.slice(0, safeRequested);

  return {
    exactQuestions: selectedSlice,
    verifiedQuestions: selectedSlice.filter((q) => verifiedQuestions.includes(q)),
    aiUnverifiedQuestions: selectedSlice.filter((q) => aiUnverifiedQuestions.includes(q)),
    requestedCount: safeRequested,
    availableCount: ordered.length,
    shortfallCount: Math.max(0, safeRequested - ordered.length),
    hasBroadFallback: false,
  };
}

/**
 * Computes visual progress badge for a micro-topic.
 * Explicitly NEVER marks a topic as mastered merely because it was read.
 */
export function computeMicroTopicBadge(
  progress: MicroTopicProgressRecord | undefined,
  rule: MasteryRuleConfig = DEFAULT_MASTERY_RULE
): TopicProgressBadge {
  if (!progress) return 'not_started';
  const attempts = Math.max(0, progress.testsAttempted || 0);
  const bestAcc = Math.max(0, progress.bestAccuracy || 0);

  if (attempts >= rule.minAttempts && bestAcc >= rule.minBestAccuracy) {
    return 'mastered';
  }
  if (attempts > 0) {
    return 'practiced';
  }
  if (progress.markedAsRead) {
    return 'read';
  }
  if (progress.lastReadAtMs || progress.lastPracticedAtMs) {
    return 'in_progress';
  }
  return 'not_started';
}

export interface ProgressRollupStats {
  totalActiveTopics: number;
  completedCount: number; // read OR practiced OR mastered
  remainingCount: number;
  readCount: number;
  practicedCount: number;
  masteredCount: number;
  completionPercent: number;
  masteryPercent: number;
}

export function computeRollupForTopics(
  topics: FlattenedMicroTopic[],
  progressByTopicId: Record<string, MicroTopicProgressRecord>,
  rule: MasteryRuleConfig = DEFAULT_MASTERY_RULE
): ProgressRollupStats {
  const uniqueActive = new Map<string, FlattenedMicroTopic>();
  for (const t of topics) {
    if (!t.archived && !uniqueActive.has(t.microTopicId)) {
      uniqueActive.set(t.microTopicId, t);
    }
  }
  const activeList = Array.from(uniqueActive.values());
  const totalActiveTopics = activeList.length;

  let readCount = 0;
  let practicedCount = 0;
  let masteredCount = 0;
  let completedCount = 0;

  for (const topic of activeList) {
    const rec = progressByTopicId[topic.microTopicId];
    const badge = computeMicroTopicBadge(rec, rule);
    if (rec?.markedAsRead) readCount += 1;
    if ((rec?.testsAttempted ?? 0) > 0) practicedCount += 1;
    if (badge === 'mastered') masteredCount += 1;
    if (badge === 'read' || badge === 'practiced' || badge === 'mastered') {
      completedCount += 1;
    }
  }

  return {
    totalActiveTopics,
    completedCount,
    remainingCount: Math.max(0, totalActiveTopics - completedCount),
    readCount,
    practicedCount,
    masteredCount,
    completionPercent:
      totalActiveTopics > 0 ? Math.round((completedCount / totalActiveTopics) * 100) : 0,
    masteryPercent:
      totalActiveTopics > 0 ? Math.round((masteredCount / totalActiveTopics) * 100) : 0,
  };
}

export interface SyllabusOverallProgress {
  overall: ProgressRollupStats;
  generalAwareness: ProgressRollupStats;
  bySubject: Record<string, ProgressRollupStats>;
  bySubSection: Record<string, ProgressRollupStats>;
}

export function computeSyllabusProgressSummary(
  catalog: SyllabusCatalog,
  progressByTopicId: Record<string, MicroTopicProgressRecord>,
  rule: MasteryRuleConfig = DEFAULT_MASTERY_RULE
): SyllabusOverallProgress {
  const activeTopics = flattenSyllabusCatalog(catalog, { includeArchived: false });
  const gaTopics = activeTopics.filter((t) => t.isGeneralAwarenessGroup);

  const bySubject: Record<string, ProgressRollupStats> = {};
  const bySubSection: Record<string, ProgressRollupStats> = {};

  for (const subj of catalog.subjects) {
    if (subj.archived) continue;
    const subjTopics = activeTopics.filter((t) => t.subjectId === subj.subjectId);
    bySubject[subj.subjectId] = computeRollupForTopics(subjTopics, progressByTopicId, rule);
    for (const sub of subj.subSections) {
      if (sub.archived) continue;
      const subTopics = subjTopics.filter((t) => t.subSectionId === sub.subSectionId);
      bySubSection[sub.subSectionId] = computeRollupForTopics(subTopics, progressByTopicId, rule);
    }
  }

  return {
    overall: computeRollupForTopics(activeTopics, progressByTopicId, rule),
    generalAwareness: computeRollupForTopics(gaTopics, progressByTopicId, rule),
    bySubject,
    bySubSection,
  };
}

/**
 * Legacy Question Migration Analyzer (Part H)
 * Proposes canonical 3-level IDs using exact legacySlug, title, or unambiguous alias match.
 * NEVER silently maps ambiguous questions.
 */
export interface LegacyQuestionMigrationSuggestion {
  questionId: string;
  legacySubject: SubjectKey;
  legacyTopic: string;
  status: 'already_mapped' | 'exact_suggestion' | 'ambiguous' | 'unmapped';
  suggested?: CanonicalTopicKey & { titleEn: string; titleHi: string };
  candidates?: Array<CanonicalTopicKey & { titleEn: string; titleHi: string }>;
  reason: string;
}

export function analyzeLegacyQuestionMappings(
  questions: QuestionDoc[],
  catalog: SyllabusCatalog
): LegacyQuestionMigrationSuggestion[] {
  const flatTopics = flattenSyllabusCatalog(catalog, { includeArchived: false });
  const topicById = new Map(flatTopics.map((t) => [t.microTopicId, t]));

  return questions.map((q) => {
    if (
      q.subjectId &&
      q.subSectionId &&
      q.microTopicId &&
      topicById.has(q.microTopicId) &&
      topicById.get(q.microTopicId)?.subjectId === q.subjectId &&
      topicById.get(q.microTopicId)?.subSectionId === q.subSectionId
    ) {
      const matched = topicById.get(q.microTopicId)!;
      return {
        questionId: q.id,
        legacySubject: q.subject,
        legacyTopic: q.topic,
        status: 'already_mapped',
        suggested: {
          subjectId: matched.subjectId,
          subSectionId: matched.subSectionId,
          microTopicId: matched.microTopicId,
          titleEn: matched.titleEn,
          titleHi: matched.titleHi,
        },
        reason: 'Already canonically mapped with valid 3-level IDs.',
      };
    }

    const rawTopic = String(q.topic || '').trim().toLowerCase();
    if (!rawTopic) {
      return {
        questionId: q.id,
        legacySubject: q.subject,
        legacyTopic: '',
        status: 'unmapped',
        reason: 'Missing legacy topic label.',
      };
    }

    const sameSubjectCandidates = flatTopics.filter((t) => t.examSubjectKey === q.subject);

    // 1. Exact titleEn, titleHi, or legacySlug match within same examSubjectKey
    const exactHits = sameSubjectCandidates.filter(
      (t) =>
        t.titleEn.toLowerCase() === rawTopic ||
        t.titleHi.toLowerCase() === rawTopic ||
        (t.legacySlug && t.legacySlug.toLowerCase() === rawTopic)
    );

    if (exactHits.length === 1) {
      const hit = exactHits[0];
      return {
        questionId: q.id,
        legacySubject: q.subject,
        legacyTopic: q.topic,
        status: 'exact_suggestion',
        suggested: {
          subjectId: hit.subjectId,
          subSectionId: hit.subSectionId,
          microTopicId: hit.microTopicId,
          titleEn: hit.titleEn,
          titleHi: hit.titleHi,
        },
        reason: `Exact canonical title/slug match (${hit.titleEn}).`,
      };
    }

    // 2. Alias match within same examSubjectKey
    const aliasHits = sameSubjectCandidates.filter((t) =>
      t.aliases.some((al) => al.toLowerCase() === rawTopic)
    );
    if (aliasHits.length === 1) {
      const hit = aliasHits[0];
      return {
        questionId: q.id,
        legacySubject: q.subject,
        legacyTopic: q.topic,
        status: 'exact_suggestion',
        suggested: {
          subjectId: hit.subjectId,
          subSectionId: hit.subSectionId,
          microTopicId: hit.microTopicId,
          titleEn: hit.titleEn,
          titleHi: hit.titleHi,
        },
        reason: `Unambiguous alias match (${hit.titleEn}).`,
      };
    }

    // 3. Broad substring / parent subject or subsection / multi-candidate match -> strictly mark as ambiguous for Admin review
    const partialHits = sameSubjectCandidates.filter(
      (t) =>
        t.titleEn.toLowerCase().includes(rawTopic) ||
        rawTopic.includes(t.titleEn.toLowerCase()) ||
        t.subjectTitleEn.toLowerCase().includes(rawTopic) ||
        t.subjectTitleHi.toLowerCase().includes(rawTopic) ||
        t.subSectionTitleEn.toLowerCase().includes(rawTopic) ||
        t.subSectionTitleHi.toLowerCase().includes(rawTopic) ||
        t.aliases.some(
          (al) => al.length >= 4 && (rawTopic.includes(al.toLowerCase()) || al.toLowerCase().includes(rawTopic))
        )
    );

    if (partialHits.length >= 1) {
      return {
        questionId: q.id,
        legacySubject: q.subject,
        legacyTopic: q.topic,
        status: 'ambiguous',
        candidates: partialHits.slice(0, 5).map((h) => ({
          subjectId: h.subjectId,
          subSectionId: h.subSectionId,
          microTopicId: h.microTopicId,
          titleEn: h.titleEn,
          titleHi: h.titleHi,
        })),
        reason:
          partialHits.length === 1
            ? `Partial match only ("${q.topic}" -> "${partialHits[0].titleEn}"); requires explicit Admin review.`
            : `Ambiguous legacy topic "${q.topic}" matches ${partialHits.length} micro-topics; Admin review required.`,
      };
    }

    return {
      questionId: q.id,
      legacySubject: q.subject,
      legacyTopic: q.topic,
      status: 'unmapped',
      reason: `No canonical micro-topic found for "${q.topic}" under ${q.subject}.`,
    };
  });
}

export interface AdminSyllabusValidationDashboardStats {
  totalActiveTopics: number;
  topicsWithoutNotes: number;
  topicsWithoutQuestions: number;
  questionsMissingCanonicalTags: number;
  questionsWithInvalidCanonicalTags: number;
  aiGeneratedAwaitingReview: number;
  duplicateQuestionCount: number;
  unmappedLegacyCount: number;
  verifiedCountByMicroTopic: Record<string, number>;
}

export function computeAdminSyllabusValidationStats(
  catalog: SyllabusCatalog,
  questions: QuestionDoc[],
  notes: SyllabusNoteDoc[]
): AdminSyllabusValidationDashboardStats {
  const activeTopics = flattenSyllabusCatalog(catalog, { includeArchived: false });
  const topicById = new Map(activeTopics.map((t) => [t.microTopicId, t]));

  const noteTopicIds = new Set(
    notes.filter((n) => !n.archived).map((n) => n.microTopicId)
  );
  const verifiedCountByMicroTopic: Record<string, number> = {};
  const anyQuestionTopicIds = new Set<string>();

  let questionsMissingCanonicalTags = 0;
  let questionsWithInvalidCanonicalTags = 0;
  let aiGeneratedAwaitingReview = 0;

  const seenStems = new Set<string>();
  let duplicateQuestionCount = 0;

  for (const q of questions) {
    const stemKey = `${q.subject}|${String(q.questionEn || '').trim().toLowerCase().replace(/\s+/g, ' ')}`;
    if (seenStems.has(stemKey)) {
      duplicateQuestionCount += 1;
    } else {
      seenStems.add(stemKey);
    }

    if (
      q.verificationStatus === 'ai_generated_unverified' ||
      q.verificationStatus === 'pending_review'
    ) {
      aiGeneratedAwaitingReview += 1;
    }

    if (!q.subjectId || !q.subSectionId || !q.microTopicId) {
      questionsMissingCanonicalTags += 1;
      continue;
    }

    const matched = topicById.get(q.microTopicId);
    if (
      !matched ||
      matched.subjectId !== q.subjectId ||
      matched.subSectionId !== q.subSectionId
    ) {
      questionsWithInvalidCanonicalTags += 1;
      continue;
    }

    anyQuestionTopicIds.add(q.microTopicId);
    if (
      q.verificationStatus === 'verified_pyq' ||
      q.verificationStatus === 'admin_verified' ||
      !q.verificationStatus
    ) {
      verifiedCountByMicroTopic[q.microTopicId] =
        (verifiedCountByMicroTopic[q.microTopicId] ?? 0) + 1;
    }
  }

  let topicsWithoutNotes = 0;
  let topicsWithoutQuestions = 0;
  for (const t of activeTopics) {
    if (!noteTopicIds.has(t.microTopicId)) topicsWithoutNotes += 1;
    if (!anyQuestionTopicIds.has(t.microTopicId)) topicsWithoutQuestions += 1;
  }

  return {
    totalActiveTopics: activeTopics.length,
    topicsWithoutNotes,
    topicsWithoutQuestions,
    questionsMissingCanonicalTags,
    questionsWithInvalidCanonicalTags,
    aiGeneratedAwaitingReview,
    duplicateQuestionCount,
    unmappedLegacyCount: questionsMissingCanonicalTags,
    verifiedCountByMicroTopic,
  };
}

export function formatVerificationBadgeLabel(
  status?: QuestionVerificationStatus
): { label: string; isVerified: boolean } {
  switch (status) {
    case 'verified_pyq':
      return { label: 'Verified PYQ', isVerified: true };
    case 'admin_verified':
      return { label: 'Admin Verified', isVerified: true };
    case 'ai_generated_unverified':
      return { label: 'AI Practice (Unverified)', isVerified: false };
    case 'pending_review':
      return { label: 'Pending Admin Review', isVerified: false };
    case 'rejected':
      return { label: 'Rejected', isVerified: false };
    default:
      return { label: 'Bank Question', isVerified: true };
  }
}
