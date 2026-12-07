export type CalcDrillMode = 'mixed' | 'squares' | 'cubes' | 'tables' | 'fractions' | 'roots';

export interface CalcDrillQuestion {
  id: string;
  mode: Exclude<CalcDrillMode, 'mixed'>;
  prompt: string;
  answer: number;
  tolerance: number;
  unitLabel: string;
  hint: string;
}

export interface CalcDrillStats {
  sessionsCompleted: number;
  totalCorrect: number;
  totalAttempted: number;
  bestQpm: number;
  bestStreak: number;
  lastPlayedAtMs: number | null;
}

const CALC_STATS_STORAGE_PREFIX = 'getcgl_calc_drill_stats_v1_';
const memoryCalcStats = new Map<string, CalcDrillStats>();

interface FractionEntry {
  num: number;
  den: number;
  pct: number;
  displayFraction: string;
  tip: string;
}

const SSC_FRACTION_BENCHMARKS: FractionEntry[] = [
  { num: 1, den: 2, pct: 50, displayFraction: '1/2', tip: '1/2 = 50%' },
  { num: 1, den: 3, pct: 33.33, displayFraction: '1/3', tip: '1/3 = 33.33% (33 1/3%)' },
  { num: 2, den: 3, pct: 66.67, displayFraction: '2/3', tip: '2/3 = 66.67% (66 2/3%)' },
  { num: 1, den: 4, pct: 25, displayFraction: '1/4', tip: '1/4 = 25%' },
  { num: 3, den: 4, pct: 75, displayFraction: '3/4', tip: '3/4 = 75%' },
  { num: 1, den: 5, pct: 20, displayFraction: '1/5', tip: '1/5 = 20%' },
  { num: 1, den: 6, pct: 16.67, displayFraction: '1/6', tip: '1/6 = 16.67% (16 2/3%)' },
  { num: 5, den: 6, pct: 83.33, displayFraction: '5/6', tip: '5/6 = 83.33% (100% − 16.67%)' },
  { num: 1, den: 7, pct: 14.28, displayFraction: '1/7', tip: '1/7 = 14.28% (7 × 2 = 14, 14 × 2 = 28)' },
  { num: 2, den: 7, pct: 28.57, displayFraction: '2/7', tip: '2/7 = 28.57%' },
  { num: 3, den: 7, pct: 42.85, displayFraction: '3/7', tip: '3/7 = 42.85%' },
  { num: 4, den: 7, pct: 57.14, displayFraction: '4/7', tip: '4/7 = 57.14%' },
  { num: 1, den: 8, pct: 12.5, displayFraction: '1/8', tip: '1/8 = 12.5%' },
  { num: 3, den: 8, pct: 37.5, displayFraction: '3/8', tip: '3/8 = 37.5% (3 × 12.5%)' },
  { num: 5, den: 8, pct: 62.5, displayFraction: '5/8', tip: '5/8 = 62.5% (5 × 12.5%)' },
  { num: 7, den: 8, pct: 87.5, displayFraction: '7/8', tip: '7/8 = 87.5% (100% − 12.5%)' },
  { num: 1, den: 9, pct: 11.11, displayFraction: '1/9', tip: '1/9 = 11.11%' },
  { num: 4, den: 9, pct: 44.44, displayFraction: '4/9', tip: '4/9 = 44.44%' },
  { num: 5, den: 9, pct: 55.56, displayFraction: '5/9', tip: '5/9 = 55.56%' },
  { num: 1, den: 11, pct: 9.09, displayFraction: '1/11', tip: '1/11 = 9.09% (9 table)' },
  { num: 5, den: 11, pct: 45.45, displayFraction: '5/11', tip: '5/11 = 45.45%' },
  { num: 1, den: 12, pct: 8.33, displayFraction: '1/12', tip: '1/12 = 8.33% (half of 1/6)' },
  { num: 5, den: 12, pct: 41.67, displayFraction: '5/12', tip: '5/12 = 41.67%' },
  { num: 7, den: 12, pct: 58.33, displayFraction: '7/12', tip: '7/12 = 58.33%' },
  { num: 1, den: 13, pct: 7.69, displayFraction: '1/13', tip: '1/13 = 7.69%' },
  { num: 1, den: 14, pct: 7.14, displayFraction: '1/14', tip: '1/14 = 7.14% (half of 14.28%)' },
  { num: 1, den: 15, pct: 6.67, displayFraction: '1/15', tip: '1/15 = 6.67%' },
  { num: 1, den: 16, pct: 6.25, displayFraction: '1/16', tip: '1/16 = 6.25%' },
  { num: 3, den: 16, pct: 18.75, displayFraction: '3/16', tip: '3/16 = 18.75%' },
  { num: 5, den: 16, pct: 31.25, displayFraction: '5/16', tip: '5/16 = 31.25%' },
];

