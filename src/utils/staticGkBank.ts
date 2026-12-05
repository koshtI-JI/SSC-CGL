import gkBankRaw from '../data/gkBank.json';
import { enrichBuiltInQuestionSeed } from '../data/canonicalStarterTags';
import type { DifficultyLevel, QuestionDoc, QuestionInput } from '../types/exam';

export interface StaticGkEntry extends QuestionInput {
  seedId: string;
}

const STATIC_GK_ENTRIES: StaticGkEntry[] = (gkBankRaw as StaticGkEntry[]).map((item) =>
  enrichBuiltInQuestionSeed({
    seedId: String(item.seedId),
    subject: 'ga' as const,
    topic: String(item.topic || 'Static GK & Awards'),
    difficulty: (['easy', 'medium', 'hard'].includes(item.difficulty)
      ? item.difficulty
      : 'medium') as DifficultyLevel,
    yearTag: item.yearTag || 'SSC CGL PYQ',
    source: item.source || 'Verified Static GK Bank',
    questionEn: String(item.questionEn),
    ...(item.questionHi ? { questionHi: String(item.questionHi) } : {}),
    optionsEn: [...item.optionsEn] as [string, string, string, string],
    ...(item.optionsHi ? { optionsHi: [...item.optionsHi] as [string, string, string, string] } : {}),
    correctIndex: ([0, 1, 2, 3].includes(item.correctIndex) ? item.correctIndex : 0) as 0 | 1 | 2 | 3,
    ...(item.explanationEn ? { explanationEn: String(item.explanationEn) } : {}),
    ...(item.explanationHi ? { explanationHi: String(item.explanationHi) } : {}),
    ...(item.shortTrick ? { shortTrick: String(item.shortTrick) } : {}),
  })
);

const CHAPTER_ALIASES: Record<string, string[]> = {
  History: [
    'history',
    'ancient',
    'medieval',
    'modern history',
    'mughal',
    'vedic',
    'freedom struggle',
    'indus',
    'battle',
    'satyagraha',
  ],
  'Polity & Constitution': [
    'polity',
    'constitution',
    'article',
    'parliament',
    'fundamental rights',
    'amendment',
    'schedule',
    'writs',
    'supreme court',
  ],
  Geography: [
    'geography',
    'indian geography',
    'river',
    'rivers',
    'monsoon',
    'mountain',
    'solar',
    'national park',
    'lake',
    'kosi',
    'ganga',
  ],
  Economy: [
    'economy',
    'economics',
    'indian economy',
    'rbi',
    'fiscal',
    'gdp',
    'budget',
    'five year plan',
    'five-year plan',
    'gst',
    'lorenz',
  ],
  Physics: ['physics', 'optics', 'electricity', 'force', 'si unit', 'refraction', 'ammeter', 'charge'],
  Chemistry: ['chemistry', 'acid', 'periodic', 'chemical', 'alloy', 'brass', 'plaster', 'gypsum'],
  Biology: ['biology', 'vitamin', 'cell', 'disease', 'plant', 'human body', 'blood group', 'universal donor', 'mitochondria'],
  'Static GK & Awards': [
    'static gk',
    'art & culture',
    'art and culture',
    'dance',
    'kathak',
    'birju maharaj',
    'festival',
    'award',
    'books',
    'sports',
    'current affairs',
  ],
};

function shuffleInPlace<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function matchesAliasPhrase(query: string, alias: string): boolean {
  const cleanQuery = query.trim().toLowerCase();
  const cleanAlias = alias.trim().toLowerCase();
  if (!cleanQuery || !cleanAlias) return false;
  if (cleanQuery === cleanAlias) return true;
  if (cleanAlias.length < 3) return false;
  const re = new RegExp(`(?:^|[^a-z0-9])${escapeRegex(cleanAlias)}(?:$|[^a-z0-9])`, 'i');
  return re.test(cleanQuery);
}

