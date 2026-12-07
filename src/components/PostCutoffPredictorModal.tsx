import React, { useMemo, useState } from 'react';
import { Award, CheckCircle2, ShieldAlert, TrendingUp, X } from 'lucide-react';
import type { SscCategoryKey } from '../types/exam';
import {
  SSC_CATEGORIES,
  evaluatePostWiseCutoffs,
  type PredictorTier,
} from '../utils/postCutoffPredictor';

interface PostCutoffPredictorModalProps {
  initialTier?: PredictorTier;
  initialTier1Score?: number;
  initialTier2Score?: number;
  initialCategory?: SscCategoryKey;
  onClose: () => void;
}

export const PostCutoffPredictorModal: React.FC<PostCutoffPredictorModalProps> = ({
  initialTier = 'tier1',
  initialTier1Score = 148,
  initialTier2Score = 312,
  initialCategory = 'UR',
  onClose,
}) => {
  const [tier, setTier] = useState<PredictorTier>(initialTier);
  const [category, setCategory] = useState<SscCategoryKey>(initialCategory);
  const [tier1Score, setTier1Score] = useState<number>(
    Math.max(0, Math.min(200, Math.round(initialTier1Score)))
  );
  const [tier2Score, setTier2Score] = useState<number>(
    Math.max(0, Math.min(390, Math.round(initialTier2Score)))
  );

  const activeScore = tier === 'tier2' ? tier2Score : tier1Score;
  const setActiveScore = (val: number) => {
    const max = tier === 'tier2' ? 390 : 200;
    const clamped = Math.max(0, Math.min(max, Number.isFinite(val) ? val : 0));
    if (tier === 'tier2') setTier2Score(clamped);
    else setTier1Score(clamped);
  };

  const prediction = useMemo(
    () => evaluatePostWiseCutoffs({ score: activeScore, tier, category }),
    [activeScore, tier, category]
  );

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="post-cutoff-predictor-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-3 sm:p-5 backdrop-blur-xs"
    >
      <div className="flex max-h-[92vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111722] shadow-2xl">
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 dark:border-slate-800 px-5 py-4">
          <div>
            <p className="text-xs font-semibold text-blue-700 dark:text-blue-400">
              SSC CGL Selection Simulator
            </p>
            <h2
              id="post-cutoff-predictor-title"
              className="mt-0.5 font-display text-lg font-bold text-slate-950 dark:text-white"
            >
              Post-Wise Cutoff &amp; Category Predictor
            </h2>
            <p className="mt-0.5 text-xs text-slate-500 dark:text-slate-400">
              Simulate your Tier-I (200) or Tier-II Paper-I (390) score across UR, OBC, EWS, SC &amp; ST post benchmarks.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Post Cutoff Predictor"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        {/* Controls */}
        <div className="space-y-4 border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-[#0d121c] px-5 py-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            {/* Tier Toggle */}
            <div className="flex items-center gap-1 rounded-lg bg-slate-200/70 dark:bg-slate-800/80 p-1">
              <button
                type="button"
                onClick={() => setTier('tier1')}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  tier === 'tier1'
                    ? 'bg-white dark:bg-slate-900 text-slate-950 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white'
                }`}
              >
                Tier-I (Out of 200)
              </button>
              <button
                type="button"
                onClick={() => setTier('tier2')}
                className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  tier === 'tier2'
                    ? 'bg-white dark:bg-slate-900 text-slate-950 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white'
                }`}
              >
                Tier-II Paper-I (Out of 390)
              </button>
            </div>

            {/* Category Selector */}
            <div className="flex items-center gap-1 rounded-lg bg-slate-200/70 dark:bg-slate-800/80 p-1">
              {SSC_CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  type="button"
                  onClick={() => setCategory(cat)}
                  className={`rounded-md px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    category === cat
                      ? 'bg-blue-700 text-white shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-white'
                  }`}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          {/* Score Slider + Numeric Control */}
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:gap-4">
            <label
              htmlFor="predictor-score-slider"
              className="text-xs font-semibold text-slate-700 dark:text-slate-200 whitespace-nowrap"
            >
              Simulated Score ({tier === 'tier2' ? '390' : '200'} max):
            </label>
            <input
              id="predictor-score-slider"
              type="range"
              min={0}
              max={prediction.maxMarks}
              step={1}
              value={activeScore}
              onChange={(e) => setActiveScore(Number(e.target.value))}
              className="h-2 flex-1 accent-blue-700 cursor-pointer"
            />
            <div className="flex items-center gap-1.5 shrink-0">
              <input
                type="number"
                aria-label="Enter exact simulated score"
                min={0}
                max={prediction.maxMarks}
                step={0.5}
                value={activeScore}
                onChange={(e) => setActiveScore(Number(e.target.value))}
                className="w-20 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#141c2c] px-2.5 py-1.5 font-mono text-sm font-bold text-slate-950 dark:text-white tabular-nums text-right"
              />
              <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
                / {prediction.maxMarks}
              </span>
            </div>
          </div>

          {/* Key Metric Strip */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 pt-1">
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#141c2c] px-4 py-3">
              <div className="text-xs text-slate-500 dark:text-slate-400">Expected Percentile</div>
              <div className="mt-1 font-mono text-xl font-bold text-slate-950 dark:text-white tabular-nums">
                {prediction.estimatedPercentile.toFixed(1)}%ile
              </div>
              <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                {prediction.safeCount} of {prediction.posts.length} posts above cutoff ({category})
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#141c2c] px-4 py-3">
              <div className="text-xs text-slate-500 dark:text-slate-400">Top Post Cleared Now</div>
              <div className="mt-1 text-sm font-bold text-emerald-700 dark:text-emerald-400 truncate">
                {prediction.highestUnlockedPost
                  ? prediction.highestUnlockedPost.spec.postName
                  : 'Below Tax Assistant Cutoff'}
              </div>
              <div className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                {prediction.highestUnlockedPost
                  ? `${prediction.highestUnlockedPost.spec.payLevel} · ${prediction.highestUnlockedPost.spec.gradePay}`
                  : 'Focus on +10 to +15 high-ROI gains'}
              </div>
            </div>

            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#141c2c] px-4 py-3">
              <div className="text-xs text-slate-500 dark:text-slate-400">Next Post Milestone</div>
              <div className="mt-1 text-sm font-bold text-blue-700 dark:text-blue-400 truncate">
                {prediction.nextMilestonePost
                  ? prediction.nextMilestonePost.spec.postName
                  : 'All Top Posts Cleared'}
              </div>
              <div className="mt-0.5 font-mono text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                {prediction.nextMilestonePost
                  ? `Need +${Math.abs(prediction.nextMilestonePost.deltaMarks)} marks (Cutoff ${prediction.nextMilestonePost.cutoffMarks})`
                  : 'Peak MEA / ITI benchmark achieved'}
              </div>
            </div>
          </div>
        </div>

        {/* Post-Wise Cutoff Table */}
        <div className="flex-1 overflow-y-auto p-5">
          <div className="divide-y divide-slate-200 dark:divide-slate-800 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#141c2c]">
            {prediction.posts.map((row) => (
              <div
                key={row.spec.id}
                className="flex flex-col gap-2.5 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-sm font-bold text-slate-950 dark:text-white">
                      {row.spec.postName}
                    </span>
                    <span className="text-xs text-slate-500 dark:text-slate-400">
                      {row.spec.payLevel} · {row.spec.gradePay}
                    </span>
                  </div>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    {row.spec.department}
                  </div>
                </div>

                <div className="flex items-center gap-4 sm:w-80 shrink-0">
                  <div className="flex-1 space-y-1">
                    <div className="flex items-center justify-between font-mono text-[11px] text-slate-600 dark:text-slate-400 tabular-nums">
                      <span>{category} Cutoff: {row.cutoffMarks}</span>
                      <span>{row.progressPercent}%</span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                      <div
                        className={`h-full rounded-full transition-all duration-200 ${
                          row.deltaMarks >= 0
                            ? 'bg-emerald-600'
                            : row.status === 'borderline'
                              ? 'bg-amber-500'
                              : 'bg-blue-600'
                        }`}
                        style={{ width: `${row.progressPercent}%` }}
                      />
                    </div>
                  </div>

                  <div
                    className={`w-28 text-right font-mono text-xs font-bold tabular-nums inline-flex items-center justify-end gap-1 ${
                      row.deltaMarks >= 0
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : row.status === 'borderline'
                          ? 'text-amber-700 dark:text-amber-400'
                          : 'text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {row.deltaMarks >= 0 ? (
                      <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    ) : row.status === 'borderline' ? (
                      <TrendingUp className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    ) : (
                      <ShieldAlert className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
                    )}
                    <span>{row.statusLabel}</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Footer Disclaimer */}
        <div className="flex flex-wrap items-center justify-between gap-2 border-t border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0d121c] px-5 py-3 text-xs text-slate-500 dark:text-slate-400">
          <span className="inline-flex items-center gap-1.5">
            <Award className="h-3.5 w-3.5 text-blue-600 dark:text-blue-400 shrink-0" aria-hidden="true" />
            Indicative predictor calibrated on SSC CGL 2022–2024 normalized trends (actual cutoffs vary by vacancies &amp; shift difficulty).
          </span>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-200 dark:border-slate-700 px-3 py-1.5 font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