function hashSeed(seed: string): number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i += 1) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619) >>> 0;
  }
  return h;
}

function pickFromRange(seedNum: number, min: number, max: number): number {
  const span = Math.max(1, max - min + 1);
  return min + (seedNum % span);
}

/**
 * Generates an SSC-focused rapid calculation question cleanly without AI or network dependencies.
 */
export function buildCalculationPrompt(
  mode: CalcDrillMode,
  seed: string
): CalcDrillQuestion {
  const h1 = hashSeed(seed);
  const h2 = hashSeed(`${seed}_alt`);
  const modesPool: Array<Exclude<CalcDrillMode, 'mixed'>> = [
    'squares',
    'cubes',
    'tables',
    'fractions',
    'roots',
  ];
  const resolvedMode: Exclude<CalcDrillMode, 'mixed'> =
    mode === 'mixed' ? modesPool[h1 % modesPool.length] : mode;

  if (resolvedMode === 'squares') {
    const n = pickFromRange(h1, 12, 49);
    const ans = n * n;
    const baseTip =
      n >= 40
        ? `Base 50 trick: (50 − ${n})² = ${(50 - n) * (50 - n)}, prefix 25 − ${50 - n} = ${25 - (50 - n)}`
        : `${n} × ${n} = ${ans}`;
    return {
      id: `sq_${n}_${h2 % 999}`,
      mode: 'squares',
      prompt: `${n}² = ?`,
      answer: ans,
      tolerance: 0,
      unitLabel: '',
      hint: baseTip,
    };
  }

  if (resolvedMode === 'cubes') {
    const n = pickFromRange(h1, 5, 25);
    const ans = n * n * n;
    return {
      id: `cb_${n}_${h2 % 999}`,
      mode: 'cubes',
      prompt: `${n}³ = ?`,
      answer: ans,
      tolerance: 0,
      unitLabel: '',
      hint: `${n}² (${n * n}) × ${n} = ${ans}`,
    };
  }

  if (resolvedMode === 'tables') {
    const a = pickFromRange(h1, 12, 29);
    const b = pickFromRange(h2, 4, 19);
    const ans = a * b;
    return {
      id: `tb_${a}x${b}`,
      mode: 'tables',
      prompt: `${a} × ${b} = ?`,
      answer: ans,
      tolerance: 0,
      unitLabel: '',
      hint: `${a} × 10 + ${a} × (${b} − 10) or break ${a} into tens & units = ${ans}`,
    };
  }

  if (resolvedMode === 'fractions') {
    const entry = SSC_FRACTION_BENCHMARKS[h1 % SSC_FRACTION_BENCHMARKS.length];
    return {
      id: `fr_${entry.num}_${entry.den}_${h2 % 999}`,
      mode: 'fractions',
      prompt: `${entry.displayFraction} = ? %`,
      answer: entry.pct,
      tolerance: 0.08,
      unitLabel: '%',
      hint: entry.tip,
    };
  }

  // roots
  const useCubeRoot = h2 % 3 === 0;
  if (useCubeRoot) {
    const n = pickFromRange(h1, 6, 20);
    const cube = n * n * n;
    return {
      id: `cbrt_${cube}`,
      mode: 'roots',
      prompt: `∛${cube} = ?`,
      answer: n,
      tolerance: 0,
      unitLabel: '',
      hint: `Unit digit check + tens estimate ⇒ ${n}³ = ${cube}`,
    };
  }
  const n = pickFromRange(h1, 12, 45);
  const sq = n * n;
  return {
    id: `sqrt_${sq}`,
    mode: 'roots',
    prompt: `√${sq} = ?`,
    answer: n,
    tolerance: 0,
    unitLabel: '',
    hint: `${n}² = ${sq}`,
  };
}

