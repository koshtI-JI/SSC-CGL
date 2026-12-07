import { RICH_PASSAGE_DI_QUESTIONS } from '../data/sscRichPassageDiBank';
import type {
  CorrectedQuestionOverrideDoc,
  DifficultyLevel,
  MockTestDoc,
  QuestionDoc,
  QuestionInput,
  SubjectKey,
} from '../types/exam';
import { normalizeQuestionDoc } from '../utils/questionSchema';
import { applyCorrectedQuestionOverrides } from '../utils/sessionAndOverrides';
import { isCoreExamPoolQuestion } from '../utils/sscExamIntelligence';
import { doesQuestionMatchSyllabusSelection, findSyllabusChapterByValue } from '../utils/syllabusCatalog';
import { aiGenerateCustomTopicQuestions } from './aiClient';

export interface ComputerLessonCard {
  id: string;
  title: string;
  summary: string;
  bullets: string[];
}

export interface ComputerMcqItem {
  id: string;
  topic: string;
  question: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  explanation: string;
}

export interface ComputerLessonsDataset {
  version: number;
  totalQuestions: number;
  lessons: ComputerLessonCard[];
  questions: ComputerMcqItem[];
}

export interface LocalMockManifestEntry {
  id: string;
  title: string;
  examTier: 'tier1' | 'tier2';
  subjectScope: 'full' | SubjectKey;
  durationMinutes: number;
  positiveMarks: number;
  negativeMarks: number;
  questionCount: number;
  published: boolean;
  topicTag?: string;
}

export interface HybridQuestionRequest {
  tier: 'tier1' | 'tier2';
  subject: SubjectKey;
  topic?: string;
  microTopicId?: string;
  subTopicId?: string;
  subTopicTitle?: string;
  difficulty?: DifficultyLevel | 'all';
  count: number;
  allowAi?: boolean;
  firestoreQuestions?: QuestionDoc[];
  dynamicQuestions?: QuestionDoc[];
  overrides?: Record<string, CorrectedQuestionOverrideDoc> | Map<string, CorrectedQuestionOverrideDoc>;
  excludeIds?: Iterable<string>;
  onSaveDynamicQuestions?: (inputs: QuestionInput[]) => Promise<QuestionDoc[]>;
}

export interface HybridQuestionResult {
  questions: QuestionDoc[];
  fromBankCount: number;
  generatedCount: number;
  shortfallCount: number;
  usedAi: boolean;
  fallbackMessage: string | null;
}

export interface BuiltInContentSuppression {
  disableQuestionBank: boolean;
  disableMockTests: boolean;
}

const BUILTIN_SUPPRESSION_STORAGE_KEY = 'getcgl_builtin_suppression_v1';

function readPersistedBuiltInSuppression(): BuiltInContentSuppression {
  if (typeof localStorage === 'undefined') {
    return { disableQuestionBank: false, disableMockTests: false };
  }
  try {
    const raw = localStorage.getItem(BUILTIN_SUPPRESSION_STORAGE_KEY);
    if (!raw) return { disableQuestionBank: false, disableMockTests: false };
    const parsed = JSON.parse(raw) as Partial<BuiltInContentSuppression>;
    return {
      disableQuestionBank: Boolean(parsed?.disableQuestionBank),
      disableMockTests: Boolean(parsed?.disableMockTests),
    };
  } catch {
    return { disableQuestionBank: false, disableMockTests: false };
  }
}

let builtInSuppression: BuiltInContentSuppression = readPersistedBuiltInSuppression();
const builtInSuppressionListeners = new Set<(state: BuiltInContentSuppression) => void>();

export function getBuiltInContentSuppression(): BuiltInContentSuppression {
  return { ...builtInSuppression };
}

export function clearBuiltInContentCaches(): void {
  tierBankCache.clear();
  tierBankPromises.clear();
  mockManifestCache = null;
  mockManifestPromise = null;
  mockDetailCache.clear();
}

