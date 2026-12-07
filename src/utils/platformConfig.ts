import type { CutoffBenchmarkConfig, SscCategoryKey } from '../types/exam';

export type ThemePreferenceMode = 'system' | 'light' | 'dark';

export interface PlatformConfig {
  appName: string;
  cohortName: string;
  defaultLanguage: 'en' | 'hi';
  strictCameraDefault: boolean;
  offlineAutoLogoutSec: number;
  dailyAutoMockEnabled: boolean;
  githubReportsEnabled: boolean;
  aiTutorEnabled: boolean;
  maintenanceBanner: string;
  activeCutoffCycle: string;
  activeCutoffCategory: SscCategoryKey;
  minFullMockQuestions: number;
  cutoffBenchmarks: CutoffBenchmarkConfig[];
  disableBuiltInQuestionBank: boolean;
  disableBuiltInMockTests: boolean;
  updatedAtMs: number;
}

export const DEFAULT_CUTOFF_BENCHMARKS: CutoffBenchmarkConfig[] = [
  {
    id: 'ref_2024_tier1_ur_list3',
    examCycle: 'SSC CGL 2024',
    tier: 'tier1',
    category: 'UR',
    postGroup: 'All Other Posts (Practice Target)',
    isOfficial: false,
    maxScore: 200,
    cutoffMarks: 153.5,
    sourceLabel: 'Historical Practice Reference (Unverified Official)',
    verifiedAt: '',
    readOnly: true,
  },
  {
    id: 'ref_2024_tier2_ur_paper1',
    examCycle: 'SSC CGL 2024',
    tier: 'tier2',
    category: 'UR',
    postGroup: 'Paper-I Practice Target',
    isOfficial: false,
    maxScore: 390,
    cutoffMarks: 315,
    sourceLabel: 'Historical Practice Target (Unverified Official)',
    verifiedAt: '',
    readOnly: true,
  },
];

export const DEFAULT_PLATFORM_CONFIG: PlatformConfig = {
  appName: 'Path to CGL',
  cohortName: 'SSC CGL VIP Cohort',
  defaultLanguage: 'en',
  strictCameraDefault: false,
  offlineAutoLogoutSec: 60,
  dailyAutoMockEnabled: true,
  githubReportsEnabled: true,
  aiTutorEnabled: true,
  maintenanceBanner: '',
  activeCutoffCycle: 'SSC CGL 2024',
  activeCutoffCategory: 'UR',
  minFullMockQuestions: 90,
  cutoffBenchmarks: DEFAULT_CUTOFF_BENCHMARKS,
  disableBuiltInQuestionBank: false,
  disableBuiltInMockTests: false,
  updatedAtMs: 0,
};

const VALID_CATEGORIES: SscCategoryKey[] = ['UR', 'OBC', 'EWS', 'SC', 'ST'];

export function normalizeCutoffBenchmarks(
  raw?: unknown
): CutoffBenchmarkConfig[] {
  if (!Array.isArray(raw)) {
    return DEFAULT_CUTOFF_BENCHMARKS.map((b) => ({ ...b }));
  }
  const seen = new Set<string>();
  const clean: CutoffBenchmarkConfig[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const obj = item as Partial<CutoffBenchmarkConfig>;
    const id = typeof obj.id === 'string' && obj.id.trim() ? obj.id.trim().slice(0, 64) : '';
    const examCycle =
      typeof obj.examCycle === 'string' && obj.examCycle.trim()
        ? obj.examCycle.trim().slice(0, 48)
        : '';
    if (!id || !examCycle || seen.has(id)) continue;
    const tier: 'tier1' | 'tier2' = obj.tier === 'tier2' ? 'tier2' : 'tier1';
    const category: SscCategoryKey = VALID_CATEGORIES.includes(obj.category as SscCategoryKey)
      ? (obj.category as SscCategoryKey)
      : 'UR';
    const maxScore = Number(obj.maxScore);
    const cutoffMarks = Number(obj.cutoffMarks);
    if (!Number.isFinite(maxScore) || maxScore <= 0 || !Number.isFinite(cutoffMarks) || cutoffMarks < 0) {
      continue;
    }
    seen.add(id);
    clean.push({
      id,
      examCycle,
      tier,
      category,
      postGroup:
        typeof obj.postGroup === 'string' && obj.postGroup.trim()
          ? obj.postGroup.trim().slice(0, 80)
          : 'General Cohort',
      isOfficial: Boolean(obj.isOfficial) && typeof obj.verifiedAt === 'string' && obj.verifiedAt.trim().length > 0,
      maxScore: Math.round(maxScore * 100) / 100,
      cutoffMarks: Math.round(Math.min(maxScore, cutoffMarks) * 100) / 100,
      sourceLabel:
        typeof obj.sourceLabel === 'string' && obj.sourceLabel.trim()
          ? obj.sourceLabel.trim().slice(0, 120)
          : 'Admin Configured',
      verifiedAt: typeof obj.verifiedAt === 'string' ? obj.verifiedAt.trim().slice(0, 24) : '',
      readOnly: Boolean(obj.readOnly),
    });
  }
  return clean;
}

