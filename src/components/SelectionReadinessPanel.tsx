import React from 'react';
import { CheckCircle2, Flame, Gauge, Target, Zap } from 'lucide-react';
import type { SubjectKey } from '../types/exam';
import type { DreamPostGapReport, WeaknessCureTarget } from '../utils/selectionIntelligence';

interface SelectionReadinessPanelProps {
  gapReport: DreamPostGapReport;
  weaknessPlan: WeaknessCureTarget[];
  launchingCure?: boolean;
  onCureWeakness: (target: WeaknessCureTarget) => void;
}

export const SelectionReadinessPanel: React.FC<SelectionReadinessPanelProps> = ({
  gapReport,
  weaknessPlan,
  launchingCure = false,
  onCureWeakness,
}) => {
  const pctTowardCutoff =
    gapReport.currentScore200 !== null
      ? Math.min(100, Math.max(0, Math.round((gapReport.currentScore200 / gapReport.cutoff200) * 100)))
      : 0;

  const subjectBadgeColor: Record<SubjectKey, string> = {
    quant: 'bg-blue-100 dark:bg-blue-950/60 text-blue-800 dark:text-blue-300',
    reasoning: 'bg-purple-100 dark:bg-purple-950/60 text-purple-800 dark:text-purple-300',
    english: 'bg-indigo-100 dark:bg-indigo-950/60 text-indigo-800 dark:text-indigo-300',
    ga: 'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300',
  };

  return (
    <section className="grid grid-cols-1 gap-5 lg:grid-cols-12">
      {/* Left: Dream-Post Cutoff Gap Simulator & Sectional Pace */}
      <div className="lg:col-span-6 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#131924] p-5 space-y-4 shadow-[0_4px_16px_-6px_rgba(15,23,42,0.06)]">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-700 dark:text-blue-400">
              <Target className="h-4 w-4" aria-hidden="true" />
              <span>Dream-Post Selection Gap</span>
            </div>
            <h3 className="mt-1 font-display text-base font-bold text-slate-900 dark:text-white">
              {gapReport.postLabel} ({gapReport.cutoff200}/200 Tier-I Benchmark)
            </h3>
            <p className="text-[11px] text-slate-500 dark:text-slate-400">{gapReport.ministry}</p>
          </div>

          <span
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 font-mono text-xs font-bold ${
              gapReport.currentScore200 === null
                ? 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                : gapReport.isClearing
                  ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300'
                  : 'bg-amber-100 dark:bg-amber-950/60 text-amber-900 dark:text-amber-300'
            }`}
          >
            {gapReport.currentScore200 === null ? (
              'Attempt 1 Mock to Calibrate'
            ) : gapReport.isClearing ? (
              <>
                <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Clearing (+{Math.abs(gapReport.gapMarks ?? 0)})</span>
              </>
            ) : (
              `${gapReport.gapMarks} marks needed`
            )}
          </span>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-xs font-mono tabular-nums">
            <span className="text-slate-600 dark:text-slate-400">
              Current Estimate: <strong>{gapReport.currentScore200 ?? '—'}</strong> / 200
            </span>
            <span className="text-slate-800 dark:text-slate-200 font-bold">{pctTowardCutoff}% of Cut-Off</span>
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                gapReport.isClearing ? 'bg-emerald-600' : 'bg-blue-600'
              }`}
              style={{ width: `${pctTowardCutoff}%` }}
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 text-xs">
          {gapReport.subjectGains.map((g) => (
            <div
              key={g.subject}
              className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0f141d] px-3 py-2"
            >
              <div className="font-semibold text-slate-800 dark:text-slate-200">{g.label}</div>
              <div className="mt-0.5 font-mono text-[11px] text-slate-500 dark:text-slate-400">
                ~{g.currentEstOutOf50}/50
              </div>
              {g.recommendedGainMarks > 0 && (
                <div className="mt-0.5 font-mono text-[11px] font-bold text-blue-700 dark:text-blue-400">
                  Target +{g.recommendedGainMarks}
                </div>
              )}
            </div>
          ))}
        </div>

        {/* Sectional Time-Budget Pacer */}
        <div className="space-y-2 border-t border-slate-200 dark:border-slate-800 pt-3">
          <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800 dark:text-slate-200">
            <Gauge className="h-3.5 w-3.5 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
            <span>Sectional Time-Budget Pacer (25Q Tier-I Pace)</span>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 text-[11px]">
            {gapReport.sectionalPace.map((p) => (
              <div
                key={p.subject}
                className={`rounded-lg border px-2.5 py-1.5 ${
                  p.status === 'over_budget'
                    ? 'border-red-200 dark:border-red-900/60 bg-red-50/70 dark:bg-red-950/30 text-red-900 dark:text-red-200'
                    : p.status === 'on_pace'
                      ? 'border-emerald-200 dark:border-emerald-900/60 bg-emerald-50/70 dark:bg-emerald-950/30 text-emerald-900 dark:text-emerald-200'
                      : 'border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0f141d] text-slate-500 dark:text-slate-400'
                }`}
              >
                <div className="font-semibold">{p.label}</div>
                <div className="font-mono tabular-nums">
                  {p.actualMinutes25Q !== null ? `${p.actualMinutes25Q}m` : '—'} / {p.targetMinutes25Q}m
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Right: Auto Weakness Cure Engine */}
      <div className="lg:col-span-6 rounded-2xl border border-slate-200/90 dark:border-slate-800 bg-white dark:bg-[#131924] p-5 space-y-4 shadow-[0_4px_16px_-6px_rgba(15,23,42,0.06)]">
        <div>
          <div className="inline-flex items-center gap-1.5 text-xs font-bold text-rose-700 dark:text-rose-400">
            <Flame className="h-4 w-4" aria-hidden="true" />
            <span>Auto Weakness Cure Engine</span>
          </div>
          <h3 className="mt-1 font-display text-base font-bold text-slate-900 dark:text-white">
            Top Mark-Leaking Topics &amp; 1-Click Recovery Drills
          </h3>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            Ranked by negative-mark leakage + unmastered Vault misses so you fix highest-ROI gaps first
          </p>
        </div>

        {weaknessPlan.length === 0 ? (
          <div className="rounded-xl border border-emerald-200 dark:border-emerald-900/50 bg-emerald-50/60 dark:bg-emerald-950/20 p-4 text-xs text-emerald-900 dark:text-emerald-200">
            Zero unmastered mark-leakers detected right now! Attempt a Tier-I Mock or Topic Drill to generate personalized cure targets.
          </div>
        ) : (
          <div className="space-y-2.5">
            {weaknessPlan.map((w, idx) => (
              <div
                key={w.id}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-[#0f141d] p-3.5"
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-mono text-[11px] font-bold text-slate-500 dark:text-slate-400">
                      #{idx + 1}
                    </span>
                    <span className={`rounded px-1.5 py-0.5 font-mono text-[10px] font-bold uppercase ${subjectBadgeColor[w.subject]}`}>
                      {w.subject}
                    </span>
                    <span className="text-xs font-bold text-slate-900 dark:text-white truncate">
                      {w.topic}
                    </span>
                    <span className="rounded bg-rose-100 dark:bg-rose-950/60 px-1.5 py-0.5 font-mono text-[10px] font-bold text-rose-800 dark:text-rose-300">
                      ~{w.estMarksLost}m leak ({w.missCount} misses)
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-600 dark:text-slate-400 leading-relaxed">
                    <strong className="text-slate-800 dark:text-slate-200">{w.diagnosis}:</strong> {w.cureTip}
                  </p>
                </div>

                <button
                  type="button"
                  disabled={launchingCure}
                  onClick={() => onCureWeakness(w)}
                  className="inline-flex shrink-0 items-center justify-center gap-1.5 rounded-lg bg-blue-700 hover:bg-blue-800 px-3 py-2 text-xs font-semibold text-white disabled:opacity-50 cursor-pointer"
                >
                  <Zap className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Cure Now</span>
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
};