export function setBuiltInContentSuppression(
  next: Partial<BuiltInContentSuppression>
): BuiltInContentSuppression {
  const updated: BuiltInContentSuppression = {
    disableQuestionBank:
      typeof next.disableQuestionBank === 'boolean'
        ? next.disableQuestionBank
        : builtInSuppression.disableQuestionBank,
    disableMockTests:
      typeof next.disableMockTests === 'boolean'
        ? next.disableMockTests
        : builtInSuppression.disableMockTests,
  };
  const changed =
    updated.disableQuestionBank !== builtInSuppression.disableQuestionBank ||
    updated.disableMockTests !== builtInSuppression.disableMockTests;
  builtInSuppression = updated;
  if (typeof localStorage !== 'undefined') {
    try {
      localStorage.setItem(BUILTIN_SUPPRESSION_STORAGE_KEY, JSON.stringify(updated));
    } catch {
      // Ignore storage quota errors
    }
  }
  if (changed) {
    clearBuiltInContentCaches();
    for (const listener of builtInSuppressionListeners) {
      try {
        listener({ ...updated });
      } catch {
        // Isolate subscriber errors
      }
    }
  }
  return { ...updated };
}

export function subscribeBuiltInContentSuppression(
  listener: (state: BuiltInContentSuppression) => void
): () => void {
  builtInSuppressionListeners.add(listener);
  return () => {
    builtInSuppressionListeners.delete(listener);
  };
}

const tierBankCache = new Map<string, QuestionDoc[]>();
const tierBankPromises = new Map<string, Promise<QuestionDoc[]>>();
let mockManifestCache: LocalMockManifestEntry[] | null = null;
let mockManifestPromise: Promise<LocalMockManifestEntry[]> | null = null;
const mockDetailCache = new Map<string, MockTestDoc>();
let computerDatasetCache: ComputerLessonsDataset | null = null;
let computerDatasetPromise: Promise<ComputerLessonsDataset> | null = null;

const ALL_SUBJECTS: SubjectKey[] = ['quant', 'reasoning', 'english', 'ga'];

export function buildStaticDataUrl(relativePath: string, baseUrlOverride?: string): string {
  const envBase =
    typeof import.meta !== 'undefined' && import.meta.env && typeof import.meta.env.BASE_URL === 'string'
      ? import.meta.env.BASE_URL
      : '/';
  const rawBase = (baseUrlOverride ?? envBase).trim() || '/';
  const normalizedBase = rawBase.endsWith('/') ? rawBase : `${rawBase}/`;
  const cleanRel = relativePath.replace(/^\/+/, '');
  return `${normalizedBase}${cleanRel}`;
}

function safeNormalizeStaticQuestion(raw: Record<string, unknown>, idx: number, fallbackTier: 'tier1' | 'tier2'): QuestionDoc | null {
  const id = String(raw.id || raw.seedId || `static_${fallbackTier}_${idx}`);
  const norm = normalizeQuestionDoc(
    {
      ...raw,
      examTier: raw.examTier === 'tier2' ? 'tier2' : fallbackTier,
    },
    id
  );
  if (!norm) return null;
  return {
    ...norm,
    examTier: raw.examTier === 'tier2' ? 'tier2' : fallbackTier,
  };
}

export async function loadStaticSubjectBank(
  tier: 'tier1' | 'tier2',
  subject: SubjectKey,
  options?: { ignoreSuppression?: boolean }
): Promise<QuestionDoc[]> {
  if (builtInSuppression.disableQuestionBank && !options?.ignoreSuppression) {
    return [];
  }
  const cacheKey = `${tier}:${subject}`;
  const cached = tierBankCache.get(cacheKey);
  if (cached) return cached;

  const inflight = tierBankPromises.get(cacheKey);
  if (inflight) return inflight;

  const loader = (async (): Promise<QuestionDoc[]> => {
    if (typeof fetch === 'undefined' || typeof window === 'undefined') {
      return [];
    }
    try {
      const res = await fetch(buildStaticDataUrl(`data/${tier}/${subject}.json`));
      if (!res.ok) return [];
      const raw = (await res.json()) as unknown;
      if (!Array.isArray(raw)) return [];
      const mapped = raw
        .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
        .map((item, idx) => safeNormalizeStaticQuestion(item, idx, tier))
        .filter((q): q is QuestionDoc => q !== null);
      tierBankCache.set(cacheKey, mapped);
      return mapped;
    } catch {
      return [];
    } finally {
      tierBankPromises.delete(cacheKey);
    }
  })();

  tierBankPromises.set(cacheKey, loader);
  return loader;
}