export function normalizePlatformConfig(
  raw?: Partial<PlatformConfig> | null
): PlatformConfig {
  const src = raw ?? {};
  const sec = Number(src.offlineAutoLogoutSec);
  const clampedLogoutSec = Number.isFinite(sec)
    ? Math.max(30, Math.min(600, Math.round(sec)))
    : DEFAULT_PLATFORM_CONFIG.offlineAutoLogoutSec;

  const minFullMockRaw = Number(src.minFullMockQuestions);
  const minFullMockQuestions = Number.isFinite(minFullMockRaw)
    ? Math.max(25, Math.min(200, Math.round(minFullMockRaw)))
    : DEFAULT_PLATFORM_CONFIG.minFullMockQuestions;

  const activeCategory: SscCategoryKey = VALID_CATEGORIES.includes(
    src.activeCutoffCategory as SscCategoryKey
  )
    ? (src.activeCutoffCategory as SscCategoryKey)
    : DEFAULT_PLATFORM_CONFIG.activeCutoffCategory;

  return {
    appName:
      typeof src.appName === 'string' && src.appName.trim().length > 0
        ? src.appName.trim().slice(0, 80)
        : DEFAULT_PLATFORM_CONFIG.appName,
    cohortName:
      typeof src.cohortName === 'string' && src.cohortName.trim().length > 0
        ? src.cohortName.trim().slice(0, 80)
        : DEFAULT_PLATFORM_CONFIG.cohortName,
    defaultLanguage: src.defaultLanguage === 'hi' ? 'hi' : 'en',
    strictCameraDefault: Boolean(src.strictCameraDefault),
    offlineAutoLogoutSec: clampedLogoutSec,
    dailyAutoMockEnabled:
      typeof src.dailyAutoMockEnabled === 'boolean'
        ? src.dailyAutoMockEnabled
        : DEFAULT_PLATFORM_CONFIG.dailyAutoMockEnabled,
    githubReportsEnabled:
      typeof src.githubReportsEnabled === 'boolean'
        ? src.githubReportsEnabled
        : DEFAULT_PLATFORM_CONFIG.githubReportsEnabled,
    aiTutorEnabled:
      typeof src.aiTutorEnabled === 'boolean'
        ? src.aiTutorEnabled
        : DEFAULT_PLATFORM_CONFIG.aiTutorEnabled,
    maintenanceBanner:
      typeof src.maintenanceBanner === 'string'
        ? src.maintenanceBanner.trim().slice(0, 240)
        : '',
    activeCutoffCycle:
      typeof src.activeCutoffCycle === 'string' && src.activeCutoffCycle.trim()
        ? src.activeCutoffCycle.trim().slice(0, 48)
        : DEFAULT_PLATFORM_CONFIG.activeCutoffCycle,
    activeCutoffCategory: activeCategory,
    minFullMockQuestions,
    cutoffBenchmarks: normalizeCutoffBenchmarks(src.cutoffBenchmarks),
    disableBuiltInQuestionBank: Boolean(src.disableBuiltInQuestionBank),
    disableBuiltInMockTests: Boolean(src.disableBuiltInMockTests),
    updatedAtMs:
      typeof src.updatedAtMs === 'number' && Number.isFinite(src.updatedAtMs)
        ? src.updatedAtMs
        : 0,
  };
}