export function checkCalculationAnswer(
  question: CalcDrillQuestion,
  rawInput: string
): { isCorrect: boolean; parsedValue: number | null } {
  const cleaned = rawInput.replace(/%/g, '').replace(/,/g, '').trim();
  if (!cleaned) return { isCorrect: false, parsedValue: null };
  const num = Number(cleaned);
  if (!Number.isFinite(num)) return { isCorrect: false, parsedValue: null };
  const diff = Math.abs(num - question.answer);
  return {
    isCorrect: diff <= Math.max(0.0001, question.tolerance),
    parsedValue: num,
  };
}

export function loadCalcDrillStats(uid: string): CalcDrillStats {
  const fallback: CalcDrillStats = {
    sessionsCompleted: 0,
    totalCorrect: 0,
    totalAttempted: 0,
    bestQpm: 0,
    bestStreak: 0,
    lastPlayedAtMs: null,
  };
  if (typeof localStorage !== 'undefined') {
    try {
      const raw = localStorage.getItem(`${CALC_STATS_STORAGE_PREFIX}${uid}`);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<CalcDrillStats>;
        return {
          sessionsCompleted: Number(parsed.sessionsCompleted) || 0,
          totalCorrect: Number(parsed.totalCorrect) || 0,
          totalAttempted: Number(parsed.totalAttempted) || 0,
          bestQpm: Number(parsed.bestQpm) || 0,
          bestStreak: Number(parsed.bestStreak) || 0,
          lastPlayedAtMs: typeof parsed.lastPlayedAtMs === 'number' ? parsed.lastPlayedAtMs : null,
        };
      }
    } catch {
      // Ignore storage error
    }
  }
  return memoryCalcStats.get(uid) ?? fallback;
}

export function recordCalcDrillResult(
  uid: string,
  params: {
    correctCount: number;
    totalCount: number;
    durationSec: number;
    sessionBestStreak?: number;
  }
): CalcDrillStats {
  const prev = loadCalcDrillStats(uid);
  const mins = Math.max(1 / 60, params.durationSec / 60);
  const qpm = Math.round((params.correctCount / mins) * 10) / 10;
  const next: CalcDrillStats = {
    sessionsCompleted: prev.sessionsCompleted + 1,
    totalCorrect: prev.totalCorrect + Math.max(0, params.correctCount),
    totalAttempted: prev.totalAttempted + Math.max(0, params.totalCount),
    bestQpm: Math.max(prev.bestQpm, qpm),
    bestStreak: Math.max(prev.bestStreak, params.sessionBestStreak ?? 0),
    lastPlayedAtMs: Date.now(),
  };
  memoryCalcStats.set(uid, next);
  if (typeof localStorage !== 'undefined') {
    try {
      localStorage.setItem(`${CALC_STATS_STORAGE_PREFIX}${uid}`, JSON.stringify(next));
    } catch {
      // Ignore storage quota issues
    }
  }
  return next;
}

export function clearCalcDrillStatsForUser(uid: string): void {
  memoryCalcStats.delete(uid);
  if (typeof localStorage !== 'undefined') {
    try {
      localStorage.removeItem(`${CALC_STATS_STORAGE_PREFIX}${uid}`);
    } catch {
      // Ignore storage errors
    }
  }
}