export async function loadStaticQuestionsForTier(
  tier: 'tier1' | 'tier2',
  subject?: SubjectKey | 'all',
  overrides?: Record<string, CorrectedQuestionOverrideDoc> | Map<string, CorrectedQuestionOverrideDoc>,
  options?: { ignoreSuppression?: boolean }
): Promise<QuestionDoc[]> {
  if (builtInSuppression.disableQuestionBank && !options?.ignoreSuppression) {
    return [];
  }
  const subjectsToLoad: SubjectKey[] = subject && subject !== 'all' ? [subject] : ALL_SUBJECTS;
  const loadedArrays = await Promise.all(
    subjectsToLoad.map((sub) => loadStaticSubjectBank(tier, sub, options))
  );
  const byId = new Map<string, QuestionDoc>();
  for (const list of loadedArrays) {
    for (const q of list) {
      if (tier === 'tier1' && (q.examTier === 'tier2' || !isCoreExamPoolQuestion(q, 'tier1'))) {
        continue;
      }
      byId.set(q.id, q);
    }
  }
  // Ensure enriched reading passages (RC & Cloze) circulate consistently in the active English/Quant bank
  for (const rich of RICH_PASSAGE_DI_QUESTIONS) {
    if (subject && subject !== 'all' && rich.subject !== subject) continue;
    const richTier: 'tier1' | 'tier2' =
      rich.examTier === 'tier2' || rich.yearTag?.toLowerCase().includes('tier-ii')
        ? 'tier2'
        : 'tier1';
    if (tier === 'tier1' && richTier === 'tier2') continue;
    if (!byId.has(rich.id)) {
      byId.set(rich.id, { ...rich, examTier: richTier });
    }
  }
  const merged = Array.from(byId.values());
  return overrides ? applyCorrectedQuestionOverrides(merged, overrides) : merged;
}

export async function loadLocalMockManifest(
  tier: 'tier1' | 'tier2' | 'all' = 'all',
  options?: { ignoreSuppression?: boolean }
): Promise<MockTestDoc[]> {
  if (builtInSuppression.disableMockTests && !options?.ignoreSuppression) {
    return [];
  }
  if (!mockManifestCache) {
    if (!mockManifestPromise) {
      mockManifestPromise = (async () => {
        if (typeof fetch === 'undefined' || typeof window === 'undefined') return [];
        try {
          const res = await fetch(buildStaticDataUrl('data/mocks/manifest.json'));
          if (!res.ok) return [];
          const data = (await res.json()) as unknown;
          if (!Array.isArray(data)) return [];
          mockManifestCache = data as LocalMockManifestEntry[];
          return mockManifestCache;
        } catch {
          return [];
        } finally {
          mockManifestPromise = null;
        }
      })();
    }
    await mockManifestPromise;
  }

  const list = mockManifestCache ?? [];
  return list
    .filter((entry) => tier === 'all' || entry.examTier === tier)
    .map((entry) => ({
      id: entry.id,
      title: entry.title,
      subjectScope: entry.subjectScope,
      durationMinutes: entry.durationMinutes,
      positiveMarks: entry.positiveMarks,
      negativeMarks: entry.negativeMarks,
      questionIds: [],
      questionCount: entry.questionCount,
      published: entry.published,
      createdBy: 'offline_mock_bank',
      examTier: entry.examTier,
      assessmentType: entry.examTier === 'tier2' ? 'tier2_full_mock' : 'tier1_full_mock',
      topicTag: entry.topicTag,
      updatedAt: 1,
    }));
}

