import type { SscCategoryKey } from '../types/exam';

export type PredictorTier = 'tier1' | 'tier2';
export type PostEligibilityStatus = 'safe' | 'borderline' | 'gap';

export interface SscPostCutoffSpec {
  id: string;
  postName: string;
  department: string;
  payLevel: string;
  gradePay: string;
  tier1Cutoffs: Record<SscCategoryKey, number>;
  tier2Cutoffs: Record<SscCategoryKey, number>;
}

export interface EvaluatedPostCutoff {
  spec: SscPostCutoffSpec;
  cutoffMarks: number;
  maxMarks: number;
  deltaMarks: number;
  progressPercent: number;
  status: PostEligibilityStatus;
  statusLabel: string;
}

export interface PostCutoffPredictionSummary {
  tier: PredictorTier;
  category: SscCategoryKey;
  score: number;
  maxMarks: number;
  estimatedPercentile: number;
  safeCount: number;
  borderlineCount: number;
  highestUnlockedPost: EvaluatedPostCutoff | null;
  nextMilestonePost: EvaluatedPostCutoff | null;
  posts: EvaluatedPostCutoff[];
}

export const SSC_CATEGORIES: SscCategoryKey[] = ['UR', 'OBC', 'EWS', 'SC', 'ST'];

/**
 * Calibrated historical SSC CGL (2022–2024 normalized trend) reference cutoffs.
 * Used as a realistic preparation predictor — clearly labeled as an indicative trend benchmark.
 */
export const SSC_POST_CUTOFF_CATALOG: SscPostCutoffSpec[] = [
  {
    id: 'aso_mea',
    postName: 'ASO in MEA',
    department: 'Ministry of External Affairs',
    payLevel: 'Level-7',
    gradePay: '4600 GP',
    tier1Cutoffs: { UR: 162, OBC: 158, EWS: 157, SC: 146, ST: 138 },
    tier2Cutoffs: { UR: 336, OBC: 330, EWS: 329, SC: 312, ST: 300 },
  },
  {
    id: 'iti_cbdt',
    postName: 'Income Tax Inspector',
    department: 'CBDT · Ministry of Finance',
    payLevel: 'Level-7',
    gradePay: '4600 GP',
    tier1Cutoffs: { UR: 159, OBC: 155, EWS: 154, SC: 143, ST: 135 },
    tier2Cutoffs: { UR: 331, OBC: 324, EWS: 323, SC: 306, ST: 294 },
  },
  {
    id: 'aso_css',
    postName: 'ASO in CSS',
    department: 'Central Secretariat Service (DoPT)',
    payLevel: 'Level-7',
    gradePay: '4600 GP',
    tier1Cutoffs: { UR: 156, OBC: 152, EWS: 151, SC: 140, ST: 132 },
    tier2Cutoffs: { UR: 325, OBC: 318, EWS: 317, SC: 300, ST: 288 },
  },
  {
    id: 'aeo_ed',
    postName: 'Assistant Enforcement Officer',
    department: 'Enforcement Directorate (ED)',
    payLevel: 'Level-7',
    gradePay: '4600 GP',
    tier1Cutoffs: { UR: 155, OBC: 151, EWS: 150, SC: 139, ST: 131 },
    tier2Cutoffs: { UR: 323, OBC: 316, EWS: 315, SC: 298, ST: 286 },
  },
  {
    id: 'si_cbi',
    postName: 'Sub-Inspector (CBI)',
    department: 'Central Bureau of Investigation',
    payLevel: 'Level-7',
    gradePay: '4600 GP',
    tier1Cutoffs: { UR: 154, OBC: 150, EWS: 149, SC: 138, ST: 130 },
    tier2Cutoffs: { UR: 321, OBC: 314, EWS: 313, SC: 296, ST: 284 },
  },
  {
    id: 'gst_inspector',
    postName: 'GST & Central Excise Inspector',
    department: 'CBIC · Indirect Taxes',
    payLevel: 'Level-7',
    gradePay: '4600 GP',
    tier1Cutoffs: { UR: 151, OBC: 147, EWS: 146, SC: 135, ST: 127 },
    tier2Cutoffs: { UR: 316, OBC: 309, EWS: 308, SC: 291, ST: 279 },
  },
  {
    id: 'preventive_officer',
    postName: 'Preventive Officer (Customs)',
    department: 'CBIC · Customs',
    payLevel: 'Level-7',
    gradePay: '4600 GP',
    tier1Cutoffs: { UR: 150, OBC: 146, EWS: 145, SC: 134, ST: 126 },
    tier2Cutoffs: { UR: 314, OBC: 307, EWS: 306, SC: 289, ST: 277 },
  },
  {
    id: 'divisional_accountant',
    postName: 'Divisional Accountant',
    department: 'CAG of India',
    payLevel: 'Level-6',
    gradePay: '4200 GP',
    tier1Cutoffs: { UR: 148, OBC: 144, EWS: 143, SC: 132, ST: 124 },
    tier2Cutoffs: { UR: 310, OBC: 303, EWS: 302, SC: 285, ST: 273 },
  },
  {
    id: 'auditor_cag',
    postName: 'Auditor (CAG / CGDA)',
    department: 'Indian Audit & Accounts Dept.',
    payLevel: 'Level-5',
    gradePay: '2800 GP',
    tier1Cutoffs: { UR: 144, OBC: 140, EWS: 139, SC: 128, ST: 120 },
    tier2Cutoffs: { UR: 302, OBC: 295, EWS: 294, SC: 277, ST: 265 },
  },
  {
    id: 'tax_assistant',
    postName: 'Tax Assistant (CBDT / CBIC)',
    department: 'Department of Revenue',
    payLevel: 'Level-4',
    gradePay: '2400 GP',
    tier1Cutoffs: { UR: 139, OBC: 135, EWS: 134, SC: 123, ST: 115 },
    tier2Cutoffs: { UR: 293, OBC: 286, EWS: 285, SC: 268, ST: 256 },
  },
];

