import React from 'react';
import { BookOpen, Flame, Target, TrendingUp, Zap } from 'lucide-react';
import { motion } from 'motion/react';
import type { SubjectKey } from '../types/exam';
import { TIER1_SAFE_BENCHMARK, type AspirantCoachSummary } from '../utils/studyCoach';

interface AspirantCoachCardProps {
  coach: AspirantCoachSummary;
  dailyGoalValue: number;
  targetPost?: string;
  gapSummaryBadge?: string | null;
  onChangeDailyGoal: (goal: number) => void;
  onQuickFocusDrill: (subject: SubjectKey) => void;
  onOpenFormulaBooster: () => void;
  pracBusy?: boolean;
}

export const AspirantCoachCard: React.FC<AspirantCoachCardProps> = ({
  coach,
  dailyGoalValue,
  gapSummaryBadge,
  onChangeDailyGoal,
  onQuickFocusDrill,
  onOpenFormulaBooster,
  pracBusy = false,
}) => {
  const { streak, dailyGoal, subjectBreakdown, focusSubject, recentFullMockAvg200 } = coach;
  const dailyGoalScale = Math.min(1, Math.max(0, dailyGoal.percent / 100));

  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35, ease: [0.16, 1, 0.3, 1] }}
      className="studio-surface relative overflow-hidden rounded-2xl p-6 space-y-6"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-blue-600 via-indigo-500 to-emerald-500 opacity-90"
      />
      {/* Header Row with Clean Unboxed Typographic Metadata */}
      <div className="flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
        <div className="space-y-2 max-w-2xl">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs font-medium text-slate-600 dark:text-slate-400">
            <span className="font-mono text-[11px] font-bold uppercase tracking-[0.14em] text-blue-700 dark:text-blue-400">
              Daily Study Coach · Resets Daily (IST)
            </span>
            <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">·</span>
            <span className="inline-flex items-center gap-1 font-mono text-[11px] tabular-nums font-semibold text-amber-700 dark:text-amber-400">
              <Flame className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              {streak.currentStreakDays}d Streak (Best {streak.bestStreakDays}d)
            </span>
            {coach.accuracyTrendDelta !== null && (
              <>
                <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">·</span>
                <span
                  className={`inline-flex items-center gap-1 font-mono text-[11px] tabular-nums font-semibold ${
                    coach.accuracyTrendDelta >= 0
                      ? 'text-emerald-700 dark:text-emerald-400'
                      : 'text-slate-600 dark:text-slate-300'
                  }`}
                >
                  <TrendingUp className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  {coach.accuracyTrendDelta >= 0
                    ? `+${coach.accuracyTrendDelta}%`
                    : `${coach.accuracyTrendDelta}%`}{' '}
                  Trend
                </span>
              </>
            )}
            {gapSummaryBadge && (
              <>
                <span aria-hidden="true" className="text-slate-300 dark:text-slate-700">·</span>
                <span className="font-mono text-[11px] font-semibold text-indigo-700 dark:text-indigo-300">
                  {gapSummaryBadge}
                </span>
              </>
            )}
          </div>
          <h2 className="font-display text-lg sm:text-xl font-bold tracking-tight text-slate-900 dark:text-white [text-wrap:balance]">
            {coach.headline}
          </h2>
          <p className="text-sm leading-relaxed text-slate-600 dark:text-slate-300">
            {coach.encouragement}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={onOpenFormulaBooster}
            className="studio-interactive inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-slate-200/90 dark:border-white/[0.1] bg-white dark:bg-[#141c2c] px-4 py-2 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-white/[0.08] whitespace-nowrap shrink-0 cursor-pointer"
          >
            <BookOpen className="h-3.5 w-3.5 text-blue-700 dark:text-blue-400" aria-hidden="true" />
            <span>Formula Sheet</span>
          </button>
          {focusSubject && (
            <button
              type="button"
              disabled={pracBusy}
              onClick={() => onQuickFocusDrill(focusSubject.subject)}
              className="btn-cta-sheen inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-blue-700 hover:bg-blue-800 dark:bg-blue-600 dark:hover:bg-blue-500 px-4 py-2 text-xs font-semibold text-white shadow-sm shadow-blue-700/20 active:scale-[0.98] disabled:opacity-50 whitespace-nowrap shrink-0 cursor-pointer transition-all"
            >
              <Zap className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Boost {focusSubject.label} (15 Qs)</span>
            </button>
          )}
        </div>
      </div>

      {/* Whitespace + Hairline Split: Daily Target & Subject Mastery */}
      <div className="grid grid-cols-1 gap-6 border-t border-slate-200/80 dark:border-white/[0.08] pt-5 lg:grid-cols-12">
        {/* Left: Today's Question Target */}
        <div className="space-y-3 lg:col-span-5 lg:border-r lg:border-slate-200/80 lg:dark:border-white/[0.08] lg:pr-6">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-800 dark:text-slate-200">
              <Target className="h-4 w-4 text-blue-700 dark:text-blue-400" aria-hidden="true" />
              <span>Daily Question Target (100–1000)</span>
            </div>
            <div
              className="inline-flex items-center rounded-lg bg-slate-100/90 dark:bg-[#0b0f17] p-0.5 border border-slate-200/90 dark:border-white/[0.08]"
              role="group"
              aria-label="Select daily question goal"
            >
              {[100, 250, 500, 1000].map((g) => {
                const isSelected = dailyGoalValue === g;
                return (
                  <button
                    key={g}
                    type="button"
                    onClick={() => onChangeDailyGoal(g)}
                    className={`relative rounded-md px-2 py-1 font-mono text-[11px] font-semibold transition-colors cursor-pointer ${
                      isSelected
                        ? 'text-blue-700 dark:text-blue-300'
                        : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                    }`}
                  >
                    {isSelected && (
                      <motion.span
                        layoutId="daily-goal-active-pill"
                        transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                        aria-hidden="true"
                        className="absolute inset-0 rounded-md bg-white dark:bg-[#1a2335] shadow-xs ring-1 ring-slate-200/80 dark:ring-white/[0.08]"
                      />
                    )}
                    <span className="relative z-10">{g}Q</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex items-center gap-2">
            <input
              type="range"
              min={100}
              max={1000}
              step={25}
              aria-label="Custom Daily Question Target Slider (100 to 1000)"
              value={Math.max(100, Math.min(1000, dailyGoalValue))}
              onChange={(e) => onChangeDailyGoal(Number(e.target.value))}
              className="flex-1 accent-blue-700 cursor-pointer h-1.5"
            />
            <span className="font-mono text-[11px] font-bold text-slate-600 dark:text-slate-300 tabular-nums w-12 text-right">
              {Math.max(100, Math.min(1000, dailyGoalValue))}Q
            </span>
          </div>

          <div className="flex items-baseline justify-between font-mono text-xs tabular-nums">
            <span className="font-semibold text-slate-900 dark:text-slate-100">
              {dailyGoal.solvedToday} / {dailyGoal.goal} Qs solved today
            </span>
            <span
              className={`font-bold ${
                dailyGoal.goalMet
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : 'text-blue-700 dark:text-blue-400'
              }`}
            >
              {dailyGoal.percent}%
            </span>
          </div>

          <div className="h-2 w-full overflow-hidden rounded-full bg-slate-200/90 dark:bg-slate-800/90">
            <motion.div
              initial={{ scaleX: 0 }}
              animate={{ scaleX: dailyGoalScale }}
              transition={{ duration: 0.55, ease: [0.16, 1, 0.3, 1] }}
              className={`h-full w-full origin-left rounded-full ${
                dailyGoal.goalMet
                  ? 'bg-emerald-600 dark:bg-emerald-500'
                  : 'bg-blue-700 dark:bg-blue-500'
              }`}
            />
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">{coach.actionTip}</p>
        </div>

        {/* Right: Subject Readiness Matrix */}
        <div className="space-y-3 lg:col-span-7">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
              Today&apos;s Subject Accuracy Snapshot
            </span>
            <span className="font-mono text-xs text-slate-500 dark:text-slate-400 tabular-nums">
              {recentFullMockAvg200 !== null
                ? `Recent Full Mock Avg: ${recentFullMockAvg200}/200 (Safe Zone: ${TIER1_SAFE_BENCHMARK}+)`
                : `Tier-I Target Benchmark: ${TIER1_SAFE_BENCHMARK}+ / 200`}
            </span>
          </div>

          {subjectBreakdown.length === 0 ? (
            <div className="rounded-xl border border-dashed border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0f141d] p-4 text-xs text-slate-500 dark:text-slate-400">
              Attempt questions in any mock, practice sprint, or syllabus drill today to see today&apos;s live correct / attempted count per subject.
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 pt-1">
              {subjectBreakdown.map((item, idx) => {
                const isFocus = focusSubject?.subject === item.subject && item.accuracy < 75;
                const barScale = Math.min(1, Math.max(0.04, item.accuracy / 100));
                return (
                  <button
                    key={item.subject}
                    type="button"
                    disabled={pracBusy}
                    onClick={() => onQuickFocusDrill(item.subject)}
                    title={`Launch 15-question ${item.label} drill`}
                    className="studio-interactive group text-left space-y-2 rounded-xl border border-slate-200/80 dark:border-white/[0.08] bg-slate-50/70 dark:bg-white/[0.025] p-3 hover:border-blue-300 dark:hover:border-blue-500/40 hover:bg-white dark:hover:bg-[#172133] cursor-pointer disabled:opacity-60"
                  >
                    <div className="flex items-center justify-between gap-1">
                      <span className="text-xs font-semibold text-slate-700 dark:text-slate-300 group-hover:text-blue-700 dark:group-hover:text-blue-400 transition-colors">
                        {item.label}
                      </span>
                      {isFocus && (
                        <span className="font-mono text-[10px] font-bold uppercase tracking-wider text-amber-700 dark:text-amber-400">
                          • Focus
                        </span>
                      )}
                    </div>
                    <div className="font-mono text-xl font-bold text-slate-900 dark:text-white tabular-nums">
                      {item.accuracy}%
                    </div>
                    <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-200/90 dark:bg-slate-800/90">
                      <motion.div
                        initial={{ scaleX: 0 }}
                        animate={{ scaleX: barScale }}
                        transition={{
                          duration: 0.5,
                          delay: 0.05 + idx * 0.05,
                          ease: [0.16, 1, 0.3, 1],
                        }}
                        className={`h-full w-full origin-left rounded-full ${
                          isFocus
                            ? 'bg-amber-500'
                            : item.accuracy >= 80
                              ? 'bg-emerald-600 dark:bg-emerald-500'
                              : 'bg-blue-700 dark:bg-blue-500'
                        }`}
                      />
                    </div>
                    <div className="font-mono text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                      {item.correct}/{item.attempted} Qs · Drill →
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </motion.section>
  );
};
