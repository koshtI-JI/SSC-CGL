import {
  CURRENT_AFFAIRS_CAPSULES,
  CURRENT_AFFAIRS_MCQS,
  type CurrentAffairsCapsuleItem,
  type CurrentAffairsCategory,
  type CurrentAffairsMcqItem,
} from '../data/currentAffairsCapsule';

const STORAGE_KEY_PREFIX = 'getcgl_ca_revised_v1_';

export function filterCurrentAffairsCapsules(params: {
  items?: CurrentAffairsCapsuleItem[];
  category: CurrentAffairsCategory | 'all';
  query: string;
  onlyHighYield?: boolean;
}): CurrentAffairsCapsuleItem[] {
  const source = params.items ?? CURRENT_AFFAIRS_CAPSULES;
  const q = params.query.trim().toLowerCase();

  return source.filter((item) => {
    if (params.category !== 'all' && item.category !== params.category) return false;
    if (params.onlyHighYield && !item.highYield) return false;
    if (!q) return true;
    const hay = `${item.titleEn} ${item.titleHi} ${item.summaryEn} ${item.summaryHi} ${item.examPointer} ${item.monthLabel}`.toLowerCase();
    return hay.includes(q);
  });
}

export function selectRapidCurrentAffairsQuiz(params: {
  mcqs?: CurrentAffairsMcqItem[];
  category: CurrentAffairsCategory | 'all';
  limit?: number;
}): CurrentAffairsMcqItem[] {
  const source = params.mcqs ?? CURRENT_AFFAIRS_MCQS;
  const filtered =
    params.category === 'all'
      ? source
      : source.filter((m) => m.category === params.category);
  const limit = Math.max(1, params.limit ?? 10);
  return filtered.slice(0, limit);
}

export function scoreCurrentAffairsQuiz(
  questions: CurrentAffairsMcqItem[],
  answers: Record<string, number>
): {
  total: number;
  attempted: number;
  correct: number;
  wrong: number;
  marks20: number;
  accuracyPercent: number;
} {
  let attempted = 0;
  let correct = 0;
  let wrong = 0;

  for (const q of questions) {
    const picked = answers[q.id];
    if (typeof picked === 'number') {
      attempted += 1;
      if (picked === q.correctIndex) correct += 1;
      else wrong += 1;
    }
  }

  // Standard SSC Tier-I marking: +2 correct, -0.5 wrong
  const marks20 = Math.round((correct * 2 - wrong * 0.5) * 100) / 100;
  const accuracyPercent = attempted > 0 ? Math.round((correct / attempted) * 100) : 0;

  return {
    total: questions.length,
    attempted,
    correct,
    wrong,
    marks20,
    accuracyPercent,
  };
}

export function loadRevisedCapsuleIds(uid: string): string[] {
  if (typeof localStorage === 'undefined') return [];
  try {
    const raw = localStorage.getItem(`${STORAGE_KEY_PREFIX}${uid}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export function toggleRevisedCapsuleId(uid: string, capsuleId: string): string[] {
  const current = new Set(loadRevisedCapsuleIds(uid));
  if (current.has(capsuleId)) {
    current.delete(capsuleId);
  } else {
    current.add(capsuleId);
  }
  const next = Array.from(current);
  if (typeof localStorage !== 'undefined') {
    try {
      localStorage.setItem(`${STORAGE_KEY_PREFIX}${uid}`, JSON.stringify(next));
    } catch {
      // Ignore storage quota errors
    }
  }
  return next;
}