export function estimatePercentileBand(rawScore: number, tier: PredictorTier): number {
  const maxMarks = tier === 'tier2' ? 390 : 200;
  const clamped = Math.max(0, Math.min(maxMarks, Number.isFinite(rawScore) ? rawScore : 0));
  const ratio = clamped / maxMarks;

  // Smooth sigmoid-like empirical mapping reflecting SSC CGL score distribution
  if (ratio <= 0.25) return Math.round(ratio * 60 * 10) / 10;
  if (ratio <= 0.5) return Math.round((15 + ((ratio - 0.25) / 0.25) * 35) * 10) / 10;
  if (ratio <= 0.65) return Math.round((50 + ((ratio - 0.5) / 0.15) * 28) * 10) / 10;
  if (ratio <= 0.78) return Math.round((78 + ((ratio - 0.65) / 0.13) * 16) * 10) / 10;
  if (ratio <= 0.88) return Math.round((94 + ((ratio - 0.78) / 0.1) * 5) * 10) / 10;
  return Math.min(99.9, Math.round((99 + ((ratio - 0.88) / 0.12) * 0.9) * 10) / 10);
}

export function evaluatePostWiseCutoffs(params: {
  score: number;
  tier: PredictorTier;
  category: SscCategoryKey;
}): PostCutoffPredictionSummary {
  const maxMarks = params.tier === 'tier2' ? 390 : 200;
  const score = Math.round(
    Math.max(0, Math.min(maxMarks, Number.isFinite(params.score) ? params.score : 0)) * 10
  ) / 10;
  const safeBuffer = params.tier === 'tier2' ? 6 : 3;
  const borderlineFloor = params.tier === 'tier2' ? -10 : -5;

  const posts: EvaluatedPostCutoff[] = SSC_POST_CUTOFF_CATALOG.map((spec) => {
    const cutoffMarks =
      params.tier === 'tier2'
        ? spec.tier2Cutoffs[params.category]
        : spec.tier1Cutoffs[params.category];
    const deltaMarks = Math.round((score - cutoffMarks) * 10) / 10;
    const progressPercent = Math.min(100, Math.max(0, Math.round((score / cutoffMarks) * 100)));

    let status: PostEligibilityStatus = 'gap';
    let statusLabel = `Need +${Math.abs(deltaMarks)}`;
    if (deltaMarks >= safeBuffer) {
      status = 'safe';
      statusLabel = `Safe (+${deltaMarks})`;
    } else if (deltaMarks >= 0) {
      status = 'borderline';
      statusLabel = `Clearing (+${deltaMarks})`;
    } else if (deltaMarks >= borderlineFloor) {
      status = 'borderline';
      statusLabel = `Borderline (${deltaMarks})`;
    }

    return {
      spec,
      cutoffMarks,
      maxMarks,
      deltaMarks,
      progressPercent,
      status,
      statusLabel,
    };
  });

  const safeCount = posts.filter((p) => p.deltaMarks >= 0).length;
  const borderlineCount = posts.filter(
    (p) => p.deltaMarks < 0 && p.status === 'borderline'
  ).length;

  // Catalog is ordered highest-cutoff to lowest-cutoff
  const highestUnlockedPost = posts.find((p) => p.deltaMarks >= 0) ?? null;

  // Next post above current score (closest locked post with smallest positive marks needed)
  const lockedPosts = posts.filter((p) => p.deltaMarks < 0);
  const nextMilestonePost =
    lockedPosts.length > 0 ? lockedPosts[lockedPosts.length - 1] : null;

  return {
    tier: params.tier,
    category: params.category,
    score,
    maxMarks,
    estimatedPercentile: estimatePercentileBand(score, params.tier),
    safeCount,
    borderlineCount,
    highestUnlockedPost,
    nextMilestonePost,
    posts,
  };
}