export async function loadLocalMockDetail(
  mockId: string,
  overrides?: Record<string, CorrectedQuestionOverrideDoc> | Map<string, CorrectedQuestionOverrideDoc>,
  options?: { ignoreSuppression?: boolean }
): Promise<{ test: MockTestDoc; questions: QuestionDoc[] } | null> {
  if (builtInSuppression.disableMockTests && !options?.ignoreSuppression) return null;
  if (!mockId || !/^mock_\d+$/i.test(mockId)) return null;
  if (typeof fetch === 'undefined' || typeof window === 'undefined') return null;

  let testDoc = mockDetailCache.get(mockId) ?? null;
  if (!testDoc) {
    try {
      const res = await fetch(buildStaticDataUrl(`data/mocks/${mockId}.json`));
      if (!res.ok) return null;
      const raw = (await res.json()) as {
        id: string;
        title: string;
        examTier?: 'tier1' | 'tier2';
        subjectScope?: 'full' | SubjectKey;
        durationMinutes?: number;
        positiveMarks?: number;
        negativeMarks?: number;
        questionCount?: number;
        published?: boolean;
        topicTag?: string;
        questionIds?: string[];
      };
      if (!raw || !Array.isArray(raw.questionIds) || raw.questionIds.length === 0) return null;
      const examTier = raw.examTier === 'tier2' ? 'tier2' : 'tier1';
      testDoc = {
        id: raw.id,
        title: raw.title,
        subjectScope: raw.subjectScope ?? 'full',
        durationMinutes: raw.durationMinutes ?? (examTier === 'tier2' ? 120 : 60),
        positiveMarks: raw.positiveMarks ?? (examTier === 'tier2' ? 3 : 2),
        negativeMarks: raw.negativeMarks ?? (examTier === 'tier2' ? 1 : 0.5),
        questionIds: raw.questionIds,
        questionCount: raw.questionIds.length,
        published: raw.published !== false,
        createdBy: 'offline_mock_bank',
        examTier,
        assessmentType: examTier === 'tier2' ? 'tier2_full_mock' : 'tier1_full_mock',
        topicTag: raw.topicTag,
        updatedAt: 1,
      };
      mockDetailCache.set(mockId, testDoc);
    } catch {
      return null;
    }
  }

  const tier = testDoc.examTier === 'tier2' ? 'tier2' : 'tier1';
  const bankQuestions = await loadStaticQuestionsForTier(tier, 'all', overrides);
  const byId = new Map(bankQuestions.map((q) => [q.id, q]));
  const orderedQuestions: QuestionDoc[] = [];
  for (const qid of testDoc.questionIds) {
    const found = byId.get(qid);
    if (found) orderedQuestions.push(found);
  }
  return { test: testDoc, questions: orderedQuestions };
}

export async function loadComputerLessonsData(): Promise<ComputerLessonsDataset> {
  if (computerDatasetCache) return computerDatasetCache;
  if (computerDatasetPromise) return computerDatasetPromise;

  computerDatasetPromise = (async () => {
    const empty: ComputerLessonsDataset = {
      version: 1,
      totalQuestions: 0,
      lessons: [],
      questions: [],
    };
    if (typeof fetch === 'undefined' || typeof window === 'undefined') return empty;
    try {
      const res = await fetch(buildStaticDataUrl('data/computer_lessons.json'));
      if (!res.ok) return empty;
      const raw = (await res.json()) as Partial<ComputerLessonsDataset>;
      const lessons = Array.isArray(raw.lessons) ? raw.lessons : [];
      const questions: ComputerMcqItem[] = Array.isArray(raw.questions)
        ? raw.questions
            .filter(
              (q): q is ComputerMcqItem =>
                Boolean(
                  q &&
                    typeof q.id === 'string' &&
                    typeof q.question === 'string' &&
                    Array.isArray(q.options) &&
                    q.options.length === 4
                )
            )
            .map((q) => ({
              id: q.id,
              topic: q.topic || 'Computer Knowledge',
              question: q.question,
              options: [
                String(q.options[0]),
                String(q.options[1]),
                String(q.options[2]),
                String(q.options[3]),
              ],
              correctIndex: ([0, 1, 2, 3].includes(Number(q.correctIndex))
                ? Number(q.correctIndex)
                : 0) as 0 | 1 | 2 | 3,
              explanation: q.explanation || '',
            }))
        : [];
      computerDatasetCache = {
        version: Number(raw.version) || 1,
        totalQuestions: questions.length,
        lessons,
        questions,
      };
      return computerDatasetCache;
    } catch {
      return empty;
    } finally {
      computerDatasetPromise = null;
    }
  })();

  return computerDatasetPromise;
}

function shuffleRandom<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy;
}

function isTierAllowedQuestion(q: QuestionDoc, tier: 'tier1' | 'tier2'): boolean {
  if (q.verificationStatus === 'rejected') return false;
  if (tier === 'tier1') {
    if (q.examTier === 'tier2') return false;
    if (q.yearTag && /tier[\s-]?2|tier[\s-]?ii/i.test(q.yearTag)) return false;
    if (!isCoreExamPoolQuestion(q, 'tier1')) return false;
    return true;
  }
  // Tier 2 accepts Tier 2 questions + general core merit pool (never excludes valid Tier-II items)
  return true;
}

