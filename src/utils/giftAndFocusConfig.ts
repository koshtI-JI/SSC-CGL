export type StarredBucket = 'formula' | 'vocab' | 'topic';

export interface GiftAndFocusPreferences {
  nickname: string;
  targetExamName: string;
  targetDateIso: string; // YYYY-MM-DD or ''
  dailyNote: string;
  calmFocusMode: boolean; // hides cohort pressure & XP clutter on Today
  autoPopupQuizEnabled: boolean; // opt-in surprise flash quiz instead of interrupting reading
  customTreats: Record<string, string>;
}

export interface ExamCountdownResult {
  hasDate: boolean;
  daysRemaining: number | null;
  targetDateIso: string;
  phase: 'unset' | 'foundation' | 'speed_sprint' | 'final_revision' | 'exam_day';
  phaseLabel: string;
}

export interface MilestoneProgressInput {
  currentStreakDays: number;
  questionsAttempted: number;
  mocksCompleted: number;
  calcBestQpm: number;
  vocabMasteredCount: number;
}

export interface MilestoneRewardItem {
  id: string;
  title: string;
  requirementLabel: string;
  progressText: string;
  unlocked: boolean;
  rewardText: string;
}

const GIFT_PREFS_PREFIX = 'getcgl_study_gift_v1_';
const STARRED_PREFIX = 'getcgl_starred_revision_v1_';

const memoryGiftPrefs = new Map<string, GiftAndFocusPreferences>();
const memoryStarred = new Map<string, Record<StarredBucket, string[]>>();

export const DEFAULT_GIFT_PREFERENCES: GiftAndFocusPreferences = {
  nickname: '',
  targetExamName: 'SSC CGL 2026 Tier-I',
  targetDateIso: '',
  dailyNote: 'Roz thoda, par roz — consistency wins seats.',
  calmFocusMode: true,
  autoPopupQuizEnabled: false,
  customTreats: {
    streak_3: 'Guilt-free chai / coffee break treat!',
    streak_7: 'Special Coffee & Long Walk Unlock!',
    questions_100: '100 PYQs Milestone — Sweet Treat Unlocked!',
    questions_500: '500 Questions Club — Surprise Dinner / Ice-Cream!',
    mocks_3: 'Mock Conqueror — Weekend Movie / Treat Unlock!',
    speed_qpm_10: 'Human Calculator Badge — Dessert Treat!',
  },
};

export function loadGiftPreferences(uid: string): GiftAndFocusPreferences {
  if (typeof localStorage !== 'undefined') {
    try {
      const raw = localStorage.getItem(`${GIFT_PREFS_PREFIX}${uid}`);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<GiftAndFocusPreferences>;
        return {
          nickname: typeof parsed.nickname === 'string' ? parsed.nickname : '',
          targetExamName:
            typeof parsed.targetExamName === 'string' && parsed.targetExamName.trim()
              ? parsed.targetExamName
              : DEFAULT_GIFT_PREFERENCES.targetExamName,
          targetDateIso: typeof parsed.targetDateIso === 'string' ? parsed.targetDateIso : '',
          dailyNote:
            typeof parsed.dailyNote === 'string'
              ? parsed.dailyNote
              : DEFAULT_GIFT_PREFERENCES.dailyNote,
          calmFocusMode:
            typeof parsed.calmFocusMode === 'boolean' ? parsed.calmFocusMode : true,
          autoPopupQuizEnabled: Boolean(parsed.autoPopupQuizEnabled),
          customTreats: {
            ...DEFAULT_GIFT_PREFERENCES.customTreats,
            ...(parsed.customTreats && typeof parsed.customTreats === 'object'
              ? parsed.customTreats
              : {}),
          },
        };
      }
    } catch {
      // Ignore malformed prefs
    }
  }
  return memoryGiftPrefs.get(uid) ?? {
    ...DEFAULT_GIFT_PREFERENCES,
    customTreats: { ...DEFAULT_GIFT_PREFERENCES.customTreats },
  };
}

export function saveGiftPreferences(
  uid: string,
  next: GiftAndFocusPreferences
): GiftAndFocusPreferences {
  const sanitized: GiftAndFocusPreferences = {
    nickname: next.nickname.trim().slice(0, 40),
    targetExamName: next.targetExamName.trim().slice(0, 60) || DEFAULT_GIFT_PREFERENCES.targetExamName,
    targetDateIso: next.targetDateIso.trim().slice(0, 10),
    dailyNote: next.dailyNote.trim().slice(0, 180),
    calmFocusMode: Boolean(next.calmFocusMode),
    autoPopupQuizEnabled: Boolean(next.autoPopupQuizEnabled),
    customTreats: { ...DEFAULT_GIFT_PREFERENCES.customTreats, ...(next.customTreats ?? {}) },
  };
  memoryGiftPrefs.set(uid, sanitized);
  if (typeof localStorage !== 'undefined') {
    try {
      localStorage.setItem(`${GIFT_PREFS_PREFIX}${uid}`, JSON.stringify(sanitized));
    } catch {
      // Ignore storage quota issues
    }
  }
  return sanitized;
}