export function isGenericGaTopicRequest(chapter: string): boolean {
  const cleanChapter = String(chapter || '').trim().toLowerCase();
  return (
    !cleanChapter ||
    cleanChapter === 'general' ||
    cleanChapter === 'ga' ||
    cleanChapter === 'gk' ||
    cleanChapter === 'gs' ||
    cleanChapter === 'all ga' ||
    cleanChapter === 'all gk' ||
    cleanChapter === 'general awareness' ||
    cleanChapter === 'general knowledge' ||
    cleanChapter === 'general studies' ||
    cleanChapter.includes('general awareness') ||
    cleanChapter.includes('general knowledge') ||
    cleanChapter.includes('daily sectional') ||
    cleanChapter.includes('high-yield practice')
  );
}

export function resolveCanonicalStaticGkTopics(chapter: string): string[] {
  const cleanChapter = String(chapter || '').trim().toLowerCase();
  if (!cleanChapter || isGenericGaTopicRequest(cleanChapter)) return [];

  const matchedTopics = new Set<string>();
  for (const [canonicalTopic, aliases] of Object.entries(CHAPTER_ALIASES)) {
    const canonicalLower = canonicalTopic.toLowerCase();
    if (
      cleanChapter === canonicalLower ||
      matchesAliasPhrase(cleanChapter, canonicalLower) ||
      aliases.some((alias) => matchesAliasPhrase(cleanChapter, alias))
    ) {
      matchedTopics.add(canonicalTopic);
    }
  }

  if (matchedTopics.size === 0) {
    for (const entry of STATIC_GK_ENTRIES) {
      const entryTopicLower = entry.topic.trim().toLowerCase();
      if (entryTopicLower === cleanChapter) {
        matchedTopics.add(entry.topic);
      }
    }
  }

  return Array.from(matchedTopics);
}

export interface StaticGkSelectOptions {
  difficulty?: DifficultyLevel;
  shuffle?: boolean;
  allowBroadFallback?: boolean;
}

export interface StrictStaticGkSelectionResult {
  items: QuestionInput[];
  docs: QuestionDoc[];
  requestedCount: number;
  availableCount: number;
  matchedTopic: string | null;
  isGenericGa: boolean;
  exactMatch: boolean;
  shortfallMessage: string | null;
}

function toQuestionInput(entry: StaticGkEntry): QuestionInput {
  const { seedId: _seedId, ...qInput } = entry;
  return {
    ...qInput,
    optionsEn: [...qInput.optionsEn] as [string, string, string, string],
    ...(qInput.optionsHi
      ? { optionsHi: [...qInput.optionsHi] as [string, string, string, string] }
      : {}),
  };
}

function toQuestionDoc(entry: StaticGkEntry): QuestionDoc {
  const { seedId, ...qInput } = entry;
  return {
    id: seedId,
    ...qInput,
    optionsEn: [...qInput.optionsEn] as [string, string, string, string],
    ...(qInput.optionsHi
      ? { optionsHi: [...qInput.optionsHi] as [string, string, string, string] }
      : {}),
    createdBy: 'verified_static_gk_bank',
    createdAt: 1,
    updatedAt: 1,
  };
}

function orderStaticPool(
  pool: StaticGkEntry[],
  options?: StaticGkSelectOptions
): StaticGkEntry[] {
  const shouldShuffle = options?.shuffle !== false;
  const preferredDifficulty = options?.difficulty;
  const arranged = shouldShuffle ? shuffleInPlace(pool) : [...pool];
  if (!preferredDifficulty) return arranged;
  const diffMatched = arranged.filter((item) => item.difficulty === preferredDifficulty);
  const diffRest = arranged.filter((item) => item.difficulty !== preferredDifficulty);
  return [...diffMatched, ...diffRest];
}

