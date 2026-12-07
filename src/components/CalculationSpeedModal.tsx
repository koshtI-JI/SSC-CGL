import React, { useEffect, useRef, useState } from 'react';
import { Calculator, CheckCircle2, Flame, Play, RotateCcw, Timer, Trophy, X, Zap } from 'lucide-react';
import {
  buildCalculationPrompt,
  checkCalculationAnswer,
  loadCalcDrillStats,
  recordCalcDrillResult,
  type CalcDrillMode,
  type CalcDrillQuestion,
  type CalcDrillStats,
} from '../utils/calculationDrill';
import { formatSeconds } from '../utils/examEngine';
import { recordDailyQuestionActivity } from '../lib/firestoreService';

interface CalculationSpeedModalProps {
  uid: string;
  onClose: () => void;
  onStatsUpdated?: (stats: CalcDrillStats) => void;
}

const MODE_OPTIONS: Array<{ id: CalcDrillMode; label: string; hint: string }> = [
  { id: 'mixed', label: 'Mixed SSC Sprint', hint: 'All 5 types' },
  { id: 'squares', label: 'Squares (12–49)', hint: 'n²' },
  { id: 'cubes', label: 'Cubes (5–25)', hint: 'n³' },
  { id: 'tables', label: 'Tables (12–29)', hint: 'a × b' },
  { id: 'fractions', label: '% ↔ Fraction', hint: '1/14 = 7.14%' },
  { id: 'roots', label: 'Roots (√ / ∛)', hint: 'Fast inverse' },
];