function matchesTopicCriteria(
  q: QuestionDoc,
  params: {
    subject: SubjectKey;
    topic?: string;
    microTopicId?: string;
    subTopicId?: string;
    subTopicTitle?: string;
  }
): { exact: boolean; loose: boolean } {
  if (q.subject !== params.subject) return { exact: false, loose: false };
  const cleanSubTopicId = params.subTopicId?.trim().toLowerCase();
  const cleanSubTopicTitle = params.subTopicTitle?.trim().toLowerCase();
  const cleanMicroId = params.microTopicId?.trim().toLowerCase();
  const cleanTopic = params.topic?.trim().toLowerCase();

  if (cleanSubTopicId && q.subTopicId?.toLowerCase() === cleanSubTopicId) {
    return { exact: true, loose: true };
  }
  if (
    cleanSubTopicTitle &&
    (q.subTopicTitle?.toLowerCase() === cleanSubTopicTitle ||
      q.topic.toLowerCase().includes(cleanSubTopicTitle) ||
      q.questionEn.toLowerCase().includes(cleanSubTopicTitle))
  ) {
    return { exact: true, loose: true };
  }
  if (cleanMicroId && q.microTopicId?.toLowerCase() === cleanMicroId) {
    return { exact: !cleanSubTopicId && !cleanSubTopicTitle, loose: true };
  }

  if (!cleanTopic || cleanTopic === 'all' || cleanTopic === 'mixed') {
    return { exact: true, loose: true };
  }

  const chapter = findSyllabusChapterByValue(cleanTopic, params.subject);
  const syllabusMatched = doesQuestionMatchSyllabusSelection({
    question: q,
    targetSubject: params.subject,
    targetTopic: params.topic || '',
    targetChapter: chapter,
  });
  if (syllabusMatched) {
    return { exact: !cleanSubTopicId && !cleanSubTopicTitle, loose: true };
  }

  const qTopicLow = (q.topic || '').toLowerCase();
  const qSubTitleLow = (q.subTopicTitle || '').toLowerCase();
  if (
    qTopicLow.includes(cleanTopic) ||
    cleanTopic.includes(qTopicLow) ||
    (qSubTitleLow && qSubTitleLow.includes(cleanTopic))
  ) {
    return { exact: true, loose: true };
  }

  return { exact: false, loose: false };
}