export function fetchStrictStaticGKSelection(
  chapter: string,
  count: number,
  options?: StaticGkSelectOptions
): StrictStaticGkSelectionResult {
  const requestedCount = Math.max(1, Math.min(STATIC_GK_ENTRIES.length, Math.round(count || 5)));
  const cleanLabel = String(chapter || '').trim();
  const isGenericGa = isGenericGaTopicRequest(cleanLabel);
  const canonicalTopics = resolveCanonicalStaticGkTopics(cleanLabel);

  const exactPool = isGenericGa
    ? STATIC_GK_ENTRIES
    : canonicalTopics.length > 0
      ? STATIC_GK_ENTRIES.filter((entry) => canonicalTopics.includes(entry.topic))
      : [];

  const orderedExact = orderStaticPool(exactPool, options);
  const picked: StaticGkEntry[] = orderedExact.slice(0, requestedCount);

  if (options?.allowBroadFallback && picked.length < requestedCount) {
    const pickedIds = new Set(picked.map((p) => p.seedId));
    const remainder = orderStaticPool(
      STATIC_GK_ENTRIES.filter((entry) => !pickedIds.has(entry.seedId)),
      options
    );
    for (const item of remainder) {
      if (picked.length >= requestedCount) break;
      picked.push(item);
    }
  }

  const matchedTopic = isGenericGa
    ? 'General Awareness'
    : canonicalTopics[0] ?? (cleanLabel || null);
  const availableCount = exactPool.length;
  const exactMatch = isGenericGa || (picked.length > 0 && picked.length <= availableCount);

  let shortfallMessage: string | null = null;
  if (!isGenericGa && !options?.allowBroadFallback) {
    if (availableCount === 0) {
      shortfallMessage = `No verified questions found for "${cleanLabel || 'selected topic'}" in the General Awareness bank.`;
    } else if (availableCount < requestedCount) {
      shortfallMessage = `Only ${availableCount} verified "${matchedTopic || cleanLabel}" question(s) are available right now (requested ${requestedCount}).`;
    }
  }

  return {
    items: picked.map(toQuestionInput),
    docs: picked.map(toQuestionDoc),
    requestedCount,
    availableCount,
    matchedTopic,
    isGenericGa,
    exactMatch,
    shortfallMessage,
  };
}

export function getStaticGkTopicCounts(): Record<string, number> {
  const counts: Record<string, number> = {};
  for (const entry of STATIC_GK_ENTRIES) {
    counts[entry.topic] = (counts[entry.topic] ?? 0) + 1;
  }
  return counts;
}

/**
 * Returns true if the requested subject or topic belongs to General Awareness (GK/GS/History/Polity/etc.),
 * ensuring zero Groq API calls are made for factual GK questions.
 * Explicitly returns false when subject is set to 'quant', 'reasoning', or 'english'.
 */
export function isGeneralAwarenessSubjectOrTopic(subject?: string, topic?: string): boolean {
  const subClean = String(subject || '').trim().toLowerCase();
  if (
    subClean === 'ga' ||
    subClean === 'gk' ||
    subClean === 'gs' ||
    subClean === 'general awareness' ||
    subClean === 'general knowledge' ||
    subClean === 'general studies'
  ) {
    return true;
  }
  if (subClean === 'quant' || subClean === 'reasoning' || subClean === 'english') {
    return false;
  }

  const topicClean = String(topic || '').trim().toLowerCase();
  if (!topicClean) return false;
  if (isGenericGaTopicRequest(topicClean) || topicClean.includes('general science')) {
    return true;
  }

  return resolveCanonicalStaticGkTopics(topicClean).length > 0;
}

/**
 * Fetches verified, hallucination-free static General Awareness questions strictly matching the requested chapter/sub-topic.
 * Never pads unrelated topics unless `options.allowBroadFallback` is explicitly set to true.
 */
export function fetchStaticGKQuestions(
  chapter: string,
  count: number,
  options?: StaticGkSelectOptions
): QuestionInput[] {
  return fetchStrictStaticGKSelection(chapter, count, options).items;
}

/**
 * Same verified static GK selector returning normalized QuestionDoc[] with deterministic seed IDs
 * (`static_gk_01`...) so tests can launch directly into TcsIonTestEngine without extra Firestore writes.
 */
export function fetchStaticGKQuestionDocs(
  chapter: string,
  count: number,
  options?: StaticGkSelectOptions
): QuestionDoc[] {
  return fetchStrictStaticGKSelection(chapter, count, options).docs;
}

export function getAllStaticGkQuestionDocs(): QuestionDoc[] {
  return STATIC_GK_ENTRIES.map(toQuestionDoc);
}
