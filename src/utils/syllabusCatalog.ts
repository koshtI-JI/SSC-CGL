import { SUBJECT_LABELS, type QuestionDoc, type SubjectKey } from '../types/exam';
import { MICRO_SYLLABUS_CHAPTERS, type MicroSyllabusChapter } from './dreamPostCatalog';

export const SYLLABUS_SUBJECT_ORDER: SubjectKey[] = [
  'quant',
  'reasoning',
  'english',
  'ga',
];

export interface SyllabusGroup {
  subject: SubjectKey;
  label: string;
  shortLabel: string;
  chapters: MicroSyllabusChapter[];
}

export function getGroupedSyllabusChapters(searchQuery: string = ''): SyllabusGroup[] {
  const needle = searchQuery.trim().toLowerCase();

  return SYLLABUS_SUBJECT_ORDER.map((subject) => {
    const meta = SUBJECT_LABELS[subject];
    const subjectMatches =
      needle.length > 0 &&
      (meta.en.toLowerCase().includes(needle) ||
        meta.short.toLowerCase().includes(needle) ||
        subject.toLowerCase().includes(needle));

    const chapters = MICRO_SYLLABUS_CHAPTERS.filter((ch) => {
      if (ch.subject !== subject) return false;
      if (!needle || subjectMatches) return true;
      if (ch.title.toLowerCase().includes(needle)) return true;
      if (ch.slug.toLowerCase().includes(needle)) return true;
      return ch.aliases.some((al) => al.toLowerCase().includes(needle));
    });

    return {
      subject,
      label: meta.en,
      shortLabel: meta.short,
      chapters,
    };
  }).filter((group) => group.chapters.length > 0);
}

export function flattenGroupedSyllabusChapters(groups: SyllabusGroup[]): MicroSyllabusChapter[] {
  const flat: MicroSyllabusChapter[] = [];
  for (const g of groups) {
    flat.push(...g.chapters);
  }
  return flat;
}

export function findSyllabusChapterByValue(
  value: string,
  subjectHint?: SubjectKey
): MicroSyllabusChapter | null {
  const clean = value.trim().toLowerCase();
  if (!clean) return null;

  const candidates = subjectHint
    ? MICRO_SYLLABUS_CHAPTERS.filter((ch) => ch.subject === subjectHint)
    : MICRO_SYLLABUS_CHAPTERS;

  const exact = candidates.find(
    (ch) => ch.title.toLowerCase() === clean || ch.slug.toLowerCase() === clean
  );
  if (exact) return exact;

  const aliasExact = candidates.find((ch) =>
    ch.aliases.some((al) => al.toLowerCase() === clean)
  );
  if (aliasExact) return aliasExact;

  return (
    candidates.find(
      (ch) =>
        ch.title.toLowerCase().includes(clean) ||
        ch.aliases.some((al) => al.toLowerCase().includes(clean) || clean.includes(al.toLowerCase()))
    ) ?? null
  );
}

const GENERIC_TOPIC_TOKENS = new Set([
  'general',
  'general awareness',
  'general knowledge',
  'general studies',
  'ga',
  'gk',
  'gs',
  'misc',
  'miscellaneous',
  'other',
  'all',
  'practice',
]);

export function doesQuestionMatchSyllabusSelection(params: {
  question: Pick<QuestionDoc, 'subject' | 'topic'>;
  targetSubject: SubjectKey;
  targetTopic: string;
  targetChapter?: MicroSyllabusChapter | null;
}): boolean {
  if (params.question.subject !== params.targetSubject) return false;
  const qTopicClean = String(params.question.topic || '').trim().toLowerCase();
  const targetClean = String(params.targetTopic || '').trim().toLowerCase();
  if (!qTopicClean || !targetClean) return false;

  if (qTopicClean === targetClean) return true;

  const chapter =
    params.targetChapter ?? findSyllabusChapterByValue(params.targetTopic, params.targetSubject);
  const qResolved = findSyllabusChapterByValue(qTopicClean, params.question.subject);

  if (chapter && qResolved) {
    return chapter.slug === qResolved.slug;
  }

  if (chapter) {
    if (
      qTopicClean === chapter.title.toLowerCase() ||
      qTopicClean === chapter.slug.toLowerCase() ||
      chapter.aliases.some((alias) => qTopicClean === alias.toLowerCase())
    ) {
      return true;
    }
  }

  return false;
}

export type TopicTagIssueKind =
  | 'missing_topic'
  | 'generic_topic'
  | 'subject_mismatch'
  | 'non_canonical_topic';

export interface TopicTagDiagnosticItem {
  questionId: string;
  subject: SubjectKey;
  topic: string;
  issue: TopicTagIssueKind;
  detail: string;
}

export interface TopicTagQualityReport {
  totalQuestions: number;
  canonicalTaggedCount: number;
  missingTopicCount: number;
  genericTopicCount: number;
  subjectMismatchCount: number;
  nonCanonicalTopicCount: number;
  issues: TopicTagDiagnosticItem[];
}

export function computeTopicTagQualityReport(questions: QuestionDoc[]): TopicTagQualityReport {
  const issues: TopicTagDiagnosticItem[] = [];
  let canonicalTaggedCount = 0;
  let missingTopicCount = 0;
  let genericTopicCount = 0;
  let subjectMismatchCount = 0;
  let nonCanonicalTopicCount = 0;

  for (const q of questions) {
    const rawTopic = String(q.topic || '').trim();
    const lowerTopic = rawTopic.toLowerCase();

    if (!rawTopic) {
      missingTopicCount += 1;
      issues.push({
        questionId: q.id,
        subject: q.subject,
        topic: '(empty)',
        issue: 'missing_topic',
        detail: 'Missing topic tag.',
      });
      continue;
    }

    if (GENERIC_TOPIC_TOKENS.has(lowerTopic)) {
      genericTopicCount += 1;
      issues.push({
        questionId: q.id,
        subject: q.subject,
        topic: rawTopic,
        issue: 'generic_topic',
        detail: `Generic topic "${rawTopic}" should be tagged to a specific syllabus chapter.`,
      });
      continue;
    }

    const sameSubjectMatch = findSyllabusChapterByValue(rawTopic, q.subject);
    if (sameSubjectMatch) {
      canonicalTaggedCount += 1;
      continue;
    }

    const crossSubjectMatch = findSyllabusChapterByValue(rawTopic);
    if (crossSubjectMatch && crossSubjectMatch.subject !== q.subject) {
      subjectMismatchCount += 1;
      issues.push({
        questionId: q.id,
        subject: q.subject,
        topic: rawTopic,
        issue: 'subject_mismatch',
        detail: `Topic "${rawTopic}" maps to ${SUBJECT_LABELS[crossSubjectMatch.subject].short}, not ${SUBJECT_LABELS[q.subject].short}.`,
      });
      continue;
    }

    nonCanonicalTopicCount += 1;
    issues.push({
      questionId: q.id,
      subject: q.subject,
      topic: rawTopic,
      issue: 'non_canonical_topic',
      detail: `Non-canonical topic tag "${rawTopic}" does not match an official syllabus chapter.`,
    });
  }

  return {
    totalQuestions: questions.length,
    canonicalTaggedCount,
    missingTopicCount,
    genericTopicCount,
    subjectMismatchCount,
    nonCanonicalTopicCount,
    issues,
  };
}