export const CalculationSpeedModal: React.FC<CalculationSpeedModalProps> = ({
  uid,
  onClose,
  onStatsUpdated,
}) => {
  const [mode, setMode] = useState<CalcDrillMode>('mixed');
  const [durationSec, setDurationSec] = useState<number>(300); // 5 min default
  const [phase, setPhase] = useState<'ready' | 'running' | 'done'>('ready');
  const [secondsLeft, setSecondsLeft] = useState<number>(300);
  const [stats, setStats] = useState<CalcDrillStats>(() => loadCalcDrillStats(uid));

  const [questionIndex, setQuestionIndex] = useState(0);
  const [question, setQuestion] = useState<CalcDrillQuestion>(() =>
    buildCalculationPrompt('mixed', `init_${Date.now()}`)
  );
  const [inputVal, setInputVal] = useState('');
  const [correctCount, setCorrectCount] = useState(0);
  const [attemptedCount, setAttemptedCount] = useState(0);
  const [streak, setStreak] = useState(0);
  const [bestSessionStreak, setBestSessionStreak] = useState(0);
  const [lastFeedback, setLastFeedback] = useState<{
    correct: boolean;
    message: string;
  } | null>(null);
  const [mistakeLog, setMistakeLog] = useState<
    Array<{ prompt: string; expected: string; userTyped: string; hint: string }>
  >([]);

  const inputRef = useRef<HTMLInputElement | null>(null);
  const runSeedRef = useRef<string>(`run_${Date.now()}`);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const finishSession = (finalCorrect: number, finalAttempted: number, elapsedSec: number, topStreak: number) => {
    const safeElapsed = Math.max(15, elapsedSec);
    const updated = recordCalcDrillResult(uid, {
      correctCount: finalCorrect,
      totalCount: finalAttempted,
      durationSec: safeElapsed,
      sessionBestStreak: topStreak,
    });
    if (finalAttempted > 0) {
      void recordDailyQuestionActivity({
        uid,
        studentName: 'Aspirant',
        subject: 'quant',
        attemptedCount: finalAttempted,
        correctCount: finalCorrect,
        timeSec: safeElapsed,
      });
    }
    setStats(updated);
    onStatsUpdated?.(updated);
    setPhase('done');
  };

  useEffect(() => {
    if (phase !== 'running') return;
    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [phase]);

  useEffect(() => {
    if (phase === 'running' && secondsLeft === 0) {
      finishSession(correctCount, attemptedCount, durationSec, bestSessionStreak);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, secondsLeft]);

  const startDrill = (selectedMode: CalcDrillMode = mode, selectedDur: number = durationSec) => {
    runSeedRef.current = `run_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
    setMode(selectedMode);
    setDurationSec(selectedDur);
    setSecondsLeft(selectedDur);
    setQuestionIndex(0);
    setQuestion(buildCalculationPrompt(selectedMode, `${runSeedRef.current}_0`));
    setInputVal('');
    setCorrectCount(0);
    setAttemptedCount(0);
    setStreak(0);
    setBestSessionStreak(0);
    setLastFeedback(null);
    setMistakeLog([]);
    setPhase('running');
    window.setTimeout(() => inputRef.current?.focus(), 40);
  };

  const advanceQuestion = (nextIdx: number, activeMode: CalcDrillMode = mode) => {
    setQuestionIndex(nextIdx);
    setQuestion(buildCalculationPrompt(activeMode, `${runSeedRef.current}_${nextIdx}`));
    setInputVal('');
    window.setTimeout(() => inputRef.current?.focus(), 10);
  };

  const handleSubmitAnswer = (e: React.FormEvent) => {
    e.preventDefault();
    if (phase !== 'running') return;
    const trimmed = inputVal.trim();
    if (!trimmed) return;

    const checked = checkCalculationAnswer(question, trimmed);
    const nextAttempted = attemptedCount + 1;
    setAttemptedCount(nextAttempted);

    if (checked.isCorrect) {
      const nextCorrect = correctCount + 1;
      const nextStreak = streak + 1;
      setCorrectCount(nextCorrect);
      setStreak(nextStreak);
      if (nextStreak > bestSessionStreak) setBestSessionStreak(nextStreak);
      setLastFeedback({
        correct: true,
        message: `Spot on! ${question.prompt.replace('?', `${question.answer}${question.unitLabel}`)}`,
      });
    } else {
      setStreak(0);
      const expectedStr = `${question.answer}${question.unitLabel}`;
      setLastFeedback({
        correct: false,
        message: `Correct: ${expectedStr} (${question.hint})`,
      });
      setMistakeLog((prev) => [
        {
          prompt: question.prompt,
          expected: expectedStr,
          userTyped: trimmed,
          hint: question.hint,
        },
        ...prev.slice(0, 14),
      ]);
    }

    advanceQuestion(questionIndex + 1);
  };

  const handleSkip = () => {
    if (phase !== 'running') return;
    setStreak(0);
    setLastFeedback({
      correct: false,
      message: `Skipped — Answer: ${question.answer}${question.unitLabel}`,
    });
    advanceQuestion(questionIndex + 1);
  };

  const elapsedSec = Math.max(1, durationSec - secondsLeft);
  const liveQpm = Math.round((correctCount / (elapsedSec / 60)) * 10) / 10;
  const accuracy = attemptedCount > 0 ? Math.round((correctCount / attemptedCount) * 100) : 0;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="calc-speed-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/65 p-4 backdrop-blur-xs overflow-y-auto"
    >
      <div className="w-full max-w-2xl rounded-2xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#131924] p-6 shadow-2xl space-y-5 my-auto">
        <div className="flex items-start justify-between gap-3 border-b border-slate-200 dark:border-slate-800 pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-50 dark:bg-blue-950/50 text-blue-700 dark:text-blue-400">
              <Calculator className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h2
                id="calc-speed-title"
                className="font-display text-lg font-bold text-slate-900 dark:text-white"
              >
                Calculation Speed Booster
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Save 6–10 minutes in SSC CGL Quant &amp; Reasoning with daily rapid mental-math drills
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Calculation Speed Booster"
            className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Lifetime Speed Stats Strip */}
        <div className="grid grid-cols-3 gap-2.5 text-xs">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0f141d] px-3 py-2">
            <div className="text-[11px] text-slate-500 dark:text-slate-400">Best Speed</div>
            <div className="font-mono text-base font-bold text-blue-700 dark:text-blue-400 tabular-nums">
              {stats.bestQpm.toFixed(1)} Q/min
            </div>
          </div>
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0f141d] px-3 py-2">
            <div className="text-[11px] text-slate-500 dark:text-slate-400">Best Streak</div>
            <div className="font-mono text-base font-bold text-amber-600 dark:text-amber-400 tabular-nums">
              {stats.bestStreak} in a row
            </div>
          </div>
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0f141d] px-3 py-2">
            <div className="text-[11px] text-slate-500 dark:text-slate-400">Total Solved</div>
            <div className="font-mono text-base font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
              {stats.totalCorrect} Qs
            </div>
          </div>
        </div>

        {phase === 'ready' && (
          <div className="space-y-4">
            <div className="space-y-2">
              <div className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                Choose Drill Focus
              </div>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
                {MODE_OPTIONS.map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setMode(opt.id)}
                    className={`rounded-xl border p-3 text-left transition-colors cursor-pointer ${
                      mode === opt.id
                        ? 'border-blue-600 bg-blue-50/80 dark:bg-blue-950/40 ring-1 ring-blue-600'
                        : 'border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-[#0f141d] hover:border-blue-400'
                    }`}
                  >
                    <div className="text-xs font-bold text-slate-900 dark:text-slate-100">
                      {opt.label}
                    </div>
                    <div className="mt-0.5 font-mono text-[11px] text-slate-500 dark:text-slate-400">
                      {opt.hint}
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-[#0f141d] px-4 py-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300">
                <Timer className="h-4 w-4 text-blue-700 dark:text-blue-400" aria-hidden="true" />
                <span>Duration:</span>
                {[
                  { sec: 120, label: '2 Min Sprint' },
                  { sec: 300, label: '5 Min Daily Drill' },
                ].map((d) => (
                  <button
                    key={d.sec}
                    type="button"
                    onClick={() => setDurationSec(d.sec)}
                    className={`rounded-lg px-2.5 py-1 text-xs font-semibold cursor-pointer transition-colors ${
                      durationSec === d.sec
                        ? 'bg-blue-700 text-white'
                        : 'border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#131924] text-slate-700 dark:text-slate-300'
                    }`}
                  >
                    {d.label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => startDrill(mode, durationSec)}
                className="inline-flex items-center gap-2 rounded-xl bg-blue-700 hover:bg-blue-800 px-5 py-2.5 text-xs font-bold text-white shadow-sm cursor-pointer transition-colors"
              >
                <Play className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Start Drill Now</span>
              </button>
            </div>
          </div>
        )}

        {phase === 'running' && (
          <div className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0f141d] px-4 py-2.5 text-xs">
              <div className="flex items-center gap-3 font-mono tabular-nums">
                <span className="font-bold text-blue-700 dark:text-blue-400">
                  ⏱ {formatSeconds(secondsLeft)}
                </span>
                <span className="text-emerald-700 dark:text-emerald-400 font-semibold">
                  ✓ {correctCount} / {attemptedCount}
                </span>
                <span className="inline-flex items-center gap-1 text-amber-600 dark:text-amber-400 font-semibold">
                  <Flame className="h-3.5 w-3.5" aria-hidden="true" />
                  {streak} streak
                </span>
              </div>
              <button
                type="button"
                onClick={() => finishSession(correctCount, attemptedCount, elapsedSec, bestSessionStreak)}
                className="rounded-lg border border-slate-300 dark:border-slate-700 px-2.5 py-1 text-[11px] font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-200/60 dark:hover:bg-slate-800 cursor-pointer"
              >
                Finish Early
              </button>
            </div>

            <div className="rounded-2xl border border-blue-200/80 dark:border-blue-900/50 bg-blue-50/40 dark:bg-blue-950/20 p-6 text-center space-y-4">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-blue-700 dark:text-blue-400">
                {question.mode} · Press Enter to Submit
              </div>
              <div className="font-mono text-3xl sm:text-4xl font-extrabold text-slate-900 dark:text-white tracking-tight tabular-nums">
                {question.prompt}
              </div>

              <form onSubmit={handleSubmitAnswer} className="mx-auto flex max-w-sm items-center gap-2">
                <input
                  ref={inputRef}
                  type="text"
                  inputMode="decimal"
                  autoComplete="off"
                  value={inputVal}
                  onChange={(e) => setInputVal(e.target.value)}
                  placeholder={question.unitLabel ? 'e.g. 14.28' : 'Type answer...'}
                  className="flex-1 rounded-xl border-2 border-slate-300 dark:border-slate-700 bg-white dark:bg-[#0f141d] px-4 py-2.5 text-center font-mono text-lg font-bold text-slate-900 dark:text-white focus:border-blue-600 focus:outline-none"
                />
                <button
                  type="submit"
                  className="rounded-xl bg-blue-700 hover:bg-blue-800 px-4 py-3 text-xs font-bold text-white cursor-pointer transition-colors"
                >
                  Check ↵
                </button>
                <button
                  type="button"
                  onClick={handleSkip}
                  className="rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-[#131924] px-3 py-3 text-xs font-semibold text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
                >
                  Skip
                </button>
              </form>

              {lastFeedback && (
                <div
                  className={`mx-auto max-w-md rounded-lg px-3 py-1.5 text-xs font-medium ${
                    lastFeedback.correct
                      ? 'bg-emerald-100/90 dark:bg-emerald-950/40 text-emerald-900 dark:text-emerald-200'
                      : 'bg-amber-100/90 dark:bg-amber-950/40 text-amber-900 dark:text-amber-200'
                  }`}
                >
                  {lastFeedback.message}
                </div>
              )}
            </div>
          </div>
        )}

        {phase === 'done' && (
          <div className="space-y-4">
            <div className="rounded-2xl border border-emerald-200 dark:border-emerald-800/60 bg-emerald-50/60 dark:bg-emerald-950/20 p-5 text-center space-y-2">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-100 dark:bg-emerald-900/50 px-3 py-1 text-xs font-bold text-emerald-800 dark:text-emerald-200">
                <Trophy className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Speed Drill Complete!</span>
              </div>
              <div className="grid grid-cols-3 gap-3 pt-2 font-mono tabular-nums">
                <div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">Solved</div>
                  <div className="text-xl font-bold text-slate-900 dark:text-white">
                    {correctCount} / {attemptedCount}
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">Speed</div>
                  <div className="text-xl font-bold text-blue-700 dark:text-blue-400">
                    {liveQpm.toFixed(1)} Q/min
                  </div>
                </div>
                <div>
                  <div className="text-[11px] text-slate-500 dark:text-slate-400">Accuracy</div>
                  <div className="text-xl font-bold text-emerald-700 dark:text-emerald-400">
                    {accuracy}%
                  </div>
                </div>
              </div>
            </div>

            {mistakeLog.length > 0 && (
              <div className="space-y-2">
                <div className="text-xs font-bold text-slate-800 dark:text-slate-200">
                  Quick Review of Missed Calculations ({mistakeLog.length})
                </div>
                <ul className="max-h-48 overflow-y-auto space-y-1.5 pr-1 text-xs">
                  {mistakeLog.map((m, idx) => (
                    <li
                      key={`${m.prompt}_${idx}`}
                      className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-[#0f141d] px-3 py-2 flex flex-wrap items-center justify-between gap-2"
                    >
                      <span className="font-mono font-bold text-slate-900 dark:text-slate-100">
                        {m.prompt} <span className="text-emerald-700 dark:text-emerald-400">{m.expected}</span>
                      </span>
                      <span className="text-[11px] text-slate-500 dark:text-slate-400">
                        You typed {m.userTyped} · {m.hint}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setPhase('ready')}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-300 dark:border-slate-700 px-4 py-2 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <Zap className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Change Mode</span>
              </button>
              <button
                type="button"
                onClick={() => startDrill(mode, durationSec)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-blue-700 hover:bg-blue-800 px-4 py-2 text-xs font-bold text-white cursor-pointer"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Practice Again</span>
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