export function computeExamCountdown(
  targetDateIso: string,
  nowMs = Date.now()
): ExamCountdownResult {
  const trimmed = targetDateIso.trim();
  if (!/^\d{4}-\d{2}-\d{2}$/.test(trimmed)) {
    return {
      hasDate: false,
      daysRemaining: null,
      targetDateIso: '',
      phase: 'unset',
      phaseLabel: 'Set Target Exam Date',
    };
  }
  const [y, m, d] = trimmed.split('-').map(Number);
  const targetMidnight = new Date(y, (m || 1) - 1, d || 1, 0, 0, 0, 0).getTime();
  const nowDate = new Date(nowMs);
  const todayMidnight = new Date(
    nowDate.getFullYear(),
    nowDate.getMonth(),
    nowDate.getDate(),
    0,
    0,
    0,
    0
  ).getTime();

  const daysRemaining = Math.round((targetMidnight - todayMidnight) / 86_400_000);
  if (daysRemaining <= 0) {
    return {
      hasDate: true,
      daysRemaining: 0,
      targetDateIso: trimmed,
      phase: 'exam_day',
      phaseLabel: 'Exam Window / Final Day',
    };
  }
  if (daysRemaining <= 15) {
    return {
      hasDate: true,
      daysRemaining,
      targetDateIso: trimmed,
      phase: 'final_revision',
      phaseLabel: 'Last-Minute Revision Sprint',
    };
  }
  if (daysRemaining <= 60) {
    return {
      hasDate: true,
      daysRemaining,
      targetDateIso: trimmed,
      phase: 'speed_sprint',
      phaseLabel: 'Mock + Speed Building Phase',
    };
  }
  return {
    hasDate: true,
    daysRemaining,
    targetDateIso: trimmed,
    phase: 'foundation',
    phaseLabel: 'Concept + PYQ Foundation',
  };
}

export function evaluateMilestoneRewards(
  input: MilestoneProgressInput,
  prefs: GiftAndFocusPreferences
): MilestoneRewardItem[] {
  const treats = { ...DEFAULT_GIFT_PREFERENCES.customTreats, ...(prefs.customTreats ?? {}) };

  return [
    {
      id: 'streak_3',
      title: '3-Day Consistency',
      requirementLabel: 'Maintain a 3-day active study streak',
      progressText: `${Math.min(3, input.currentStreakDays)}/3 days`,
      unlocked: input.currentStreakDays >= 3,
      rewardText: treats.streak_3,
    },
    {
      id: 'questions_100',
      title: 'Century Solver',
      requirementLabel: 'Attempt 100 SSC practice or mock questions',
      progressText: `${Math.min(100, input.questionsAttempted)}/100 Qs`,
      unlocked: input.questionsAttempted >= 100,
      rewardText: treats.questions_100,
    },
    {
      id: 'streak_7',
      title: '7-Day Discipline Week',
      requirementLabel: 'Maintain a 7-day study streak',
      progressText: `${Math.min(7, input.currentStreakDays)}/7 days`,
      unlocked: input.currentStreakDays >= 7,
      rewardText: treats.streak_7,
    },
    {
      id: 'mocks_3',
      title: 'Full Mock Finisher',
      requirementLabel: 'Complete 3 timed mocks or sectionals',
      progressText: `${Math.min(3, input.mocksCompleted)}/3 mocks`,
      unlocked: input.mocksCompleted >= 3,
      rewardText: treats.mocks_3,
    },
    {
      id: 'speed_qpm_10',
      title: 'Speed Booster Ace',
      requirementLabel: 'Hit 10+ correct/min in Calculation Speed Drill',
      progressText: `${input.calcBestQpm.toFixed(1)}/10.0 QPM`,
      unlocked: input.calcBestQpm >= 10,
      rewardText: treats.speed_qpm_10,
    },
    {
      id: 'questions_500',
      title: '500 Questions Club',
      requirementLabel: 'Attempt 500 questions across mocks & drills',
      progressText: `${Math.min(500, input.questionsAttempted)}/500 Qs`,
      unlocked: input.questionsAttempted >= 500,
      rewardText: treats.questions_500,
    },
  ];
}

function loadStarredStore(uid: string): Record<StarredBucket, string[]> {
  if (typeof localStorage !== 'undefined') {
    try {
      const raw = localStorage.getItem(`${STARRED_PREFIX}${uid}`);
      if (raw) {
        const parsed = JSON.parse(raw) as Partial<Record<StarredBucket, string[]>>;
        return {
          formula: Array.isArray(parsed.formula) ? parsed.formula : [],
          vocab: Array.isArray(parsed.vocab) ? parsed.vocab : [],
          topic: Array.isArray(parsed.topic) ? parsed.topic : [],
        };
      }
    } catch {
      // Ignore storage error
    }
  }
  return memoryStarred.get(uid) ?? { formula: [], vocab: [], topic: [] };
}

function saveStarredStore(uid: string, store: Record<StarredBucket, string[]>): void {
  memoryStarred.set(uid, store);
  if (typeof localStorage !== 'undefined') {
    try {
      localStorage.setItem(`${STARRED_PREFIX}${uid}`, JSON.stringify(store));
    } catch {
      // Ignore
    }
  }
}

export function loadStarredIds(uid: string, bucket: StarredBucket): string[] {
  return [...loadStarredStore(uid)[bucket]];
}

export function toggleStarredId(uid: string, bucket: StarredBucket, id: string): string[] {
  const store = loadStarredStore(uid);
  const set = new Set(store[bucket]);
  if (set.has(id)) {
    set.delete(id);
  } else {
    set.add(id);
  }
  store[bucket] = Array.from(set);
  saveStarredStore(uid, store);
  return [...store[bucket]];
}

export function clearGiftAndStarredForUser(uid: string): void {
  memoryGiftPrefs.delete(uid);
  memoryStarred.delete(uid);
  if (typeof localStorage !== 'undefined') {
    try {
      localStorage.removeItem(`${GIFT_PREFS_PREFIX}${uid}`);
      localStorage.removeItem(`${STARRED_PREFIX}${uid}`);
    } catch {
      // Ignore storage errors
    }
  }
}