export async function getHybridQuestions(
  params: HybridQuestionRequest
): Promise<HybridQuestionResult> {
  const targetCount = Math.max(1, Math.min(100, Math.round(params.count || 10)));
  const staticPool = await loadStaticQuestionsForTier(
    params.tier,
    params.subject,
    params.overrides
  );

  const combinedById = new Map<string, QuestionDoc>();
  for (const q of staticPool) combinedById.set(q.id, q);
  for (const q of params.firestoreQuestions ?? []) {
    if (q.subject === params.subject) combinedById.set(q.id, q);
  }
  for (const q of params.dynamicQuestions ?? []) {
    if (q.subject === params.subject) combinedById.set(q.id, q);
  }

  const allMerged = params.overrides
    ? applyCorrectedQuestionOverrides(Array.from(combinedById.values()), params.overrides)
    : Array.from(combinedById.values());

  const excludeSet = new Set(params.excludeIds ?? []);
  const tierPool = allMerged.filter(
    (q) =>
      q.subject === params.subject &&
      isTierAllowedQuestion(q, params.tier) &&
      !excludeSet.has(q.id) &&
      (!params.difficulty || params.difficulty === 'all' || q.difficulty === params.difficulty)
  );

  const exactMatches: QuestionDoc[] = [];
  const looseMatches: QuestionDoc[] = [];
  const hasSpecificTopic = Boolean(
    (params.topic && params.topic.trim() && params.topic.trim().toLowerCase() !== 'all') ||
      params.microTopicId ||
      params.subTopicId ||
      params.subTopicTitle
  );

  for (const q of tierPool) {
    if (!hasSpecificTopic) {
      exactMatches.push(q);
      continue;
    }
    const res = matchesTopicCriteria(q, params);
    if (res.exact) exactMatches.push(q);
    else if (res.loose) looseMatches.push(q);
  }

  const chosen: QuestionDoc[] = [];
  const seenIds = new Set<string>();
  const pushUnique = (list: QuestionDoc[]) => {
    for (const item of shuffleRandom(list)) {
      if (chosen.length >= targetCount) break;
      if (seenIds.has(item.id)) continue;
      seenIds.add(item.id);
      chosen.push(item);
    }
  };

  pushUnique(exactMatches);
  if (chosen.length < targetCount && looseMatches.length > 0) {
    pushUnique(looseMatches);
  }

  const fromBankCount = chosen.length;
  let generatedCount = 0;
  let usedAi = false;

  // Step 2: Only invoke AI for exact shortfall when requested
  if (chosen.length < targetCount && params.allowAi !== false) {
    let remaining = targetCount - chosen.length;
    const topicLabel = params.subTopicTitle || params.topic || params.subject.toUpperCase();
    const existingStems = chosen.map((q) => q.questionEn);

    while (remaining > 0) {
      const batchSize = Math.min(20, remaining);
      usedAi = true;
      const aiRes = await aiGenerateCustomTopicQuestions({
        tier: params.tier,
        subject: params.subject,
        topic: topicLabel,
        subTopicTitle: params.subTopicTitle,
        count: batchSize,
        existingStems,
      });
      if (!aiRes.ok || aiRes.questions.length === 0) {
        break;
      }

      const stampedInputs: QuestionInput[] = aiRes.questions.map((inp) => ({
        ...inp,
        examTier: params.tier,
        ...(params.microTopicId ? { microTopicId: params.microTopicId } : {}),
        ...(params.subTopicId ? { subTopicId: params.subTopicId } : {}),
        ...(params.subTopicTitle ? { subTopicTitle: params.subTopicTitle } : {}),
      }));

      let savedDocs: QuestionDoc[] = [];
      if (params.onSaveDynamicQuestions) {
        try {
          savedDocs = await params.onSaveDynamicQuestions(stampedInputs);
        } catch {
          savedDocs = [];
        }
      }
      if (savedDocs.length === 0) {
        savedDocs = stampedInputs.map((inp, idx) => ({
          ...inp,
          id: `dyn_${Date.now()}_${idx}_${Math.random().toString(36).slice(2, 6)}`,
          createdBy: 'ai_hybrid_bank',
          createdAt: Date.now(),
          updatedAt: Date.now(),
        }));
      }

      for (const docItem of savedDocs) {
        if (chosen.length >= targetCount) break;
        if (seenIds.has(docItem.id)) continue;
        seenIds.add(docItem.id);
        chosen.push(docItem);
        existingStems.push(docItem.questionEn);
        generatedCount += 1;
      }
      remaining = targetCount - chosen.length;
      if (savedDocs.length < batchSize) {
        break;
      }
    }
  }

  // Step 3: If difficulty filter starved exact bank and AI didn't cover it, check broader difficulty bank
  if (chosen.length < targetCount && params.difficulty && params.difficulty !== 'all') {
    const relaxed = allMerged.filter(
      (q) =>
        q.subject === params.subject &&
        isTierAllowedQuestion(q, params.tier) &&
        !excludeSet.has(q.id) &&
        !seenIds.has(q.id) &&
        (!hasSpecificTopic || matchesTopicCriteria(q, params).loose)
    );
    pushUnique(relaxed);
  }

  const shortfallCount = Math.max(0, targetCount - chosen.length);
  const fallbackMessage =
    shortfallCount > 0
      ? `Is topic ke questions abhi generate nahi ho sakte, abhi sirf ${chosen.length} questions available hain.`
      : null;

  return {
    questions: chosen,
    fromBankCount,
    generatedCount,
    shortfallCount,
    usedAi,
    fallbackMessage,
  };
}

export function buildQuestionBankExportJson(
  questions: readonly QuestionDoc[],
  meta?: { exportedBy?: string; scopeLabel?: string }
): string {
  const payload = {
    app: 'Path to CGL',
    exportedAtIso: new Date().toISOString(),
    exportedBy: meta?.exportedBy || 'admin',
    scope: meta?.scopeLabel || 'all',
    totalQuestions: questions.length,
    questions: questions.map((q) => ({
      id: q.id,
      subject: q.subject,
      topic: q.topic,
      subTopicId: q.subTopicId,
      subTopicTitle: q.subTopicTitle,
      examTier: q.examTier || 'tier1',
      difficulty: q.difficulty,
      yearTag: q.yearTag,
      source: q.source,
      verificationStatus: q.verificationStatus || 'admin_verified',
      questionEn: q.questionEn,
      questionHi: q.questionHi,
      optionsEn: q.optionsEn,
      optionsHi: q.optionsHi,
      correctIndex: q.correctIndex,
      explanationEn: q.explanationEn,
      explanationHi: q.explanationHi,
      shortTrick: q.shortTrick,
    })),
  };
  return JSON.stringify(payload, null, 2);
}
