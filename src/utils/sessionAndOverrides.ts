import type {
  CorrectedQuestionOverrideDoc,
  MockTestDoc,
  QuestionDoc,
  RevisionItemDoc,
  SubjectKey,
} from '../types/exam';
import { MICRO_SYLLABUS_CHAPTERS } from './dreamPostCatalog';
import {
  DEFAULT_SYLLABUS_CATALOG,
  flattenSyllabusCatalog,
  type SyllabusCatalog,
  type SyllabusNoteDoc,
} from './syllabusTaxonomy';
import type { GroupRoomDoc } from './groupTestEngine';

/** Strict continuous offline duration (1 minute) required before auto-logout. */
export const OFFLINE_AUTO_LOGOUT_MS = 60_000;

/** Active-session threshold between random pop-up reward quizzes (2 hours). */
export const POPUP_QUIZ_ACTIVE_INTERVAL_MS = 2 * 60 * 60 * 1000;

/** Max compressed data-URL length permitted for student profile pictures. */
export const MAX_AVATAR_DATA_URL_LENGTH = 70_000;

export const SYSTEM_PLACEHOLDER_UIDS = new Set([
  'admin_preview',
  'dummy_student',
  'test_dummy',
]);

export function isSystemPlaceholderUid(uid: string | undefined | null): boolean {
  const clean = typeof uid === 'string' ? uid.trim().toLowerCase() : '';
  return !clean || SYSTEM_PLACEHOLDER_UIDS.has(clean);
}

/**
 * Evaluates whether a student session has remained continuously offline for >= 60s.
 * Tab switching / focus loss NEVER triggers auto-logout.
 */
export function shouldTriggerOfflineAutoLogout(params: {
  isOnline: boolean;
  offlineSinceMs: number | null;
  nowMs: number;
  thresholdMs?: number;
  isExamActive?: boolean;
}): boolean {
  if (params.isOnline) return false;
  if (params.isExamActive) return false;
  if (params.offlineSinceMs === null || !Number.isFinite(params.offlineSinceMs)) return false;
  const limit = params.thresholdMs ?? OFFLINE_AUTO_LOGOUT_MS;
  return params.nowMs - params.offlineSinceMs >= limit;
}

/**
 * Ensures Admin telemetry, proctoring, and leaderboard never display preview/system
 * placeholder users, while always allowing real cohort students (including damini_01 and demo_123).
 * When `allowedCohortUids` (from live VIP invites) is supplied, records outside real VIP accounts are excluded.
 */
export function isRealCohortStudentUid(
  uid: string | undefined | null,
  allowedCohortUids?: ReadonlySet<string> | readonly string[]
): boolean {
  const clean = typeof uid === 'string' ? uid.trim() : '';
  if (!clean) return false;
  if (SYSTEM_PLACEHOLDER_UIDS.has(clean.toLowerCase())) return false;
  if (allowedCohortUids) {
    const set =
      allowedCohortUids instanceof Set ? allowedCohortUids : new Set(allowedCohortUids);
    if (set.size > 0 && !set.has(clean)) return false;
  }
  return true;
}

export function filterRealCohortRecords<T>(
  records: readonly T[],
  getUid: (item: T) => string | undefined | null,
  allowedCohortUids?: ReadonlySet<string> | readonly string[]
): T[] {
  return records.filter((item) => isRealCohortStudentUid(getUid(item), allowedCohortUids));
}

export function applyOverrideToQuestion(
  q: QuestionDoc,
  override?: CorrectedQuestionOverrideDoc | null
): QuestionDoc {
  if (!override) return q;
  return {
    ...q,
    subject: override.subject ?? q.subject,
    topic: override.topic || q.topic,
    difficulty: override.difficulty ?? q.difficulty,
    questionEn: override.questionEn || q.questionEn,
    questionHi: override.questionHi ?? q.questionHi,
    optionsEn:
      Array.isArray(override.optionsEn) && override.optionsEn.length === 4
        ? ([...override.optionsEn] as [string, string, string, string])
        : q.optionsEn,
    optionsHi:
      Array.isArray(override.optionsHi) && override.optionsHi.length === 4
        ? ([...override.optionsHi] as [string, string, string, string])
        : q.optionsHi,
    correctIndex: override.correctIndex ?? q.correctIndex,
    explanationEn: override.explanationEn ?? q.explanationEn,
    explanationHi: override.explanationHi ?? q.explanationHi,
    shortTrick: override.shortTrick ?? q.shortTrick,
  };
}

export function applyCorrectedQuestionOverrides(
  questions: readonly QuestionDoc[],
  correctedById:
    | Readonly<Record<string, CorrectedQuestionOverrideDoc>>
    | ReadonlyMap<string, CorrectedQuestionOverrideDoc>
): QuestionDoc[] {
  return questions.map((q) => {
    const ov =
      correctedById instanceof Map
        ? correctedById.get(q.id)
        : (correctedById as Readonly<Record<string, CorrectedQuestionOverrideDoc>>)[q.id];
    return applyOverrideToQuestion(q, ov);
  });
}

export function isValidAvatarDataUrl(url: unknown): url is string {
  if (typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (!trimmed || trimmed.length > MAX_AVATAR_DATA_URL_LENGTH) return false;
  return /^data:image\/(jpeg|jpg|png|webp);base64,[A-Za-z0-9+/=]+$/i.test(trimmed);
}


export type GlobalSearchCategory =
  | 'all'
  | 'mock'
  | 'syllabus'
  | 'question'
  | 'note'
  | 'formula'
  | 'vault'
  | 'group';

export type GlobalSearchTierFilter = 'all' | 'tier1' | 'tier2';

export interface GlobalSearchFormulaEntry {
  id: string;
  subject: SubjectKey;
  topic: string;
  title: string;
  titleHi?: string;
  content: string;
}

const CORE_FORMULA_SEARCH_INDEX: GlobalSearchFormulaEntry[] = [
  { id: 'f_alg', subject: 'quant', topic: 'Algebra', title: 'Reciprocal Identities (x + 1/x)', titleHi: 'व्युत्क्रम सूत्र', content: 'x^2 + 1/x^2 = k^2 - 2; x^3 + 1/x^3 = k^3 - 3k' },
  { id: 'f_trig', subject: 'quant', topic: 'Trigonometry', title: 'SSC Favourite Trig Identities & Max/Min', titleHi: 'त्रिकोणमिति के प्रमुख सूत्र', content: 'sec^2 - tan^2 = 1; max a sin + b cos = sqrt(a^2 + b^2)' },
  { id: 'f_geom', subject: 'quant', topic: 'Geometry', title: 'Circle & Triangle Quick Theorems', titleHi: 'वृत्त और त्रिभुज प्रमेय', content: 'PA x PB = PC x PD = PT^2; Incenter 90 + A/2' },
  { id: 'f_mens', subject: 'quant', topic: 'Mensuration', title: '3D Volume & Ratio Shortcuts', titleHi: '3D क्षेत्रमिति आयतन सूत्र', content: 'Cylinder : Cone : Hemisphere = 3 : 1 : 2; Frustum volume' },
  { id: 'f_pl', subject: 'quant', topic: 'Profit & Loss', title: 'Successive Discount & Dishonest Shopkeeper', titleHi: 'क्रमिक छूट और लाभ-हानि', content: 'x + y - xy/100; CP/MP = (100 - D)/(100 + P)' },
  { id: 'f_sici', subject: 'quant', topic: 'SI & CI', title: 'CI-SI Difference (2-Yr & 3-Yr)', titleHi: 'चक्रवृद्धि ब्याज अंतर', content: 'D2 = P(r/100)^2; D3 = P(r/100)^2 * (3 + r/100)' },
  { id: 'f_eng_gram', subject: 'english', topic: 'Grammar', title: 'Subject-Verb Agreement & Conditionals', titleHi: 'अंग्रेजी व्याकरण नियम', content: 'Neither/nor, No sooner...than, Hardly...when, 3rd conditional' },
  { id: 'f_reas_syl', subject: 'reasoning', topic: 'Syllogism', title: 'Syllogism & Seating Arrangement Rules', titleHi: 'न्याय निगमन नियम', content: '100-50 rule, complementary either-or pair, circular seating' },
  { id: 'f_ga_art', subject: 'ga', topic: 'Polity', title: 'Important Constitutional Articles (12–368)', titleHi: 'महत्वपूर्ण संविधान अनुच्छेद', content: 'Art 14, 19, 21, 32, 44, 72, 110, 148, 280, 352, 356, 360, 368' },
];

export type GlobalSearchMatch =
  | {
      kind: 'mock';
      id: string;
      title: string;
      subtitle: string;
      subject?: SubjectKey | 'full';
      tier?: 'tier1' | 'tier2' | 'both';
      score?: number;
      test: MockTestDoc;
    }
  | {
      kind: 'syllabus';
      id: string;
      title: string;
      subtitle: string;
      subject: SubjectKey;
      slug: string;
      microTopicId?: string;
      tier?: 'tier1' | 'tier2' | 'both';
      score?: number;
    }
  | {
      kind: 'question';
      id: string;
      title: string;
      subtitle: string;
      subject: SubjectKey;
      questionId: string;
      topic: string;
      tier?: 'tier1' | 'tier2' | 'both';
      score?: number;
    }
  | {
      kind: 'note';
      id: string;
      title: string;
      subtitle: string;
      subject: SubjectKey;
      noteId: string;
      microTopicId: string;
      tier?: 'tier1' | 'tier2' | 'both';
      score?: number;
    }
  | {
      kind: 'formula';
      id: string;
      title: string;
      subtitle: string;
      subject: SubjectKey;
      topic: string;
      tier?: 'tier1' | 'tier2' | 'both';
      score?: number;
    }
  | {
      kind: 'vault';
      id: string;
      title: string;
      subtitle: string;
      questionId: string;
      subject: SubjectKey;
      tier?: 'tier1' | 'tier2' | 'both';
      score?: number;
    }
  | {
      kind: 'group';
      id: string;
      title: string;
      subtitle: string;
      roomId: string;
      roomCode: string;
      tier?: 'tier1' | 'tier2' | 'both';
      score?: number;
    };

function scoreTextMatch(needle: string, tokens: string[], primary: string, secondary: string): number {
  const p = primary.toLowerCase();
  const s = secondary.toLowerCase();
  if (p === needle) return 100;
  if (p.startsWith(needle)) return 85;
  if (p.includes(needle)) return 70;
  if (s.includes(needle)) return 55;
  if (tokens.length > 1) {
    const combined = `${p} ${s}`;
    let matched = 0;
    for (const tok of tokens) {
      if (tok.length >= 2 && combined.includes(tok)) matched += 1;
    }
    if (matched === tokens.length) return 45;
    if (matched > 0 && matched >= Math.ceil(tokens.length * 0.6)) return 25;
  }
  return 0;
}

export function searchGlobalStudyItems(params: {
  query: string;
  tests: readonly MockTestDoc[];
  revisionItems: readonly RevisionItemDoc[];
  questionsMap?: Readonly<Record<string, QuestionDoc>>;
  questionsList?: readonly QuestionDoc[];
  notes?: readonly SyllabusNoteDoc[];
  formulas?: readonly GlobalSearchFormulaEntry[];
  groupRooms?: readonly GroupRoomDoc[];
  syllabusCatalog?: SyllabusCatalog;
  categoryFilter?: GlobalSearchCategory;
  tierFilter?: GlobalSearchTierFilter;
  subjectFilter?: 'all' | SubjectKey;
  limitPerKind?: number;
}): GlobalSearchMatch[] {
  const needle = params.query.trim().toLowerCase();
  const tokens = needle.split(/\s+/).filter(Boolean);
  const limit = Math.max(1, params.limitPerKind ?? 6);
  const cat = params.categoryFilter ?? 'all';
  const tierFilter = params.tierFilter ?? 'all';
  const subFilter = params.subjectFilter ?? 'all';

  const passesSubject = (sub?: SubjectKey | 'full'): boolean => {
    if (subFilter === 'all') return true;
    return sub === subFilter;
  };
  const passesTier = (tier?: 'tier1' | 'tier2' | 'both'): boolean => {
    if (tierFilter === 'all') return true;
    if (!tier || tier === 'both') return true;
    return tier === tierFilter;
  };

  if (!needle) {
    return params.tests
      .filter((t) => passesSubject(t.subjectScope))
      .slice(0, 5)
      .map((t) => ({
        kind: 'mock' as const,
        id: `mock_${t.id}`,
        title: t.title,
        subtitle: `${t.questionCount} Qs · ${t.durationMinutes} min${t.topicTag ? ` · ${t.topicTag}` : ''}`,
        subject: t.subjectScope,
        tier: t.assessmentType === 'tier2_full_mock' ? 'tier2' : 'tier1',
        score: 50,
        test: t,
      }));
  }

  const results: GlobalSearchMatch[] = [];

  // 1. Mock Tests (Daily, Custom, Sectional, Tier-I, Tier-II)
  if (cat === 'all' || cat === 'mock') {
    const hits: GlobalSearchMatch[] = [];
    for (const t of params.tests) {
      const tier: 'tier1' | 'tier2' | 'both' =
        t.assessmentType === 'tier2_full_mock' || t.title.toLowerCase().includes('tier-ii')
          ? 'tier2'
          : 'tier1';
      if (!passesSubject(t.subjectScope) || !passesTier(tier)) continue;
      const sc = scoreTextMatch(
        needle,
        tokens,
        t.title,
        `${t.topicTag ?? ''} ${t.subjectScope} ${t.assessmentType ?? ''}`
      );
      if (sc > 0) {
        hits.push({
          kind: 'mock',
          id: `mock_${t.id}`,
          title: t.title,
          subtitle: `${t.questionCount} Qs · ${t.durationMinutes} min · ${tier === 'tier2' ? 'Tier-II' : 'Tier-I'}`,
          subject: t.subjectScope,
          tier,
          score: sc,
          test: t,
        });
      }
    }
    hits.sort((a, b) => (b.score ?? 0) - (a.score ?? 0));
    results.push(...hits.slice(0, limit));
  }

  // 2. Canonical Syllabus (EN + HI + Aliases + Tier-I/II) + Legacy Micro-Syllabus Chapters
  if (cat === 'all' || cat === 'syllabus') {
    const catalog = params.syllabusCatalog ?? DEFAULT_SYLLABUS_CATALOG;
    const flatTopics = flattenSyllabusCatalog(catalog);
    const subjectMetaById = new Map(catalog.subjects.map((s) => [s.subjectId, s]));
    const seenSlugs = new Set<string>();
    const hits: GlobalSearchMatch[] = [];

    for (const topic of flatTopics) {
      const subj = subjectMetaById.get(topic.subjectId);
      const tier: 'tier1' | 'tier2' | 'both' =
        subj?.tierApplicability === 'tier2_only' ? 'tier2' : 'both';
      if (!passesSubject(topic.examSubjectKey) || !passesTier(tier)) continue;
      const sc = scoreTextMatch(
        needle,
        tokens,
        `${topic.titleEn} ${topic.titleHi}`,
        `${topic.subjectTitleEn} ${topic.subjectTitleHi} ${topic.subSectionTitleEn} ${topic.aliases.join(' ')} ${topic.legacySlug ?? ''}`
      );
      if (sc > 0) {
        const slugKey = topic.legacySlug || topic.microTopicId;
        seenSlugs.add(slugKey);
        hits.push({
          kind: 'syllabus',
          id: `syl_${topic.microTopicId}`,
          title: `${topic.titleEn}${topic.titleHi && topic.titleHi !== topic.titleEn ? ` (${topic.titleHi})` : ''}`,
          subtitle: `${topic.subjectTitleEn} › ${topic.subSectionTitleEn}${tier === 'tier2' ? ' · Tier-II' : ''}`,
          subject: topic.examSubjectKey,
          slug: slugKey,
          microTopicId: topic.microTopicId,
          tier,
          score: sc,
        });
      }
    }

    for (const ch of MICRO_SYLLABUS_CHAPTERS) {
      if (seenSlugs.has(ch.slug) || !passesSubject(ch.subject)) continue;
      const sc = scoreTextMatch(
        needle,
        tokens,
        ch.title,
        `${ch.subject} ${ch.slug} ${(ch.aliases ?? []).join(' ')}`
      );
      if (sc > 0) {
        hits.push({
          kind: 'syllabus',
          id: `syl_${ch.slug}`,
          title: ch.title,
          subtitle: `Micro-Syllabus · ${ch.subject.toUpperCase()}`,
          subject: ch.subject,
          slug: ch.slug,
          tier: 'both',
          score: sc,
        });
      }
    }

    hits.sort((a, b) => (b.score ?? 0) - (a.score ?? 0));
    results.push(...hits.slice(0, limit));
  }

  // 3. Questions & Explanations
  if (cat === 'all' || cat === 'question') {
    const qList =
      params.questionsList ??
      (params.questionsMap ? Object.values(params.questionsMap) : []);
    const hits: GlobalSearchMatch[] = [];
    for (const q of qList) {
      if (q.verificationStatus === 'rejected') continue;
      if (!passesSubject(q.subject)) continue;
      const sc = scoreTextMatch(
        needle,
        tokens,
        `${q.questionEn} ${q.questionHi ?? ''}`,
        `${q.topic} ${q.explanationEn ?? ''} ${q.explanationHi ?? ''} ${q.yearTag ?? ''}`
      );
      if (sc > 0) {
        hits.push({
          kind: 'question',
          id: `q_${q.id}`,
          title: q.questionEn.slice(0, 100),
          subtitle: `Question Bank · ${q.subject.toUpperCase()} · ${q.topic}${q.yearTag ? ` · ${q.yearTag}` : ''}`,
          subject: q.subject,
          questionId: q.id,
          topic: q.topic,
          tier: q.yearTag?.toLowerCase().includes('tier-2') ? 'tier2' : 'both',
          score: sc,
        });
      }
    }
    hits.sort((a, b) => (b.score ?? 0) - (a.score ?? 0));
    results.push(...hits.slice(0, limit));
  }

  // 4. Notes & PDFs
  if ((cat === 'all' || cat === 'note') && params.notes && params.notes.length > 0) {
    const catalog = params.syllabusCatalog ?? DEFAULT_SYLLABUS_CATALOG;
    const topicById = new Map(flattenSyllabusCatalog(catalog).map((t) => [t.microTopicId, t]));
    const hits: GlobalSearchMatch[] = [];
    for (const note of params.notes) {
      if (note.archived) continue;
      const topicMeta = topicById.get(note.microTopicId);
      const sub: SubjectKey = topicMeta?.examSubjectKey ?? 'ga';
      if (!passesSubject(sub)) continue;
      const sc = scoreTextMatch(
        needle,
        tokens,
        note.title,
        `${note.summary ?? ''} ${note.content.slice(0, 300)} ${topicMeta?.titleEn ?? ''} ${topicMeta?.titleHi ?? ''}`
      );
      if (sc > 0) {
        hits.push({
          kind: 'note',
          id: `note_${note.noteId}`,
          title: note.title,
          subtitle: `${note.contentType === 'pdf_url' || note.contentType === 'pdf_data' ? 'PDF Note' : 'Study Note'} · ${topicMeta?.titleEn ?? note.microTopicId}`,
          subject: sub,
          noteId: note.noteId,
          microTopicId: note.microTopicId,
          tier: 'both',
          score: sc,
        });
      }
    }
    hits.sort((a, b) => (b.score ?? 0) - (a.score ?? 0));
    results.push(...hits.slice(0, limit));
  }

  // 5. Formula Sheet Items
  if (cat === 'all' || cat === 'formula') {
    const formulaSource = params.formulas ?? CORE_FORMULA_SEARCH_INDEX;
    const hits: GlobalSearchMatch[] = [];
    for (const f of formulaSource) {
      if (!passesSubject(f.subject)) continue;
      const sc = scoreTextMatch(
        needle,
        tokens,
        `${f.title} ${f.titleHi ?? ''}`,
        `${f.topic} ${f.content} ${f.subject}`
      );
      if (sc > 0) {
        hits.push({
          kind: 'formula',
          id: `formula_${f.id}`,
          title: f.title,
          subtitle: `Formula Sheet · ${f.topic} (${f.subject.toUpperCase()})`,
          subject: f.subject,
          topic: f.topic,
          tier: 'both',
          score: sc,
        });
      }
    }
    hits.sort((a, b) => (b.score ?? 0) - (a.score ?? 0));
    results.push(...hits.slice(0, limit));
  }

  // 6. Revision Vault Items
  if (cat === 'all' || cat === 'vault') {
    const hits: GlobalSearchMatch[] = [];
    for (const item of params.revisionItems) {
      if (!passesSubject(item.subject)) continue;
      const q = params.questionsMap?.[item.questionId];
      const sc = scoreTextMatch(
        needle,
        tokens,
        q?.questionEn ?? `${item.testTitle} (${item.subject})`,
        `${item.testTitle} ${item.subject} ${q?.topic ?? ''} ${q?.questionHi ?? ''}`
      );
      if (sc > 0) {
        hits.push({
          kind: 'vault',
          id: `vault_${item.id}`,
          title: q?.questionEn ? q.questionEn.slice(0, 95) : `${item.testTitle} (${item.subject})`,
          subtitle: `Revision Vault · ${q?.topic ?? item.subject.toUpperCase()}`,
          questionId: item.questionId,
          subject: item.subject,
          tier: 'both',
          score: sc,
        });
      }
    }
    hits.sort((a, b) => (b.score ?? 0) - (a.score ?? 0));
    results.push(...hits.slice(0, limit));
  }

  // 7. Group Exam History
  if ((cat === 'all' || cat === 'group') && params.groupRooms && params.groupRooms.length > 0) {
    const hits: GlobalSearchMatch[] = [];
    for (const room of params.groupRooms) {
      if (!passesSubject(room.config.subjectScope)) continue;
      const sc = scoreTextMatch(
        needle,
        tokens,
        room.config.title,
        `${room.roomCode} ${room.hostName} ${room.status} ${room.config.microTopicTitle ?? ''}`
      );
      if (sc > 0) {
        hits.push({
          kind: 'group',
          id: `grp_${room.roomId}`,
          title: room.config.title,
          subtitle: `Group Exam (${room.roomCode}) · ${room.status.toUpperCase()} · ${room.participants.length} joined`,
          roomId: room.roomId,
          roomCode: room.roomCode,
          tier: 'both',
          score: sc,
        });
      }
    }
    hits.sort((a, b) => (b.score ?? 0) - (a.score ?? 0));
    results.push(...hits.slice(0, limit));
  }

  return results.sort((a, b) => (b.score ?? 0) - (a.score ?? 0));
}

export function shouldTriggerPopupQuiz(params: {
  accumulatedActiveMs: number;
  lastTriggeredAtActiveMs: number;
  intervalMs?: number;
  isDisabledInExam?: boolean;
}): boolean {
  if (params.isDisabledInExam) return false;
  const interval = Math.max(60_000, params.intervalMs ?? POPUP_QUIZ_ACTIVE_INTERVAL_MS);
  return params.accumulatedActiveMs - params.lastTriggeredAtActiveMs >= interval;
}

export function pickPopupRewardQuestions(
  pool: readonly QuestionDoc[],
  seedStr: string,
  count = 2
): QuestionDoc[] {
  if (pool.length === 0 || count <= 0) return [];
  let h = 2166136261;
  for (let i = 0; i < seedStr.length; i += 1) {
    h ^= seedStr.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  const copy = [...pool];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    h = (Math.imul(h, 1664525) + 1013904223) >>> 0;
    const j = h % (i + 1);
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy.slice(0, Math.min(count, copy.length));
}

export function scorePopupRewardQuiz(
  questions: readonly QuestionDoc[],
  selectedIndices: Readonly<Record<string, number>>
): { correctCount: number; totalCount: number; xpAwarded: number } {
  if (questions.length === 0) {
    return { correctCount: 0, totalCount: 0, xpAwarded: 0 };
  }
  let correctCount = 0;
  for (const q of questions) {
    if (selectedIndices[q.id] === q.correctIndex) {
      correctCount += 1;
    }
  }
  const baseXp = correctCount * 10;
  const bonus = correctCount === questions.length ? 5 : 0;
  return {
    correctCount,
    totalCount: questions.length,
    xpAwarded: baseXp + bonus,
  };
}
